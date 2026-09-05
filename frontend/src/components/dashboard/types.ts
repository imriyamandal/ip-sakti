export interface CitationItem {
  id: string;
  title: string;
  authority: string;
  section: string;
  page?: string;
  url: string;
  jurisdiction: string;
  source_type?: string;
  last_verified?: string;
  excerpt?: string;
  reliability_rank?: string;
  confidence_weight?: number;
  notes?: string;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: CitationItem[];
  confidence?: number;
  confidence_label?: string;
  confidence_breakdown?: Record<string, number>;
  explainability?: Record<string, any>;
  timeline?: string[];
  latency_ms?: number;
  abs_required?: boolean;
  escalation_action?: string;
  caution_message?: string;
  feedback?: "positive" | "negative" | null;
  intent?: string;
  created_at?: string;
}

export interface ChatSessionItem {
  id: string;
  title: string;
  jurisdiction: string;
  language: string;
  pinned: boolean;
  created_at?: string;
  updated_at?: string;
  message_count?: number;
}

export interface HistoryCategorized {
  pinned: ChatSessionItem[];
  today: ChatSessionItem[];
  yesterday: ChatSessionItem[];
  older: ChatSessionItem[];
}

export interface UserProfile {
  user_id?: number;
  id?: number;
  username: string;
  full_name: string;
  email: string;
  role: string;
  jurisdiction_pref?: string;
  permitted_jurisdictions: string[];
  preferred_language: string;
  is_admin?: boolean;
  daily_query_limit?: number;
}

export const SUPPORTED_LANGUAGES = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi (हिंदी)" },
  { code: "bn", name: "Bengali (বাংলা)" },
  { code: "ta", name: "Tamil (தமிழ்)" },
  { code: "te", name: "Telugu (తెలుగు)" },
  { code: "mr", name: "Marathi (मराठी)" },
  { code: "gu", name: "Gujarati (ગુજરાતી)" },
  { code: "kn", name: "Kannada (ಕನ್ನಡ)" },
  { code: "ml", name: "Malayalam (മലയാളം)" },
  { code: "pa", name: "Punjabi (ਪੰਜਾਬੀ)" }
];

export const CONSULTATION_ROLES = [
  "Startup Founder",
  "Legal Researcher",
  "Student",
  "Farmer/Cultivator",
  "Ayurveda Practitioner",
  "MSME",
  "Exporter",
  "IP Professional/Attorney",
  "Research Institution",
  "Other"
];
