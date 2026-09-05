# System Architecture — IP-SAKTI SAHAYAK

## 1. High-Level Architecture Overview

IP-SAKTI SAHAYAK is designed with a multi-layered, service-oriented architecture ensuring strict jurisdiction isolation, citation grounding, and evidence-based confidence scoring.

```mermaid
graph TD
    Client[Next.js 14 Web App / Voice STT] -->|REST / JSON| API[FastAPI Gateway]
    
    subgraph Security Layer
        API --> Firewall[Input Sanitizer & Prompt Injection Firewall]
        Firewall --> JWT[JWT Auth & RBAC]
    end

    subgraph Agentic Orchestration Layer
        JWT --> GraphState[LangGraph StateGraph Engine]
        GraphState --> TranslationIn[Translation In - Bhashini / Dict]
        TranslationIn --> Router[Router & Jurisdiction Resolver]
        Router --> FormClassifier[Formulation Classifier - Rule 158-B]
        Router --> ABSChecker[ABS Compliance Agent - BDA 2002]
        Router --> Retriever[Hybrid Retriever - BM25 + Cosine + Jurisdiction Filter]
        Retriever --> Generator[Grounded LLM Generator - Gemini 2.5 Flash / Local]
        Generator --> CitationValidator[6-Factor Confidence Engine]
        CitationValidator --> Escalation[Safe Abstention Gate]
        Escalation --> TranslationOut[Translation Out - 10 Indian Languages]
    end

    subgraph Data & Storage Layer
        Retriever --> VectorDB[(ChromaDB Statutory Vectors)]
        Retriever --> TKDL[(Public Domain TK Reference Store)]
        Router --> Neo4j[(Statutory Knowledge Graph)]
        API --> SQLite[(SQLite / PostgreSQL Relational DB)]
    end
```

## 2. Component Specifications

### 2.1 Frontend Tier (Next.js 14 App Router)
- **Framework:** Next.js 14 with React 18, Tailwind CSS, Lucide Icons.
- **Color Palette:** AYUSH-inspired botanical theme (Deep Green `#1E3F20`, subtle gold `#D4AF37`, cream `#FAF6F0`, slate `#0F172A`).
- **Interactive Modules:**
  1. AI Consultation Feed with real-time confidence meters and audit trails.
  2. Slide-over Citation Drawer displaying extracted verbatim statutory text.
  3. D3/SVG Knowledge Graph Viewer with zoom, pan, search, and jurisdiction filtering.
  4. 9-Step Formulation Classification Wizard (CDSCO Rule 158-B).
  5. ABS SBB vs NBA Compliance Checker.
  6. Voice Speech-to-Text modal utilizing Web Speech Recognition API.
  7. Multi-Format Report Generator (Printable PDF/HTML, Markdown, JSON).

### 2.2 API & Ingestion Tier (FastAPI + Python 3.12)
- **Document Loader & Chunker:** Ingestion pipeline (`backend/ingestion/`) with regex-based statutory boundary detection (`Section`, `Rule`, `Article`).
- **Vector Database:** Hybrid ChromaDB vector store with cosine embeddings and BM25 token matching.
- **Provider Abstraction Layer:** `LLMProvider` (Google Gemini with dynamic model fallback to local grounded synthesis) and `TranslationProvider` (Bhashini API with fallback dictionary).
- **Relational Storage:** 12 SQLAlchemy ORM models (`Role`, `User`, `ChatSession`, `ChatMessage`, `SourceDocument`, `DocumentChunk`, `Citation`, `ResearchQuery`, `AuditLog`, `SavedReport`, `KnowledgeEntity`, `KnowledgeRelationship`).

## 3. Jurisdiction Isolation Protocol
- **India Mode:** Queries only Indian domestic statutes (`Patents Act 1970`, `Biological Diversity Act 2002`, `Drugs & Cosmetics Act 1940 & Rules 1945`, `FSSAI Ayurveda Aahar Regulations 2022`).
- **International Mode:** Queries only international IP and environmental treaties (`Nagoya Protocol`, `TRIPS Agreement`, `WIPO GRATK Treaty 2024`, `Patent Cooperation Treaty`).
- **Compare Mode:** Retrieves balanced chunks from both repositories and presents a three-part comparative synthesis: `[INDIA]`, `[INTERNATIONAL]`, and `[COMPARISON]`.
