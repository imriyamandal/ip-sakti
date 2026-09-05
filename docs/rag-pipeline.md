# RAG Pipeline & Confidence Scoring Specification

## 1. Statutory Chunking Strategy

Statutory legal documents cannot be chunked arbitrarily by token count without destroying legislative coherence. The IP-SAKTI ingestion pipeline implements a **Semantic Statutory Chunker**:

1. **Boundary Recognition:** Splits by `Section \d+`, `Rule \d+`, or `Article \d+`.
2. **Metadata Retention:** Every chunk preserves:
   - `document_id`: Unique statutory identifier (e.g. `patents_act_1970`).
   - `section`: Statutory section/rule (e.g. `Section 3(p)`).
   - `jurisdiction`: `India` or `International`.
   - `authority`: Responsible regulatory body (`CGPDTM`, `NBA`, `CDSCO`, `WIPO`).
   - `reliability_rank`: Source credibility level (`Official Government Statutory Source`).
   - `source_url`: Official government repository link.

## 2. Hybrid Retrieval Architecture

The retriever combines **Dense Cosine Vector Similarity** with **Sparse BM25 Keyword Search**:

$$\text{Final Retrieval Score} = 0.70 \times \text{Dense Similarity} + 0.30 \times \text{BM25 Score}$$

- **Dense Embeddings:** Fast local embeddings (384-dimensional feature vector).
- **Sparse Matching:** Exact match boosting for statutory terms like `Section 3(p)`, `Form I`, `Rule 158-B`, `Ayurveda Aahar`.

## 3. 6-Factor Confidence Engine Formulation

To ensure zero legal hallucination, every answer generated is scored across 6 independent evidence factors:

$$\text{Confidence Score} = \sum (w_i \times F_i) \times 100$$

| Factor ($F_i$) | Weight ($w_i$) | Description & Metric |
| :--- | :---: | :--- |
| **Retrieval Score** | $0.30$ | Average cosine and BM25 relevance score of retrieved chunks. |
| **Source Authority** | $0.20$ | Reliability tier of the statutory source ($1.0$ for Official Acts, $0.85$ for Rules). |
| **Citation Coverage** | $0.20$ | Proportion of user query concepts addressed by retrieved statutory chunks. |
| **Jurisdiction Match** | $0.15$ | $1.0$ if active query matches chunk jurisdiction ($0.0$ on cross-contamination). |
| **Corpus Freshness** | $0.10$ | Recency of statutory amendments (e.g., Biological Diversity 2023 Amendment). |
| **Answer Consistency** | $0.05$ | Internal logical agreement between regulatory classification and rule applied. |

## 4. Safe Abstention & Caution Thresholds

- **Score $\ge 70\%$ (GROUNDED):** Full authoritative regulatory guidance with direct statutory citations.
- **Score $40\% - 69\%$ (CAUTION):** Answer displayed with prominent warning banner indicating partial evidence coverage.
- **Score $< 40\%$ (SAFE ABSTAIN):** System refuses to provide legal claims and outputs:
  > *"Insufficient verified evidence was found to provide a reliable answer."*
  Accompanied by suggested official sources and recommended next actions.
