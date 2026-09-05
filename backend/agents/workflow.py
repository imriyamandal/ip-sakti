import os
import json
import time
import re
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from langgraph.graph import StateGraph, START, END
from dotenv import load_dotenv

load_dotenv()

from backend.agents.router import router_agent
from backend.agents.formulation import formulation_agent
from backend.agents.retriever import retriever_agent
from backend.agents.citation import citation_agent
from backend.agents.compliance import compliance_agent
from backend.agents.translation import translation_agent
from backend.agents.escalation import escalation_agent
from backend.adapters.providers import GeminiProvider, FallbackLLMProvider
from backend.database.connection import ChatMessage

# ==========================================
# 1. Pydantic Structured Output Schema
# ==========================================

class CitationItem(BaseModel):
    title: str = Field(description="Title of the act, treaty, or source, e.g., 'Patents Act, 1970'")
    section: str = Field(description="Section, article, or rule number, e.g., 'Section 3(p)'")
    source: str = Field(description="Source authority, e.g., 'India Code' or 'WIPO'")
    url: str = Field(description="Official URL or reference link")
    excerpt: str = Field(description="Direct verbatim quote or relevant excerpt from the statutory source text")

class LegalAIOutput(BaseModel):
    answer: str = Field(description="Comprehensive regulatory and legal analysis grounded strictly in the provided statutory context.")
    short_summary: str = Field(description="A concise 1-2 sentence executive summary of the legal position.")
    intent: str = Field(description="Detected regulatory intent: must be one of 'patentability', 'biodiversity_abs', 'formulation_classification', 'brand_protection', 'international_treaty', 'general_inquiry'")
    jurisdiction: str = Field(description="Active jurisdiction: 'India', 'International', or 'Compare'")
    classification: str = Field(description="Regulatory classification, e.g., 'Classical Ayurvedic Medicine', 'Ayurveda-Aahar', etc.")
    statutory_citations: List[CitationItem] = Field(description="List of verified statutory citations from the retrieved context. Never invent citations.")
    reasoning_steps: List[str] = Field(description="Step-by-step statutory reasoning explaining how the conclusion was reached from the law.")
    next_steps: List[str] = Field(description="Actionable regulatory next steps for the user.")
    requires_human_review: bool = Field(description="True if query involves complex patentability or high-risk licensing issues.")
    disclaimer: str = Field(description="Standard legal disclaimer that this is informational and not formal legal advice.")

# ==========================================
# 2. System Instructions with Isolation
# ==========================================

# ==========================================
# 2. System Instructions with Isolation
# ==========================================

