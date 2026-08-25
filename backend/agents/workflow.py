import os
import json
import time
import requests
from sqlalchemy.orm import Session
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import List, Optional
from langgraph.graph import StateGraph, START, END
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from backend.agents.router import router_agent
from backend.agents.formulation import formulation_agent
from backend.agents.retriever import retriever_agent
from backend.agents.citation import citation_agent
from backend.agents.compliance import compliance_agent
from backend.agents.translation import translation_agent
from backend.agents.escalation import escalation_agent
from backend.database.connection import ChatMessage

# Pydantic schema for structured output from Gemini
class CitationItem(BaseModel):
    title: str = Field(description="Title of the act, treaty, or source, e.g., 'Patents Act, 1970'")
    section: str = Field(description="Section, article, or rule number, e.g., 'Section 3(p)'")
    source: str = Field(description="Source authority, e.g., 'India Code' or 'WIPO'")
    url: str = Field(description="Official URL or reference link, e.g., 'https://www.indiacode.nic.in'")
    excerpt: str = Field(description="Direct verbatim quote or relevant excerpt from the source text")

class GeminiOutput(BaseModel):
    answer: str = Field(description="Detailed formal natural-language response, in English, explaining the legal/regulatory position grounded in the context.")
    short_answer: str = Field(description="A concise 1-2 sentence direct answer.")
    intent: str = Field(description="Detected user intent, e.g., 'patentability', 'biodiversity_abs', 'formulation_classification', 'brand_protection', 'general_inquiry'")
    jurisdiction: str = Field(description="Active jurisdiction: 'India' or 'International'")
    classification: str = Field(description="Regulatory classification if applicable, e.g., 'Classical Ayurvedic Medicine', 'Ayurveda-Aahar', etc.")
    explanation: List[str] = Field(description="Step-by-step reasoning/explainability points explaining how the conclusion was reached from the laws.")
    citations: List[CitationItem] = Field(description="List of verified citations from the retrieved context. Do not invent citations.")
    next_steps: List[str] = Field(description="Actionable regulatory next steps for the user.")
    requires_human_review: bool = Field(description="True if the query involves high-risk overlapping regulations or complex patentability issues requiring expert counsel.")
    disclaimer: str = Field(description="Standard legal disclaimer that this is informational and not formal legal advice.")

SYSTEM_INSTRUCTION = """You are IP-SAKTI Sahayak, a multilingual informational AI assistant specializing in:
- Ayurveda intellectual property (patents, trademarks, GI, copyright, designs, plant varieties, traditional knowledge, TKDL)
- Biodiversity, ABS (Access and Benefit Sharing), National Biodiversity Authority (NBA), and State Biodiversity Boards (SBB)
- Ayush drug regulation, CDSCO licensing, formulation classification (Classical vs Patent & Proprietary, cosmetics, phytopharmaceuticals)
- Food classification (FSSAI Ayurveda Aahar)
- International IP frameworks (TRIPS, Nagoya Protocol, CBD, WIPO GRATK Treaty, PCT, Madrid, Hague, Budapest Treaty)

You are NOT a lawyer and NOT a doctor. You provide informational and research guidance, not legal or medical advice.

Your answer must be strictly grounded in the supplied authoritative legal sources in the context.
Rules:
1. Use retrieved sources as the primary authority.
2. Do not invent statutes, sections, rules, treaties, or URLs.
3. Clearly distinguish Indian law from international law.
4. State uncertainty when sources are insufficient. Say: "I could not verify this point from the currently available authoritative corpus."
5. Do not provide definitive legal advice or medical treatment/dosage recommendations. If asked about herb usage/dosage, redirect to a qualified Ayurvedic practitioner.
6. Recommend professional review for high-risk matters.
7. Cite each material legal claim referencing the exact document title and section/article from the context.
8. If the user query is outside the scope of Ayurvedic IP/regulatory compliance (e.g., general queries like "What is the capital of France?"), identify it as out-of-scope and politely respond: "I am specialized in Ayurveda intellectual property, biodiversity and regulatory guidance. I can help with patents, trademarks, GI, TKDL, ABS, formulation classification and related regulatory questions."
9. If the user selects a language other than English (e.g., Hindi, Tamil), or asks in that language, respond in that language, but keep official act names, section numbers, and citations accurate (in English or clear transliteration).
"""

