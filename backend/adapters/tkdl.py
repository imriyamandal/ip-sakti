import os
from typing import List, Dict, Any

# Demonstration & Public Domain Traditional Knowledge References Registry
# Curated from Classical Ayurvedic Samhitas (First Schedule of Drugs & Cosmetics Act, 1940)
TK_PUBLIC_REFERENCES_DATABASE = {
    "triphala": {
        "tk_id": "TK-PUB/1503",
        "botanical_name": "Terminalia chebula, Terminalia bellirica, Phyllanthus emblica",
        "sanskrit_name": "Triphala (त्रिफला)",
        "classical_reference": "Charaka Samhita, Chikitsa Sthana, Chapter 1-1, Verses 76-80; Sushruta Samhita, Sutra Sthana, Chapter 38, Verse 56",
        "ipc_classification": "A61K 36/185",
        "traditional_use": "Rasayana (rejuvenation), digestive regulator (Deepana/Pachana), and Netra-Prasada (vision enhancement).",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed",
        "patentability_notes": "Non-patentable under Section 3(p) as a traditional formulation without proven non-obvious synergistic therapeutic activity.",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    },
    "ashwagandha": {
        "tk_id": "TK-PUB/904",
        "botanical_name": "Withania somnifera (L.) Dunal",
        "sanskrit_name": "Ashwagandha (अश्वगंधा / वराहकर्णी)",
        "classical_reference": "Ashtanga Hridayam, Sutra Sthana, Chapter 15, Verse 12; Bhavaprakasha Nighantu, Guduchyadi Varga, Verse 189",
        "ipc_classification": "A61K 36/81",
        "traditional_use": "Balya (strength and vitality promoter), Rasayana, Medhya (cognitive enhancer), and Vata-Kaphahara.",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed",
        "patentability_notes": "Crude extracts barred under Section 3(j); traditional preparations barred under Section 3(p). Biological access requires ABS compliance under Section 3/7 of Biological Diversity Act.",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    },
    "sarpagandha": {
        "tk_id": "TK-PUB/324",
        "botanical_name": "Rauvolfia serpentina (L.) Benth. ex Kurz",
        "sanskrit_name": "Sarpagandha (सर्पगंधा / नकुलेष्टा)",
        "classical_reference": "Sushruta Samhita, Kalpa Sthana, Chapter 8, Verse 45; Charaka Samhita, Chikitsa Sthana, Chapter 23",
        "ipc_classification": "A61K 36/72",
        "traditional_use": "Visha-hara (antidote for envenomation), Nidra-janana (sedative/insomnia relief), and Unmada-hara (hypertension/psychosis).",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed",
        "patentability_notes": "Subject to strict Biodiversity Act compliance (NBA Form I approval for foreign entities; SBB Section 7 prior intimation for commercial Indian utilization).",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    },
    "turmeric": {
        "tk_id": "TK-PUB/45",
        "botanical_name": "Curcuma longa L.",
        "sanskrit_name": "Haridra (हरिद्रा / वरवर्णिनी)",
        "classical_reference": "Charaka Samhita, Sutra Sthana, Chapter 4, Verse 11 (Lekhaniya Mahakashaya); Sushruta Samhita, Sutra Sthana, Chapter 38, Verse 27",
        "ipc_classification": "A61K 36/9066",
        "traditional_use": "Vranaropana (wound healing), Kusthaghna (dermatological remedies), and Vishaghna (anti-toxic agent).",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed (Historic Landmark USPTO Re-examination Case)",
        "patentability_notes": "Wound healing and anti-inflammatory properties are documented classical prior art. Subject of landmark patent revocation in 1997.",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    },
    "neem": {
        "tk_id": "TK-PUB/108",
        "botanical_name": "Azadirachta indica A. Juss.",
        "sanskrit_name": "Nimba (निम्ब / अरिष्ट)",
        "classical_reference": "Sushruta Samhita, Sutra Sthana, Chapter 46, Verse 252; Charaka Samhita, Sutra Sthana, Chapter 27, Verse 165",
        "ipc_classification": "A61K 36/58",
        "traditional_use": "Krimighna (antimicrobial/anti-parasitic), Jwarahara (fever management), and Vrana-shodhana (antiseptic).",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed (Historic EPO Revocation Case)",
        "patentability_notes": "Fungicidal and insecticidal uses of Neem are well-documented prior art. Landmark EPO Patent No. 0436257 revoked upon Indian legal opposition.",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    },
    "guduchi": {
        "tk_id": "TK-PUB/512",
        "botanical_name": "Tinospora cordifolia (Willd.) Miers",
        "sanskrit_name": "Guduchi (गुडूची / अमृता)",
        "classical_reference": "Charaka Samhita, Sutra Sthana, Chapter 25, Verse 40; Bhavaprakasha Nighantu, Guduchyadi Varga, Verse 1",
        "ipc_classification": "A61K 36/59",
        "traditional_use": "Rasayana, Jwaraghna (immunomodulatory, anti-pyretic), and Dahaprashamana (metabolic regulator).",
        "status": "Public Domain Traditional Knowledge / Prior Art Confirmed",
        "patentability_notes": "Classical formulation constituent. Prior art documented in First Schedule texts.",
        "dataset_notice": "Demonstration / Publicly available traditional knowledge reference (Curated from Classical Texts)"
    }
}

def check_tkdl(query: str) -> List[Dict[str, Any]]:
    """
    Searches public domain traditional knowledge references.
    Returns matched herb prior art records with botanical, Sanskrit, and classical citations.
    """
    query_lower = query.lower()
    matches = []

    for herb_key, details in TK_PUBLIC_REFERENCES_DATABASE.items():
        # Match common name, botanical name, or sanskrit name
        if (herb_key in query_lower or 
            details["botanical_name"].lower() in query_lower or 
            herb_key[:4] in query_lower):
            matches.append({
                "herb": herb_key.capitalize(),
                **details
            })

    return matches

def search_tk_database(term: str = "") -> List[Dict[str, Any]]:
    """Returns all or filtered public traditional knowledge entries for explorer UI."""
    term_lower = term.lower().strip()
    if not term_lower:
        return [{"herb": k.capitalize(), **v} for k, v in TK_PUBLIC_REFERENCES_DATABASE.items()]
    
    return [
        {"herb": k.capitalize(), **v} 
        for k, v in TK_PUBLIC_REFERENCES_DATABASE.items() 
        if term_lower in k or term_lower in v["botanical_name"].lower() or term_lower in v["sanskrit_name"].lower() or term_lower in v["traditional_use"].lower()
    ]
