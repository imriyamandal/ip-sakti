import os
import json
from neo4j import GraphDatabase
from backend.demo.demo_mode import get_demo_graph, is_demo_active

NEO4J_URI = os.getenv("NEO4J_URI", "")
NEO4J_USER = os.getenv("NEO4J_USER", "neo4j")
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "")

class Neo4jAdapter:
    def __init__(self):
        self.driver = None
        if NEO4J_URI and NEO4J_PASSWORD and not is_demo_active():
            try:
                self.driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
            except Exception as e:
                self.driver = None

    def close(self):
        if self.driver:
            self.driver.close()

    def get_graph(self):
        """
        Returns nodes and links representing legal associations.
        In demo mode or on driver failure, returns preloaded schema relationships.
        """
        if not self.driver:
            return get_demo_graph()

        query = """
        MATCH (n)
        OPTIONAL MATCH (n)-[r]->(m)
        RETURN n, r, m LIMIT 100
        """
        try:
            with self.driver.session() as session:
                result = session.run(query)
                nodes = {}
                links = []
                for record in result:
                    node_n = record["n"]
                    if node_n:
                        nid = node_n.element_id
                        nodes[nid] = {
                            "id": node_n.get("name", nid),
                            "label": list(node_n.labels)[0] if node_n.labels else "Entity",
                            "group": list(node_n.labels)[0].lower() if node_n.labels else "default"
                        }
                    
                    node_m = record["m"]
                    rel_r = record["r"]
                    if node_m and rel_r:
                        mid = node_m.element_id
                        nodes[mid] = {
                            "id": node_m.get("name", mid),
                            "label": list(node_m.labels)[0] if node_m.labels else "Entity",
                            "group": list(node_m.labels)[0].lower() if node_m.labels else "default"
                        }
                        links.append({
                            "source": node_n.get("name", nid),
                            "target": node_m.get("name", mid),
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
