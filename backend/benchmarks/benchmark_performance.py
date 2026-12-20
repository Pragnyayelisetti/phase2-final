"""
NFR Performance Benchmark for CodeRecall AI
===========================================
Benchmarks the ACTUAL application search and RAG pipelines against an isolated
2,000-submission dataset (SQLite + ChromaDB + Sentence Transformers + CrossEncoder).

Data note: Uses a deterministic, reproducibly generated SYNTHETIC dataset (seed=42)
containing 2,000 realistic competitive programming submissions across 4 platforms
and 12 algorithm families. Does NOT touch backend/data/app.db or user ChromaDB vectors.

Usage:
    python backend/benchmarks/benchmark_performance.py
    python backend/benchmarks/benchmark_performance.py --submissions 2000 --skip-real-llm
"""

import argparse
import csv
import json
import os
import platform
import random
import shutil
import statistics
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

ROOT_DIR = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT_DIR / "backend"
REPORTS_DIR = ROOT_DIR / "reports" / "nfr"

# Load backend/.env safely before importing app modules (never print secret values)
from dotenv import dotenv_values

_env_vals = dotenv_values(BACKEND_DIR / ".env") if (BACKEND_DIR / ".env").exists() else {}
for _k, _v in _env_vals.items():
    if _v is not None and _k not in os.environ:
        os.environ[_k] = _v

# Force offline HF cache if cached locally to keep benchmark fast & reproducible
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("SYNC_SCHEDULER_ENABLED", "false")
os.environ.setdefault("APP_ENV", "test")

sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db import Base
from app.models.source_code import SubmissionSourceCode
from app.models.submission import SubmissionRecord
from app.models.user import User
from app.rag.service import execute_rag_pipeline
from app.services.llm import LLMService
from app.vectorstore import chroma_client as chroma_mod
from app.vectorstore.chroma_client import ChromaVectorStore
from app.vectorstore.embedder import get_embedding_service
from app.vectorstore.service import search_user_knowledge


TOPICS = [
    ("dp", "Dynamic Programming", "vector<int> dp(n+1, 0); for(int i=1;i<=n;i++) dp[i]=max(dp[i-1], dp[i-2]+a[i]);"),
    ("binary search", "Binary Search", "int lo=0, hi=n-1; while(lo<=hi){int mid=lo+(hi-lo)/2; if(ok(mid)) hi=mid-1; else lo=mid+1;}"),
    ("graphs", "BFS Shortest Path", "queue<int> q; q.push(s); dist[s]=0; while(!q.empty()){int u=q.front(); q.pop(); for(int v:adj[u]) if(dist[v]<0){dist[v]=dist[u]+1;q.push(v);}}"),
    ("dfs and similar", "DFS Traversal", "void dfs(int u){vis[u]=1; for(int v:adj[u]) if(!vis[v]) dfs(v);}"),
    ("prefix sums", "Prefix Sum Range Query", "vector<long long> pref(n+1,0); for(int i=0;i<n;i++) pref[i+1]=pref[i]+a[i]; long long ans=pref[r+1]-pref[l];"),
    ("greedy", "Greedy Sorting", "sort(a.begin(), a.end()); long long ans=0; for(int x:a) if(k>=x){k-=x; ans++;}"),
    ("two pointers", "Two Pointers Window", "int l=0; long long s=0; for(int r=0;r<n;r++){s+=a[r]; while(s>K) s-=a[l++]; ans=max(ans, r-l+1);}"),
    ("trees", "Tree DP Subtree", "int dfs(int u,int p){int sz=1; for(int v:adj[u]) if(v!=p) sz+=dfs(v,u); return sz;}"),
    ("math", "Modular Arithmetic", "long long modpow(long long b,long long e,long long m){long long r=1; while(e){if(e&1) r=r*b%m; b=b*b%m; e>>=1;} return r;}"),
    ("strings", "String Frequency Map", "unordered_map<char,int> freq; for(char c:s) freq[c]++;"),
    ("dsu", "Disjoint Set Union", "int find(int x){return p[x]==x?x:p[x]=find(p[x]);} void unite(int a,int b){a=find(a);b=find(b);if(a!=b)p[a]=b;}"),
    ("bitmasks", "Bitmask DP", "for(int mask=0;mask<(1<<n);mask++) for(int i=0;i<n;i++) if(!(mask&(1<<i))) dp[mask|(1<<i)]=min(dp[mask|(1<<i)],dp[mask]+w[i]);"),
]

