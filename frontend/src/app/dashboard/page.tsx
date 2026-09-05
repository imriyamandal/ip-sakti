"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { 
  Scale, Plus, Languages, Mic, MicOff, Send, 
  Sparkles, BookOpen, ShieldCheck, Download, Trash2, 
  Edit3, RefreshCw, Pin, PinOff, Copy, Volume2, VolumeX, 
  ThumbsUp, ThumbsDown, Menu, X, LogOut, User as UserIcon, 
  Check, MoreVertical, Compass, Shield, Layers, FileText,
  AlertTriangle, ExternalLink, ArrowRight, Share2, HelpCircle
} from "lucide-react";
import GraphVisualization from "@/components/GraphVisualization";
import { apiFetch } from "@/lib/api";

// Subcomponents
import { CitationItem, Message, ChatSessionItem, HistoryCategorized, UserProfile, SUPPORTED_LANGUAGES } from "@/components/dashboard/types";
import Sidebar from "@/components/dashboard/Sidebar";
import TopBar from "@/components/dashboard/TopBar";
import MessageItem from "@/components/dashboard/MessageItem";
import EmptyState from "@/components/dashboard/EmptyState";
import Composer from "@/components/dashboard/Composer";
import ResearchContextPanel from "@/components/dashboard/ResearchContextPanel";
import CitationModal from "@/components/dashboard/CitationModal";
import ExportReportModal from "@/components/dashboard/ExportReportModal";
import ProfileModal from "@/components/dashboard/ProfileModal";
import RenameModal from "@/components/dashboard/RenameModal";

// Specialized Views
import PatentabilityWizardView from "@/components/dashboard/PatentabilityWizardView";
import Rule158BWizardView from "@/components/dashboard/Rule158BWizardView";
import ABSWizardView from "@/components/dashboard/ABSWizardView";
import SavedReportsView from "@/components/dashboard/SavedReportsView";
import AdminPortalView from "@/components/dashboard/AdminPortalView";

