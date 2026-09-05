# Data Governance & Source Verification Policy

## 1. Statutory Source Hierarchy & Reliability Ranking

IP-SAKTI SAHAYAK enforces a strict hierarchical ranking of statutory credibility:

1. **Rank 1 — Primary Statutory Acts:** Official legislation enacted by Parliament (e.g. *Patents Act, 1970*, *Biological Diversity Act, 2002*). Reliability Weight: **1.0**.
2. **Rank 2 — Statutory Rules & Regulations:** Gazetted government rules (e.g. *Drugs and Cosmetics Rules, 1945 — Rule 158-B*, *FSSAI Ayurveda Aahar Regulations, 2022*). Reliability Weight: **0.95**.
3. **Rank 3 — Multilateral Treaties:** Ratified international treaties (e.g. *Nagoya Protocol*, *WIPO GRATK Treaty 2024*, *TRIPS*). Reliability Weight: **0.90**.
4. **Rank 4 — Authoritative Classical Samhitas:** First Schedule canonical Ayurvedic texts (*Charaka Samhita*, *Sushruta Samhita*, *Ashtanga Hridayam*). Reliability Weight: **0.90**.
5. **Rank 5 — Regulatory Guidelines & Circulars:** Departmental guidelines (*NBA ABS Guidelines 2014*). Reliability Weight: **0.85**.

## 2. Ingestion Verification & Corpus Manifest

All indexed statutory documents are registered in `backend/legal_corpus/corpus_manifest.json` with metadata including:
- Document Title & Jurisdiction
- Enactment / Notification Date
- Official Verifiable Source URL (`indiacode.nic.in`, `nbaindia.org`, `ayush.gov.in`, `wipo.int`)
- Verification Status (`VERIFIED`, `REVIEW_REQUIRED`, `ARCHIVED`)
- Verification Hash & Timestamp

## 3. Dynamic Reindexing Pipeline

Admins can trigger on-demand reindexing via the `/api/sources/reindex` endpoint or the CLI (`python -m backend.ingestion.ingest`), which validates document integrity, generates semantic chunks, updates vector embeddings, and synchronizes the relational database.
