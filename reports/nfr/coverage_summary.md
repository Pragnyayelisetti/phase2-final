# NFR Backend Test Coverage Summary

- **Overall Coverage:** **80.22%** (6095 / 7598 statements; target >= 70%)
- **Tests:** 142 passed (Phase 1 + R1–R5)
- **HTML Report:** `reports/nfr/coverage_html/index.html`
- **JSON Report:** `reports/nfr/coverage.json`

| Module | Stmts | Miss | Cover % |
|---|---:|---:|---:|
| `backend\app\__init__.py` | 0 | 0 | 100.0% |
| `backend\app\analytics\__init__.py` | 4 | 0 | 100.0% |
| `backend\app\analytics\approach_analyzer.py` | 330 | 52 | 84.2% |
| `backend\app\analytics\github_sync_service.py` | 362 | 45 | 87.6% |
| `backend\app\analytics\pdf_report.py` | 415 | 11 | 97.3% |
| `backend\app\analytics\service.py` | 462 | 47 | 89.8% |
| `backend\app\analytics\topic_mastery.py` | 228 | 14 | 93.9% |
| `backend\app\auth\__init__.py` | 3 | 0 | 100.0% |
| `backend\app\auth\dependencies.py` | 19 | 3 | 84.2% |
| `backend\app\auth\jwt.py` | 45 | 5 | 88.9% |
| `backend\app\auth\password_policy.py` | 9 | 0 | 100.0% |
| `backend\app\auth\sessions.py` | 87 | 10 | 88.5% |
| `backend\app\collectors\__init__.py` | 6 | 0 | 100.0% |
| `backend\app\collectors\atcoder.py` | 95 | 22 | 76.8% |
| `backend\app\collectors\base.py` | 13 | 1 | 92.3% |
| `backend\app\collectors\codechef.py` | 249 | 131 | 47.4% |
| `backend\app\collectors\codeforces.py` | 101 | 59 | 41.6% |
| `backend\app\collectors\github.py` | 356 | 266 | 25.3% |
| `backend\app\collectors\leetcode.py` | 43 | 29 | 32.6% |
| `backend\app\config.py` | 85 | 2 | 97.6% |
| `backend\app\db.py` | 29 | 9 | 69.0% |
| `backend\app\main.py` | 899 | 237 | 73.6% |
| `backend\app\models\__init__.py` | 10 | 0 | 100.0% |
| `backend\app\models\github_analysis.py` | 62 | 0 | 100.0% |
| `backend\app\models\practice_plan.py` | 72 | 0 | 100.0% |
| `backend\app\models\profile.py` | 15 | 0 | 100.0% |
| `backend\app\models\security.py` | 31 | 0 | 100.0% |
| `backend\app\models\source_code.py` | 17 | 0 | 100.0% |
| `backend\app\models\submission.py` | 33 | 1 | 97.0% |
| `backend\app\models\sync_history.py` | 32 | 0 | 100.0% |
| `backend\app\models\topic_mastery.py` | 43 | 0 | 100.0% |
| `backend\app\models\user.py` | 14 | 0 | 100.0% |
| `backend\app\practice_plan\__init__.py` | 2 | 0 | 100.0% |
| `backend\app\practice_plan\service.py` | 557 | 100 | 82.0% |
| `backend\app\preprocessing\__init__.py` | 3 | 0 | 100.0% |
| `backend\app\preprocessing\chunker.py` | 34 | 1 | 97.1% |
| `backend\app\preprocessing\cleaner.py` | 49 | 6 | 87.8% |
| `backend\app\preprocessing\normalizer.py` | 173 | 25 | 85.5% |
| `backend\app\rag\__init__.py` | 2 | 0 | 100.0% |
| `backend\app\rag\citation_checker.py` | 110 | 7 | 93.6% |
| `backend\app\rag\reranker.py` | 76 | 18 | 76.3% |
| `backend\app\rag\service.py` | 434 | 52 | 88.0% |
| `backend\app\schema\__init__.py` | 3 | 0 | 100.0% |
| `backend\app\schema\analytics.py` | 218 | 0 | 100.0% |
| `backend\app\schema\auth.py` | 42 | 0 | 100.0% |
| `backend\app\schema\practice_plan.py` | 101 | 0 | 100.0% |
| `backend\app\schema\profile.py` | 62 | 0 | 100.0% |
| `backend\app\schema\rag.py` | 34 | 2 | 94.1% |
| `backend\app\schema\source_code.py` | 20 | 0 | 100.0% |
| `backend\app\schema\submission.py` | 24 | 0 | 100.0% |
| `backend\app\schema\vector.py` | 40 | 0 | 100.0% |
| `backend\app\security\__init__.py` | 4 | 0 | 100.0% |
| `backend\app\security\account_deletion.py` | 148 | 28 | 81.1% |
| `backend\app\security\prompt_guard.py` | 42 | 2 | 95.2% |
| `backend\app\security\rate_limit.py` | 41 | 9 | 78.0% |
| `backend\app\services\llm.py` | 195 | 90 | 53.8% |
| `backend\app\sync\__init__.py` | 4 | 0 | 100.0% |
| `backend\app\sync\retry.py` | 90 | 8 | 91.1% |
| `backend\app\sync\scheduler.py` | 51 | 9 | 82.4% |
| `backend\app\sync\service.py` | 276 | 44 | 84.1% |
| `backend\app\vectorstore\__init__.py` | 4 | 0 | 100.0% |
| `backend\app\vectorstore\chroma_client.py` | 184 | 41 | 77.7% |
| `backend\app\vectorstore\embedder.py` | 74 | 21 | 71.6% |
| `backend\app\vectorstore\service.py` | 332 | 96 | 71.1% |
