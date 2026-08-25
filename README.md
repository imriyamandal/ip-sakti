# IP-SAKTI Sahayak 🍃
### Multilingual, Citation-Grounded Legal & Regulatory Intelligence Platform for Ayurveda

**IP-SAKTI Sahayak** is a production-grade, citation-grounded compliance assistant designed to help researchers, startups, practitioners, and cultivators navigate the complex, overlapping legal frameworks of Ayurvedic intellectual property. 

The platform directly aligns with the **Ministry of AYUSH – All India Institute of Ayurveda Smart India Hackathon Problem Statement (ID: 26045)**.

---

## 1. Problem Statement & Need Analysis
Ayurvedic innovations rest on traditional knowledge (TK) and biological resources. Commercializing these therapeutics requires navigating distinct, complex regimes:
* **The Indian Patents Act (Section 3(p))**: Excludes traditional knowledge or combinations/duplications from patentability, requiring historical prior art searches.
* **The Biological Diversity Act, 2002**: Dictates ex-factory benefit sharing (0.1%-0.5%) and regulatory routing (National Biodiversity Authority for foreign entities, State Biodiversity Boards for domestic commercial entities).
* **The Drugs & Cosmetics Act, 1940 (Rule 158-B)**: Defines manufacturing licenses, separating Classical formulations (exempt from clinical trials) from Patent & Proprietary (P&P) drugs (requiring clinical proof).
* **The FSSAI Regulations**: Sets specific labeling rules for Ayurveda Aahar (food/supplements).
* **International Regimes**: Conflates Nagoya Protocol parameters, PCT treaties, and the WIPO GRATK Treaty 2024.

Failure to navigate these frameworks leads to high invalidation risks (biopiracy) or non-compliance penalties. **IP-SAKTI Sahayak** automates this mapping with a localized, citation-grounded RAG agent architecture.

---

## 2. Key Features
1. **Premium AYUSH-Themed Dashboard**: Three-column design managing inputs, interactive classification wizards, and live knowledge graphs.
2. **Dual-Layer Jurisdiction Isolation**: Strict database scoping preventing India Code rules and WIPO/Nagoya international treaties from conflating.
3. **Formulation Classification Wizard**: Interactive evaluation routing products under Classical, P&P, Cosmetics, or Ayurveda-Aahar food standards (CDSCO Rule 158-B).
4. **ABS Compliance Calculator**: Evaluates biological resource transactions, outputting State Board notification guides, NBA clearances, and ex-factory benefit-sharing rates.
5. **TKDL Sanskrit Prior-Art Index**: Maps botanical search keywords to ancient manuscript references (e.g. *Charaka Samhita*, *Sushruta Samhita*) to flag Section 3(p) patent bars.
6. **Multi-Agent Orchestration (LangGraph)**: Modular Python agents handling router mapping, retrieval grounding, confidence calculation, and escalation.
7. **Bhashini ULCA Translation Adapter**: Integrates with MeitY Bhashini API to support regional queries (Hindi, Tamil, etc.) while keeping statutory citations unaltered.
8. **Smart Escalation & Safe Abstention**: Confidence scoring formula ($0.4R + 0.3C + 0.2A + 0.1F$) that escalates doubtful claims to AYUSH cells and abstains below 40% to prevent hallucinations.
9. **DPDP Compliance Audit Log**: Sanitizes control characters, blocks prompt injections, and logs audit trails (IP addresses, transaction action types) to SQLite/PostgreSQL.

---

## 3. System Architecture & Tech Stack

### Data Flow & Topology
When a user submits a query, it travels through input sanitization, Bhashini translation (if non-English), and a multi-agent LangGraph workflow. The retriever queries a Chroma vector store restricted by the active jurisdiction. Citations are verified against the Sanskrit manuscripts index, and a safety gate evaluates confidence thresholds before displaying output.

