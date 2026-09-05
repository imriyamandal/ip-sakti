import re
from typing import Dict, Any, List
from backend.adapters.chroma import chroma_adapter
from backend.ingestion.embedder import LegalEmbedder
from backend.database.connection import ChatMessage

class RetrieverAgent:
    def __init__(self):
        self.embedder = LegalEmbedder()

    def _resolve_follow_up_context(self, current_query: str, state: Dict[str, Any]) -> str:
        """
        Resolves pronouns and follow-up referents ('it', 'the ingredients', 'that cream')
        by extracting the subject of the immediately preceding user question.
        """
        db = state.get("db")
        session_id = state.get("session_id")
        if not db or not session_id:
            return current_query

        follow_up_triggers = ["it", "this", "that", "the ingredients", "its formulation", "my formulation", "change", "modify", "what if", "what about", "how about"]
        q_lower = current_query.lower()
        is_follow_up = any(re.search(rf"\b{re.escape(t)}\b", q_lower) for t in follow_up_triggers) or len(current_query.split()) <= 6

        if is_follow_up:
            try:
                prev_msgs = db.query(ChatMessage).filter(
                    ChatMessage.session_id == session_id,
                    ChatMessage.role == "user"
                ).order_by(ChatMessage.created_at.desc()).limit(3).all()
                
                context_additions = []
                for m in prev_msgs:
                    m_content = m.content
                    # Extract key nouns/terms from previous user messages
                    if m_content and m_content.strip() != current_query.strip():
                        context_additions.append(m_content)
                        break
                
                if context_additions:
                    expanded_query = f"{current_query} (Context: {' '.join(context_additions)})"
                    return expanded_query
            except Exception:
                pass

        return current_query

    def retrieve(self, state: Dict[str, Any]) -> Dict[str, Any]:
        """
        Executes hybrid retrieval over the statutory corpus with jurisdiction isolation.
        Skips retrieval when intent is greeting or casual banter.
        Dynamically adjusts top_k based on query complexity.
        """
        if state.get("skip_retrieval", False) or state.get("intent") == "greeting":
            state["retrieved_documents"] = []
            state["timeline"].append("Retriever: Retrieval skipped for conversational interaction")
            return state

        raw_query = state.get("query_english", state.get("query", ""))
        jurisdiction = state.get("jurisdiction", "India")
        
        # 1. Conversational Query Resolution for follow-up questions
        search_query = self._resolve_follow_up_context(raw_query, state)

        # 2. Dynamic Retrieval Limit Determination
        q_lower = raw_query.lower()
        is_compare = jurisdiction.lower() in ["compare", "cross-jurisdiction", "both"] or "compare" in q_lower or "international and india" in q_lower
        is_simple_query = any(w in q_lower for w in ["what is section", "can i patent", "is it renewable", "in one sentence", "who is", "short answer"])
        
        if is_compare:
            limit = 4
        elif is_simple_query:
            limit = 2
        else:
            limit = 3

        # 3. Generate query embedding for hybrid search
        query_vec = self.embedder.embed_text(search_query)

        # 4. Execute isolated search
        search_results = chroma_adapter.search(
            query=search_query,
            jurisdiction=jurisdiction,
            limit=limit,
            query_embedding=query_vec
        )

        # 5. Apply Relevance Threshold Filtering
        filtered_results = [doc for doc in search_results if doc.get("similarity", 0.0) >= 0.10]
        
        state["retrieved_documents"] = filtered_results if filtered_results else search_results[:1]
        state["timeline"].append(f"Retriever: Retrieved {len(state['retrieved_documents'])} high-relevance statutory chunks for '{jurisdiction}'")
        return state

retriever_agent = RetrieverAgent()
