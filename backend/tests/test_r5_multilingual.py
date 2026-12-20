import re
import sys
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.auth.jwt import hash_password
from app.db import Base, get_db
from app.main import app
from app.models.submission import SubmissionRecord
from app.models.user import User
from app.rag.service import construct_rag_prompt, execute_rag_pipeline
from app.services.llm import LLMService


TELUGU_RE = re.compile(r"[\u0C00-\u0C7F]")
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")


@pytest.fixture()
def test_env(tmp_path):
    db_file = tmp_path / "test_r5.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def _override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _override_get_db
    client = TestClient(app)
    yield client, TestingSession
    app.dependency_overrides.clear()
    engine.dispose()


def _seed_user_with_bs(db, email="r5@example.com", username="r5user"):
    u = User(email=email, username=username, hashed_password=hash_password("StrongPass1"))
    db.add(u)
    db.commit()
    db.refresh(u)
    db.add(
        SubmissionRecord(
            id=f"{u.id}_cf_bs1",
            user_id=u.id,
            platform="codeforces",
            problem_id="706B",
            problem_title="Interesting Drink",
            problem_url="https://codeforces.com/problemset/problem/706/B",
            submission_id="sub_r5_bs1",
            language="cpp",
            verdict="ACCEPTED",
            tags=["binary search", "sortings"],
            submitted_at="2026-10-01T10:00:00Z",
            code="// binary search\nint solve(vector<int>& a, int x) { return upper_bound(a.begin(), a.end(), x) - a.begin(); }",
            code_source="user_upload",
        )
    )
    db.commit()
    return u


def _register_token(client, email, username):
    res = client.post(
        "/api/auth/register",
        json={"email": email, "username": username, "password": "StrongPass1"},
    )
    assert res.status_code == 201
    return res.json()["access_token"], res.json()["user"]["id"]


def test_chat_api_language_validation_and_default(test_env):
    client, _ = test_env
    tok, _ = _register_token(client, "r5api@example.com", "r5api")
    headers = {"Authorization": f"Bearer {tok}"}

    mock_out = {
        "query": "hello",
        "answer": "ok",
        "language": "en",
        "sources": [],
        "retrieval_count": 0,
        "has_relevant_context": False,
        "intent_category": "DIRECT",
        "analytics_summary": {},
        "citation_check": {"passed": True},
        "reranker_info": {"reranker_active": False},
    }

    with patch("app.main.execute_rag_pipeline", return_value=mock_out) as mock_pipe:
        # Missing language defaults to 'en'
        r_def = client.post("/api/rag/query", json={"query": "binary search"}, headers=headers)
        assert r_def.status_code == 200
        assert mock_pipe.call_args.kwargs["language"] == "en"

        # Accepts 'te' and 'hi'
        for lang in ("en", "te", "hi"):
            mock_out["language"] = lang
            r = client.post(
                "/api/rag/query",
                json={"query": "binary search", "language": lang},
                headers=headers,
            )
            assert r.status_code == 200
            assert r.json()["language"] == lang
            assert mock_pipe.call_args.kwargs["language"] == lang

    # Invalid language rejected with HTTP 422
    r_bad = client.post(
        "/api/rag/query",
        json={"query": "binary search", "language": "fr"},
        headers=headers,
    )
    assert r_bad.status_code == 422


