# IP-SAKTI SAHAYAK — Implementation Roadmap

This roadmap establishes the prioritized implementation milestones to transform the repository into a complete, working, production-quality prototype.

---

## Priority Legend
- **P0 (Critical):** Core regulatory accuracy, safety, RAG grounding, jurisdiction isolation, database models, and SIH demonstration requirements.
- **P1 (Important):** Multi-agent orchestration, multi-step wizards, interactive D3/SVG graph, 10-language translation, multi-format export, and admin verification.
- **P2 (Enhancement):** Advanced voice STT integration, telemetry analytics, UI micro-animations, and extended documentation.

---

## Phase Breakdown

### Phase 1: Audit & Foundation (Completed)
- [x] Complete repository code and architecture audit (`docs/IMPLEMENTATION_AUDIT.md`)
- [x] Create prioritized roadmap (`docs/IMPLEMENTATION_ROADMAP.md`)
- [x] Establish technical implementation plan (`implementation_plan.md`)

---

### Phase 2: Ingestion Pipeline & Legal Corpus (P0)
- [ ] Create `backend/ingestion/` module:
  - `document_loader.py`
  - `document_parser.py`
  - `chunker.py` (legal section & clause chunker)
  - `metadata_extractor.py` (jurisdiction, authority, reliability rank)
  - `embedder.py` (embedding provider interface)
  - `indexer.py` (vector & hybrid index builder)
  - `validator.py` (statutory citation integrity checker)
  - `ingest.py` (CLI entry point: `python -m backend.ingestion.ingest`)
- [ ] Expand `backend/legal_corpus/corpus_manifest.json` with source verification metadata and reliability scores (Government, Statutory, Regulator, International, Secondary).

---

### Phase 3: Provider Abstraction Layer (P0)
- [ ] Create `backend/adapters/providers.py`:
  - `LLMProvider` interface (`GeminiProvider`, `FallbackProvider`)
  - `EmbeddingProvider` interface
  - `TranslationProvider` interface (`BhashiniProvider`, `LocalDictionaryProvider`)
  - `VectorStoreProvider` interface (`ChromaVectorStore`)
  - `GraphProvider` interface (`Neo4jGraphProvider`, `LocalGraphProvider`)
- [ ] Implement seamless offline/fallback auto-detection without silent data fabrication.

---

### Phase 4: Database Models & Schema Expansion (P0)
- [ ] Upgrade `backend/database/connection.py` with 12 comprehensive models:
  - `User`, `Role`, `ChatSession`, `ChatMessage`, `SourceDocument`, `DocumentChunk`, `Citation`, `ResearchQuery`, `AuditLog`, `SavedReport`, `KnowledgeEntity`, `KnowledgeRelationship`.
- [ ] Implement clean initialization and migration compatibility for both SQLite (local demo) and PostgreSQL (production).

---

### Phase 5: Multi-Agent RAG & Citation Engine (P0)
- [ ] Implement LangGraph orchestration with `ResearchState` schema in `backend/agents/workflow.py`:
  - Layered Prompt Injection Firewall (pre-RAG filter)
  - Language Detection & Translation Agent
  - Intent Classifier & Jurisdiction Router
  - Hybrid Retriever (BM25 + Semantic + Jurisdiction Filtering)
  - LLM Grounding Generator with System Instruction Isolation
  - Citation Validator (tracing claims to verified statutory chunks)
  - Evidence-Based Confidence Engine (`0.30*R + 0.20*Auth + 0.20*Cit + 0.15*Jur + 0.10*Fresh + 0.05*Cons`)
  - Safe Abstention Gate (<40 Abstain, 40–69 Caution, >=70 Grounded)
  - Escalation & Post-Generation Security Gate
- [ ] Implement Strict Jurisdiction Isolation:
  - `INDIA` (Patents Act 1970, Biodiversity Act 2002, Drugs & Cosmetics 1940, FSSAI 2022)
  - `INTERNATIONAL` (TRIPS, Nagoya Protocol, CBD, WIPO GRATK Treaty, PCT)
  - `COMPARE` (Structured side-by-side comparison)

---

### Phase 6: Specialized Regulatory API Endpoints (P1)
- [ ] `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- [ ] `POST /api/chat`, `GET /api/chat/history`, `GET /api/chat/{id}`, `DELETE /api/chat/{id}`, `PUT /api/chat/{id}`
- [ ] `POST /api/classify` (Formulation classification wizard with 9 input parameters)
- [ ] `POST /api/abs-check` (Biodiversity ABS compliance wizard with SBB/NBA pathways)
- [ ] `POST /api/patentability` (Traditional Knowledge prior-art evaluation)
- [ ] `POST /api/tk/search` (Public TK reference database search)
- [ ] `GET /api/graph` (Filtered knowledge graph relationships)
- [ ] `GET /api/sources`, `POST /api/sources`, `PUT /api/sources/{id}` (Admin source verification)
- [ ] `GET /api/audit/logs` (Audit and compliance trail)
- [ ] `POST /api/export` (Multi-format export: PDF, Markdown, JSON)
- [ ] `GET /api/health`, `GET /api/health/ready`

---

### Phase 7: Frontend UI / UX Overhaul (P0 & P1)
- [ ] Polish Landing Page (`frontend/src/app/page.tsx`):
  - AYUSH botanical identity, secure authentication, role selector, demo scenario launchers.
- [ ] Build Full-Featured Dashboard Application (`frontend/src/app/dashboard/page.tsx`):
  - Left Sidebar navigation with 11 views:
    1. Dashboard Overview
    2. AI Consultation / Research Assistant
    3. Patentability & Prior Art Analyzer
    4. Formulation Classifier (9-Step Wizard)
    5. ABS Compliance Wizard
    6. Traditional Knowledge Explorer
    7. Interactive Knowledge Graph
    8. Saved Reports & Exporter
    9. Conversation History Manager
    10. Legal Sources & Admin Verification
    11. Settings & System Diagnostics
  - Interactive Citation Drawer (click to inspect document, section, excerpt, authority, URL, verification date)
  - Real-time Confidence Meter with breakdown
  - Voice STT input with editable transcript modal
  - Language selector with 10 Indian languages
  - Jurisdiction toggle: [India | International | Compare]
  - Offline Demo Indicator Banner

---

### Phase 8: Testing & Validation (P0)
- [ ] Comprehensive unit & integration tests in `backend/tests/`:
  - `test_jurisdiction_isolation.py`
  - `test_prompt_injection.py`
  - `test_confidence_abstention.py`
  - `test_wizards_and_tk.py`
  - `test_sources_and_admin.py`
  - `test_agents.py`, `test_ai_chatbot.py`, `test_rag.py`
- [ ] Frontend production build validation (`npm run build`)
- [ ] Docker Compose validation

---

### Phase 9: Documentation & Judge Demonstration (P1)
- [ ] `docs/JUDGE_DEMO.md` (10 curated 5-minute SIH demonstration scenarios)
- [ ] Complete documentation suite:
  - `docs/architecture.md`
  - `docs/architecture-diagram.md`
  - `docs/api.md`
  - `docs/rag-pipeline.md`
  - `docs/security.md`
  - `docs/data-governance.md`
  - `docs/source-policy.md`
  - `docs/testing.md`
  - `docs/deployment.md`
  - `docs/user-guide.md`
  - `docs/FINAL_IMPLEMENTATION_REPORT.md`
- [ ] Fully updated, government-grade `README.md`
