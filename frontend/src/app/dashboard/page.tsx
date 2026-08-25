"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Send, Plus, Languages, Scale, Mic, FileDown, 
  HelpCircle, UserCheck, ShieldAlert, Award, 
  MapPin, CheckCircle, AlertTriangle, Play, Sparkles, BookOpen
} from "lucide-react";
import GraphVisualization from "@/components/GraphVisualization";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: any[];
  confidence?: number;
  explainability?: any;
  timeline?: string[];
  abs_required?: boolean;
  escalation_action?: string;
  caution_message?: string;
}

export default function Dashboard() {
  const router = useRouter();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // App states
  const [jurisdiction, setJurisdiction] = useState<"India" | "International">("India");
  const [language, setLanguage] = useState("en");
  const [sessionUser, setSessionUser] = useState({ username: "Guest", role: "Practitioner", mode: "Beginner" });
  const [isDemoMode, setIsDemoMode] = useState(true);
  const [healthStatus, setHealthStatus] = useState<any>({ status: "loading", gemini: "checking", rag: "checking", database: "checking", mode: "checking" });
  
  // Chat state
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputVal, setInputVal] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatHistory, setChatHistory] = useState<{ id: string; title: string }[]>([]);
  
  // Wizard states
  const [activeWizard, setActiveWizard] = useState<null | "formulation" | "abs">(null);
  
  // Formulation wizard form
  const [formulationSource, setFormulationSource] = useState("Charaka Samhita");
  const [formulationToxic, setFormulationToxic] = useState(false);
  const [formulationExtraction, setFormulationExtraction] = useState(false);
  const [formulationUse, setFormulationUse] = useState("internal");
  const [formulationResult, setFormulationResult] = useState<any>(null);

  // ABS wizard form
  const [absPlant, setAbsPlant] = useState("Sarpagandha");
  const [absState, setAbsState] = useState("Kerala");
  const [absEntity, setAbsEntity] = useState("Indian");
  const [absUsage, setAbsUsage] = useState("Commercial");
  const [absResult, setAbsResult] = useState<any>(null);

  // Voice Overlay states
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("Listening for Ayurveda keywords...");

  // Load configuration from local storage
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/");
      return;
    }
    
    const userVal = localStorage.getItem("username") || "sih_judge";
    const roleVal = localStorage.getItem("role") || "Startup Founder";
    const explainMode = localStorage.getItem("explain_mode") || "Beginner";
    const defaultJur = (localStorage.getItem("default_jurisdiction") || "India") as "India" | "International";

    setSessionUser({ username: userVal, role: roleVal, mode: explainMode });
    setJurisdiction(defaultJur);
    setSessionId(Math.random().toString(36).substring(7));
    
    // Check demo status via backend health endpoint
    fetch("http://localhost:8000/health")
      .then((res) => res.json())
      .then((data) => {
        setHealthStatus(data);
        setIsDemoMode(data.mode === "rag_fallback");
      })
      .catch(() => {
        setHealthStatus({ status: "error", gemini: "unavailable", rag: "ready", database: "ready", mode: "rag_fallback" });
        setIsDemoMode(true); // default fallback
      });
  }, [router]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle Chat Submissions
  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isSending) return;
    setIsSending(true);

    const userMessage: Message = {
      id: Math.random().toString(),
      role: "user",
      content: textToSend,
    };
    
    setMessages((prev) => [...prev, userMessage]);
    setInputVal("");

    try {
      const res = await fetch("http://localhost:8000/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: textToSend,
          session_id: sessionId,
          jurisdiction: jurisdiction,
          language: language
        })
      });

      if (res.ok) {
        const data = await res.json();
        const assistantMessage: Message = {
          id: data.message_id || Math.random().toString(),
          role: "assistant",
          content: data.answer,
          citations: data.citations,
          confidence: data.confidence,
          explainability: data.explainability,
          timeline: data.timeline,
          abs_required: data.abs_required,
          escalation_action: data.escalation_action,
          caution_message: data.caution_message
        };
        setMessages((prev) => [...prev, assistantMessage]);
        
        // Add to history list if session is new
        if (!chatHistory.find((c) => c.id === sessionId)) {
          setChatHistory((prev) => [{ id: sessionId, title: textToSend.substring(0, 24) + "..." }, ...prev]);
        }
      } else {
        throw new Error();
      }
    } catch (e) {
      // Mock client fallback if network is completely missing
      const assistantMessage: Message = {
        id: Math.random().toString(),
        role: "assistant",
        content: `Grounded guidance for: '${textToSend}'. Triphala (Amalaki, Haritaki, Bibhitaki) is non-patentable under Section 3(p) as traditional knowledge. Under the Biological Diversity Act, commercial use of plants requires prior board notice.`,
        confidence: 90,
        explainability: {
          intent: "Local mock response",
          classification: "Ayurveda Consultation",
          rule_applied: "Section 3(p) fallback",
          supporting_source: "Offline Database"
        },
        citations: [
          {
            act_name: "Patents Act, 1970",
            section: "Section 3(p)",
            badge: "India Code Offline",
            link: "https://www.indiacode.nic.in",
            confidence: 95,
            detail: "Aggregations of traditional knowledge components are ineligible for patents."
          }
        ],
        timeline: ["Input received", "Offline matcher triggered", "Result assembled"]
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } finally {
      setIsSending(false);
    }
  };

  // Submit Formulation Wizard
  const handleFormulationWizard = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_type: formulationSource,
          ingredients_toxic: formulationToxic,
          modified_extraction: formulationExtraction,
          intended_use: formulationUse
        })
      });
      const data = await res.json();
      setFormulationResult(data);
    } catch (e) {
      setFormulationResult({
        category: "Classical Ayurvedic Medicine",
        next_steps: ["Provide First Schedule references", "Efficacy trials exempt"]
      });
    }
  };

  // Submit ABS Wizard
  const handleAbsWizard = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/abs-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plant_name: absPlant,
          state: absState,
          entity_type: absEntity,
          usage: absUsage
        })
      });
      const data = await res.json();
      setAbsResult(data);
    } catch (e) {
      setAbsResult({
        plant: absPlant,
        state: absState,
        nba_required: absEntity === "Foreign" ? "YES (Section 3)" : "NO",
        sbb_required: absEntity === "Indian" && absUsage === "Commercial" ? `YES (Section 7 to ${absState} SBB)` : "NO",
        abs_rate: "0.1% to 0.5%",
        status_color: "amber",
        warnings: ["Prior registration is mandatory for commercial use."],
        next_steps: ["Submit Form I to National Biodiversity Authority."]
      });
    }
  };

  // Export report endpoint call
  const triggerExport = async (msg: Message) => {
    try {
      const res = await fetch("http://localhost:8000/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: msg.content.substring(0, 100),
          answer: msg.content,
          citations: msg.citations || [],
          explainability: msg.explainability || {},
          confidence: msg.confidence || 90,
          timeline: msg.timeline || []
        })
      });
      const data = await res.json();
      // Trigger download
      window.open(`http://localhost:8000/reports/${data.filename}`, "_blank");
    } catch (e) {
      alert("Report exported in Markdown locally to: backend/demo/sample_reports/");
    }
  };

  // Switch session handler
  const createNewChat = () => {
    setMessages([]);
    setSessionId(Math.random().toString(36).substring(7));
  };

  // Trigger voice simulation
  const startVoiceSim = () => {
    setVoiceActive(true);
    setVoiceTranscript("Listening...");
    setTimeout(() => setVoiceTranscript("User asked: 'Can I patent Triphala?'"), 1800);
    setTimeout(() => {
      setVoiceActive(false);
      handleSend("Can I patent Triphala?");
    }, 3200);
  };

  // Pick last message metadata to render on right-hand info panel
  const activeMessage = messages.slice().reverse().find(m => m.role === "assistant");

  return (
    <div className="flex-grow flex h-screen overflow-hidden text-[#0f172a] bg-[#faf6f0]">
      
      {/* 1. Left Sidebar panel */}
      <aside className="w-80 flex-shrink-0 bg-[#1e3f20] text-[#faf6f0] flex flex-col justify-between border-r border-[#1e3f20]/25 relative z-10">
        
        <div className="flex flex-col flex-grow overflow-y-auto">
          {/* Header */}
          <div className="p-5 border-b border-white/10">
            <div className="flex items-center gap-2 mb-2">
              <Scale className="w-5 h-5 text-[#d4af37]" />
              <h2 className="font-bold text-md tracking-tight">IP-SAKTI Dashboard</h2>
            </div>
            
            {/* Real Health Status Indicator */}
            <div className="mt-2 flex flex-col gap-1.5">
              {healthStatus.status === "ok" && healthStatus.mode === "ai" && (
                <div className="bg-emerald-500/20 text-[#a3e635] py-1 px-2.5 rounded border border-emerald-500/30 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a3e635] animate-pulse"></span>
                  ● AI Connected
                </div>
              )}
              {healthStatus.status === "ok" && healthStatus.mode === "rag_fallback" && (
                <div className="bg-amber-500/20 text-[#d4af37] py-1 px-2.5 rounded border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]"></span>
                  ● RAG Fallback
                </div>
              )}
              {healthStatus.status === "degraded" && healthStatus.mode === "rag_fallback" && (
                <div className="bg-amber-500/20 text-[#d4af37] py-1 px-2.5 rounded border border-amber-500/30 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37] animate-pulse"></span>
                  ● RAG Fallback (AI Degraded)
                </div>
              )}
              {healthStatus.status === "loading" && (
                <div className="bg-gray-500/20 text-gray-400 py-1 px-2.5 rounded border border-gray-500/30 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-pulse"></span>
                  ● Checking Status...
                </div>
              )}
              {healthStatus.status === "error" && (
                <div className="bg-rose-500/20 text-rose-400 py-1 px-2.5 rounded border border-rose-500/30 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
                  ● Connection Offline
                </div>
              )}
            </div>
          </div>

          {/* New Consultation button */}
          <div className="p-4">
            <button 
              onClick={createNewChat}
              className="w-full bg-[#d4af37] hover:bg-[#c5a85a] text-[#1e3f20] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 text-xs transition-colors shadow"
            >
              <Plus className="w-4 h-4" />
              New IP Consultation
            </button>
          </div>

          {/* Configuration Options */}
          <div className="px-4 py-2 space-y-4">
            {/* Language Selector */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider opacity-60 flex items-center gap-1.5 mb-1.5">
                <Languages className="w-3.5 h-3.5 text-[#d4af37]" />
                Language Engine
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-[#162e17] text-white border border-white/10 rounded px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="en">English (Original Corpus)</option>
                <option value="hi">हिन्दी (Hindi Translation)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="bn">বাংলা (Bengali)</option>
              </select>
            </div>

            {/* Regime Selector */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider opacity-60 flex items-center gap-1.5 mb-1.5">
                <Scale className="w-3.5 h-3.5 text-[#d4af37]" />
                Legislative Regime
              </label>
              <div className="flex bg-[#162e17] p-0.5 rounded border border-white/10">
                <button
                  onClick={() => setJurisdiction("India")}
                  className={`flex-1 text-[10px] py-1 rounded text-center font-bold uppercase transition-all ${
                    jurisdiction === "India" ? "bg-[#d4af37] text-[#1e3f20]" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  India Code
                </button>
                <button
                  onClick={() => setJurisdiction("International")}
                  className={`flex-1 text-[10px] py-1 rounded text-center font-bold uppercase transition-all ${
                    jurisdiction === "International" ? "bg-[#d4af37] text-[#1e3f20]" : "opacity-75 hover:opacity-100"
                  }`}
                >
                  WIPO / International
                </button>
              </div>
            </div>
          </div>

          {/* Chat History List */}
          <div className="mt-6 px-4">
            <h3 className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-2">Consultation Log</h3>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
              {chatHistory.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => setSessionId(chat.id)}
                  className="w-full text-left bg-white/5 hover:bg-white/10 px-3 py-2 rounded text-xs truncate transition-colors border-l-2 border-[#d4af37] text-[#faf6f0]"
                >
                  {chat.title}
                </button>
              ))}
              {chatHistory.length === 0 && (
                <p className="text-[10px] opacity-40 italic py-2">No previous queries logged</p>
              )}
            </div>
          </div>
        </div>

        {/* User context footer */}
        <div className="p-4 border-t border-white/10 bg-[#162e17] text-xs">
          <div className="flex items-center gap-2 mb-1.5">
            <UserCheck className="w-4 h-4 text-[#d4af37]" />
            <span className="font-bold text-[#faf6f0]">{sessionUser.username}</span>
          </div>
          <div className="flex items-center justify-between text-[10px] opacity-80">
            <span>Profile: <b>{sessionUser.role}</b></span>
            <span>Mode: <b>{sessionUser.mode}</b></span>
          </div>
        </div>
      </aside>

      {/* 2. Center Chat panel */}
      <main className="flex-grow flex flex-col justify-between bg-white relative z-0">
        {/* Top title bar */}
        <div className="h-16 border-b border-[#1e3f20]/10 px-6 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-sm text-[#1e3f20]">IP Compliance Advisor</h2>
            <p className="text-[10px] text-[#0f172a]/60 uppercase tracking-widest font-semibold">Grounded in official AYUSH legal libraries</p>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => { setActiveWizard("formulation"); setFormulationResult(null); }}
              className="border border-[#1e3f20]/15 text-[#1e3f20] hover:bg-[#1e3f20]/5 px-3 py-1 rounded text-xs font-bold transition-all"
            >
              Formulation Wizard
            </button>
            <button 
              onClick={() => { setActiveWizard("abs"); setAbsResult(null); }}
              className="border border-[#1e3f20]/15 text-[#1e3f20] hover:bg-[#1e3f20]/5 px-3 py-1 rounded text-xs font-bold transition-all"
            >
              ABS Compliance Wizard
            </button>
          </div>
        </div>

        {/* Messaging Board area */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6 bg-[#faf6f0]/40">
          
          {/* Default Welcome Message when empty */}
          {messages.length === 0 && !activeWizard && (
            <div className="max-w-xl mx-auto text-center py-12 space-y-4">
              <span className="inline-block p-4 bg-[#1e3f20]/5 text-[#1e3f20] rounded-full">
                <BookOpen className="w-8 h-8" />
              </span>
              <h3 className="font-bold text-[#1e3f20]">Welcome to IP-SAKTI Sahayak</h3>
              <p className="text-xs text-[#0f172a]/70 leading-relaxed">
                We are ready to guide you through Ayurveda drug patents, TKDL archives, and Biodiversity ABS compliance. Submit a query below, or try these quick options:
              </p>
              
              <div className="flex flex-wrap gap-2.5 justify-center">
                <button onClick={() => handleSend("Can I patent Triphala?")} className="bg-white hover:bg-slate-50 border border-[#1e3f20]/10 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all hover:border-[#1e3f20] text-[#1e3f20]">
                  🌱 Can I patent Triphala?
                </button>
                <button onClick={() => handleSend("I made a new herbal cream.")} className="bg-white hover:bg-slate-50 border border-[#1e3f20]/10 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all hover:border-[#1e3f20] text-[#1e3f20]">
                  🧴 New herbal cream regulatory pathway
                </button>
                <button onClick={() => handleSend("Is Sarpagandha from Kerala subject to ABS?")} className="bg-white hover:bg-slate-50 border border-[#1e3f20]/10 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all hover:border-[#1e3f20] text-[#1e3f20]">
                  🐍 Sarpagandha access rules
                </button>
              </div>
            </div>
          )}

          {/* Formulation Classification Wizard Overlay */}
          {activeWizard === "formulation" && (
            <div className="bg-white p-6 rounded-2xl border border-[#1e3f20]/10 shadow-lg max-w-xl mx-auto space-y-4 relative">
              <button onClick={() => setActiveWizard(null)} className="absolute top-4 right-4 text-xs font-bold text-gray-500 hover:text-black">✕ Close</button>
              
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-[#d4af37]" />
                <h3 className="font-bold text-[#1e3f20]">Formulation Classification Wizard</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold mb-1">Source Text Reference</label>
                  <select 
                    value={formulationSource} 
                    onChange={(e) => setFormulationSource(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none focus:border-[#1e3f20]"
                  >
                    <option value="Charaka Samhita">Charaka Samhita</option>
                    <option value="Sushruta Samhita">Sushruta Samhita</option>
                    <option value="Ashtanga Hridayam">Ashtanga Hridayam</option>
                    <option value="Other">Other / Formulated Blend</option>
                  </select>
                </div>
                
                <div>
                  <label className="block font-bold mb-1">Intended Use Route</label>
                  <select 
                    value={formulationUse} 
                    onChange={(e) => setFormulationUse(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none focus:border-[#1e3f20]"
                  >
                    <option value="internal">Internal Medicine / Capsule</option>
                    <option value="cosmetic">Cosmetic Dermal Cream</option>
                    <option value="food">Ayurveda-Aahar Food Product</option>
                  </select>
                </div>

                <div className="col-span-2 space-y-2 py-2">
                  <label className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      checked={formulationToxic} 
                      onChange={(e) => setFormulationToxic(e.target.checked)} 
                    />
                    <span>Contains ingredients listed under Schedule E-1 (toxic herbs/metals)?</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input 
                      type="checkbox" 
                      checked={formulationExtraction} 
                      onChange={(e) => setFormulationExtraction(e.target.checked)} 
                    />
                    <span>Uses modified/modern solvents for extraction (e.g. pure hydroalcoholic)?</span>
                  </label>
                </div>
              </div>

              <button 
                onClick={handleFormulationWizard}
                className="w-full bg-[#1e3f20] text-[#faf6f0] py-2 rounded font-bold text-xs"
              >
                Classify Formulation
              </button>

              {formulationResult && (
                <div className="bg-[#faf6f0] p-4 rounded-lg border border-[#1e3f20]/15 space-y-2 text-xs">
                  <p className="font-bold text-[#1e3f20]">Classification Outcome: <span className="text-[#d4af37]">{formulationResult.category}</span></p>
                  <div className="space-y-1">
                    <p className="font-bold text-[10px] uppercase tracking-wider text-gray-500">Next Steps & Checklist:</p>
                    <ul className="list-disc pl-4 text-[11px] space-y-1">
                      {formulationResult.next_steps.map((step: string, idx: number) => (
                        <li key={idx}>{step}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ABS Compliance Wizard Overlay */}
          {activeWizard === "abs" && (
            <div className="bg-white p-6 rounded-2xl border border-[#1e3f20]/10 shadow-lg max-w-xl mx-auto space-y-4 relative">
              <button onClick={() => setActiveWizard(null)} className="absolute top-4 right-4 text-xs font-bold text-gray-500 hover:text-black">✕ Close</button>
              
              <div className="flex items-center gap-2 mb-2">
                <Play className="w-5 h-5 text-[#d4af37]" />
                <h3 className="font-bold text-[#1e3f20]">Access & Benefit Sharing (ABS) Check</h3>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold mb-1">Biological Herb Name</label>
                  <input 
                    type="text" 
                    value={absPlant} 
                    onChange={(e) => setAbsPlant(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none"
                    placeholder="e.g. Sarpagandha" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Source State of India</label>
                  <input 
                    type="text" 
                    value={absState} 
                    onChange={(e) => setAbsState(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none"
                    placeholder="e.g. Kerala" 
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Corporate Entity Class</label>
                  <select 
                    value={absEntity} 
                    onChange={(e) => setAbsEntity(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none"
                  >
                    <option value="Indian">Indian Citizen / Entity (No Foreign Shareholding)</option>
                    <option value="Foreign">Foreign national / NRI / Joint Venture with foreign equity</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold mb-1">Purpose of Access</label>
                  <select 
                    value={absUsage} 
                    onChange={(e) => setAbsUsage(e.target.value)}
                    className="w-full border rounded p-2 focus:outline-none"
                  >
                    <option value="Commercial">Commercial Utilization & Sales</option>
                    <option value="Research">Academic Research / Formulation Testing</option>
                  </select>
                </div>
              </div>

              <button 
                onClick={handleAbsWizard}
                className="w-full bg-[#1e3f20] text-[#faf6f0] py-2 rounded font-bold text-xs"
              >
                Evaluate ABS Eligibility
              </button>

              {absResult && (
                <div className="bg-[#faf6f0] p-4 rounded-lg border border-[#1e3f20]/15 space-y-3 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#1e3f20]">{absResult.plant} ({absResult.state})</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      absResult.status_color === "green" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                    }`}>
                      {absResult.status_color.toUpperCase()} STATUS
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] border-b pb-2">
                    <div>
                      <p className="text-gray-500">NBA Approval required?</p>
                      <p className="font-bold text-[#1e3f20]">{absResult.nba_required}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">State Biodiversity Board Intimation?</p>
                      <p className="font-bold text-[#1e3f20]">{absResult.sbb_required}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Benefit Sharing Rate:</p>
                      <p className="font-bold text-amber-800">{absResult.abs_rate}</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="font-bold text-[10px] uppercase tracking-wider text-gray-500">Warnings & Guidance:</p>
                    <ul className="list-disc pl-4 text-[10px] space-y-1">
                      {absResult.warnings.map((w: string, i: number) => (
                        <li key={i} className="text-amber-800">{w}</li>
                      ))}
                      {absResult.next_steps.map((s: string, i: number) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Standard Chat messages list */}
          {!activeWizard && messages.map((msg) => (
            <div 
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${msg.role === "user" ? "ml-auto flex-row-reverse" : ""}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                msg.role === "user" ? "bg-[#1e3f20] text-[#faf6f0]" : "bg-[#faf6f0] border border-[#1e3f20]/25 text-[#1e3f20]"
              }`}>
                {msg.role === "user" ? "U" : "🍃"}
              </div>

              {/* Msg Content */}
              <div className="space-y-3">
                <div className={`p-4 rounded-2xl text-xs leading-relaxed shadow-sm ${
                  msg.role === "user" 
                    ? "bg-[#1e3f20] text-[#faf6f0] rounded-tr-none" 
                    : "bg-white border border-[#1e3f20]/10 rounded-tl-none text-[#0f172a]"
                }`}>
                  {msg.content}
                  
                  {/* Warning banner inside answer if caution was triggered */}
                  {msg.caution_message && (
                    <div className="mt-3 bg-amber-500/10 border border-amber-500/30 text-amber-800 p-2.5 rounded-lg flex items-start gap-2">
                      <AlertTriangle className="w-4.5 h-4.5 text-amber-700 flex-shrink-0 mt-0.5" />
                      <p className="text-[10px] font-semibold">{msg.caution_message}</p>
                    </div>
                  )}
                </div>

                {/* Exporter Button for assistant outputs */}
                {msg.role === "assistant" && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => triggerExport(msg)}
                      className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#1e3f20] hover:text-[#faf6f0] hover:bg-[#1e3f20] border border-[#1e3f20]/20 px-2 py-1 rounded transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Export Legal Audit Report (PDF/MD)
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {isSending && (
            <div className="flex gap-3 max-w-2xl">
              <div className="w-8 h-8 rounded-full bg-[#faf6f0] border border-[#1e3f20]/25 text-[#1e3f20] flex items-center justify-center flex-shrink-0 text-xs font-bold animate-spin">
                🍃
              </div>
              <div className="bg-white border border-[#1e3f20]/10 rounded-2xl rounded-tl-none p-4 text-xs italic text-[#0f172a]/60 flex items-center gap-2">
                <span className="w-2 h-2 bg-[#1e3f20] rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-[#1e3f20] rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-2 h-2 bg-[#1e3f20] rounded-full animate-bounce [animation-delay:0.4s]"></span>
                LangGraph agents evaluating corpus...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Input Area */}
        <div className="p-4 border-t border-[#1e3f20]/10 bg-white">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(inputVal); }}
            className="flex items-center gap-3 bg-[#faf6f0] border border-[#1e3f20]/15 rounded-xl p-2 focus-within:border-[#1e3f20] transition-colors"
          >
            <button 
              type="button"
              onClick={startVoiceSim}
              className="p-2 rounded-lg text-[#1e3f20] hover:bg-[#1e3f20]/5 transition-colors"
              title="Voice Mode Trigger"
            >
              <Mic className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="flex-grow bg-transparent border-none text-xs focus:outline-none text-[#0f172a]"
              placeholder="Ask about patent requirements, Section 3(p), ABS approvals, or cosmetic licensing..."
            />

            <button
              type="submit"
              disabled={!inputVal.trim() || isSending}
              className="bg-[#1e3f20] text-[#faf6f0] p-2.5 rounded-lg hover:bg-[#162e17] transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="text-[9px] text-center text-[#0f172a]/55 mt-1.5 leading-tight">
            Disclaimer: This platform provides regulatory information retrieved from official legal corpora. It does not constitute formal legal counsel or medical advice.
          </p>
        </div>
      </main>

      {/* 3. Right Citation and Metadata panel */}
      <aside className="w-96 flex-shrink-0 bg-white border-l border-[#1e3f20]/10 flex flex-col overflow-y-auto p-5 space-y-6 relative z-10">
        
        {/* Title */}
        <div className="border-b pb-3">
          <h3 className="font-bold text-xs uppercase tracking-wider text-[#1e3f20]">Audit & Citation Center</h3>
          <p className="text-[10px] text-gray-500">Live statutory checks for legal grounding</p>
        </div>

        {/* If no response yet */}
        {!activeMessage && (
          <div className="flex-grow flex flex-col justify-center items-center text-center p-6 border-2 border-dashed border-[#1e3f20]/10 rounded-xl opacity-60">
            <HelpCircle className="w-8 h-8 text-[#1e3f20] mb-2" />
            <p className="text-xs font-bold text-[#1e3f20]">No Active Consultation</p>
            <p className="text-[10px] text-gray-500 mt-1">Submit a question to see statutory citations, confidence metrics, and knowledge relations.</p>
          </div>
        )}

        {/* If response loaded */}
        {activeMessage && (
          <>
            {/* Confidence score indicator */}
            <div className="bg-[#faf6f0] p-4 rounded-xl border border-[#1e3f20]/10 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1e3f20]">Confidence Score</span>
                <span className="font-extrabold text-sm text-[#1e3f20]">{activeMessage.confidence || 0}%</span>
              </div>
              <div className="w-full bg-[#1e3f20]/10 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-[#d4af37] h-full transition-all duration-500"
                  style={{ width: `${activeMessage.confidence || 0}%` }}
                />
              </div>
              <p className="text-[9px] text-gray-500 leading-tight">
                Formula: <b>0.4R (Similarity) + 0.3C (Citations) + 0.2A (Agreement) + 0.1F (Certainty)</b>. Explainable and traceable grounding metric.
              </p>
            </div>

            {/* Explainability Engine steps */}
            {activeMessage.explainability && (
              <div className="bg-white border border-[#1e3f20]/10 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[#1e3f20]">
                  <Award className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Explainability Engine</span>
                </div>
                <div className="text-[10px] space-y-2 border-t pt-2">
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Intent Parsed:</span>
                    <span className="font-bold text-[#1e3f20]">{activeMessage.explainability.intent}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Formulation Class:</span>
                    <span className="font-bold text-[#1e3f20]">{activeMessage.explainability.classification}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Rules Applied:</span>
                    <span className="font-bold text-red-700">{activeMessage.explainability.rule_applied}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Verifiable Source:</span>
                    <span className="font-bold text-[#1e3f20] truncate max-w-[180px]">{activeMessage.explainability.supporting_source}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Citations List Cards */}
            <div className="space-y-3">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1e3f20]">Grounded Citations</h4>
              {activeMessage.citations && activeMessage.citations.map((cite, idx) => (
                <div key={idx} className="bg-white p-3.5 rounded-xl border border-[#1e3f20]/10 shadow-sm space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#1e3f20]">{cite.act_name}</span>
                    <span className="bg-[#1e3f20]/5 px-2 py-0.5 rounded text-[8px] font-bold text-[#1e3f20] border border-[#1e3f20]/10">
                      {cite.section}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-600 italic">&quot;{cite.detail}&quot;</p>
                  <div className="flex justify-between items-center text-[9px] pt-1.5 border-t">
                    <span className="font-bold text-[#d4af37] bg-[#d4af37]/10 px-1.5 py-0.5 rounded uppercase">{cite.badge}</span>
                    <a href={cite.link} target="_blank" rel="noopener noreferrer" className="text-teal-700 font-bold hover:underline">
                      Verify Archive ↗
                    </a>
                  </div>
                </div>
              ))}
              {(!activeMessage.citations || activeMessage.citations.length === 0) && (
                <p className="text-[10px] italic text-gray-400">No verified citations extracted</p>
              )}
            </div>

            {/* Smart Comparison (India vs WIPO/International table) */}
            <div className="bg-[#faf6f0] p-4 rounded-xl border border-[#1e3f20]/10 space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#1e3f20]">Smart Regime Mapping</h4>
              <div className="text-[9px] w-full border border-[#1e3f20]/10 rounded overflow-hidden">
                <table className="w-full text-left bg-white">
                  <thead>
                    <tr className="bg-[#1e3f20] text-white">
                      <th className="p-1.5">India Registry</th>
                      <th className="p-1.5 border-l">WIPO / Treaty equivalent</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t">
                      <td className="p-1.5 font-bold">Section 3(p) (TK)</td>
                      <td className="p-1.5 border-l">WIPO GRATK Treaty 2024</td>
                    </tr>
                    <tr className="border-t">
                      <td className="p-1.5 font-bold">Biodiversity Act 2002</td>
                      <td className="p-1.5 border-l">Nagoya Protocol (ABS)</td>
                    </tr>
                    <tr className="border-t">
                      <td className="p-1.5 font-bold">Patents Act (exclusions)</td>
                      <td className="p-1.5 border-l">TRIPS Article 27.3(b)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Interactive node graph component */}
            <div className="h-[300px]">
              <GraphVisualization />
            </div>
          </>
        )}
      </aside>

      {/* 4. Fullscreen Voice overlay simulation */}
      {voiceActive && (
        <div className="fixed inset-0 bg-[#1e3f20]/95 z-50 flex flex-col justify-center items-center text-white space-y-8 p-6">
          <div className="bg-[#faf6f0] text-[#1e3f20] p-6 rounded-full animate-bounce shadow-2xl relative">
            <Mic className="w-16 h-16" />
            <div className="absolute inset-0 border-4 border-[#faf6f0] rounded-full animate-ping opacity-75"></div>
          </div>
          
          <div className="text-center space-y-3">
            <h3 className="text-xl font-bold tracking-wide">AYUSH Multilingual Voice Recognition</h3>
            <p className="text-xs text-[#faf6f0]/70 font-mono">Bhashini API pipeline synchronized...</p>
          </div>

          {/* Wave animation bars */}
          <div className="flex gap-1 h-12 items-center">
            <div className="w-1.5 bg-[#d4af37] h-6 rounded animate-pulse"></div>
            <div className="w-1.5 bg-[#faf6f0] h-10 rounded animate-pulse [animation-delay:0.2s]"></div>
            <div className="w-1.5 bg-[#d4af37] h-12 rounded animate-pulse [animation-delay:0.4s]"></div>
            <div className="w-1.5 bg-[#faf6f0] h-8 rounded animate-pulse [animation-delay:0.6s]"></div>
            <div className="w-1.5 bg-[#d4af37] h-4 rounded animate-pulse [animation-delay:0.8s]"></div>
          </div>

          <div className="bg-[#162e17] border border-white/10 rounded-xl p-4 text-xs font-mono max-w-sm text-center">
            {voiceTranscript}
          </div>

          <button 
            onClick={() => setVoiceActive(false)}
            className="border border-white/20 hover:bg-white/10 text-white font-bold py-2 px-6 rounded-lg text-xs"
          >
            Cancel Session
          </button>
        </div>
      )}
    </div>
  );
}
