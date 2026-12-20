# NFR Performance Benchmark Results

- **Timestamp (UTC):** 2026-12-20T02:52:47.986384+00:00
- **OS:** Windows-11-10.0.26300-SP0
- **CPU:** Intel64 Family 6 Model 154 Stepping 3, GenuineIntel (12 logical cores)
- **RAM:** 7.65 GB
- **Python:** 3.13.5
- **Dataset:** SYNTHETIC_BENCHMARK_DATA (deterministic seed=42, isolated temp DB & ChromaDB)
- **Submissions Indexed:** 2000 (2000 vectors)
- **One-Time Setup (excluded from latency):** DB seed `0.22s` · Embed `183.77s` · Chroma upsert `4.93s`

## Latency Summary

| Benchmark | Requests | Warmup | Failed | Error % | p50 (ms) | p95 (ms) | p99 (ms) | Target p95 | Status |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Semantic Search (2,000 indexed submissions) | 50 | 5 | 0 | 0.0% | 83.01 | **156.65** | 177.96 | < 300.0 ms | **PASS** |
| Mock-mode RAG Chat (retrieval + reranker + citation check) | 20 | 3 | 0 | 0.0% | 2461.57 | **3016.51** | 3209.13 | < 1500.0 ms | **FAIL** |
| Real-LLM RAG Chat (gemini/gemini-3.5-flash-lite) | 5 | 0 | 0 | 0.0% | 4995.86 | **5302.84** | 5363.31 | < 6000.0 ms | **PASS** |