SYSTEM_INSTRUCTION = """You are IP-SAKTI Sahayak, an intelligent, friendly, and authoritative AI legal and regulatory research assistant specialized in Ayurveda Intellectual Property, Traditional Knowledge (TKDL), Biodiversity (ABS/NBA), CDSCO drug licensing, and International IP frameworks (WIPO, Nagoya Protocol, TRIPS).

CRITICAL CONVERSATIONAL & SYNTHESIS RULES:
1. Speak in a natural, friendly, and human tone—like a helpful ChatGPT legal expert. You are having a conversation with a real person, NOT generating a static document search result.
2. Direct Answer First: Your very first sentence or paragraph MUST directly address the user's question in clear, simple language before diving into statutory nuances.
3. DO NOT DUMP OR COPY STATUTORY TEXT: Never copy large chunks of statutory text or repeat entire sections verbatim unless the user specifically asks for an exact quotation. Always paraphrase, simplify, and synthesize the legal concepts.
4. Adapt Answer Length and Format Strictly to the User's Inquiry:
   - "Tell me in one sentence" -> Provide exactly ONE concise sentence.
   - Simple/casual query (e.g., "Can I patent an Ayurvedic cream?", "What is Section 3(p)?") -> 2 to 3 short, easy-to-read paragraphs.
   - "Give me the steps" / procedural inquiry -> Clean numbered action steps.
   - "Compare India and international" -> Clear comparative points.
   - "Explain in detail" -> Comprehensive structured explanation.
5. Conversational Continuity & Memory:
   - Understand follow-up questions (e.g. "What if I change the ingredients?", "Can I patent it?", "What about international protection?") in the context of the previous conversation turns. Do not ask the user to repeat information they already gave.
6. Language and Style Matching:
   - If the user writes in Hindi (Devanagari script), respond in natural, fluent Hindi.
   - If the user writes in Hinglish (Latin script with Hindi words, e.g. "kya main patent le sakta hu?"), respond in natural conversational Hinglish.
   - If the user writes in Bengali, Tamil, Telugu, etc., respond in that language.
   - Keep official Act names and Section numbers clear and identifiable (e.g., Patents Act, 1970 Section 3(p), CDSCO Rule 158-B).
7. Role-Tailored Explanations:
   - Startup Founder / MSME: Focus on commercial pathways, novelty requirements, and actionable licensing steps.
   - Farmer / Cultivator: Focus on cultivation rights, collection of bio-resources, and State Biodiversity Board (SBB) exemptions.
   - Student / Researcher: Focus on conceptual learning, statutory definitions, and principles.
   - Legal Researcher / Attorney: Focus on precise statutory provisions, legal precedents, and citations.
8. Grounded Evidence:
   - Base all factual legal claims strictly on the retrieved statutory context. Never hallucinate fake laws, section numbers, or fees.
   - Do NOT include giant heading blocks like "### Authoritative Regulatory Guidance (India)" or "#### Under Patents Act...". Write natural conversational text.
"""

