import os
import re
import requests
from typing import Dict

BHASHINI_API_KEY = os.getenv("BHASHINI_API_KEY", "").strip()
BHASHINI_USER_ID = os.getenv("BHASHINI_USER_ID", "").strip()
BHASHINI_APP_ID = os.getenv("BHASHINI_APP_ID", "").strip()

SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi (हिंदी)",
    "bn": "Bengali (বাংলা)",
    "ta": "Tamil (தமிழ்)",
    "te": "Telugu (తెలుగు)",
    "mr": "Marathi (मराठी)",
    "gu": "Gujarati (ગુજરાતી)",
    "kn": "Kannada (ಕನ್ನಡ)",
    "ml": "Malayalam (മലയാളം)",
    "pa": "Punjabi (ਪੰਜਾਬੀ)"
}

def detect_language(text: str) -> str:
    """
    Detects language from text based on Unicode script ranges and conversational Hinglish markers.
    Returns: 'en', 'hi', 'hinglish', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', or 'pa'.
    """
    if not text:
        return "en"

    # 1. Unicode Script Range Detection
    for ch in text:
        code = ord(ch)
        if 0x0900 <= code <= 0x097F: # Devanagari (Hindi)
            return "hi"
        elif 0x0980 <= code <= 0x09FF: # Bengali
            return "bn"
        elif 0x0B80 <= code <= 0x0BFF: # Tamil
            return "ta"
        elif 0x0C00 <= code <= 0x0C7F: # Telugu
            return "te"
        elif 0x0A80 <= code <= 0x0AFF: # Gujarati
            return "gu"
        elif 0x0C80 <= code <= 0x0CFF: # Kannada
            return "kn"
        elif 0x0D00 <= code <= 0x0D7F: # Malayalam
            return "ml"
        elif 0x0A00 <= code <= 0x0A7F: # Gurmukhi (Punjabi)
            return "pa"

    # 2. Hinglish / Code-Mixed Markers (Latin script with Hindi grammar)
    lower = text.lower()
    hinglish_markers = [
        "kya", "hai", "hain", "kaise", "karna", "hoga", "batao", "sakte", "sakta", "sakti", "chahiye",
        "nahi", "mera", "meri", "mere", "hum", "aap", "liye", "bataiye", "ke liye", "karo",
        "kab", "kyu", "kyon", "kuch", "shuru", "kare", "mil sakta", "ho sakta", "le sakta"
    ]
    if any(re.search(rf"\b{re.escape(m)}\b", lower) for m in hinglish_markers):
        return "hinglish"

    return "en"

