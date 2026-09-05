import re
from typing import Dict, List, Any

class DocumentParser:
    """Parses raw statutory documents into structured legal units."""

    def clean_text(self, text: str) -> str:
        """Cleans formatting artifacts, excessive whitespace, and non-printable characters."""
        text = re.sub(r'[\r\t]', ' ', text)
        text = re.sub(r' +', ' ', text)
        text = re.sub(r'\n{3,}', '\n\n', text)
        return text.strip()

    def parse_sections(self, doc_record: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Parses document into structured sections based on Markdown headers.
        Preserves section titles, hierarchy (H2, H3), and content.
        """
        raw_text = self.clean_text(doc_record["raw_text"])
        meta = doc_record["metadata"]
        doc_key = doc_record["doc_key"]

        # Split along markdown headers (## or ###)
        splits = re.split(r'\n(?=#{2,3} )', raw_text)
        parsed_sections = []

        for idx, sec in enumerate(splits):
            sec_trimmed = sec.strip()
            if not sec_trimmed:
                continue

            # Extract header text
            header_match = re.match(r'^(#{2,3})\s+(.*?)(?:\n|$)', sec_trimmed)
            if header_match:
                header_level = len(header_match.group(1))
                section_title = header_match.group(2).strip()
            else:
                header_level = 1
                section_title = "Preamble / General Provisions"

            parsed_sections.append({
                "doc_key": doc_key,
                "document_title": meta.get("document", doc_key),
                "section_index": idx,
                "section_title": section_title,
                "header_level": header_level,
                "content": sec_trimmed,
                "metadata": meta
            })

        return parsed_sections