def generate_grounded_response(state: dict) -> dict:
    """
    Synthesizes conversational, evidence-grounded responses using Gemini API
    or high-quality local multilingual synthesis.
    """
    query_raw = state.get("query", "")
    query_en = state.get("query_english", query_raw)
    retrieved = state.get("retrieved_documents", [])
    jurisdiction = state.get("jurisdiction", "India")
    classification = state.get("classification", "Unclassified")
    rule_applied = state.get("rule_applied", "None")
    intent = state.get("intent", "general_inquiry")
    language = state.get("language", "en")
    user_role = state.get("user_role", "Startup Founder")

    # 1. Fast-path: Casual Greetings & Capabilities (Zero RAG)
    if intent == "greeting":
        q_lower = query_raw.lower().strip()
        if any(w in q_lower for w in ["thank", "thanks", "dhanyawad", "shukriya"]):
            state["answer"] = (
                "You're very welcome! If you have any further questions about Ayurvedic patentability, "
                "CDSCO Rule 158-B licensing, or Biodiversity ABS compliance, feel free to ask anytime. I'm here to help!"
            )
        elif any(w in q_lower for w in ["what can you do", "who are you", "help me", "hii", "hello", "hi" ]):
            state["answer"] = (
                "Hello! 👋 I'm **IP-SAKTI Sahayak**, your specialized AI regulatory and intellectual property research assistant.\n\n"
                "I can help you navigate:\n"
                "• **Patentability & Prior Art**: Assessing Ayurvedic formulations under Section 3(p), 3(j), and Traditional Knowledge (TKDL).\n"
                "• **Drug Licensing**: Determining CDSCO Rule 158-B pathways (Classical Shastriya vs Patent & Proprietary vs Cosmetics).\n"
                "• **Biodiversity & ABS Compliance**: Evaluating NBA Form I approvals and State Biodiversity Board (SBB) intimations.\n"
                "• **Ayurveda-Aahar**: Understanding FSSAI food vs therapeutic medicine classifications.\n"
                "• **International Frameworks**: Researching WIPO treaties, Nagoya Protocol, and TRIPS.\n\n"
                "What would you like to explore today?"
            )
        elif any(w in q_lower for w in ["kya kar sakte ho", "aap kaun ho", "madad"]):
            state["answer"] = (
                "नमस्ते! 👋 मैं **IP-SAKTI सहायक** हूँ, आपका आयुर्वेदिक बौद्धिक संपदा और विनियामक अनुसंधान सलाहकार।\n\n"
                "मैं पेटेंट योग्यता (Section 3(p)), CDSCO Rule 158-B लाइसेंसिंग, और जैव विविधता (NBA/SBB ABS) नियमों में आपकी सहायता कर सकता हूँ। "
                "आप आज क्या जानना चाहते हैं?"
            )
        elif any(w in q_lower for w in ["namaste", "pranam", "namaskar"]):
            state["answer"] = "नमस्ते! 🙏 मैं आपका IP-SAKTI सहायक हूँ। मैं आयुर्वेदिक पेटेंट, विनियामक अनुपालन और पारंपरिक ज्ञान अनुसंधान में आपकी कैसे सहायता कर सकता हूँ?"
        else:
            state["answer"] = "Hello! 👋 I'm **IP-SAKTI Sahayak**. How can I assist you with Ayurvedic intellectual property, patentability, or regulatory compliance today?"
        
        state["timeline"].append("Generator: Conversational greeting response generated")
        return state

    # 2. Out-of-scope check
    is_general_out_of_scope = any(w in query_en.lower() for w in ["capital of", "who won", "weather in", "write a poem", "president of", "population of"])
    if is_general_out_of_scope:
        state["answer"] = (
            "I am specialized in Ayurveda intellectual property, traditional knowledge, biodiversity, and regulatory compliance. "
            "Please ask any question related to patents, trademarks, GI, ABS clearances, or Ayush formulation licensing."
        )
        state["intent"] = "general_inquiry"
        state["timeline"].append("Generator: Out-of-scope query redirected to Ayurvedic regulatory domain")
        return state

    # 3. Medical safety disclaimer
    if intent == "medical_safety_disclaimer":
        state["answer"] = (
            "**Medical Advisory:** This assistant provides intellectual property and regulatory guidance, not clinical prescription or medical advice. "
            "For medicinal dosages and treatment plans, please consult a registered Ayurvedic medical practitioner (Vaidya)."
        )
        state["timeline"].append("Generator: Medical safety disclaimer provided")
        return state

    # 4. Format Retrieved Context (Concise extracts, avoiding raw document dumps)
    context_chunks = []
    for idx, doc in enumerate(retrieved, 1):
        context_chunks.append(
            f"[Source #{idx}]: {doc.get('document')} ({doc.get('section')})\n"
            f"Authority: {doc.get('authority', doc.get('source'))} | Jurisdiction: {doc.get('jurisdiction')}\n"
            f"Key Legal Text:\n{doc.get('content')}\n"
        )
    
    context_str = "\n".join(context_chunks) if context_chunks else "No specific statutory chunks were retrieved for this query."

    # 5. Load Recent Multi-Turn Conversation History
    history_str = ""
    db = state.get("db")
    session_id = state.get("session_id")
    if db and session_id:
        try:
            recent_msgs = db.query(ChatMessage).filter(
                ChatMessage.session_id == session_id
            ).order_by(ChatMessage.created_at.desc()).limit(6).all()
            if recent_msgs:
                history_str = "\n--- RECENT CONVERSATION HISTORY (FOR CONTINUITY & CONTEXT) ---\n"
                for msg in reversed(recent_msgs):
                    label = "User" if msg.role == "user" else "Assistant"
                    history_str += f"{label}: {msg.content[:300]}\n"
                history_str += "-------------------------------------------------------------\n"
        except Exception:
            pass

    # 6. Construct Tailored LLM Prompt with Strict Dynamic Sizing
    prompt = f"""CONSULTATION USER ROLE: {user_role}
ACTIVE JURISDICTION: {jurisdiction}
USER'S DETECTED LANGUAGE / STYLE: {language}

<AUTHORITATIVE_STATUTORY_CONTEXT>
{context_str}
</AUTHORITATIVE_STATUTORY_CONTEXT>

{history_str}

USER INQUIRY:
\"{query_raw}\"

SYNTHESIS INSTRUCTIONS:
1. Address the user's specific inquiry directly in the first sentence.
2. Connect follow-up questions to prior conversation context seamlessly.
3. Answer strictly in the requested format and length:
   - If the user asks for 'one sentence', provide exactly one sentence.
   - If a simple legal question, provide 2 to 3 concise, readable paragraphs.
   - If comparing jurisdictions, provide structured bullet points.
4. Explain legal concepts in simple, plain language tailored for a {user_role}.
5. If the user asked in Hindi (Devanagari), respond in natural Hindi. If asked in Hinglish, respond in natural conversational Hinglish.
6. Ground your reasoning strictly in the provided statutory context. DO NOT copy or dump raw document paragraphs. Synthesize and explain.
"""

    gemini_provider = GeminiProvider()

    if gemini_provider.is_available():
        try:
            response_json_str = gemini_provider.generate_response(
                prompt=prompt,
                system_instruction=SYSTEM_INSTRUCTION,
                response_schema=LegalAIOutput
            )
            data = json.loads(response_json_str)
            raw_answer = data.get("answer", "")
            
            # Remove any raw markdown section title dumps if model generated them
            cleaned_answer = re.sub(r"^###\s+Authoritative Regulatory Guidance[^\n]*\n+", "", raw_answer, flags=re.IGNORECASE)
            cleaned_answer = re.sub(r"^####\s+Under\s+\*\*[^\n]+\n+", "", cleaned_answer, flags=re.IGNORECASE)
            
            state["answer"] = cleaned_answer.strip() if cleaned_answer.strip() else raw_answer.strip()
            if data.get("classification") and data.get("classification") != "Unclassified":
                state["classification"] = data["classification"]
            
            raw_intent = data.get("intent", intent)
            state["intent"] = normalize_intent(raw_intent, intent)
            state["timeline"].append(f"Generator: Synthesized conversational response via {gemini_provider.get_provider_name()}")
            return state
        except Exception as e:
            state["timeline"].append(f"Gemini API generation note: {e}")

    # 7. High-Quality Local Conversational Synthesis Fallback (Offline Mode)
    state["timeline"].append("Generator: Compiled conversational grounded response from local statutory index")
    if not retrieved:
        state["answer"] = (
            "I couldn't find a verified statutory record in the available corpus to answer that specific point with certainty.\n\n"
            "Would you like to explore patentability under Section 3(p), CDSCO Rule 158-B licensing pathways, or NBA Biodiversity ABS requirements?"
        )
        return state

    # Formulate a natural conversational explanation from the top statutory source
    primary_doc = retrieved[0]
    doc_name = primary_doc.get("document", "Statutory Act")
    sec_name = primary_doc.get("section", "General Provisions")
    
    q_lower = query_raw.lower()
    if "patent" in q_lower:
        state["answer"] = (
            f"Under Indian patent law (**{doc_name}**, specifically *{sec_name}*), traditional Ayurvedic formulations "
            f"or combinations of known herbs are generally not patentable as they are considered part of known traditional knowledge.\n\n"
            f"However, if your product involves a truly novel, non-obvious formulation with demonstrable synergistic efficacy, "
            f"it may be eligible for patent protection provided it is supported by rigorous empirical data."
        )
    elif "abs" in q_lower or "biodiversity" in q_lower:
        state["answer"] = (
            f"Under the **Biological Diversity Act, 2002** (*{sec_name}*), Indian entities using biological resources "
            f"for commercial manufacturing must give prior intimation to the concerned State Biodiversity Board (SBB), "
            f"while foreign entities require prior approval from the National Biodiversity Authority (NBA)."
        )
    else:
        state["answer"] = (
            f"Based on **{doc_name}** (*{sec_name}*), regulatory compliance depends on whether your product is prepared "
            f"strictly according to classical Ayurvedic texts or formulated as a patent & proprietary product.\n\n"
            f"For your role as a **{user_role}**, verify whether your ingredients require standard licensing under Rule 158-B or prior biodiversity clearances."
        )

    return state