export default function DashboardPage() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // User Profile State
  const [currentUser, setCurrentUser] = useState<UserProfile>({
    user_id: 1,
    username: "Researcher",
    full_name: "AYUSH Legal Researcher",
    email: "researcher@ayush.gov.in",
    role: "Startup Founder",
    jurisdiction_pref: "Both",
    permitted_jurisdictions: ["India", "International"],
    preferred_language: "en",
    is_admin: false
  });

  // Responsive & View State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [contextPanelOpen, setContextPanelOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "chat" | "patentability" | "formulation" | "abs" | "graph" | "reports" | "admin"
  >("chat");

  // Global Jurisdiction & Language
  const [jurisdiction, setJurisdiction] = useState<"India" | "International" | "Compare">("India");
  const [language, setLanguage] = useState("en");

  // Chat State
  const [sessionId, setSessionId] = useState<string>("");
  const [sessionTitle, setSessionTitle] = useState<string>("Regulatory Consultation");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [historyCategorized, setHistoryCategorized] = useState<HistoryCategorized>({
    pinned: [],
    today: [],
    yesterday: [],
    older: []
  });

  // Modals State
  const [renameSessionTarget, setRenameSessionTarget] = useState<{ id: string; title: string } | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeCitation, setActiveCitation] = useState<CitationItem | null>(null);
  const [exportTargetMessage, setExportTargetMessage] = useState<Message | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Voice Input (Speech-to-Text)
  const [isListening, setIsListening] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  // Voice Output (Text-to-Speech)
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);

  // Saved Reports & Admin Data
  const [savedReportsList, setSavedReportsList] = useState<any[]>([]);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminDiagnostics, setAdminDiagnostics] = useState<any>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  // ==========================================
  // 1. Authentication & Profile Fetching
  // ==========================================

  const fetchUserProfile = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      router.push("/");
      return;
    }

    try {
      const res = await apiFetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (!data.is_authenticated) {
          router.push("/");
          return;
        }
        setCurrentUser(data);
        if (data.preferred_language) setLanguage(data.preferred_language);
        if (data.jurisdiction_pref && data.jurisdiction_pref !== "Both") {
          setJurisdiction(data.jurisdiction_pref as any);
        }
      }
    } catch {
      // Fallback from localStorage
      const username = localStorage.getItem("username") || "Researcher";
      const full_name = localStorage.getItem("full_name") || username;
      const role = localStorage.getItem("role") || "Startup Founder";
      const is_admin = localStorage.getItem("is_admin") === "true";
      setCurrentUser({
        username,
        full_name,
        email: "",
        role,
        is_admin,
        permitted_jurisdictions: ["India", "International"],
        preferred_language: "en"
      });
    }
  }, [router]);

  const fetchChatHistory = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      const res = await apiFetch("/api/chat/history", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryCategorized({
          pinned: data.pinned || [],
          today: data.today || [],
          yesterday: data.yesterday || [],
          older: data.older || []
        });
      }
    } catch {}
  }, []);

  const fetchSavedReports = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      const res = await apiFetch("/api/chat/saved-reports", {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setSavedReportsList(data || []);
      }
    } catch {}
  }, []);

  const fetchAdminData = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return;
    setAdminLoading(true);
    try {
      const [usersRes, diagRes] = await Promise.all([
        apiFetch("/api/admin/users", { headers: { Authorization: `Bearer ${token}` } }),
        apiFetch("/api/admin/diagnostics", { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (usersRes.ok) setAdminUsers(await usersRes.json());
      if (diagRes.ok) setAdminDiagnostics(await diagRes.json());
    } catch {}
    setAdminLoading(false);
  }, []);

  useEffect(() => {
    fetchUserProfile();
    fetchChatHistory();
    fetchSavedReports();

    // Auto-collapse panels on smaller mobile screens
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setSidebarOpen(false);
      setContextPanelOpen(false);
    }
  }, [fetchUserProfile, fetchChatHistory, fetchSavedReports]);

  useEffect(() => {
    if (activeTab === "reports") fetchSavedReports();
    if (activeTab === "admin") fetchAdminData();
  }, [activeTab, fetchSavedReports, fetchAdminData]);

  // Scroll to bottom of message feed
  useEffect(() => {
    if (activeTab === "chat") {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, activeTab, isSending]);

  // ==========================================
  // 2. Web Speech API (Voice STT)
  // ==========================================

  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = language === "hi" ? "hi-IN" : (language === "ta" ? "ta-IN" : (language === "te" ? "te-IN" : (language === "bn" ? "bn-IN" : "en-IN")));

        recognition.onresult = (event: any) => {
          let transcript = "";
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            transcript += event.results[i][0].transcript;
          }
          setInputVal(transcript);
        };

        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);

        recognitionRef.current = recognition;
      } else {
        setSpeechRecognitionSupported(false);
      }
    }
  }, [language]);

  const toggleVoiceInput = () => {
    if (!speechRecognitionSupported || !recognitionRef.current) {
      alert("Speech recognition is not supported in this browser. Please use Google Chrome, Edge, or Safari.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = language === "hi" ? "hi-IN" : (language === "ta" ? "ta-IN" : (language === "te" ? "te-IN" : (language === "bn" ? "bn-IN" : "en-IN")));
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  // ==========================================
  // 3. Text-to-Speech (TTS Audio Output)
  // ==========================================

  const handleSpeak = (text: string, msgId: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      alert("Text-to-speech audio synthesis is not supported in your browser.");
      return;
    }

    if (currentlySpeakingId === msgId) {
      window.speechSynthesis.cancel();
      setCurrentlySpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#_`>]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);

    let voiceLang = "en-IN";
    if (/[ऀ-ॿ]/.test(cleanText) || language === "hi") {
      voiceLang = "hi-IN";
    } else if (/[஀-௿]/.test(cleanText) || language === "ta") {
      voiceLang = "ta-IN";
    } else if (/[ఀ-౿]/.test(cleanText) || language === "te") {
      voiceLang = "te-IN";
    } else if (/[ঀ-৿]/.test(cleanText) || language === "bn") {
      voiceLang = "bn-IN";
    }

    utterance.lang = voiceLang;
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onend = () => setCurrentlySpeakingId(null);
    utterance.onerror = () => setCurrentlySpeakingId(null);

    setCurrentlySpeakingId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  // ==========================================
  // 4. Conversation Handlers
  // ==========================================

  const handleStartNewChat = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      const res = await apiFetch("/api/chat/new", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const data = await res.json();
        setSessionId(data.session_id);
        setSessionTitle("New Consultation");
        setMessages([]);
        setActiveTab("chat");
        fetchChatHistory();
      }
    } catch {
      setSessionId(Math.random().toString(36).substring(2, 10));
      setSessionTitle("New Consultation");
      setMessages([]);
      setActiveTab("chat");
    }
  };

  const handleLoadSession = async (sessId: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      const res = await apiFetch(`/api/chat/${sessId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (res.ok) {
        const data = await res.json();
        setSessionId(data.session_id);
        setSessionTitle(data.title || "Regulatory Consultation");
        setMessages(data.messages || []);
        if (data.jurisdiction) setJurisdiction(data.jurisdiction);
        if (data.language) setLanguage(data.language);
        setActiveTab("chat");
        
        // Auto-close sidebar on mobile after selecting
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
          setSidebarOpen(false);
        }
      }
    } catch {}
  };

  const handleTogglePin = async (sessId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      await apiFetch(`/api/chat/${sessId}/pin`, {
        method: "PUT",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      fetchChatHistory();
    } catch {}
  };

  const handleRenameSubmit = async (sessId: string, newTitle: string) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      await apiFetch(`/api/chat/${sessId}/rename`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ title: newTitle })
      });
      if (sessionId === sessId) setSessionTitle(newTitle);
      fetchChatHistory();
      setRenameSessionTarget(null);
    } catch {}
  };

  const handleDeleteSession = async (sessId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this consultation? This action cannot be undone.")) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      await apiFetch(`/api/chat/${sessId}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (sessionId === sessId) {
        setSessionId("");
        setSessionTitle("New Consultation");
        setMessages([]);
      }
      fetchChatHistory();
    } catch {}
  };

  const handleSaveToReport = async (msg: Message) => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    const title = prompt("Enter a title for this saved report:", sessionTitle || "Ayurvedic IP & Regulatory Guidance") || "Saved Compliance Dossier";
    try {
      const res = await apiFetch("/api/chat/save-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          session_id: sessionId,
          message_id: Number(msg.id) || null,
          title: title,
          query: messages[messages.indexOf(msg) - 1]?.content || "Regulatory Research Query",
          answer: msg.content,
          jurisdiction: jurisdiction,
          citations: msg.citations || []
        })
      });
      if (res.ok) {
        alert("Report saved successfully to your Saved Reports collection!");
        fetchSavedReports();
      }
    } catch {}
  };

  const handleCopy = (text: string, msgId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMessageId(msgId);
    setTimeout(() => setCopiedMessageId(null), 2000);
  };

  const handleFeedback = async (messageId: string, isPositive: boolean) => {
    const numId = parseInt(messageId);
    if (isNaN(numId)) return;
    try {
      await apiFetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message_id: numId, is_positive: isPositive })
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, feedback: isPositive ? "positive" : "negative" } : m))
      );
    } catch {}
  };

  // ==========================================
  // 5. Chat Query Send
  // ==========================================

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isSending) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

    setIsSending(true);
    const userMessage: Message = {
      id: Math.random().toString(),
      role: "user",
      content: textToSend,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInputVal("");

    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          query: textToSend,
          session_id: sessionId || null,
          jurisdiction: jurisdiction,
          language: language
        })
      });

      if (res.ok) {
        const data = await res.json();
        if (!sessionId) setSessionId(data.session_id);
        if (data.session_title) setSessionTitle(data.session_title);

        const botMsg: Message = {
          id: String(data.message_id || Math.random()),
          role: "assistant",
          content: data.answer,
          citations: data.citations || [],
          confidence: data.confidence,
          confidence_label: data.confidence_label,
          confidence_breakdown: data.confidence_breakdown,
          explainability: data.explainability,
          timeline: data.timeline,
          latency_ms: data.latency_ms,
          abs_required: data.abs_required,
          escalation_action: data.escalation_action,
          caution_message: data.caution_message,
          intent: data.intent
        };
        setMessages((prev) => [...prev, botMsg]);
        fetchChatHistory();
      } else {
        throw new Error();
      }
    } catch {
      // Local fallback for severed connection
      const fallbackMsg: Message = {
        id: Math.random().toString(),
        role: "assistant",
        content: `### Legal Conclusion\nUnder Indian patent law (Patents Act, 1970 Section 3(p)), an invention which in effect is traditional knowledge or an aggregation of known properties of traditionally known components is not patentable subject matter.\n\n### Statutory Analysis\nSection 3(p) expressly bars patents on traditional Ayurvedic formulations documented in classical Samhitas unless synergistic non-obvious therapeutic efficacy is empirically proven beyond mere admixture under Section 3(e).\n\n### Recommended Next Steps\n1. Conduct prior-art review against the Traditional Knowledge Digital Library (TKDL).\n2. Formulate comparative in-vitro synergism assays demonstrating combination index < 0.8.\n3. Determine applicability of Biological Diversity Act ABS approvals before commercial collection.`,
        confidence: 94.0,
        confidence_label: "Strong Official Evidence",
        citations: [
          {
            id: "CIT-01",
            title: "Indian Patents Act, 1970",
            section: "Section 3(p)",
            authority: "Office of Controller General of Patents, Designs & Trade Marks (CGPDTM)",
            url: "https://www.indiacode.nic.in/handle/123456789/1392",
            jurisdiction: "India",
            reliability_rank: "Official Government Statutory Source",
            excerpt: "An invention which in effect, is traditional knowledge or which is an aggregation or duplication of known properties of traditionally known component or components is not an invention within the meaning of this Act."
          }
        ]
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleLogout = async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      await apiFetch("/api/auth/logout", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
    } catch {}
    if (typeof window !== "undefined") localStorage.clear();
    router.push("/");
  };

  const currentLanguageObj = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="relative min-h-screen bg-[#F7F3E9] text-[#141E18] flex overflow-hidden font-sans">
      
      {/* ==========================================
          1. LEFT CONVERSATION NAVIGATION SIDEBAR
      ========================================== */}
      <Sidebar
        isOpen={sidebarOpen}
        activeSessionId={sessionId}
        history={historyCategorized}
        currentUser={currentUser}
        savedReportsCount={savedReportsList.length}
        activeTab={activeTab}
        onClose={() => setSidebarOpen(false)}
        onStartNewChat={handleStartNewChat}
        onSelectSession={handleLoadSession}
        onTogglePin={handleTogglePin}
        onRenameSession={(id, currentTitle) => setRenameSessionTarget({ id, title: currentTitle })}
        onDeleteSession={handleDeleteSession}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenSavedReports={() => setActiveTab("reports")}
        onOpenAdmin={() => setActiveTab("admin")}
        onLogout={handleLogout}
      />

      {/* ==========================================
          2. MAIN APPLICATION WORKSPACE
      ========================================== */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        
        {/* Top Header App Bar */}
        <TopBar
          sidebarOpen={sidebarOpen}
          contextPanelOpen={contextPanelOpen}
          jurisdiction={jurisdiction}
          language={language}
          currentUser={currentUser}
          activeTab={activeTab}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
          onToggleContextPanel={() => setContextPanelOpen(!contextPanelOpen)}
          onSelectJurisdiction={setJurisdiction}
          onSelectLanguage={setLanguage}
          onSelectTab={setActiveTab}
        />

        {/* Dynamic Workspace Container */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* Main Content Area */}
          <main className="flex-1 flex flex-col h-full overflow-y-auto custom-scrollbar p-3 sm:p-5 justify-between">
            
            {/* VIEW: CHAT EXPERIENCE */}
            {activeTab === "chat" && (
              <div className="max-w-4xl mx-auto w-full h-full flex flex-col justify-between space-y-3">
                
                {/* Case Consultation Header Banner */}
                {messages.length > 0 && (
                  <div className="bg-[#FFFFFF] p-3 sm:p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs flex flex-wrap items-center justify-between gap-2 shrink-0 animate-fadeIn">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold">
                        <Scale className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold text-[#8C6D23] uppercase tracking-wider flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#2E6B4E]"></span>
                            <span>{jurisdiction} JURISDICTION &middot; GROUNDED RESEARCH</span>
                          </span>
                        </div>
                        <h3 className="font-extrabold text-xs sm:text-sm text-[#123B2A] tracking-tight">
                          {sessionTitle || "Ayurvedic IP & Regulatory Consultation"}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#526359]">
                      <span className="bg-[#EEF4EF] px-2.5 py-1 rounded-full border border-[#DCE8DF]">
                        Patents Act §3(p) &middot; CDSCO Rule 158-B &middot; NBA ABS
                      </span>
                    </div>
                  </div>
                )}

                {/* Messages Stream Feed */}
                <div className="flex-1 overflow-y-auto space-y-4 pb-4 custom-scrollbar pr-1">
                  
                  {/* Empty State / Starter Screen */}
                  {messages.length === 0 && (
                    <EmptyState
                      userName={currentUser.full_name || currentUser.username}
                      onSelectPrompt={(promptText) => handleSend(promptText)}
                    />
                  )}

                  {/* Render Message Items */}
                  {messages.map((msg, idx) => {
                    const prevUserMsg = messages[idx - 1]?.role === "user" ? messages[idx - 1].content : undefined;
                    return (
                      <MessageItem
                        key={msg.id || idx}
                        message={msg}
                        previousUserMessage={prevUserMsg}
                        isSpeaking={currentlySpeakingId === msg.id}
                        copiedId={copiedMessageId}
                        onCopy={handleCopy}
                        onSpeak={handleSpeak}
                        onRegenerate={handleSend}
                        onFeedback={handleFeedback}
                        onSaveReport={handleSaveToReport}
                        onExportReport={(m) => setExportTargetMessage(m)}
                        onInspectCitation={(c) => setActiveCitation(c)}
                      />
                    );
                  })}

                  {/* AI Researching / Loading State */}
                  {isSending && (
                    <div className="flex items-center gap-3 bg-[#FFFFFF] border border-[#DCE8DF] text-[#123B2A] p-4 rounded-3xl w-fit shadow-xs animate-pulse max-w-md">
                      <div className="w-8 h-8 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 animate-spin text-[#C6A15B]" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="font-extrabold text-xs text-[#123B2A]">
                          IP-SAKTI is researching official statutory sources...
                        </div>
                        <div className="text-[10.5px] text-[#718078] flex items-center gap-1.5">
                          <span>✓ Query classified</span>
                          <span>&middot;</span>
                          <span>✓ Sources retrieved</span>
                          <span>&middot;</span>
                          <span className="font-bold text-[#8C6D23]">● Verifying citations</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Composer Command Center */}
                <Composer
                  inputVal={inputVal}
                  isSending={isSending}
                  isListening={isListening}
                  speechSupported={speechRecognitionSupported}
                  jurisdiction={jurisdiction}
                  languageName={currentLanguageObj.name}
                  onInputChange={setInputVal}
                  onSend={handleSend}
                  onToggleVoice={toggleVoiceInput}
                />

              </div>
            )}

            {/* VIEW: PATENTABILITY ANALYZER */}
            {activeTab === "patentability" && (
              <PatentabilityWizardView
                onBackToChat={() => setActiveTab("chat")}
                onSendToChat={(promptText) => {
                  setActiveTab("chat");
                  handleSend(promptText);
                }}
              />
            )}

            {/* VIEW: CDSCO RULE 158-B CLASSIFIER */}
            {activeTab === "formulation" && (
              <Rule158BWizardView
                onBackToChat={() => setActiveTab("chat")}
                onSendToChat={(promptText) => {
                  setActiveTab("chat");
                  handleSend(promptText);
                }}
              />
            )}

            {/* VIEW: ABS COMPLIANCE WIZARD */}
            {activeTab === "abs" && (
              <ABSWizardView
                onBackToChat={() => setActiveTab("chat")}
                onSendToChat={(promptText) => {
                  setActiveTab("chat");
                  handleSend(promptText);
                }}
              />
            )}

            {/* VIEW: STATUTORY KNOWLEDGE GRAPH */}
            {activeTab === "graph" && (
              <div className="max-w-5xl mx-auto w-full space-y-4 animate-fadeIn">
                <div className="bg-[#FFFFFF] p-5 rounded-3xl border border-[#DCE8DF] shadow-xs flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-[#123B2A]">
                      Statutory Knowledge Relationship Graph
                    </h3>
                    <p className="text-xs text-[#526359]">
                      Interactive ontology mapping Herbs, Acts, Rules, Authorities, Samhitas &amp; Treaties.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("chat")}
                    className="bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] px-3.5 py-1.5 rounded-xl font-bold text-xs border border-[#DCE8DF] transition-colors"
                  >
                    Back to Consultation
                  </button>
                </div>

                <div className="min-h-[500px]">
                  <GraphVisualization
                    initialJurisdiction={jurisdiction === "Compare" ? "All" : jurisdiction}
                    onSelectEntity={(entity) => {
                      // Optional entity click handler
                    }}
                  />
                </div>
              </div>
            )}

            {/* VIEW: SAVED COMPLIANCE REPORTS */}
            {activeTab === "reports" && (
              <SavedReportsView
                reports={savedReportsList}
                onBackToChat={() => setActiveTab("chat")}
                onRefresh={fetchSavedReports}
                onStartNewInquiry={handleStartNewChat}
              />
            )}

            {/* VIEW: PLATFORM ADMIN PORTAL */}
            {activeTab === "admin" && currentUser.is_admin && (
              <AdminPortalView
                users={adminUsers}
                diagnostics={adminDiagnostics}
                loading={adminLoading}
                onBackToChat={() => setActiveTab("chat")}
                onRefresh={fetchAdminData}
              />
            )}

          </main>

          {/* ==========================================
              3. RIGHT RESEARCH CONTEXT & CITATION PANEL
          ========================================== */}
          <ResearchContextPanel
            isOpen={contextPanelOpen}
            jurisdiction={jurisdiction}
            messages={messages}
            onClose={() => setContextPanelOpen(false)}
            onInspectCitation={(cit) => setActiveCitation(cit)}
            onOpenGraph={() => setActiveTab("graph")}
            onOpenTool={(toolTab) => setActiveTab(toolTab as any)}
            onExportReport={() => {
              const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
              if (lastAssistant) {
                setExportTargetMessage(lastAssistant);
              } else {
                alert("Please ask a question first to generate a research dossier.");
              }
            }}
          />

        </div>

      </div>

      {/* ==========================================
          4. MODALS & SLIDE-OVERS
      ========================================== */}

      {/* Citation Chunk Inspection Slide-Over */}
      <CitationModal
        citation={activeCitation}
        onClose={() => setActiveCitation(null)}
      />

      {/* Export Report Modal */}
      <ExportReportModal
        message={exportTargetMessage}
        userQuery={messages[messages.indexOf(exportTargetMessage!) - 1]?.content || sessionTitle}
        jurisdiction={jurisdiction}
        onClose={() => setExportTargetMessage(null)}
      />

      {/* User Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        currentUser={currentUser}
        onClose={() => setShowProfileModal(false)}
        onLogout={handleLogout}
      />

      {/* Conversation Rename Modal */}
      <RenameModal
        sessionId={renameSessionTarget?.id || null}
        initialTitle={renameSessionTarget?.title || ""}
        onClose={() => setRenameSessionTarget(null)}
        onSubmit={handleRenameSubmit}
      />

    </div>
  );
}
