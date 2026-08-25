from fastapi import APIRouter
from backend.adapters.neo4j import neo4j_adapter

router = APIRouter(prefix="/api", tags=["Graph Visualizations"])

@router.get("/graph")
def get_graph_visualization():
    """
    Returns graph node relationships for traditional medicine compliance mappings.
    """
    return neo4j_adapter.get_graph()