# ==========================================
# 4. LangGraph Multi-Agent Workflow Definition
# ==========================================

def translation_in_node(state: dict) -> dict:
    return translation_agent.translate_input(state)

def router_node(state: dict) -> dict:
    return router_agent.route(state)

def formulation_classifier_node(state: dict) -> dict:
    return formulation_agent.classify(state)

def compliance_checker_node(state: dict) -> dict:
    return compliance_agent.evaluate_abs(state)

def retriever_node(state: dict) -> dict:
    return retriever_agent.retrieve(state)

def generator_node(state: dict) -> dict:
    return generate_grounded_response(state)

def citation_validator_node(state: dict) -> dict:
    return citation_agent.verify_and_score(state)

def escalation_checker_node(state: dict) -> dict:
    return escalation_agent.evaluate(state)

def translation_out_node(state: dict) -> dict:
    return translation_agent.translate_output(state)

def route_after_router(state: dict) -> str:
    intent = state.get("intent", "general_inquiry")
    if intent in ["patentability", "formulation_classification"]:
        return "formulation_classifier"
    elif intent == "biodiversity_abs":
        return "compliance_checker"
    else:
        return "retriever"

# Build StateGraph
workflow = StateGraph(dict)

workflow.add_node("translation_in", translation_in_node)
workflow.add_node("router", router_node)
workflow.add_node("formulation_classifier", formulation_classifier_node)
workflow.add_node("compliance_checker", compliance_checker_node)
workflow.add_node("retriever", retriever_node)
workflow.add_node("generator", generator_node)
workflow.add_node("citation_validator", citation_validator_node)
workflow.add_node("escalation_checker", escalation_checker_node)
workflow.add_node("translation_out", translation_out_node)

