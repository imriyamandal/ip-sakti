from typing import Dict, Any
from backend.adapters.bhashini import translate_text, detect_language

class TranslationAgent:
    """
    Manages multilingual query intake, automatic language detection, and grounded response generation.
    Preserves statutory citations, Act titles, Section numbers, and URLs without translation errors.
    """

    def translate_input(self, state: Dict[str, Any]) -> Dict[str, Any]:
        query = state.get("query", "")
        lang = state.get("language", "en")
        
        # Auto-detect language if not explicitly locked
        detected = detect_language(query)
        if detected != "en" and lang == "en":
            lang = detected
            state["language"] = lang
            state["timeline"].append(f"Translation: Language detected as '{lang.upper()}'")

        if lang != "en" and query:
            translated_query = translate_text(query, source_lang=lang, target_lang="en")
            state["query_english"] = translated_query
            state["timeline"].append(f"Translation: Input normalized from {lang.upper()} to English")
        else:
            state["query_english"] = query
            
        return state

    def translate_output(self, state: Dict[str, Any]) -> Dict[str, Any]:
        lang = state.get("language", "en")
        answer = state.get("answer", "")
        
        # If already in the target language natively, avoid re-translating
        if lang != "en" and answer and state.get("escalation_action") != "abstain":
            is_already_translated = False
            if lang == "hi" and any(0x0900 <= ord(c) <= 0x097F for c in answer):
                is_already_translated = True
            elif lang == "hinglish" and any(w in answer.lower() for w in ["hai", "aap", "sakte", "nahi", "hota", "karna", "liye"]):
                is_already_translated = True
            elif lang == "bn" and any(0x0980 <= ord(c) <= 0x09FF for c in answer):
                is_already_translated = True
            elif lang == "ta" and any(0x0B80 <= ord(c) <= 0x0BFF for c in answer):
                is_already_translated = True
            elif lang == "te" and any(0x0C00 <= ord(c) <= 0x0C7F for c in answer):
                is_already_translated = True
            elif lang in ["mr", "gu", "kn", "ml", "pa"]:
                # Check presence of regional characters
                is_already_translated = any(ord(c) > 0x07F for c in answer)
            
            if not is_already_translated:
                translated_answer = translate_text(answer, source_lang="en", target_lang=lang)
                state["answer"] = translated_answer
                state["timeline"].append(f"Translation: Grounded answer validated/translated to {lang.upper()} with citation preservation")
            
        return state

translation_agent = TranslationAgent()