PLATFORMS = ["codeforces", "leetcode", "codechef", "atcoder"]
LANGUAGES = ["cpp", "python", "java"]
VERDICTS = ["ACCEPTED", "ACCEPTED", "ACCEPTED", "WRONG_ANSWER", "TIME_LIMIT_EXCEEDED", "RUNTIME_ERROR"]

SEARCH_QUERIES = [
    "How did I implement binary search?",
    "Show me prefix sums range query solutions",
    "Dynamic programming state transition",
    "Graph traversal using BFS shortest path",
    "DFS visited array recursion",
    "Greedy sorting strategy",
    "Two pointers sliding window subarray",
    "Tree DP subtree size calculation",
    "Modular exponentiation math",
    "String character frequency counting",
    "Disjoint set union find path compression",
    "Bitmask DP subset transitions",
    "lower_bound upper_bound search",
    "queue shortest path unweighted graph",
    "Cumulative sum range answer",
]

CHAT_QUESTIONS = [
    ("How did I approach binary search problems?", "en"),
    ("Show my BFS shortest path graph submissions.", "en"),
    ("What patterns do I use in dynamic programming?", "en"),
    ("Compare my Codeforces and AtCoder performance.", "en"),
    ("How do I solve prefix sum range queries?", "en"),
    ("binary search సమస్యలను నేను ఎలా approach చేశాను?", "te"),
    ("मैंने dynamic programming प्रश्नों को कैसे हल किया?", "hi"),
]


def percentile(values: List[float], pct: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    k = (len(s) - 1) * (pct / 100.0)
    f = int(k)
    c = min(f + 1, len(s) - 1)
    if f == c:
        return round(s[f], 2)
    return round(s[f] + (s[c] - s[f]) * (k - f), 2)


def summarize_latencies(latencies_ms: List[float], failures: int, total: int) -> Dict[str, Any]:
    return {
        "requests": total,
        "succeeded": total - failures,
        "failed": failures,
        "error_rate_pct": round((failures / total * 100.0) if total else 0.0, 2),
        "min_ms": round(min(latencies_ms), 2) if latencies_ms else 0.0,
        "mean_ms": round(statistics.mean(latencies_ms), 2) if latencies_ms else 0.0,
        "p50_ms": percentile(latencies_ms, 50),
        "p95_ms": percentile(latencies_ms, 95),
        "p99_ms": percentile(latencies_ms, 99),
        "max_ms": round(max(latencies_ms), 2) if latencies_ms else 0.0,
    }


def get_env_info() -> Dict[str, Any]:
    ram_gb: Optional[float] = None
    try:
        import ctypes

        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        if os.name == "nt":
            ms = MEMORYSTATUSEX()
            ms.dwLength = ctypes.sizeof(ms)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(ms))
            ram_gb = round(ms.ullTotalPhys / (1024 ** 3), 2)
    except Exception:
        ram_gb = None

    return {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "os": platform.platform(),
        "python": platform.python_version(),
        "processor": platform.processor() or platform.machine(),
        "cpu_count": os.cpu_count(),
        "ram_gb": ram_gb,
        "dataset_type": "SYNTHETIC_BENCHMARK_DATA (deterministic seed=42, isolated temp DB & ChromaDB)",
    }