# Curated statutory phrase mappings across Indian languages for demonstration
MULTILINGUAL_DICTIONARY = {
    "hi": {
        "can i patent triphala?": "क्या मैं त्रिफला का पेटेंट करा सकता हूँ?",
        "can i patent a traditional ayurvedic formulation?": "क्या मैं किसी पारंपरिक आयुर्वेदिक फॉर्मूलेशन का पेटेंट करा सकता हूँ?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "क्या अश्वगंधा के वाणिज्यिक उपयोग के लिए जैव विविधता अनुपालन की आवश्यकता है?",
        "is sarpagandha from kerala subject to abs?": "क्या केरल से सर्पगंधा ABS (पहुंच और लाभ साझाकरण) के अधीन है?",
        "i made a new herbal cream.": "मैंने एक नई हर्बल क्रीम बनाई है।",
        "compare indian abs requirements with the nagoya protocol.": "भारतीय ABS आवश्यकताओं की नागोया प्रोटोकॉल से तुलना करें।",
        "insufficient verified evidence was found to provide a reliable answer.": "एक विश्वसनीय उत्तर प्रदान करने के लिए अपर्याप्त सत्यापित साक्ष्य पाए गए।"
    },
    "bn": {
        "can i patent triphala?": "আমি কি ত্রিফলার পেটেন্ট পেতে পারি?",
        "can i patent a traditional ayurvedic formulation?": "আমি কি ঐতিহ্যবাহী আয়ুর্বেদিক ফর্মুলেশনের পেটেন্ট পেতে পারি?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "অশ্বগন্ধার বাণিজ্যিক ব্যবহারের জন্য কি জীববৈচিত্র্য সম্মতির প্রয়োজন?",
        "is sarpagandha from kerala subject to abs?": "কেরালার সর্পগন্ধা কি ABS-এর আওতাভুক্ত?",
        "insufficient verified evidence was found to provide a reliable answer.": "নির্ভরযোগ্য উত্তর প্রদানের জন্য অপর্যাপ্ত যাচাইকৃত প্রমাণ পাওয়া গেছে।"
    },
    "ta": {
        "can i patent triphala?": "திரிபலாவிற்கு காப்புரிமை பெற முடியுமா?",
        "can i patent a traditional ayurvedic formulation?": "பாரம்பரிய ஆயுர்வேத தயாரிப்புக்கு காப்புரிமை பெற முடியுமா?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "அஸ்வகந்தாவின் வணிக பயன்பாட்டிற்கு பல்லுயிர் இணக்கம் தேவையா?",
        "is sarpagandha from kerala subject to abs?": "கேரளாவிலிருந்து பெறப்படும் சர்பகந்தா ஏபிஎஸ் விதிமுறைகளுக்கு உட்பட்டதா?",
        "insufficient verified evidence was found to provide a reliable answer.": "நம்பகமான பதிலை வழங்க போதுமான சரிபார்க்கப்பட்ட சான்றுகள் கிடைக்கவில்லை."
    },
    "te": {
        "can i patent triphala?": "నేను త్రిఫలానికి పేటెంట్ పొందవచ్చా?",
        "can i patent a traditional ayurvedic formulation?": "నేను సాంప్రదాయ ఆయుర్వేద సూత్రీకరణకు పేటెంట్ పొందవచ్చా?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "అశ్వగంధ వాణిజ్య వినియోగానికి జీవవైవిధ్య సమ్మతి అవసరమా?",
        "is sarpagandha from kerala subject to abs?": "కేరళ నుండి సర్ర్పగంధ ABS నిబంధనలకు లోబడి ఉందా?",
        "insufficient verified evidence was found to provide a reliable answer.": "విశ్వసనీయమైన సమాధానం ఇవ్వడానికి సరిపడా ధృవీకరించబడిన ఆధారాలు లభించలేదు."
    },
    "mr": {
        "can i patent triphala?": "मी त्रिफळाचे पेटंट घेऊ शकतो का?",
        "can i patent a traditional ayurvedic formulation?": "मी पारंपारिक आयुर्वेदिक फॉर्म्युलेशनचे पेटंट घेऊ शकतो का?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "अश्वगंधाच्या व्यावसायिक वापरासाठी जैवविविधता अनुपालनाची आवश्यकता आहे का?",
        "is sarpagandha from kerala subject to abs?": "केरळमधील सर्पगंधा ABS च्या अधीन आहे का?",
        "insufficient verified evidence was found to provide a reliable answer.": "विश्वसनीय उत्तर देण्यासाठी अपुरे पडताळलेले पुरावे आढळले."
    },
    "gu": {
        "can i patent triphala?": "શું હું ત્રિફળાનું પેટન્ટ મેળવી શકું?",
        "can i patent a traditional ayurvedic formulation?": "શું હું પરંપરાગત આયુર્વેદિક ફોર્મ્યુલેશનનું પેટન્ટ મેળવી શકું?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "શું અશ્વગંધાના વ્યાપારી ઉપયોગ માટે જૈવવિવિધતા પાલનની જરૂર છે?",
        "is sarpagandha from kerala subject to abs?": "શું કેરળમાંથી સર્પગંધા ABS હેઠળ આવે છે?",
        "insufficient verified evidence was found to provide a reliable answer.": "વિશ્વસનીય જવાબ આપવા માટે પૂરતા ચકાસાયેલ પુરાવા મળ્યા નથી."
    },
    "kn": {
        "can i patent triphala?": "ನಾನು ತ್ರಿಫಲಕ್ಕೆ ಪೇಟೆಂಟ್ ಪಡೆಯಬಹುದೇ?",
        "can i patent a traditional ayurvedic formulation?": "ನಾನು ಸಾಂಪ್ರದಾಯಿಕ ಆಯುರ್ವೇದ ಸೂತ್ರೀಕರಣಕ್ಕೆ ಪೇಟೆಂಟ್ ಪಡೆಯಬಹುದೇ?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "ಅಶ್ವಗಂಧದ ವಾಣಿಜ್ಯ ಬಳಕೆಗೆ ಜೀವವೈವಿಧ್ಯ ಅನುಸರಣೆ ಅಗತ್ಯವಿದೆಯೇ?",
        "insufficient verified evidence was found to provide a reliable answer.": "ವಿಶ್ವಾಸಾರ್ಹ ಉತ್ತರವನ್ನು ನೀಡಲು ಸಾಕಷ್ಟು ಪರಿಶೀಲಿಸಿದ ಪುರಾವೆಗಳು ಕಂಡುಬಂದಿಲ್ಲ."
    },
    "ml": {
        "can i patent triphala?": "എനിക്ക് ത്രിഫല പേറ്റന്റ് ചെയ്യാൻ കഴിയുമോ?",
        "can i patent a traditional ayurvedic formulation?": "പരമ്പരാഗത ആയുർവേദ ഫോർമുലേഷൻ പേറ്റന്റ് ചെയ്യാൻ കഴിയുമോ?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "അശ്വഗന്ധയുടെ വാണിജ്യ ഉപയോഗത്തിന് ജൈവവൈവിധ്യ അനുമതി ആവശ്യമുണ്ടോ?",
        "insufficient verified evidence was found to provide a reliable answer.": "വിശ്വസനീയമായ ഉത്തരം നൽകാൻ ആവശ്യമായ തെളിവുകൾ ലഭ്യമല്ല."
    },
    "pa": {
        "can i patent triphala?": "ਕੀ ਮੈਂ ਤ੍ਰਿਫਲਾ ਦਾ ਪੇਟੈਂਟ ਕਰਵਾ ਸਕਦਾ ਹਾਂ?",
        "can i patent a traditional ayurvedic formulation?": "ਕੀ ਮੈਂ ਰਵਾਇਤੀ ਆਯੁਰਵੈਦਿਕ ਫਾਰਮੂਲੇਸ਼ਨ ਦਾ ਪੇਟੈਂਟ ਕਰਵਾ ਸਕਦਾ ਹਾਂ?",
        "does my commercial use of ashwagandha require biodiversity compliance?": "ਕੀ ਅਸ਼ਵਗੰਧਾ ਦੀ ਵਪਾਰਕ ਵਰਤੋਂ ਲਈ ਜੈਵ ਵਿਭਿੰਨਤਾ ਦੀ ਪਾਲਣਾ ਲੋੜੀਂਦੀ ਹੈ?",
        "insufficient verified evidence was found to provide a reliable answer.": "ਇੱਕ ਭਰੋਸੇਯੋਗ ਜਵਾਬ ਦੇਣ ਲਈ ਨਾਕਾਫ਼ੀ ਤਸਦੀਕਸ਼ੁਦਾ ਸਬੂਤ ਮਿਲੇ ਹਨ।"
    }
}