def generate_response_with_gemini(state: dict) -> dict:
    """
    Calls the Gemini API to formulate a structured legal answer based on RAG chunks.
    If Gemini fails, it provides a safe, grounded fallback.
    """
    query_en = state["query_english"]
    retrieved = state["retrieved_documents"]
    
    # Read Gemini Configurations
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
    PRIMARY_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-2.5-flash-lite")
    
    if not GEMINI_API_KEY:
        state["timeline"].append("RAG Fallback active: GEMINI_API_KEY is not configured")
        backup_ans = "AI generation is unavailable because GEMINI_API_KEY is not configured.\n\n"
        if retrieved:
            backup_ans += f"Here are the relevant retrieved legal chunks for your reference ({state['jurisdiction']}):\n\n"
            for doc in retrieved:
                backup_ans += f"Under **{doc['document']} ({doc['section']})**:\n{doc['content']}\n\n"
        else:
            backup_ans += "No statutory chunks matched the query."
        backup_ans += "\nPlease configure GEMINI_API_KEY in the backend .env file to enable full AI responses."
        state["answer"] = backup_ans
        return state

    # Format context chunks with metadata
    context_str = "No specific statutory context was retrieved from the database for this query."
    if retrieved:
        context_str = ""
        for idx, doc in enumerate(retrieved, 1):
            doc_metadata = {
                "title": doc["document"],
                "section": doc["section"],
                "jurisdiction": doc["jurisdiction"],
                "source": doc["source"],
                "source_url": "https://www.indiacode.nic.in" if doc["jurisdiction"] == "India" else "https://www.wipo.int",
                "document_type": "Act" if doc["jurisdiction"] == "India" else "Treaty",
                "version": doc["version"],
                "last_updated": doc["last_updated"],
                "authority": "Government of India" if doc["jurisdiction"] == "India" else "WIPO/International Authority"
            }
            context_str += f"--- Document Section {idx} ---\n"
            context_str += f"Metadata: {json.dumps(doc_metadata, indent=2)}\n"
            context_str += f"Content:\n{doc['content']}\n\n"

    # Get conversation history for memory context
    db = state.get("db")
    session_id = state.get("session_id")
    history_str = ""
    if db and session_id:
        try:
            # Query recent messages in this session
            # Note: the current user message was already added in chat.py, 
            # so the last message is the current query.
            messages = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.created_at.desc()).limit(11).all()
            messages = list(reversed(messages))
            if len(messages) > 1:
                history_str = "\n--- CONVERSATION HISTORY ---\n"
                for msg in messages[:-1]:
                    role_label = "Human" if msg.role == "user" else "Assistant"
                    history_str += f"{role_label}: {msg.content}\n"
                history_str += "----------------------------\n"
        except Exception as e:
            print(f"Error loading conversation history: {e}")

    # Construct the final prompt
    prompt = f"""ACTIVE JURISDICTION: {state['jurisdiction']}
FORMULATION CLASSIFICATION: {state['classification']} (Rule: {state['rule_applied']})

RETRIEVED STATUTORY CONTEXT:
{context_str}
{history_str}
USER QUERY:
"{query_en}"

Please formulate a structured legal answer based on the retrieved context above. You must remain grounded in these sources and avoid inventing citations.
"""

    def call_gemini_client(client, model):
        config = types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=GeminiOutput,
            temperature=float(os.getenv("GEMINI_TEMPERATURE", "0.2")),
            max_output_tokens=int(os.getenv("GEMINI_MAX_OUTPUT_TOKENS", "4096")),
            system_instruction=SYSTEM_INSTRUCTION
        )
        response = client.models.generate_content(
            model=model,
            contents=prompt,
            config=config
        )
        return response.text

    try:
        client = genai.Client(api_key=GEMINI_API_KEY)
        response_text = None
        last_error = None
        
        # Exponential backoff parameters
        max_retries = 3
        backoff_delay = 1.0 # start with 1 second
        
        primary_model_to_use = PRIMARY_MODEL
        fallback_model_to_use = FALLBACK_MODEL
        model_used = primary_model_to_use
        
        for attempt in range(max_retries):
            try:
                response_text = call_gemini_client(client, primary_model_to_use)
                model_used = primary_model_to_use
                break
            except Exception as e:
                last_error = e
                err_str = str(e).lower()
                
                # Check for model deprecation/404 NOT_FOUND and dynamically upgrade
                is_deprecation_error = "404" in err_str or "not_found" in err_str or "no longer available" in err_str
                if is_deprecation_error:
                    if primary_model_to_use == "gemini-2.5-flash":
                        primary_model_to_use = "gemini-3.5-flash"
                    if fallback_model_to_use == "gemini-2.5-flash-lite":
                        fallback_model_to_use = "gemini-3.5-flash-lite"
                    
                    # Retry immediately with upgraded model
                    try:
                        response_text = call_gemini_client(client, primary_model_to_use)
                        model_used = primary_model_to_use
                        break
                    except Exception as retry_err:
                        last_error = retry_err
                        err_str = str(retry_err).lower()
                
                is_rate_limit = "429" in err_str or "resource_exhausted" in err_str or "quota" in err_str
                if is_rate_limit and attempt < max_retries - 1:
                    time.sleep(backoff_delay)
                    backoff_delay *= 2
                else:
                    break
                    
        # Fallback to flash-lite if primary failed
        if response_text is None:
            try:
                response_text = call_gemini_client(client, fallback_model_to_use)
                model_used = fallback_model_to_use
            except Exception as fallback_err:
                raise Exception(f"Gemini API calls failed on both primary and fallback models. Primary error: {last_error}. Fallback error: {fallback_err}")
                
        # Parse response
        try:
            output_data = json.loads(response_text)
            state["answer"] = output_data.get("answer", "")
            if output_data.get("classification") and output_data.get("classification") != "Unclassified":
                state["classification"] = output_data.get("classification")
            if output_data.get("intent"):
                state["intent"] = output_data.get("intent")
                
            state["timeline"].append(f"Response generated successfully via {model_used}")
        except Exception as parse_err:
            state["timeline"].append(f"Error parsing Gemini structured response: {parse_err}. Using raw text.")
            state["answer"] = response_text
            
    except Exception as api_err:
        state["timeline"].append(f"Gemini API call failed: {api_err}. Compiling fallback from RAG chunks.")
        backup_ans = f"Guidance for your inquiry based on official {state['jurisdiction']} legal corpus:\n\n"
        if retrieved:
            for doc in retrieved:
                backup_ans += f"Under **{doc['document']} ({doc['section']})**:\n{doc['content']}\n\n"
        else:
            backup_ans += "No relevant legal corpus sections matched your query."
        backup_ans += "\nPlease consult an official AYUSH legal facilitator for detailed application review."
        state["answer"] = backup_ans

    return state