def test_mock_llm_generates_en_te_hi_preserving_identifiers(test_env):
    _, SessionLocal = test_env
    db = SessionLocal()
    u = _seed_user_with_bs(db)
    mock_llm = LLMService(provider="mock")

    with patch("app.rag.service.search_user_knowledge", return_value={"results": []}):
        res_en = execute_rag_pipeline(
            user_id=u.id, query="How did I solve binary search?", db=db, llm_service=mock_llm, use_reranker=False, language="en"
        )
        res_te = execute_rag_pipeline(
            user_id=u.id, query="How did I solve binary search?", db=db, llm_service=mock_llm, use_reranker=False, language="te"
        )
        res_hi = execute_rag_pipeline(
            user_id=u.id, query="How did I solve binary search?", db=db, llm_service=mock_llm, use_reranker=False, language="hi"
        )

    db.close()

    assert res_en["language"] == "en"
    assert not TELUGU_RE.search(res_en["answer"])
    assert not DEVANAGARI_RE.search(res_en["answer"])

    assert res_te["language"] == "te"
    assert TELUGU_RE.search(res_te["answer"]) is not None
    assert "Interesting Drink" in res_te["answer"]  # problem name preserved in English
    assert res_te["citation_check"]["passed"] is True

    assert res_hi["language"] == "hi"
    assert DEVANAGARI_RE.search(res_hi["answer"]) is not None
    assert "Interesting Drink" in res_hi["answer"]  # problem name preserved in English
    assert res_hi["citation_check"]["passed"] is True


def test_language_instruction_and_prompt_injection_defense_coexist(test_env):
    _, SessionLocal = test_env
    db = SessionLocal()
    u = _seed_user_with_bs(db, "r5sec@example.com", "r5sec")
    captured = {}
    mock_llm = LLMService(provider="mock")

    def _cap(user_prompt, system_prompt):
        captured["user"] = user_prompt
        captured["system"] = system_prompt
        return "### 💡 నా Approach\n- Interesting Drink లో మీ code binary search వాడుతోంది."

    with (
        patch("app.rag.service.search_user_knowledge", return_value={"results": []}),
        patch.object(mock_llm, "generate_response", side_effect=_cap),
    ):
        res = execute_rag_pipeline(
            user_id=u.id,
            query="How did I approach binary search?",
            db=db,
            llm_service=mock_llm,
            use_reranker=False,
            language="te",
        )
    db.close()

    assert "Answer Language: te (Telugu)" in captured["user"]
    assert "Telugu" in captured["system"]
    assert "DO NOT translate: problem names" in captured["system"]
    assert "UNTRUSTED DATA & PROMPT-INJECTION DEFENSE RULES" in captured["system"]
    assert '<untrusted_submission_data index="1" trusted="false">' in captured["user"]
    assert res["citation_check"]["passed"] is True


def test_empty_atcoder_and_no_context_honors_selected_language(test_env):
    _, SessionLocal = test_env
    db = SessionLocal()
    u = User(email="empty_r5@example.com", username="emptyr5", hashed_password=hash_password("StrongPass1"))
    db.add(u)
    db.commit()
    db.refresh(u)

    mock_llm = LLMService(provider="mock")
    with patch("app.rag.service.search_user_knowledge", return_value={"results": []}):
        ac_te = execute_rag_pipeline(u.id, "Show my AtCoder submissions", db=db, llm_service=mock_llm, use_reranker=False, language="te")
        ac_hi = execute_rag_pipeline(u.id, "Show my AtCoder submissions", db=db, llm_service=mock_llm, use_reranker=False, language="hi")
        nc_te = execute_rag_pipeline(u.id, "How did I do?", db=db, llm_service=mock_llm, use_reranker=False, language="te")
        nc_hi = execute_rag_pipeline(u.id, "How did I do?", db=db, llm_service=mock_llm, use_reranker=False, language="hi")
    db.close()

    assert TELUGU_RE.search(ac_te["answer"]) and "AtCoder" in ac_te["answer"]
    assert DEVANAGARI_RE.search(ac_hi["answer"]) and "AtCoder" in ac_hi["answer"]
    assert TELUGU_RE.search(nc_te["answer"])
    assert DEVANAGARI_RE.search(nc_hi["answer"])


def test_construct_rag_prompt_includes_selected_language():
    prompt = construct_rag_prompt("explain dp", [], "DIRECT", {}, language="hi")
    assert "Answer Language: hi (Hindi)" in prompt
