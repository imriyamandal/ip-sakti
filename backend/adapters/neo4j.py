import os
import json
from typing import Dict, List, Any, Optional
from neo4j import GraphDatabase
from backend.demo.demo_mode import get_demo_graph, is_demo_active

NEO4J_URI = os.getenv("NEO4J_URI", "")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "")

class Neo4jAdapter:
    """
    Knowledge Graph adapter for Ayurvedic Herbs, Patents, Acts, Rules,
    Authorities, and International Treaties.
    Connects to Neo4j database or serves rich local graph dataset in offline/demo mode.
    """

    def __init__(self):
        self.driver = None
        if NEO4J_URI and NEO4J_PASSWORD and not is_demo_active():
            try:
                self.driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
            except Exception:
                self.driver = None

    def close(self):
        if self.driver:
            self.driver.close()

    def get_graph(self, jurisdiction: Optional[str] = None, search_term: Optional[str] = None) -> Dict[str, Any]:
        """
        Retrieves graph nodes and relationships.
        Supports filtering by jurisdiction and node search terms.
        """
        if not self.driver:
            graph_data = get_demo_graph()
            nodes = graph_data.get("nodes", [])
            links = graph_data.get("links", [])

            # Apply Jurisdiction filter if specified
            if jurisdiction and jurisdiction.lower() not in ["all", "compare"]:
                allowed_nodes = set()
                filtered_nodes = []
                for n in nodes:
                    n_jur = n.get("jurisdiction", "India")
                    if n_jur.lower() == jurisdiction.lower() or n_jur.lower() == "both":
                        filtered_nodes.append(n)
                        allowed_nodes.add(n["id"])

                filtered_links = [
                    l for l in links 
                    if l["source"] in allowed_nodes and l["target"] in allowed_nodes
                ]
                return {"nodes": filtered_nodes, "links": filtered_links}

            # Apply Search term if specified
            if search_term:
                st = search_term.lower()
                matched_node_ids = {n["id"] for n in nodes if st in n["id"].lower() or st in n["label"].lower()}
                # Include 1-hop connected neighbors
                connected_ids = set(matched_node_ids)
                for l in links:
                    if l["source"] in matched_node_ids:
                        connected_ids.add(l["target"])
                    if l["target"] in matched_node_ids:
                        connected_ids.add(l["source"])
                
                filtered_nodes = [n for n in nodes if n["id"] in connected_ids]
                filtered_links = [l for l in links if l["source"] in connected_ids and l["target"] in connected_ids]
                return {"nodes": filtered_nodes, "links": filtered_links}

            return graph_data

        # Live Neo4j Query
        query = """
        MATCH (n)
        OPTIONAL MATCH (n)-[r]->(m)
        RETURN n, r, m LIMIT 150
        """
        try:
            with self.driver.session() as session:
                result = session.run(query)
                nodes = {}
                links = []
                for record in result:
                    node_n = record["n"]
                    if node_n:
                        nid = node_n.get("name", node_n.element_id)
                        nodes[nid] = {
                            "id": nid,
                            "label": list(node_n.labels)[0] if node_n.labels else "Entity",
                            "group": list(node_n.labels)[0].lower() if node_n.labels else "default",
                            "jurisdiction": node_n.get("jurisdiction", "India")
                        }
                    
                    node_m = record["m"]
                    rel_r = record["r"]
                    if node_m and rel_r:
                        mid = node_m.get("name", node_m.element_id)
                        nodes[mid] = {
                            "id": mid,
                            "label": list(node_m.labels)[0] if node_m.labels else "Entity",
                            "group": list(node_m.labels)[0].lower() if node_m.labels else "default",
                            "jurisdiction": node_m.get("jurisdiction", "India")
                        }
                        links.append({
                            "source": nid,
                            "target": mid,
                            "type": rel_r.type
                        })
                
                return {
                    "nodes": list(nodes.values()),
                    "links": links
                }
        except Exception:
            return get_demo_graph()

# Singleton adapter instance
neo4j_adapter = Neo4jAdapter()