# LangGraph Node wrappers
def translation_in_node(state: dict) -> dict:
    state["timeline"].append("Translating input query if needed")
    return translation_agent.translate_input(state)

def router_node(state: dict) -> dict:
    state["timeline"].append("Analyzing query intent")
    return router_agent.route(state)

def jurisdiction_detector_node(state: dict) -> dict:
    state["timeline"].append(f"Jurisdiction isolated: {state['jurisdiction'].upper()}")
    return state

def formulation_classifier_node(state: dict) -> dict:
    state["timeline"].append("Running CDSCO formulation classification rules")
    return formulation_agent.classify(state)

def compliance_checker_node(state: dict) -> dict:
    state["timeline"].append("Evaluating ABS biological compliance rules")
    return compliance_agent.evaluate_abs(state)

def retriever_node(state: dict) -> dict:
    state["timeline"].append("Searching local vector corpus")
    return retriever_agent.retrieve(state)

def gemini_generator_node(state: dict) -> dict:
    state["timeline"].append("Generating natural language answer")
    return generate_response_with_gemini(state)

def citation_validator_node(state: dict) -> dict:
    state["timeline"].append("Verifying statutory citations and prior art references")
    return citation_agent.verify_and_score(state)

def escalation_checker_node(state: dict) -> dict:
    state["timeline"].append("Checking safety escalation criteria")
    return escalation_agent.evaluate(state)

def translation_out_node(state: dict) -> dict:
    state["timeline"].append("Translating output response if needed")
    return translation_agent.translate_output(state)

def route_after_jurisdiction(state: dict) -> str:
    intent = state.get("intent", "general_inquiry")
    if intent in ["patentability", "formulation_classification"]:
        return "formulation_classifier"
    elif intent == "biodiversity_abs":
        return "compliance_checker"
    else:
        return "retriever"

# Build LangGraph StateGraph
workflow = StateGraph(dict)

workflow.add_node("translation_in", translation_in_node)
workflow.add_node("router", router_node)
workflow.add_node("jurisdiction_detector", jurisdiction_detector_node)
workflow.add_node("formulation_classifier", formulation_classifier_node)
workflow.add_node("compliance_checker", compliance_checker_node)
workflow.add_node("retriever", retriever_node)
workflow.add_node("gemini_generator", gemini_generator_node)
workflow.add_node("citation_validator", citation_validator_node)
workflow.add_node("escalation_checker", escalation_checker_node)
workflow.add_node("translation_out", translation_out_node)

workflow.add_edge(START, "translation_in")
workflow.add_edge("translation_in", "router")
workflow.add_edge("router", "jurisdiction_detector")

workflow.add_conditional_edges(
    "jurisdiction_detector",
    route_after_jurisdiction,
    {
        "formulation_classifier": "formulation_classifier",
        "compliance_checker": "compliance_checker",
        "retriever": "retriever"
    }
)

workflow.add_edge("formulation_classifier", "retriever")
workflow.add_edge("compliance_checker", "retriever")
workflow.add_edge("retriever", "gemini_generator")
workflow.add_edge("gemini_generator", "citation_validator")
workflow.add_edge("citation_validator", "escalation_checker")
workflow.add_edge("escalation_checker", "translation_out")
workflow.add_edge("translation_out", END)

app_graph = workflow.compile()

def run_agent_pipeline(query: str, jurisdiction: str = "India", language: str = "en", session_id: str = None, db: Session = None) -> dict:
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
        "caution_message": None,
        "session_id": session_id,
        "db": db
    }

    # Execute workflow graph
    final_state = app_graph.invoke(state)
    
    # Remove db session before returning
    if "db" in final_state:
        del final_state["db"]

    return final_state