def seed_and_index(db, chroma_store: ChromaVectorStore, user_id: str, count: int) -> Dict[str, Any]:
    rng = random.Random(42)
    now = datetime.now(timezone.utc)

    db.add(User(id=user_id, email="bench_nfr@example.com", username="bench_nfr", hashed_password="x"))
    db.commit()

    sub_rows = []
    code_rows = []
    ids: List[str] = []
    docs: List[str] = []
    metas: List[Dict[str, Any]] = []

    for i in range(count):
        tag, title_prefix, snippet = rng.choice(TOPICS)
        plat = rng.choice(PLATFORMS)
        lang = rng.choice(LANGUAGES)
        verdict = rng.choice(VERDICTS)
        sub_id = f"bench_sub_{i:05d}"
        prob_id = f"{plat[:2].upper()}_{1000 + (i % 500)}"
        title = f"{title_prefix} Challenge {i % 500}"
        rating = rng.choice([900, 1100, 1200, 1300, 1400, 1500, 1600, 1800, 2000]) if plat == "codeforces" else None
        ts = (now - timedelta(days=rng.randint(0, 365))).isoformat()

        code = f"// {title} ({tag})\n{snippet}\n// benchmark_id={sub_id}\n"
        sub_rows.append(
            SubmissionRecord(
                id=f"{user_id}_{sub_id}",
                user_id=user_id,
                platform=plat,
                problem_id=prob_id,
                problem_title=title,
                problem_url=f"https://example.com/{plat}/{prob_id}",
                submission_id=sub_id,
                language=lang,
                verdict=verdict,
                difficulty=str(rating) if rating else None,
                tags=[tag],
                submitted_at=ts,
                code=code,
                code_source="user_upload",
            )
        )
        code_rows.append(
            SubmissionSourceCode(
                id=f"sc_{user_id}_{sub_id}",
                user_id=user_id,
                submission_id=f"{user_id}_{sub_id}",
                language=lang,
                source_code=code,
                filename=f"{prob_id}.{lang}",
            )
        )

        doc = f"Problem: {title} ({prob_id})\nPlatform: {plat}\nLanguage: {lang}\nTags: {tag}\nVerdict: {verdict}\n## Source Code\n```{lang}\n{code}```"
        ids.append(f"{user_id}_{sub_id}_chunk_0")
        docs.append(doc)
        metas.append({
            "user_id": user_id,
            "submission_id": sub_id,
            "platform": plat,
            "language": lang,
            "problem_id": prob_id,
            "problem_title": title,
            "chunk_index": 0,
            "total_chunks": 1,
            "has_source_code": True,
        })

    t0 = time.perf_counter()
    db.bulk_save_objects(sub_rows)
    db.bulk_save_objects(code_rows)
    db.commit()
    db_seed_s = time.perf_counter() - t0

    embedder = get_embedding_service()
    t1 = time.perf_counter()
    embeddings: List[List[float]] = []
    batch = 128
    for start in range(0, len(docs), batch):
        embeddings.extend(embedder.embed_batch(docs[start : start + batch]))
    embed_s = time.perf_counter() - t1

    t2 = time.perf_counter()
    upserted = chroma_store.batch_upsert_raw_chunks(
        ids=ids, embeddings=embeddings, documents=docs, metadatas=metas, batch_size=250
    )
    upsert_s = time.perf_counter() - t2

    return {
        "submissions_seeded": count,
        "vectors_upserted": upserted,
        "db_seed_seconds": round(db_seed_s, 2),
        "embedding_seconds": round(embed_s, 2),
        "chroma_upsert_seconds": round(upsert_s, 2),
        "total_setup_seconds": round(db_seed_s + embed_s + upsert_s, 2),
    }