```mermaid
flowchart TD
    %% Define Nodes
    A[Next.js Frontend Client] <-->|HTTP POST /api/chat| B[FastAPI Server]
    B -->|Check Security / Sanitize| C{DPDP Injection Firewall}
    C -->|Flagged| D[Secure Abort & Safety Alert]
    C -->|Sanitized| E[LangGraph Agent Pipeline]
    
    subgraph Agents [LangGraph Agent Pipeline]
        E1[Bhashini Translator] --> E2[Intent Router]
        E2 --> E3[Formulation Classifier]
        E2 --> E4[ABS Compliance Agent]
        E3 --> E5[RAG Retriever]
        E4 --> E5
        E5 --> E6[Gemini Generator / Grounded Fallback]
        E6 --> E7[Citation & TKDL Verifier]
        E7 --> E8[Escalation Gatekeeper]
    end
    
    E5 <-->|Filter by Jurisdiction| F[(Chroma Vector DB)]
    E7 <-->|Lookup Sanskrit Manuscripts| G[(TKDL Database)]
    E1 <-->|ULCA Translation Gateway| H[Bhashini Translation API]
    
    E8 -->|Confidence < 40%| I[Abstain & Block Response]
    E8 -->|40% <= Confidence < 70%| J[Flag Caution & Escalate to AYUSH IP Cell]
    E8 -->|Confidence >= 70%| K[Grounded Response + Audit Log]
    
    K -->|Log Audit Trail| L[(SQLite / Postgres DB)]
    K -->|Localize Response| E1
```

### Tech Stack Details
| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | Next.js 14, Tailwind CSS, Lucide Icons | Responsive client layout styled in AYUSH colors (Deep Forest Green, Gold, Cream). |
| **Visualizations**| D3.js SVG | Dynamic Relational Knowledge Graph representing treaties, acts, and herbs. |
| **Backend API** | FastAPI (Python 3.10+) | High-performance REST API routing requests and serving websocket/static report links. |
| **Agent Core** | LangGraph / State Schema Flow | Multi-agent state orchestration routing queries through translation, BDA rules, and evaluations. |
| **Database** | SQLAlchemy (SQLite / PostgreSQL) | Persistent storage for users, chat sessions, message histories, and DPDP logs. |
| **Vector Index** | Chroma DB / Headings Splitter | TF-IDF and regex semantic search engine isolating India Code from international treaties. |
| **AI Model** | Gemini 1.5 Flash API | Generates citations-grounded responses; falls back to raw legal chunks if API fails. |
| **Translation** | MeitY Bhashini API (ULCA V2) | Multilingual translation gateway preserving legal references. |