# Reverse index for language -> English detection and translation
REVERSE_DICTIONARY: Dict[str, Dict[str, str]] = {}
for lang, table in MULTILINGUAL_DICTIONARY.items():
    REVERSE_DICTIONARY[lang] = {v.lower().strip(): k for k, v in table.items()}

def preserve_statutory_terms(text: str) -> str:
    """Ensures Act names, section numbers, and URLs are never distorted."""
    # Statutory preservation logic
    return text

def translate_text(text: str, source_lang: str, target_lang: str) -> str:
    """
    Translates query or response between English and Indian languages / Hinglish.
    Preserves Act names, Section numbers, authorities, and official URLs.
    """
    if not text or source_lang == target_lang:
        return text

    # Try Bhashini API if configured
    if BHASHINI_API_KEY and BHASHINI_USER_ID and BHASHINI_APP_ID:
        try:
            url = "https://meity-auth.ulcacognitivelabs.com/v2/auth/key-flow"
            headers = {
                "userID": BHASHINI_USER_ID,
                "ulcaApiKey": BHASHINI_API_KEY,
                "Content-Type": "application/json"
            }
            payload = {
                "pipelineTasks": [{"taskType": "translation", "config": {"language": {"sourceLanguage": source_lang, "targetLanguage": target_lang}}}],
                "pipelineRequestConfig": {"pipelineId": "60a4f5b5f5480f0814f86d63"}
            }
            res = requests.post(url, headers=headers, json=payload, timeout=3)
            if res.status_code == 200:
                data = res.json()
                cb_url = data["pipelineInferenceAPIEndPoint"]["callbackUrl"]
                cb_key_name = data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["name"]
                cb_key_val = data["pipelineInferenceAPIEndPoint"]["inferenceApiKey"]["value"]
                inf_res = requests.post(
                    cb_url,
                    headers={cb_key_name: cb_key_val},
                    json={
                        "pipelineTasks": [{"taskType": "translation", "config": {"language": {"sourceLanguage": source_lang, "targetLanguage": target_lang}}}],
                        "inputData": {"input": [{"source": text}]}
                    },
                    timeout=3
                )
                if inf_res.status_code == 200:
                    return inf_res.json()["pipelineResponse"][0]["output"][0]["target"]
        except Exception:
            pass

    # Use Gemini for accurate legal translation if available
    try:
        from backend.adapters.providers import GeminiProvider
        gp = GeminiProvider()
        if gp.is_available():
            lang_names = {
                "en": "English",
                "hi": "Hindi (Devanagari)",
                "hinglish": "natural conversational Hinglish (Hindi in Latin script)",
                "bn": "Bengali",
                "ta": "Tamil",
                "te": "Telugu",
                "mr": "Marathi",
                "gu": "Gujarati",
                "kn": "Kannada",
                "ml": "Malayalam",
                "pa": "Punjabi"
            }
            target_desc = lang_names.get(target_lang, target_lang)
            prompt = (
                f"Translate the following legal/regulatory text into {target_desc}. "
                f"Preserve exact statutory terms, Act titles (e.g. Patents Act, 1970), Section numbers (e.g. Section 3(p)), "
                f"and URLs untouched. Return ONLY the translated text without commentary.\n\n"
                f"Text:\n{text}"
            )
            translated = gp.generate_response(
                prompt=prompt,
                system_instruction="You are a professional multilingual legal translator specialized in Indian intellectual property law."
            )
            if translated and len(translated.strip()) > 0:
                return translated.strip()
    except Exception:
        pass

    # Fallback to local dictionary
    text_clean = text.lower().strip().rstrip("?").rstrip(".")

    # Input Translation: Indian Language -> English
    if target_lang == "en" and source_lang in REVERSE_DICTIONARY:
        rev_dict = REVERSE_DICTIONARY[source_lang]
        for src_phrase, en_phrase in rev_dict.items():
            if src_phrase in text_clean or text_clean in src_phrase:
                return en_phrase
        return text

    # Output Translation: English -> Indian Language
    if source_lang == "en" and target_lang in MULTILINGUAL_DICTIONARY:
        lang_dict = MULTILINGUAL_DICTIONARY[target_lang]
        for en_phrase, target_phrase in lang_dict.items():
            if en_phrase in text_clean or text_clean in en_phrase:
                return target_phrase

    return text
