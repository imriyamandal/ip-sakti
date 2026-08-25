# Technical Architecture - IP-SAKTI Sahayak

IP-SAKTI Sahayak leverages a decentralized Multi-Agent system powered by **LangGraph**, a semantic grounding **RAG retrieval engine** indexed by ChromaDB, and an interactive **Neo4j Knowledge Graph** defining regulatory linkages.

---

## 1. System Topology
The following SVG topology details the request flow between the Next.js user client, the FastAPI routing server, the SQLite/Postgres audit databases, and the Chroma/Neo4j semantic indexes.

```xml
<svg viewBox="0 0 800 320" xmlns="http://www.w3.org/2000/svg" style="background:#faf6f0; border-radius:12px; border:1px solid #1e3f20/20;">
  <!-- Nodes -->
  <rect x="30" y="110" width="120" height="80" rx="8" fill="#1e3f20" />
  <text x="90" y="155" fill="#faf6f0" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">Next.js Client</text>
  
  <rect x="220" y="110" width="140" height="80" rx="8" fill="#0f172a" />
  <text x="290" y="145" fill="#faf6f0" font-family="sans-serif" font-size="12" font-weight="bold" text-anchor="middle">FastAPI Server</text>
  <text x="290" y="165" fill="#d4af37" font-family="sans-serif" font-size="10" text-anchor="middle">(JWT &amp; Audit Logs)</text>

  <rect x="440" y="30" width="140" height="70" rx="8" fill="#0d9488" />
  <text x="510" y="65" fill="#faf6f0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">Chroma Vector DB</text>
  <text x="510" y="80" fill="#faf6f0" font-family="sans-serif" font-size="9" text-anchor="middle">(ChromaDB Fallback)</text>

  <rect x="440" y="120" width="140" height="70" rx="8" fill="#312e81" />
  <text x="510" y="155" fill="#faf6f0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">Neo4j Graph</text>
  <text x="510" y="170" fill="#faf6f0" font-family="sans-serif" font-size="9" text-anchor="middle">(Legal Relationships)</text>

  <rect x="440" y="210" width="140" height="70" rx="8" fill="#701a75" />
  <text x="510" y="245" fill="#faf6f0" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">SQLite / Postgres</text>
  <text x="510" y="260" fill="#faf6f0" font-family="sans-serif" font-size="9" text-anchor="middle">(Chats &amp; Audit Logs)</text>

  <!-- Connectors -->
  <line x1="150" y1="150" x2="220" y2="150" stroke="#1e3f20" stroke-width="2" marker-end="url(#arrow)" />
  <path d="M 360 150 L 400 150 L 400 65 L 440 65" fill="none" stroke="#1e3f20" stroke-width="1.5" />
  <path d="M 360 150 L 440 150" fill="none" stroke="#1e3f20" stroke-width="1.5" />
  <path d="M 360 150 L 400 150 L 400 245 L 440 245" fill="none" stroke="#1e3f20" stroke-width="1.5" />
</svg>
```

---

## 2. Multi-Agent Network (LangGraph)
Routing logic within `backend/agents/workflow.py`:

```xml
<svg viewBox="0 0 800 240" xmlns="http://www.w3.org/2000/svg" style="background:#faf6f0; border-radius:12px;">
  <!-- Nodes -->
  <circle cx="70" cy="120" r="35" fill="#0f172a" />
  <text x="70" y="124" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Router</text>

  <circle cx="190" cy="60" r="35" fill="#1e3f20" />
  <text x="190" y="64" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Formulation</text>

  <circle cx="190" cy="180" r="35" fill="#1e3f20" />
  <text x="190" y="184" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Compliance</text>

  <circle cx="340" cy="120" r="35" fill="#0d9488" />
  <text x="340" y="124" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Retriever</text>

  <circle cx="480" cy="120" r="35" fill="#312e81" />
  <text x="480" y="124" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Citation</text>

  <circle cx="610" cy="120" r="35" fill="#b91c1c" />
  <text x="610" y="124" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Escalation</text>

  <circle cx="730" cy="120" r="35" fill="#7c2d12" />
  <text x="730" y="124" fill="#faf6f0" font-family="sans-serif" font-size="10" font-weight="bold" text-anchor="middle">Translation</text>

  <!-- Edges -->
  <line x1="105" y1="120" x2="155" y2="60" stroke="#0f172a" stroke-width="1.5" />
  <line x1="105" y1="120" x2="155" y2="180" stroke="#0f172a" stroke-width="1.5" />
  
  <line x1="225" y1="60" x2="305" y2="120" stroke="#1e3f20" stroke-width="1.5" />
  <line x1="225" y1="180" x2="305" y2="120" stroke="#1e3f20" stroke-width="1.5" />

  <line x1="375" y1="120" x2="445" y2="120" stroke="#0d9488" stroke-width="1.5" />
  <line x1="515" y1="120" x2="575" y2="120" stroke="#312e81" stroke-width="1.5" />
  <line x1="645" y1="120" x2="695" y2="120" stroke="#b91c1c" stroke-width="1.5" />
</svg>
```

---

## 3. RAG Search Pipeline
Process flow for indexing and retrieval:

```xml
<svg viewBox="0 0 800 160" xmlns="http://www.w3.org/2000/svg" style="background:#faf6f0; border-radius:12px;">
  <!-- Blocks -->
  <rect x="20" y="50" width="130" height="60" rx="6" fill="#1e3f20" />
  <text x="85" y="85" fill="#faf6f0" font-family="sans-serif" font-size="11" text-anchor="middle">Manifest Lookup</text>

  <rect x="170" y="50" width="130" height="60" rx="6" fill="#1e3f20" />
  <text x="235" y="85" fill="#faf6f0" font-family="sans-serif" font-size="11" text-anchor="middle">Header Chunker</text>

  <rect x="320" y="50" width="130" height="60" rx="6" fill="#0d9488" />
  <text x="385" y="85" fill="#faf6f0" font-family="sans-serif" font-size="11" text-anchor="middle">TF-IDF Vector Match</text>

  <rect x="470" y="50" width="130" height="60" rx="6" fill="#0d9488" />
  <text x="535" y="85" fill="#faf6f0" font-family="sans-serif" font-size="11" text-anchor="middle">Citation Filtering</text>

  <rect x="620" y="50" width="160" height="60" rx="6" fill="#0f172a" />
  <text x="700" y="85" fill="#faf6f0" font-family="sans-serif" font-size="11" text-anchor="middle">Grounded LLM Generation</text>

  <!-- Connectors -->
  <line x1="150" y1="80" x2="170" y2="80" stroke="#1e3f20" stroke-width="2" />
  <line x1="300" y1="80" x2="320" y2="80" stroke="#1e3f20" stroke-width="2" />
  <line x1="450" y1="80" x2="470" y2="80" stroke="#1e3f20" stroke-width="2" />
  <line x1="600" y1="80" x2="620" y2="80" stroke="#1e3f20" stroke-width="2" />
</svg>
```

---

## 4. Database Schema ERD
Entity relations stored in SQLite / PostgreSQL:

- **User**: Primary User credentials, roles, and explainability settings.
- **ChatSession**: Groups message lists and anchors active jurisdiction settings.
- **ChatMessage**: Holds final answers, confidence percentage scores, and JSON-serialized citations.
- **AuditLog**: Houses full compliance transaction records including prompt injection checks for DPDP compliance.
- **LegalReport**: Catalogs references to generated compliance audit reports.