### Folder Structure
```
ip-sakti/
├── backend/                  # API and Multi-Agent processing services
│   ├── Dockerfile            # Container definition for FastAPI
│   ├── main.py               # Main API application router and setup
│   ├── requirements.txt      # Python dependencies list
│   ├── adapters/             # Client connectors to databases and APIs
│   │   ├── bhashini.py       # Bhashini ULCA API wrapper & fallback dict
│   │   ├── chroma.py         # Local TF-IDF search engine with isolation
│   │   ├── neo4j.py          # Neo4j driver with offline data fallbacks
│   │   └── tkdl.py           # Traditional Knowledge botanical index
│   ├── agents/               # LangGraph agent definitions
│   │   ├── citation.py       # Computes confidence and maps citations
│   │   ├── compliance.py     # Calculates ABS rates and board notifications
│   │   ├── escalation.py     # Abstention & experts cell thresholds
│   │   ├── formulation.py     # CDSCO Rule 158-B keywords checker
│   │   ├── retriever.py      # Vector retriever orchestration node
│   │   ├── router.py         # Keyword intent categorizer
│   │   ├── translation.py    # Multi-language pre/post conversion node
│   │   └── workflow.py       # LangGraph state machine orchestrator
│   ├── api/                  # REST API endpoints
│   │   ├── auth.py           # Registration & login (JWT)
│   │   ├── chat.py           # Query parsing, logging, and security checks
│   │   ├── graph.py          # Knowledge Graph endpoint
│   │   └── wizards.py        # Stepper wizards and PDF/Markdown exporter
│   ├── database/             # SQLAlchemy connection schemas
│   │   └── connection.py     # User, ChatSession, ChatMessage, and AuditLog tables
│   ├── demo/                 # Seed data and mock files for offline demo mode
│   │   ├── demo_mode.py      # Verifies GEMINI_API_KEY environment variables
│   │   ├── sample_graph.json # D3 Mock Relationships
│   │   └── sample_queries.json# High-fidelity responses for judging panel evaluation
│   ├── legal_corpus/         # Legal documentation source folder
│   │   ├── corpus_manifest.json# Manifest catalog of files
│   │   ├── india/            # Local Patents, BDA, Drugs/Cosmetics, FSSAI laws
│   │   └── international/    # WIPO, PCT, Nagoya, TRIPS treaties
│   ├── scripts/              # Local setup execution files
│   │   ├── generate_project_pdf.py# Blueprint document PDF compiler
│   │   └── seed_data.py      # Seed credentials for SIH Judge demo
│   ├── services/             # Report layout services
│   │   └── export_pdf.py     # Generates printable Markdown legal reports
│   └── tests/                # System test suite
│       ├── test_agents.py    # Unit tests
│       └── test_rag.py       # RAG retrieval isolation tests
├── frontend/                 # Client dashboard portal UI
│   ├── Dockerfile            # Container definition for Next.js app
│   ├── package.json          # Node dependencies list
│   ├── tailwind.config.ts    # Styled AYUSH color palette tokens
│   ├── tsconfig.json         # TypeScript compiler configurations
│   ├── public/               # Static icons and assets
│   └── src/                  # Source folders
│       ├── components/       
│       │   └── GraphVisualization.tsx # Graph visualization D3 container
│       └── app/              
│           ├── layout.tsx    # Next.js App Router root layout
│           ├── page.tsx      # Dashboard landing screen with login cards
│           └── dashboard/    
│               └── page.tsx  # Three-column main workspace panel
├── docs/                     # Compiled manuals and reports
│   ├── architecture.md       # Architectural outline diagrams
│   └── IP_SAKTI_Sahayak_Project_Documentation.pdf # Local documentation PDF
├── docker-compose.yml        # Production Docker configuration orchestrating services
└── .gitignore                # Untracked files configuration
```

---

## 4. How It Works (Step-by-Step User Flow)
1. **Demographic Selection**: User logs in as "Startup Founder", "Legal Researcher", or "Practitioner" which alters explanation detail.
2. **Consultation Initiation**: User initiates consultation by setting active jurisdiction (India vs. International) and typing/recording a query (e.g., in Hindi: *"क्या मैं त्रिफला का पेटेंट करा सकता हूँ?"*).
3. **Security Check**: API server blocks prompt injections, sanitizes query characters, and registers an Audit Log.
4. **LangGraph Pipeline**: 
   * Pre-translates query to English.
   * Routes intent to "patentability" and queries the India Code Chroma corpus.
   * Formulation Wizard processes questions mapping ingredient specifications to Rule 158-B.
   * Citation agent matches keywords to Sanskrit texts (TKDL AY/1503) confirming prior art status.
5. **Response Delivery**: Scores confidence (e.g., 95% due to high TF-IDF match, clear citations, and SanskritPrior Art match). Generates response, post-translates it back to Hindi, displays warning badges, and unlocks report exports.

---

