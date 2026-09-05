from typing import Optional
from fastapi import APIRouter, Query
from backend.adapters.neo4j import neo4j_adapter

router = APIRouter(prefix="/api", tags=["Graph Visualizations"])

@router.get("/graph")
def get_graph_visualization(
    jurisdiction: Optional[str] = Query(None, description="India, International, or All"),
    search: Optional[str] = Query(None, description="Search herb, patent, act, or rule")
):
    """
    Returns nodes and relationships for Ayurvedic herbs, patents, rules,
    acts, authorities, and international treaties.
    """
    return neo4j_adapter.get_graph(jurisdiction=jurisdiction, search_term=search)