def run_benchmark(
    submissions_count: int = 2000,
    search_requests: int = 50,
    search_warmup: int = 5,
    chat_requests: int = 20,
    chat_warmup: int = 3,
    real_llm_requests: int = 5,
    skip_real_llm: bool = False,
) -> Dict[str, Any]:
    tmp_dir = Path(tempfile.mkdtemp(prefix="coderecall_nfr_bench_"))
    old_store = chroma_mod._chroma_store_instance
    try:
        db_file = tmp_dir / "bench.db"
        chroma_dir = tmp_dir / "chromadb"
        engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
        Session = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        Base.metadata.create_all(bind=engine)
        db = Session()

        bench_store = ChromaVectorStore(
            persist_dir=str(chroma_dir),
            collection_name="nfr_benchmark_2000",
        )
        # Monkey-patch singleton ONLY inside this benchmark process
        chroma_mod._chroma_store_instance = bench_store

        user_id = "usr_nfr_bench_2000"
        print(f"[BENCH] Seeding and indexing {submissions_count} synthetic submissions in isolated temp dir...")
        setup_stats = seed_and_index(db, bench_store, user_id, submissions_count)
        print(f"[BENCH] Setup complete: {setup_stats}")

        # --- A. Semantic Search Benchmark ---
        print(f"[BENCH] Running {search_warmup} warmup + {search_requests} timed semantic search requests...")
        for i in range(search_warmup):
            search_user_knowledge(user_id=user_id, query=SEARCH_QUERIES[i % len(SEARCH_QUERIES)], top_k=10, db=db)

        search_latencies: List[float] = []
        search_failures = 0
        for i in range(search_requests):
            q = SEARCH_QUERIES[i % len(SEARCH_QUERIES)]
            t0 = time.perf_counter()
            try:
                res = search_user_knowledge(user_id=user_id, query=q, top_k=10, db=db)
                if "results" not in res:
                    search_failures += 1
            except Exception as exc:
                search_failures += 1
                print(f"[BENCH] Search failure #{i}: {exc}")
            search_latencies.append((time.perf_counter() - t0) * 1000.0)

        search_summary = summarize_latencies(search_latencies, search_failures, search_requests)
        search_target_ms = 300.0
        search_summary.update({
            "name": "Semantic Search (2,000 indexed submissions)",
            "warmup": search_warmup,
            "target_p95_ms": search_target_ms,
            "status": "PASS" if (search_failures == 0 and search_summary["p95_ms"] < search_target_ms) else "FAIL",
        })

        # --- B. Mock-mode RAG Chat Benchmark (retrieval + reranker + citation check) ---
        print(f"[BENCH] Running {chat_warmup} warmup + {chat_requests} timed mock-mode RAG chat requests...")
        mock_llm = LLMService(provider="mock", model="mock-grounded", api_key="")
        for i in range(chat_warmup):
            q, lang = CHAT_QUESTIONS[i % len(CHAT_QUESTIONS)]
            execute_rag_pipeline(user_id=user_id, query=q, db=db, top_k=5, language=lang, llm_service=mock_llm)

        mock_latencies: List[float] = []
        mock_failures = 0
        for i in range(chat_requests):
            q, lang = CHAT_QUESTIONS[i % len(CHAT_QUESTIONS)]
            t0 = time.perf_counter()
            try:
                res = execute_rag_pipeline(user_id=user_id, query=q, db=db, top_k=5, language=lang, llm_service=mock_llm)
                if not res.get("answer"):
                    mock_failures += 1
            except Exception as exc:
                mock_failures += 1
                print(f"[BENCH] Mock chat failure #{i}: {exc}")
            mock_latencies.append((time.perf_counter() - t0) * 1000.0)

        mock_summary = summarize_latencies(mock_latencies, mock_failures, chat_requests)
        mock_target_ms = 1500.0
        mock_summary.update({
            "name": "Mock-mode RAG Chat (retrieval + reranker + citation check)",
            "warmup": chat_warmup,
            "target_p95_ms": mock_target_ms,
            "status": "PASS" if (mock_failures == 0 and mock_summary["p95_ms"] < mock_target_ms) else "FAIL",
        })

        # --- C. Real-LLM Chat Benchmark (respecting rate limits; never substitutes mock) ---
        provider = (os.getenv("LLM_PROVIDER") or "gemini").lower()
        model = os.getenv("LLM_MODEL") or "gemini-3.5-flash-lite"
        api_key = os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
        has_real_key = bool(api_key and "REPLACE" not in api_key and len(api_key) > 10 and provider != "mock")

        if skip_real_llm or not has_real_key:
            reason = "Skipped via --skip-real-llm" if skip_real_llm else "No valid real LLM API key configured"
            real_summary = {
                "name": f"Real-LLM RAG Chat ({provider}/{model})",
                "provider": provider,
                "model": model,
                "warmup": 0,
                "requests": 0,
                "succeeded": 0,
                "failed": 0,
                "error_rate_pct": 0.0,
                "min_ms": 0.0,
                "mean_ms": 0.0,
                "p50_ms": 0.0,
                "p95_ms": 0.0,
                "p99_ms": 0.0,
                "max_ms": 0.0,
                "target_p95_ms": 6000.0,
                "status": "NOT RUN",
                "note": reason,
            }
        else:
            print(f"[BENCH] Running {real_llm_requests} timed Real-LLM RAG chat requests ({provider}/{model})...")
            real_llm = LLMService(provider=provider, model=model, api_key=api_key, timeout=20.0)
            real_latencies: List[float] = []
            real_failures = 0
            # Re-enable network ONLY for real LLM call (HF cache remains offline)
            for i in range(real_llm_requests):
                q, lang = CHAT_QUESTIONS[i % 3]
                t0 = time.perf_counter()
                try:
                    res = execute_rag_pipeline(user_id=user_id, query=q, db=db, top_k=5, language=lang, llm_service=real_llm)
                    if not res.get("answer"):
                        real_failures += 1
                except Exception as exc:
                    real_failures += 1
                    print(f"[BENCH] Real LLM failure #{i}: {type(exc).__name__}: {str(exc)[:120]}")
                real_latencies.append((time.perf_counter() - t0) * 1000.0)
                if i < real_llm_requests - 1:
                    time.sleep(1.5)  # Polite gap to avoid hitting free-tier RPM limits

            real_summary = summarize_latencies(real_latencies, real_failures, real_llm_requests)
            real_summary.update({
                "name": f"Real-LLM RAG Chat ({provider}/{model})",
                "provider": provider,
                "model": model,
                "warmup": 0,
                "target_p95_ms": 6000.0,
                "status": "PASS" if (real_failures == 0 and real_summary["p95_ms"] < 6000.0) else "FAIL",
            })

        db.close()
        engine.dispose()

        results = {
            "environment": get_env_info(),
            "setup": setup_stats,
            "benchmarks": {
                "semantic_search": search_summary,
                "mock_rag_chat": mock_summary,
                "real_llm_chat": real_summary,
            },
        }
        save_reports(results)
        return results
    finally:
        chroma_mod._chroma_store_instance = old_store
        shutil.rmtree(tmp_dir, ignore_errors=True)