## 5. API Reference
| Method | Endpoint | Description | Sample Request | Sample Response |
| :--- | :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Register new user | `{ "username": "dr_sharma", "password": "secure_password" }` | `{ "access_token": "...", "token_type": "bearer", ... }` |
| **POST** | `/api/auth/login` | Log in and get JWT token | URL-encoded Form: `username=sih_judge&password=ayush_sakti` | `{ "access_token": "jwt_string", "token_type": "bearer" }` |
| **POST** | `/api/chat` | Main query agent RAG pipeline | `{ "query": "Can I patent Triphala?", "jurisdiction": "India", "language": "en" }` | `{ "answer": "...", "citations": [...], "confidence": 95 }` |
| **POST** | `/api/classify` | Step formulation classification | `{ "source_type": "Other", "ingredients_toxic": false, "intended_use": "food" }` | `{ "category": "Ayurveda-Aahar (FSSAI)", "next_steps": [...] }` |
| **POST** | `/api/abs-check` | Check BDA ABS parameters | `{ "plant_name": "Ashwagandha", "state": "Kerala", "entity_type": "Indian", "usage": "Commercial" }` | `{ "abs_required": true, "abs_rate": "0.1% to 0.5%", ... }` |
| **POST** | `/api/export` | Export markdown legal audit reports| `{ "query": "...", "answer": "...", "citations": [], ... }` | `{ "report_id": "...", "filename": "legal_report_abc123.md" }` |
| **GET** | `/api/graph` | Fetch Knowledge Graph nodes | *None* | `{ "nodes": [...], "links": [...] }` |

---

## 6. Setup & Installation

### Prerequisites
* **Python**: 3.10 or higher installed.
* **Node.js**: 18 or higher installed.
* **Docker** (Optional): For container orchestrations.

### Local Installation Steps

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/yourusername/ip-sakti.git
   cd ip-sakti
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env` at the root folder and fill in details:
   ```bash
   cp .env.example .env
   ```

3. **Backend Service Setup**:
   ```bash
   cd backend
   pip install -r requirements.txt
   ```
   *Seed database credentials (`sih_judge` / `ayush_sakti`):*
   ```bash
   python -m backend.scripts.seed_data
   ```
   *Start Dev API server (runs at http://localhost:8000):*
   ```bash
   uvicorn backend.main:app --reload
   ```

4. **Frontend Service Setup**:
   Open a new terminal window:
   ```bash
   cd frontend
   npm install
   npm run build
   npm run start
   ```
   *Access dashboard client at http://localhost:3000.*

---

## 7. Running the Test Suite
Ensure backend agent integrity and jurisdiction isolation rules function correctly:
```bash
python -m pytest backend/tests/
```

---

## 8. Deployment Options

### Single-Command Docker Compose
Run the entire production bundle including database setups, Next.js dashboard, and FastAPI routers:
```bash
docker-compose up --build
```
* Access client portal at `http://localhost:3000`
* Access backend documentation page at `http://localhost:8000/docs`

### Production Cloud Hosting
1. **Frontend**: Deploy `frontend/` to **Vercel** or **Netlify**. Set environment backend URL parameter pointing to the API.
2. **Backend**: Host `backend/` on **Render** or **Railway**. Set `JWT_SECRET_KEY` and generative keys in Dashboard Environment settings.
3. **Database**: SQLite `ip_sakti.db` can be mounted in Docker volumes, or migrate to PostgreSQL by defining a `DATABASE_URL` env variable.

---

## 9. Security, Compliance, & Limitations
* **Disclaimer Banner**: A persistent banner sits below input text: *"This platform provides regulatory information. It does not constitute formal legal counsel."*
* **Security Checks**: Prompt injections and control characters are sanitized. Logs are stored with hashing and IP logs to conform with basic DPDP-style data guidelines.
* **Staged Roadmap MVP**: This project is currently in the **MVP stage** containing local text embeddings and mock connections. Transitioning to production requires purchasing official pay-source connectors for IP India API and MeitY Bhashini production servers.

---

## 10. License & Credits
* **License**: Licensed under the **MIT License**.
* **Credits**: Designed and engineered for the Smart India Hackathon Ministry of AYUSH initiative by the AIIA Innovation team.
