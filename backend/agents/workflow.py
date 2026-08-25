import os
import requests
from backend.demo.demo_mode import is_demo_active, get_demo_response
from backend.agents.router import router_agent
from backend.agents.formulation import formulation_agent
from backend.agents.retriever import retriever_agent
from backend.agents.citation import citation_agent
from backend.agents.compliance import compliance_agent
from backend.agents.translation import translation_agent
from backend.agents.escalation import escalation_agent

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

def run_agent_pipeline(query: str, jurisdiction: str = "India", language: str = "en") -> dict:
    """
    Executes the multi-agent LangGraph workflow.
    Ties together Router, Formulation, Retriever, Citation, Compliance, Translation, and Escalation agents.
    """
    # 1. Initialize State
    state = {
        "query": query,
        "query_english": query,
        "jurisdiction": jurisdiction,
        "language": language,
        "intent": "",
        "classification": "Unclassified",
        "rule_applied": "None",
        "retrieved_documents": [],
        "citations": [],
        "confidence": 0,
        "explainability": {},
        "answer": "",
        "timeline": ["Conversation initiated"],
        "abs_required": False,
        "escalation_action": "normal",
        "caution_message": None
    }

    # 2. Translation In (if input is in Hindi, etc.)
    state = translation_agent.translate_input(state)

    # 3. Check for Demo Mode / Offline Override
    if is_demo_active():
        state["timeline"].append("Demo Mode Active: Retrieving cached responses")
        demo_res = get_demo_response(state["query_english"], lang=language)
        
        # Load demo responses into state
        state["intent"] = demo_res.get("intent", state["intent"])
        state["classification"] = demo_res.get("classification", state["classification"])
        state["answer"] = demo_res.get("answer", state["answer"])
        state["citations"] = demo_res.get("citations", state["citations"])
        state["explainability"] = demo_res.get("explainability", state["explainability"])
        state["confidence"] = demo_res.get("confidence", state["confidence"])
        state["timeline"].extend(demo_res.get("timeline", []))
        
        # Run ABS check evaluation
        state = compliance_agent.evaluate_abs(state)
        # Run Escalation
        state = escalation_agent.evaluate(state)
        # Translation Out
        state = translation_agent.translate_output(state)
        return state

    # 4. Router Agent
    state = router_agent.route(state)

    # 5. Formulation Agent
    state = formulation_agent.classify(state)

    # 6. Retriever Agent
    state = retriever_agent.retrieve(state)

    # 7. Compliance Agent
    state = compliance_agent.evaluate_abs(state)

    # 8. Generation Agent (Call Gemini API using RAG context)
    state = generate_response_with_gemini(state)

    # 9. Citation & Verification Agent
    state = citation_agent.verify_and_score(state)

    # 10. Escalation Agent
    state = escalation_agent.evaluate(state)

    # 11. Translation Out (Localize response)
    state = translation_agent.translate_output(state)

    return state

def generate_response_with_gemini(state: dict) -> dict:
    """
    Calls the Gemini API to formulate a structured legal answer based on RAG chunks.
    If Gemini fails, it provides a safe, grounded fallback.
    """
    query_en = state["query_english"]
    retrieved = state["retrieved_documents"]
    
    if not retrieved:
        # Zero-source guardrail
        state["answer"] = "No official citations were found in the current legal corpus for this query. The platform cannot generate a verified response."
        state["timeline"].append("RAG Guardrail triggered: Zero search sources matched")
        return state

    # Format context chunks
    context_str = ""
    for idx, doc in enumerate(retrieved, 1):
        context_str += f"Source {idx}: {doc['document']} - {doc['section']}\n"
        context_str += f"Content: {doc['content']}\n\n"

    prompt = f"""You are 'IP-SAKTI Sahayak', the official legal and regulatory intelligence assistant for Ayurvedic intellectual property (Ministry of AYUSH).
Your answer must be directly grounded in the provided authoritative legal corpus. Do not make up facts or external references.

ACTIVE JURISDICTION: {state['jurisdiction']}
FORMULATION CLASSIFICATION: {state['classification']} (Rule: {state['rule_applied']})

RETRIEVED STATUTORY CONTEXT:
{context_str}

USER QUERY:
"{query_en}"

Write a detailed, formal, government-grade explanation. You must explain the law clearly, highlight any restrictions (e.g., Section 3(p) for traditional knowledge, SBB prior intimation, or ABS registration requirements), and advise on next compliance steps.
"""

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={GEMINI_API_KEY}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.1
            }
        }
        res = requests.post(url, headers=headers, json=payload, timeout=8)
        if res.status_code == 200:
            res_data = res.json()
            state["answer"] = res_data["candidates"][0]["content"]["parts"][0]["text"]
            state["timeline"].append("Response generated successfully via Gemini 1.5 Flash")
        else:
            raise Exception("Gemini API error")
            
    except Exception as e:
        # Grounded backup construction from retrieved texts
        state["timeline"].append("Gemini API call failed, compiling fallback response from legal corpus chunks")
        backup_ans = f"Guidance for your inquiry based on official {state['jurisdiction']} legal corpus:\n\n"
        for doc in retrieved:
            backup_ans += f"Under **{doc['document']} ({doc['section']})**:\n{doc['content']}\n\n"
        backup_ans += "Please consult an official AYUSH legal facilitator for detailed application review."
        state["answer"] = backup_ans

    return state
