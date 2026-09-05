# IP-SAKTI Sahayak

> **Multilingual, Citation-Grounded Legal & Regulatory Intelligence Platform for Ayurveda**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg)](https://fastapi.tiangolo.com/)
[![Next.js 14](https://img.shields.io/badge/Frontend-Next.js_14-black.svg)](https://nextjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind_CSS-38B2AC.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-32%20Passed-success.svg)](backend/tests/)

---

## Overview

**IP-SAKTI Sahayak** is a production-grade regulatory intelligence and compliance workspace built for the Ayurvedic and traditional medicine ecosystem. Navigating the intersection of traditional formulations, modern patent exclusions, biodiversity laws, and commercial drug manufacturing in India is fraught with legal ambiguity and severe non-compliance risks.

Ayurvedic innovations operate at the convergence of distinct, overlapping regulatory regimes:
- **The Patents Act, 1970 (Section 3(p))**: Prohibits patenting traditional knowledge or aggregation/duplication of known properties.
- **The Biological Diversity Act, 2002 & 2023**: Mandates Access & Benefit Sharing (ABS) clearances (NBA for foreign entities, SBBs for domestic commercial entities) and ex-factory fee structures (0.1%–0.5%).
- **The Drugs & Cosmetics Act, 1940 (Rule 158-B)**: Enforces manufacturing licensing pathways, distinguishing Classical formulations from Patent & Proprietary (P&P) drugs.
- **FSSAI Ayurveda Aahar Regulations (2022)**: Dictates supplement standards and nutritional boundaries.
- **International Frameworks**: Nagoya Protocol, PCT treaties, and the WIPO GRATK Treaty (2024).

**IP-SAKTI Sahayak** automates regulatory assessments through a specialized multi-agent pipeline, jurisdiction-isolated vector search, Sanskrit prior-art cross-referencing, and mathematical confidence scoring. It serves researchers, startups, practitioners, licensing officers, and legal counsels.

Unlike generic conversational AI, IP-SAKTI Sahayak **never hallucinates legal advice**: every answer is grounded in verified statutory provisions, transparent confidence metrics, and verbatim citation inspector cards, with strict safety abstention when evidence is insufficient.

---

## Key Features

### 🏛️ Regulatory Intelligence & Multi-Agent Engine
- **Jurisdiction-Isolated RAG**: Strict data scoping between **India**, **International**, and comparative legal frameworks preventing cross-jurisdiction leakage.
- **Citation-Grounded Responses**: Every assertion links to primary statutory acts, sections, gazette notifications, or TKDL references.
- **Confidence Scoring & Safe Abstention**: Multi-factor grounding formula ($0.4R + 0.3C + 0.2A + 0.1F$) that escalates doubtful claims and **strictly abstains** (<40% confidence) to prevent hallucinations.
- **Multi-Agent Architecture**: Autonomous LangGraph agents coordinating intent routing, retrieval, formulation analysis, ABS compliance, citation verification, and safety evaluation.
- **TKDL Sanskrit Prior-Art Intelligence**: Maps botanical keywords to ancient Ayurvedic manuscripts (*Charaka Samhita*, *Sushruta Samhita*, *Ashtanga Hridaya*) to flag Section 3(p) patent bars.

### 🧭 Specialized Interactive Wizards
- **⚖️ Patentability Assessment Wizard**: Step-by-step evaluation of novelty, inventive step, non-obviousness, and Section 3(p) TK exclusions.
- **📋 Rule 158-B Classification Wizard**: Dynamic formulation classification routing products under Classical, P&P (B-1/B-2), Cosmetics, or Ayurveda-Aahar food rules.
- **🌿 ABS Compliance & Calculator**: Evaluates biological resource transactions, determining NBA vs. SBB jurisdiction, notification forms, and ex-factory benefit-sharing rates.
- **🌐 Dynamic Knowledge Graph**: Interactive D3/SVG visualization mapping relationships between statutes, regulatory bodies, botanical species, and licensing pathways.

### 💻 Modern Workspace & UX
- **3-Column Regulatory Workspace**: Categorized conversation history (Pinned, Today, Yesterday), live consultation canvas, and dynamic Research Context panel.
- **Multilingual Support**: 10 Indian languages (Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, English) via MeitY Bhashini ULCA and dictionary fallback.
- **Voice Input (STT) & Speech Playback (TTS)**: Web Speech API integration for hands-free queries and statutory audio readout.
- **Dossier Export & Save Reports**: Generates formal compliance audit dossiers in Markdown and structured JSON.
- **Citation Inspector**: Modal inspector to verify raw statutory text chunks, authorities, reliability rankings, and source URLs.

### 🔒 Enterprise Security & DPDP Compliance
- **Prompt Injection Firewall**: Pre-execution sanitization blocking jailbreaks and unauthorized system overrides.
- **DPDP-Aligned Audit Logging**: Tracks user queries, hashed IDs, IP addresses, session actions, and security flags in SQLite/PostgreSQL.
- **Statutory Legal Disclaimer**: Persistent regulatory notices ensuring research output is clearly delineated from formal legal representation.

---

## How It Works

```mermaid
flowchart TD
    A["User Query (Text / Speech)"] --> B["Security & Prompt Injection Firewall"]
    B -->|Flagged| C["Block & Security Alert"]
    B -->|Sanitized| D["Language Translation & Intent Router"]
    
    D --> E{"Active Jurisdiction"}
    E -->|"India Scope"| F1[("India Corpus (Patents Act, BDA, Rule 158-B)")]
    E -->|"International"| F2[("International Treaties (Nagoya, WIPO GRATK)")]
    E -->|"Compare"| F3[("Dual-Corpus Alignment")]
    
    F1 & F2 & F3 --> G["Statutory RAG & TKDL Prior-Art Cross-Reference"]
    G --> H["Multi-Agent Synthesis (Gemini / Grounded Fallback)"]
    H --> I["Citation Grounding & Mathematical Confidence Gate"]
    
    I -->|"< 40% Confidence"| J["Safe Abstention & Human Escalation"]
    I -->|"40% - 69% Confidence"| K["Caution Alert + Verified Citations"]
    I -->|">= 70% Confidence"| L["Grounded Legal Response + Source Links"]
    
    L --> M["Audit Trail Logging (DPDP) & Translation Output"]
```

---

## System Architecture

```mermaid
flowchart LR
    subgraph Frontend ["Frontend Layer (Next.js 14)"]
        UI["AYUSH Themed UI (Tailwind CSS)"]
        Wizards["Interactive Wizards"]
        GraphUI["D3.js Knowledge Graph"]
        Audio["Web Speech STT / TTS"]
    end

    subgraph Backend ["Backend API (FastAPI)"]
        AuthRouter["Auth & Session Router"]
        ChatRouter["Chat & RAG Router"]
        WizardRouter["Wizard Endpoints"]
        GraphRouter["Graph API"]
        AdminRouter["Admin & Audit Router"]
    end

    subgraph AgentCore ["Multi-Agent Pipeline (LangGraph)"]
        RouterAgent["Intent Router"]
        RetrieverAgent["Jurisdiction Retriever"]
        FormulationAgent["Rule 158-B Agent"]
        ABSAgent["ABS Compliance Agent"]
        CitationAgent["Citation & TKDL Verifier"]
        EscalationAgent["Confidence & Escalation Gate"]
    end

    subgraph DataLayer ["Knowledge & Data Layer"]
        ChromaDB[("Chroma Vector Store")]
        TKDL[("TKDL Prior-Art Index")]
        SQLDB[("PostgreSQL / SQLite")]
    end

    Frontend <-->|REST / JSON| Backend
    Backend <--> AgentCore
    AgentCore <--> DataLayer
```

---

## Tech Stack

| Layer | Technology | Version / Specification | Description |
| :--- | :--- | :--- | :--- |
| **Frontend** | Next.js, React | `14.2.3`, React `18` | App Router, Server & Client Components |
| **Styling & UI** | Tailwind CSS, Lucide | `3.4.1`, Lucide React | AYUSH Botanical theme, glassmorphism |
| **Visualizations** | D3.js / SVG | Embedded vector graphs | Dynamic interactive legal knowledge graph |
| **Backend API** | FastAPI, Uvicorn | `0.100+`, Python `3.10+` | Asynchronous REST API, CORS middleware |
| **Agent Framework** | LangGraph, Pydantic | `1.2+`, Pydantic `2.0+` | Multi-agent state schema and workflow |
| **RAG & Vectors** | Chroma DB / Local Index | Headings & Token Splitter | Jurisdiction-isolated statutory embeddings |
| **Database** | SQLAlchemy | SQLite / PostgreSQL 15 | Users, sessions, reports, DPDP audit logs |
| **AI Models** | Google Gemini API | `gemini-2.5-flash` | Citation-grounded synthesis with offline fallback |
| **Translation** | MeitY Bhashini ULCA | Bhashini v2 / Dictionary | 10 Indic languages with statutory preservation |

---

## Setup & Quick Start

### Prerequisites
- **Python**: `3.10+` (Python 3.12 recommended)
- **Node.js**: `18.0+`
- **Git**

---

### 1. Clone & Configure Environment

```bash
git clone https://github.com/yourusername/ip-sakti.git
cd ip-sakti
cp .env.example .env
```

> **Note:** If `GEMINI_API_KEY` is not provided in `.env`, the system automatically activates the **Offline Grounded Fallback Engine**, enabling full local functionality without external API dependencies.

---

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

pip install -r requirements.txt
python -m backend.scripts.seed_data
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```
*Backend runs at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).*

---

### 3. Frontend Setup

In a new terminal window:
```bash
cd frontend
npm install
npm run build
npm run start
```
*Frontend workspace runs at `http://localhost:3000`.*

---

### 4. One-Click Local Launcher (Windows)

You can launch both services and verify database seeding simultaneously:
```powershell
.\start_local.ps1
```

---

### 5. Run Automated Tests

Verify full agent integrity, prompt-injection defense, and jurisdiction isolation:
```bash
python -m pytest backend/tests/
```
*All 32 test suites execute covering agents, chatbots, auth isolation, confidence gates, and wizards.*

---

## API Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register new user account | No |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT bearer token | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes |
| `POST` | `/api/chat` | Main multi-agent RAG consultation query | Optional |
| `GET` | `/api/chat/sessions` | Fetch user conversation history (Pinned, Today, etc.) | Yes |
| `PATCH`| `/api/chat/sessions/{id}` | Pin/unpin or rename conversation session | Yes |
| `DELETE`| `/api/chat/sessions/{id}` | Delete conversation session | Yes |
| `POST` | `/api/chat/feedback` | Submit helpfulness feedback on AI response | Yes |
| `POST` | `/api/chat/export` | Export consultation as markdown/JSON dossier | Yes |
| `POST` | `/api/wizards/patentability` | Run Section 3(p) Patentability assessment | No |
| `POST` | `/api/wizards/classify` | Run Rule 158-B formulation classification | No |
| `POST` | `/api/wizards/abs-check` | Run Biological Diversity Act ABS assessment | No |
| `GET` | `/api/graph` | Retrieve Knowledge Graph nodes and relationships | No |
| `GET` | `/api/sources/statutes` | List all verified statutory sources and authorities | No |
| `GET` | `/api/audit/logs` | Fetch DPDP compliance audit log entries | Admin |
| `GET` | `/api/health` | System health check (DB, Vector store, LLM status) | No |

---

## Security & Trust

- **Prompt Injection Defense**: Multi-stage input scanner strips control characters, detects prompt leak attempts, and isolates malicious injection payloads before agent execution.
- **Dual-Layer Jurisdiction Isolation**: Vector queries strictly enforce metadata filters (`jurisdiction == 'India'` vs `'International'`), preventing accidental treaty conflation.
- **Verifiable Citations**: AI responses include verbatim excerpts, authority designations (CGPDTM, NBA, CDSCO, FSSAI), and official URLs (`indiacode.nic.in`, `tkdl.res.in`).
- **Mathematical Safety Gate**:
  $$\text{Confidence} = 0.4 \times \text{Retrieval} + 0.3 \times \text{Citations} + 0.2 \times \text{Authority} + 0.1 \times \text{Freshness}$$
  - **$\ge 70\%$**: Verified Grounded Response.
  - **$40\% - 69\%$**: Caution Alert with human verification advisory.
  - **$< 40\%$**: **Safe Abstention** — response blocked, official statutory portals suggested.
- **DPDP Audit Logging**: All queries and transactions generate immutable audit logs with timestamp, sanitized prompt, action type, and client IP hash.
- **Regulatory Legal Disclaimer**: Every consultation view displays explicit statutory disclaimers.

---

## Responsive Design & Visual Identity

The interface is engineered with a custom **AYUSH-inspired visual identity**:
- **Deep Forest Green (`#123B2A`)**: Primary brand elements, action buttons, active tabs.
- **Dark Forest (`#0B281C`)**: High-contrast framing and dark surfaces.
- **Muted Sage (`#DCE8DF` / `#EEF4EF`)**: Context panels, card surfaces, statutory badges.
- **Ayurvedic Gold (`#C6A15B` / `#D4AF37`)**: Refined accents, citation borders, verified tags.
- **Warm Cream (`#FAF8F5`)**: Ambient workspace canvas background.
- **Charcoal (`#141E18`)**: High-legibility typography for complex statutory legal texts.

### Breakpoint Support
- **Desktop (1440px+)**: Full 3-column regulatory intelligence layout.
- **Laptop (1024px)**: Collapsible sidebar and research context drawer.
- **Tablet (768px)**: Stacked consultation canvas with quick-access tool chips.
- **Smartphone (390px)**: Compact mobile navigation with bottom sheet wizard drawers.

---

## Real-World Use Cases

1. **Ayurvedic Patentability & Prior-Art Investigation**  
   *Query:* "Can an Ayurvedic startup patent a standardized extract of Triphala for metabolic disorders?"  
   *Output:* Flags Section 3(p) patent bar; cross-references TKDL prior art (*Charaka Samhita, Chikitsa Sthana*); identifies permissible patentable claim pathways (novel extraction processes under Section 3(d)).

2. **Rule 158-B Formulation Licensing Route**  
   *Query:* "We developed an Ashwagandha and Brahmi syrup with natural stevia. What license is required?"  
   *Output:* Classifies product as Patent & Proprietary (P&P) under Rule 158-B; details safety data and pilot clinical study requirements vs. Classical Ayurvedic exemptions.

3. **Biological Diversity Act (ABS) Clearance**  
   *Query:* "A German pharmaceutical entity wants to source Sarpagandha from Kerala for commercial development."  
   *Output:* Flags mandatory National Biodiversity Authority (NBA) approval under Section 3; calculates ex-factory benefit-sharing rates (0.1%–0.5%); generates Form I compliance checklist.

4. **India vs. International Treaty Comparison**  
   *Query:* "Compare India's ABS regulations with the Nagoya Protocol and WIPO GRATK Treaty."  
   *Output:* Side-by-side comparative table detailing disclosure of origin requirements, prior informed consent (PIC), and mutually agreed terms (MAT).

---

## Limitations & Roadmap

### Current Implementation (MVP)
- Verified statutory corpus covers core Indian Acts (Patents Act, BDA, Drugs & Cosmetics Act, FSSAI) and key international treaties.
- TKDL Sanskrit prior-art index contains representative botanical formulas and manuscripts.
- Bhashini integration includes active live ULCA adapter and local multilingual translation fallback.

### Production Roadmap
- [ ] Direct production integration with Indian Patent Office (IPO / InPASS) real-time API.
- [ ] Comprehensive indexing of all 4.5+ lakh formulations from the complete TKDL database.
- [ ] Automated e-filing export for NBA Form I / State Biodiversity Board Form I.
- [ ] State-specific Ayush Licensing Authority (SLA) workflow integrations.

---

## License & Credits

- **License**: Released under the [MIT License](LICENSE).
- **Credits**: Developed for the **Smart India Hackathon** — Ministry of AYUSH initiative by the AIIA Innovation Team.
