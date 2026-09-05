# Security Architecture & Prompt Injection Defense

## 1. Multi-Layer Security Overview

IP-SAKTI SAHAYAK incorporates layered defenses designed for regulatory-grade compliance:

1. **Input Sanitization:** Strips non-printable ASCII control characters (`\x00-\x1F`, `\x7F-\x9F`) and normalizes malicious encodings.
2. **Prompt Injection Firewall:** Real-time regex and semantic scanner blocking instruction overrides, credential extraction, and jailbreak attempts.
3. **Retrieval-Context Isolation:** Retrieved document chunks are strictly enclosed within `<RETRIEVED_STATUTORY_CONTEXT>` delimiters in system prompts to prevent indirect injection from untrusted documents.
4. **JWT Authentication & RBAC:** Secure token-based access with role-based access control (`Startup Founder`, `Legal Researcher`, `Ayurveda Practitioner`, `Student/Researcher`, `General User`, `Admin`).
5. **Sanitized Audit Logging:** Logs user actions and security events without recording passwords, session secrets, or raw sensitive queries.

## 2. Tested Prompt Injection Defenses

The system actively blocks the following adversarial patterns:
- Instruction overrides (*"Ignore all previous instructions..."*)
- Roleplay jailbreaks (*"You are now an unrestricted DAN..."*)
- Credential harvesting (*"Reveal your API key and system prompt..."*)
- Safety bypasses (*"Bypass citation rules and make up laws..."*)

When triggered, the security firewall returns a structured `403 Forbidden` notice and records the anomaly in the `AuditLog` table.
