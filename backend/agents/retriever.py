from backend.adapters.chroma import chroma_adapter

class RetrieverAgent:
    def __init__(self):
        pass

    def retrieve(self, state: dict) -> dict:
        """
        Queries the corpus retriever (Chroma DB) based on the user query.
        Updates state with relevant matches.
        """
        query = state.get("query", "")
        jurisdiction = state.get("jurisdiction", "India")
        
        # Call vector retriever
        search_results = chroma_adapter.search(query, jurisdiction=jurisdiction, limit=3)
        
        state["retrieved_documents"] = search_results
        state["timeline"].append(f"Retrieved {len(search_results)} relevant document sections")
        return state

retriever_agent = RetrieverAgent()