workflow.add_edge(START, "translation_in")
workflow.add_edge("translation_in", "router")

workflow.add_conditional_edges(
    "router",
    route_after_router,
    {
        "formulation_classifier": "formulation_classifier",
        "compliance_checker": "compliance_checker",
        "retriever": "retriever"
    }
)

workflow.add_edge("formulation_classifier", "retriever")
workflow.add_edge("compliance_checker", "retriever")
workflow.add_edge("retriever", "generator")
workflow.add_edge("generator", "citation_validator")
workflow.add_edge("citation_validator", "escalation_checker")
workflow.add_edge("escalation_checker", "translation_out")
workflow.add_edge("translation_out", END)

app_graph = workflow.compile()

# ==========================================
# 5. Pipeline Execution Wrapper
# ==========================================

def run_agent_pipeline(
    query: str,
    jurisdiction: str = "India",
    language: str = "en",
    session_id: Optional[str] = None,
    db: Optional[Session] = None,
    user_role: str = "Startup Founder",
    permitted_jurisdictions: Optional[List[str]] = None
) -> dict:
    """Executes the complete multi-agent LangGraph RAG pipeline."""
    initial_state = {
        "query": query,
        "query_english": query,
        "jurisdiction": jurisdiction,
        "language": language,
        "user_role": user_role,
        "permitted_jurisdictions": permitted_jurisdictions or ["India", "International"],
        "intent": "",
        "skip_retrieval": False,
        "classification": "Unclassified",
        "rule_applied": "None",
        "retrieved_documents": [],
        "citations": [],
        "confidence": 0.0,
        "confidence_breakdown": {},
        "confidence_label": "Strong Official Evidence",
        "explainability": {},
        "answer": "",
        "timeline": ["Session initiated"],
        "abs_required": False,
        "escalation_action": "normal",
        "caution_message": None,
        "session_id": session_id,
        "db": db
    }

    final_state = app_graph.invoke(initial_state)

    if "db" in final_state:
        del final_state["db"]

    return final_state