def save_reports(results: Dict[str, Any]) -> None:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    json_path = REPORTS_DIR / "performance_results.json"
    csv_path = REPORTS_DIR / "performance_results.csv"
    md_path = REPORTS_DIR / "performance_results.md"

    json_path.write_text(json.dumps(results, indent=2), encoding="utf-8")

    benches = list(results["benchmarks"].values())
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(
            f,
            fieldnames=[
                "name", "requests", "warmup", "succeeded", "failed", "error_rate_pct",
                "min_ms", "mean_ms", "p50_ms", "p95_ms", "p99_ms", "max_ms",
                "target_p95_ms", "status",
            ],
        )
        writer.writeheader()
        for b in benches:
            writer.writerow({k: b.get(k, "") for k in writer.fieldnames})

    env = results["environment"]
    setup = results["setup"]
    lines = [
        "# NFR Performance Benchmark Results",
        "",
        f"- **Timestamp (UTC):** {env['timestamp_utc']}",
        f"- **OS:** {env['os']}",
        f"- **CPU:** {env['processor']} ({env['cpu_count']} logical cores)",
        f"- **RAM:** {env['ram_gb']} GB",
        f"- **Python:** {env['python']}",
        f"- **Dataset:** {env['dataset_type']}",
        f"- **Submissions Indexed:** {setup['submissions_seeded']} ({setup['vectors_upserted']} vectors)",
        f"- **One-Time Setup (excluded from latency):** DB seed `{setup['db_seed_seconds']}s` · Embed `{setup['embedding_seconds']}s` · Chroma upsert `{setup['chroma_upsert_seconds']}s`",
        "",
        "## Latency Summary",
        "",
        "| Benchmark | Requests | Warmup | Failed | Error % | p50 (ms) | p95 (ms) | p99 (ms) | Target p95 | Status |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|---|",
    ]
    for b in benches:
        lines.append(
            f"| {b['name']} | {b['requests']} | {b['warmup']} | {b['failed']} | "
            f"{b['error_rate_pct']}% | {b['p50_ms']} | **{b['p95_ms']}** | {b['p99_ms']} | "
            f"< {b['target_p95_ms']} ms | **{b['status']}** |"
        )
    if results["benchmarks"]["real_llm_chat"].get("note"):
        lines += ["", f"> **Real-LLM note:** {results['benchmarks']['real_llm_chat']['note']}"]

    md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"[BENCH] Saved reports to {json_path}, {csv_path}, {md_path}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="CodeRecall AI NFR Performance Benchmark")
    parser.add_argument("--submissions", type=int, default=2000)
    parser.add_argument("--search-requests", type=int, default=50)
    parser.add_argument("--chat-requests", type=int, default=20)
    parser.add_argument("--real-llm-requests", type=int, default=5)
    parser.add_argument("--skip-real-llm", action="store_true")
    args = parser.parse_args()

    out = run_benchmark(
        submissions_count=args.submissions,
        search_requests=args.search_requests,
        chat_requests=args.chat_requests,
        real_llm_requests=args.real_llm_requests,
        skip_real_llm=args.skip_real_llm,
    )
    print(json.dumps(out["benchmarks"], indent=2))
