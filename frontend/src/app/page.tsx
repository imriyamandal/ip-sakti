"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowRight, Sparkles, Shield, Cpu, 
  BarChart3, Layers, CheckCircle2, FileCheck, 
  Database, Play, ChevronRight, X, Lock, 
  User, Mail, Eye, EyeOff, Briefcase, Scale,
  Check, ArrowUpRight, HelpCircle, Activity, Globe
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiFetch } from "@/lib/api";

const CONSULTATION_ROLES = [
  { value: "Startup Founder", label: "Startup Founder (AYUSH MSME / Innovator)" },
  { value: "Legal Researcher", label: "Legal Researcher / IP Scholar" },
  { value: "Student", label: "Student / Academic Researcher" },
  { value: "Farmer/Cultivator", label: "Farmer / Botanical Cultivator" },
  { value: "Ayurveda Practitioner", label: "Ayurveda Practitioner (Vaidya / AYUSH Doctor)" },
  { value: "MSME", label: "MSME Formulation Manufacturer" },
  { value: "Exporter", label: "AYUSH Exporter / International Trader" },
  { value: "IP Professional/Attorney", label: "IP Professional / Patent Attorney" },
  { value: "Research Institution", label: "Research Institution (CSIR / CCRAS / University)" },
  { value: "Other", label: "Other / General Regulatory Inquirer" }
];

export default function MinimalSaaSWebsite() {
  const router = useRouter();

  // Product Preview State
  const [previewTab, setPreviewTab] = useState<"analysis" | "graph" | "audit">("analysis");

  // Auth Modal State
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");

  // Sign In Form State
  const [loginIdent, setLoginIdent] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Sign Up Form State
  const [fullName, setFullName] = useState("");
  const [signupUsername, setSignupUsername] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupConfirmPass, setSignupConfirmPass] = useState("");
  const [signupRole, setSignupRole] = useState("Startup Founder");
  const [signupJurisdiction, setSignupJurisdiction] = useState<"India" | "International" | "Both">("Both");
  const [showSignupPass, setShowSignupPass] = useState(false);

  // Forgot Password State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotNewPass, setForgotNewPass] = useState("");
  const [forgotStep, setForgotStep] = useState<"request" | "reset">("request");
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotError, setForgotError] = useState("");

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Handle Real Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!loginIdent.trim() || !loginPass) {
      setError("Please enter your username/email and password.");
      return;
    }
    setIsLoading(true);

    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username_or_email: loginIdent.trim(),
          password: loginPass
        })
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("user_id", String(data.user_id));
        localStorage.setItem("username", data.username);
        localStorage.setItem("full_name", data.full_name || data.username);
        localStorage.setItem("email", data.email || "");
        localStorage.setItem("role", data.role);
        localStorage.setItem("jurisdiction_pref", data.jurisdiction_pref || "Both");
        localStorage.setItem("permitted_jurisdictions", JSON.stringify(data.permitted_jurisdictions || ["India", "International"]));
        localStorage.setItem("preferred_language", data.preferred_language || "en");
        localStorage.setItem("is_admin", String(data.is_admin || false));

        router.push("/dashboard");
      } else {
        const errData = await res.json();
        setError(errData.detail || "Invalid credentials. Please verify your username and password.");
      }
    } catch {
      setError("Unable to connect to backend service. Please ensure the server is active on port 8000.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Real Registration
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!fullName.trim() || !signupUsername.trim() || !signupEmail.trim() || !signupPassword) {
      setError("Please fill in all required fields.");
      return;
    }

    if (signupPassword !== signupConfirmPass) {
      setError("Passwords do not match. Please verify.");
      return;
    }

    if (signupPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          username: signupUsername.trim(),
          email: signupEmail.trim(),
          password: signupPassword,
          confirm_password: signupConfirmPass,
          role: signupRole,
          jurisdiction_pref: signupJurisdiction,
          preferred_language: "en"
        })
      });

      if (res.ok) {
        const data = await res.json();
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("user_id", String(data.user_id));
        localStorage.setItem("username", data.username);
        localStorage.setItem("full_name", data.full_name || data.username);
        localStorage.setItem("email", data.email || "");
        localStorage.setItem("role", data.role);
        localStorage.setItem("jurisdiction_pref", data.jurisdiction_pref || "Both");
        localStorage.setItem("permitted_jurisdictions", JSON.stringify(data.permitted_jurisdictions || ["India", "International"]));
        localStorage.setItem("preferred_language", data.preferred_language || "en");
        localStorage.setItem("is_admin", String(data.is_admin || false));

        router.push("/dashboard");
      } else {
        const errData = await res.json();
        setError(errData.detail || "Registration failed. Please check your information.");
      }
    } catch {
      setError("Unable to connect to backend service. Please check your network connection.");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Password Reset Request
  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");
    setForgotMsg("");

    if (forgotStep === "request") {
      if (!forgotEmail.trim()) {
        setForgotError("Please enter your registered email address.");
        return;
      }
      try {
        const res = await apiFetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: forgotEmail.trim() })
        });
        const data = await res.json();
        setForgotMsg(data.message || "Reset verification instructions generated.");
        setForgotCode(data.dev_code || "IPSAKTI-RESET-2026");
        setForgotStep("reset");
      } catch {
        setForgotError("Network error. Please try again.");
      }
    } else {
      if (!forgotCode.trim() || !forgotNewPass) {
        setForgotError("Please enter the verification code and your new password.");
        return;
      }
      try {
        const res = await apiFetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: forgotEmail.trim(),
            reset_code: forgotCode.trim(),
            new_password: forgotNewPass
          })
        });
        if (res.ok) {
          setShowForgotModal(false);
          setSuccessMsg("Password reset successfully! Please log in with your new credentials.");
          setAuthMode("signin");
          setShowAuthModal(true);
          setForgotStep("request");
          setForgotEmail("");
          setForgotNewPass("");
        } else {
          const data = await res.json();
          setForgotError(data.detail || "Failed to reset password.");
        }
      } catch {
        setForgotError("Network error. Please try again.");
      }
    }
  };

  const openAuth = (mode: "signin" | "signup") => {
    setAuthMode(mode);
    setError("");
    setSuccessMsg("");
    setShowAuthModal(true);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#141E18] font-sans antialiased selection:bg-[#123B2A]/15 selection:text-[#123B2A] flex flex-col justify-between">
      
      {/* =========================================================================
          1. HEADER / NAVIGATION
      ========================================================================= */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#DCE8DF]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <div className="h-9 w-9 rounded-xl bg-[#123B2A] flex items-center justify-center text-[#C6A15B] font-semibold text-sm shadow-xs border border-[#C6A15B]/30">
              <Scale className="h-4 w-4 text-[#C6A15B]" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-extrabold text-base tracking-tight text-[#123B2A]">
                IP-SAKTI
              </span>
              <span className="text-[10px] text-[#8C6D23] uppercase tracking-wider font-extrabold hidden sm:inline bg-[#EEF4EF] px-2 py-0.5 rounded-full border border-[#DCE8DF]">
                Sahayak
              </span>
            </div>
          </div>

          {/* Clean Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-[#526359]">
            <a href="#product" className="hover:text-[#123B2A] transition-colors">Product</a>
            <a href="#showcase" className="hover:text-[#123B2A] transition-colors">Solutions</a>
            <a href="#workflow" className="hover:text-[#123B2A] transition-colors">How it works</a>
            <a href="#capabilities" className="hover:text-[#123B2A] transition-colors">Capabilities</a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => openAuth("signin")}
              className="text-sm font-semibold text-[#526359] hover:text-[#123B2A] px-3.5 py-2 transition-colors cursor-pointer"
            >
              Sign in
            </button>
            <button
              onClick={() => openAuth("signup")}
              className="text-sm font-bold bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2.5 rounded-xl transition-all shadow-xs hover:shadow active:scale-[0.99] flex items-center gap-1.5 cursor-pointer border border-[#C6A15B]/30"
            >
              <span>Get started</span>
              <ArrowRight className="h-3.5 w-3.5 text-inherit" />
            </button>
          </div>

        </div>
      </header>

      {/* =========================================================================
          2. HERO SECTION
      ========================================================================= */}
      <main className="flex-1">
        <section className="pt-20 pb-16 px-6 max-w-7xl mx-auto text-center">
          
          {/* Eyebrow Badge */}
          <motion.div 
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EEF4EF] border border-[#C5D8C9] shadow-2xs mb-8"
          >
            <span className="h-2 w-2 rounded-full bg-[#2E6B4E] animate-pulse" />
            <span className="text-xs font-bold text-[#123B2A]">Ayurvedic Regulatory Intelligence 2.0</span>
            <Sparkles className="h-3 w-3 text-[#C6A15B]" />
          </motion.div>

          {/* Hero Headline */}
          <motion.h1 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-5xl sm:text-7xl lg:text-[84px] font-extrabold tracking-[-0.035em] text-[#123B2A] leading-[1.05] max-w-4xl mx-auto"
          >
            Build something remarkable with AI.
          </motion.h1>

          {/* Supporting Paragraph */}
          <motion.p 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 text-lg sm:text-xl text-[#526359] max-w-2xl mx-auto font-normal leading-relaxed"
          >
            Navigate Ayurveda patentability, CDSCO Rule 158-B licensing, and Biodiversity ABS compliance with verified statutory grounding and zero hallucination.
          </motion.p>

          {/* Hero CTAs */}
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <button
              onClick={() => openAuth("signup")}
              className="text-base font-bold bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-7 py-3.5 rounded-2xl transition-all shadow-sm hover:shadow-md active:scale-[0.99] flex items-center gap-2 cursor-pointer border border-[#C6A15B]/40"
            >
              <span>Get started free</span>
              <ArrowRight className="h-4 w-4 text-inherit" />
            </button>

            <a
              href="#product"
              className="text-base font-semibold bg-white hover:bg-[#EEF4EF] text-[#123B2A] border border-[#DCE8DF] px-6 py-3.5 rounded-2xl transition-all shadow-2xs flex items-center gap-2"
            >
              <Play className="h-3.5 w-3.5 fill-current text-[#C6A15B]" />
              <span>See live demo</span>
            </a>
          </motion.div>

          {/* =========================================================================
              3. REALISTIC PRODUCT INTERFACE PREVIEW (Visual Hero)
          ========================================================================= */}
          <motion.div 
            id="product"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="mt-16 bg-white rounded-3xl border border-[#DCE8DF] shadow-[0_24px_64px_-12px_rgba(18,59,42,0.12)] overflow-hidden text-left"
          >
            {/* Mockup Header Bar */}
            <div className="px-6 py-4 border-b border-[#EEF4EF] bg-[#FCFBF7] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 rounded-full bg-[#123B2A]/20" />
                <div className="h-3 w-3 rounded-full bg-[#C6A15B]/40" />
                <div className="h-3 w-3 rounded-full bg-[#2E6B4E]/30" />
                <span className="ml-3 text-xs font-mono text-[#718078]">app.ip-sakti.gov.in/workspace</span>
              </div>

              {/* Interactive Preview Tabs */}
              <div className="flex items-center gap-1 bg-[#EEF4EF] p-1 rounded-xl text-xs font-semibold">
                <button 
                  onClick={() => setPreviewTab("analysis")}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewTab === "analysis" ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs font-bold" : "text-[#526359] hover:text-[#123B2A]"}`}
                >
                  Synthesis
                </button>
                <button 
                  onClick={() => setPreviewTab("graph")}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewTab === "graph" ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs font-bold" : "text-[#526359] hover:text-[#123B2A]"}`}
                >
                  Knowledge Graph
                </button>
                <button 
                  onClick={() => setPreviewTab("audit")}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${previewTab === "audit" ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs font-bold" : "text-[#526359] hover:text-[#123B2A]"}`}
                >
                  Audit Trail
                </button>
              </div>
            </div>

            {/* Mockup Body Content */}
            <div className="p-6 lg:p-8 bg-white min-h-[380px]">
              
              {previewTab === "analysis" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Live Inquiry State */}
                  <div className="lg:col-span-8 space-y-6">
                    <div className="p-5 rounded-2xl bg-[#FCFBF7] border border-[#DCE8DF] space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#123B2A] flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" /> Statutory Analysis Complete
                        </span>
                        <span className="text-[#8C6D23] font-mono font-bold bg-[#FBF9F3] px-2 py-0.5 rounded border border-[#C6A15B]/30">Session: AYUSH-2026-089</span>
                      </div>
                      <h3 className="text-base font-extrabold text-[#123B2A]">
                        Can a polyherbal formulation containing Ashwagandha and Pippali obtain patent grant in India?
                      </h3>
                      <p className="text-sm text-[#2C3A33] leading-relaxed">
                        Under Indian patent law (<strong className="text-[#123B2A]">Patents Act, 1970 Section 3(p)</strong>), an invention which in effect is traditional knowledge or an aggregation of known properties of traditionally known components is not patentable. However, if synergism is empirically substantiated over individual herbs, compliance with <strong className="text-[#123B2A]">Section 3(e)</strong> and <strong className="text-[#123B2A]">NBA Form III</strong> applies.
                      </p>
                    </div>

                    {/* Verified Citations List */}
                    <div className="space-y-2">
                      <span className="text-xs font-bold text-[#8C6D23] uppercase tracking-wider block">
                        Verified Statutory Sources
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3.5 rounded-xl border border-[#C6A15B]/30 hover:border-[#C6A15B] transition-all bg-[#FBF9F3] flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-[#EEF4EF] text-[#123B2A]">
                            <FileCheck className="h-4 w-4 text-[#123B2A]" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#123B2A]">Patents Act, 1970</div>
                            <div className="text-[11px] text-[#526359] font-medium">Section 3(p) • Traditional Knowledge Exemption</div>
                          </div>
                        </div>

                        <div className="p-3.5 rounded-xl border border-[#C6A15B]/30 hover:border-[#C6A15B] transition-all bg-[#FBF9F3] flex items-start gap-3">
                          <div className="p-2 rounded-lg bg-[#EEF4EF] text-[#123B2A]">
                            <Database className="h-4 w-4 text-[#123B2A]" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#123B2A]">Biological Diversity Act, 2002</div>
                            <div className="text-[11px] text-[#526359] font-medium">Section 6(1) • Mandatory NBA Prior Approval</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Key Metric Gauges */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="p-5 rounded-2xl bg-[#FCFBF7] border border-[#DCE8DF] shadow-xs space-y-4">
                      <div className="text-xs font-bold text-[#718078] uppercase">Confidence Score</div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-extrabold tracking-tight text-[#123B2A]">99.4%</span>
                        <span className="text-xs text-[#123B2A] bg-[#EEF4EF] px-2 py-0.5 rounded-full font-bold border border-[#C5D8C9]">Authoritative</span>
                      </div>
                      <div className="w-full bg-[#E2ECE5] h-2 rounded-full overflow-hidden">
                        <div className="bg-gradient-to-r from-[#123B2A] to-[#2E6B4E] h-full w-[99.4%]" />
                      </div>
                      <div className="text-[11px] text-[#526359]">
                        Zero hallucination threshold met. Verified against official statutory gazettes.
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#EEF4EF] border border-[#DCE8DF] space-y-2">
                      <div className="text-xs font-bold text-[#123B2A] flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-[#2E6B4E]" />
                        <span>Audit Trail Timestamped</span>
                      </div>
                      <p className="text-xs text-[#526359]">
                        Cryptographically immutable verification record indexed in SQLite / PostgreSQL.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {previewTab === "graph" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#EEF4EF]">
                    <div className="text-xs font-bold text-[#123B2A]">Statutory Cross-Link Matrix</div>
                    <span className="text-xs text-[#8C6D23] font-semibold">5 nodes, 8 relationships identified</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 rounded-2xl bg-[#FCFBF7] border border-[#DCE8DF] space-y-2">
                      <span className="text-xs font-bold text-[#123B2A] bg-[#EEF4EF] px-2 py-0.5 rounded-md border border-[#DCE8DF]">BOTANICAL</span>
                      <div className="text-sm font-bold text-[#123B2A]">Withania somnifera (Ashwagandha)</div>
                      <p className="text-xs text-[#526359]">Classical Rasayana herb recorded in Charaka Samhita.</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FCFBF7] border border-[#DCE8DF] space-y-2">
                      <span className="text-xs font-bold text-[#8C6D23] bg-[#FBF9F3] px-2 py-0.5 rounded-md border border-[#C6A15B]/30">STATUTE</span>
                      <div className="text-sm font-bold text-[#123B2A]">Biological Diversity Act, 2002</div>
                      <p className="text-xs text-[#526359]">Section 3(2) &amp; Section 7 commercial utilization notice.</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#FCFBF7] border border-[#DCE8DF] space-y-2">
                      <span className="text-xs font-bold text-[#123B2A] bg-[#EEF4EF] px-2 py-0.5 rounded-md border border-[#DCE8DF]">LICENSING</span>
                      <div className="text-sm font-bold text-[#123B2A]">CDSCO Rule 158-B(1)</div>
                      <p className="text-xs text-[#526359]">Classical Ayurvedic drug manufacturing authorization path.</p>
                    </div>
                  </div>
                </div>
              )}

              {previewTab === "audit" && (
                <div className="space-y-3 font-mono text-xs">
                  <div className="p-3 bg-[#FCFBF7] rounded-xl border border-[#DCE8DF] flex items-center justify-between">
                    <span className="text-[#526359]">2026-09-03T15:19:12Z • INTENT_ROUTER</span>
                    <span className="text-[#123B2A] font-bold">Patentability &amp; ABS Routed</span>
                  </div>
                  <div className="p-3 bg-[#FCFBF7] rounded-xl border border-[#DCE8DF] flex items-center justify-between">
                    <span className="text-[#526359]">2026-09-03T15:19:13Z • RAG_RETRIEVAL</span>
                    <span className="text-[#8C6D23] font-bold">8 Official Statutory Chunks Loaded</span>
                  </div>
                  <div className="p-3 bg-[#FCFBF7] rounded-xl border border-[#DCE8DF] flex items-center justify-between">
                    <span className="text-[#526359]">2026-09-03T15:19:14Z • COMPLIANCE_CHECK</span>
                    <span className="text-[#2E6B4E] font-bold">NBA Form III Compliance Mandated</span>
                  </div>
                </div>
              )}

            </div>
          </motion.div>

        </section>

        {/* =========================================================================
            4. SOCIAL PROOF / TRUST SECTION
        ========================================================================= */}
        <section className="py-16 border-y border-[#DCE8DF] bg-[#F7F3E9] text-center">
          <div className="max-w-7xl mx-auto px-6">
            <p className="text-xs font-bold text-[#8C6D23] uppercase tracking-widest mb-8">
              Trusted by research institutions, innovators &amp; legal practitioners
            </p>

            <div className="flex flex-wrap items-center justify-center gap-10 sm:gap-16 opacity-75 grayscale hover:grayscale-0 transition-all text-xs sm:text-sm font-extrabold tracking-tight text-[#123B2A]">
              <span>MINISTRY OF AYUSH</span>
              <span>CSIR-TKDL DIGITAL REPOSITORY</span>
              <span>NATIONAL BIODIVERSITY AUTHORITY</span>
              <span>CDSCO AYUSH FACILITATION</span>
              <span>WIPO GRATK TREATY (2024)</span>
            </div>

            <div className="mt-12 max-w-2xl mx-auto">
              <p className="text-base text-[#526359] italic">
                &ldquo;The cleanest, most authoritative regulatory intelligence system we have deployed. It translates complex legal acts into instant statutory clarity.&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* =========================================================================
            5. PRODUCT SHOWCASE (Alternating Left/Right Grid)
        ========================================================================= */}
        <section id="showcase" className="py-24 max-w-7xl mx-auto px-6 space-y-24">
          
          {/* Showcase Item 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold text-[#8C6D23] uppercase tracking-wider">
                Autonomous Legal Synthesis
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#123B2A]">
                Understand statutory compliance in seconds.
              </h2>
              <p className="text-base text-[#526359] leading-relaxed">
                Analyze Ayurvedic patentability, Biological Diversity Act access conditions, and CDSCO Rule 158-B manufacturing pathways without reading hundreds of gazette pages.
              </p>
              <div 
                onClick={() => openAuth("signup")}
                className="pt-2 flex items-center gap-2 text-sm font-bold text-[#123B2A] hover:text-[#0B281C] cursor-pointer transition-colors"
              >
                <span>Launch compliance analyzer</span>
                <ArrowRight className="h-4 w-4 text-[#C6A15B]" />
              </div>
            </div>

            <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-[#DCE8DF] shadow-[0_8px_24px_rgba(18,59,42,0.06)]">
              <div className="space-y-3 font-mono text-xs">
                <div className="p-3.5 bg-[#FCFBF7] rounded-2xl border border-[#DCE8DF] flex items-center justify-between">
                  <span className="text-[#526359] font-medium">Rule 158-B(1) Evaluation</span>
                  <span className="text-[#123B2A] font-bold">Classical Ayurvedic Medicine</span>
                </div>
                <div className="p-3.5 bg-[#FCFBF7] rounded-2xl border border-[#DCE8DF] flex items-center justify-between">
                  <span className="text-[#526359] font-medium">NBA Section 3/7 Requirement</span>
                  <span className="text-[#8C6D23] font-bold">SBB Form I Intimation Required</span>
                </div>
                <div className="p-3.5 bg-[#FCFBF7] rounded-2xl border border-[#DCE8DF] flex items-center justify-between">
                  <span className="text-[#526359] font-medium">Prior Art Similarity Index</span>
                  <span className="text-[#2E6B4E] font-bold">0.92 (Grounded in Charaka Samhita)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Showcase Item 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 lg:order-1 order-2 bg-white p-6 rounded-3xl border border-[#DCE8DF] shadow-[0_8px_24px_rgba(18,59,42,0.06)]">
              <div className="p-6 rounded-2xl bg-[#EEF4EF] border border-[#C5D8C9] space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#123B2A]">Multilingual Cross-Translation</span>
                  <span className="text-[#123B2A] font-extrabold bg-white px-2.5 py-1 rounded-full border border-[#DCE8DF]">10 Indian Languages</span>
                </div>
                <p className="text-xs text-[#2C3A33] leading-relaxed">
                  Queries in Hindi (हिंदी), Bengali (বাংলা), Tamil (தமிழ்), Telugu, Marathi, or Gujarati are normalized and grounded into authentic statutory citations automatically.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 lg:order-2 order-1 space-y-4">
              <span className="text-xs font-bold text-[#8C6D23] uppercase tracking-wider">
                Linguistic Accessibility
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#123B2A]">
                Consult across regional languages.
              </h2>
              <p className="text-base text-[#526359] leading-relaxed">
                Empower grassroot vaidyas, MSME entrepreneurs, and botanical cultivators to query regulations in their regional mother tongue with verified accuracy.
              </p>
            </div>
          </div>

        </section>

        {/* =========================================================================
            6. CAPABILITIES / FEATURES (Minimal 4-Column Grid)
        ========================================================================= */}
        <section id="capabilities" className="py-20 border-t border-[#DCE8DF] bg-white">
          <div className="max-w-7xl mx-auto px-6">
            
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
              <h2 className="text-3xl font-extrabold tracking-tight text-[#123B2A]">
                Engineered for statutory precision.
              </h2>
              <p className="text-base text-[#526359]">
                Every component is purpose-built to deliver evidence-backed certainty in regulatory compliance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              
              <div className="space-y-3 bg-[#FCFBF7] p-5 rounded-2xl border border-[#DCE8DF]/70">
                <div className="h-10 w-10 rounded-xl bg-[#EEF4EF] border border-[#DCE8DF] flex items-center justify-center text-[#123B2A]">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#123B2A]">Intelligent Automation</h3>
                <p className="text-sm text-[#526359] leading-relaxed">
                  Automate formulation licensing checks and prior art discovery with multi-agent orchestration.
                </p>
              </div>

              <div className="space-y-3 bg-[#FCFBF7] p-5 rounded-2xl border border-[#DCE8DF]/70">
                <div className="h-10 w-10 rounded-xl bg-[#EEF4EF] border border-[#DCE8DF] flex items-center justify-center text-[#123B2A]">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#123B2A]">Real-Time Insights</h3>
                <p className="text-sm text-[#526359] leading-relaxed">
                  Receive instant legal interpretations grounded verbatim in official gazettes and Acts.
                </p>
              </div>

              <div className="space-y-3 bg-[#FCFBF7] p-5 rounded-2xl border border-[#DCE8DF]/70">
                <div className="h-10 w-10 rounded-xl bg-[#EEF4EF] border border-[#DCE8DF] flex items-center justify-center text-[#123B2A]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#123B2A]">Smart Decisions</h3>
                <p className="text-sm text-[#526359] leading-relaxed">
                  Convert dense statutory provisions into structured licensing roadmaps and downloadable reports.
                </p>
              </div>

              <div className="space-y-3 bg-[#FCFBF7] p-5 rounded-2xl border border-[#DCE8DF]/70">
                <div className="h-10 w-10 rounded-xl bg-[#EEF4EF] border border-[#DCE8DF] flex items-center justify-center text-[#123B2A]">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-[#123B2A]">Secure by Design</h3>
                <p className="text-sm text-[#526359] leading-relaxed">
                  Strict user data isolation, salted PBKDF2 hashing, and prompt-injection defenses.
                </p>
              </div>

            </div>
          </div>
        </section>

        {/* =========================================================================
            7. HOW IT WORKS (3-Step Horizontal Flow)
        ========================================================================= */}
        <section id="workflow" className="py-24 max-w-7xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto mb-16 space-y-3">
            <span className="text-xs font-bold text-[#8C6D23] uppercase tracking-wider">Workflow</span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#123B2A]">How it works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            <div className="p-8 rounded-3xl bg-white border border-[#DCE8DF] shadow-xs space-y-4">
              <span className="text-3xl font-extrabold text-[#C6A15B] font-mono">01</span>
              <h3 className="text-xl font-bold text-[#123B2A]">Connect</h3>
              <p className="text-sm text-[#526359] leading-relaxed">
                Input your polyherbal formulation ingredients, patent claim, or biodiversity inquiry.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-[#DCE8DF] shadow-xs space-y-4">
              <span className="text-3xl font-extrabold text-[#C6A15B] font-mono">02</span>
              <h3 className="text-xl font-bold text-[#123B2A]">Analyze</h3>
              <p className="text-sm text-[#526359] leading-relaxed">
                The multi-agent graph cross-references India Code, CDSCO Rule 158-B, and NBA regulations.
              </p>
            </div>

            <div className="p-8 rounded-3xl bg-white border border-[#DCE8DF] shadow-xs space-y-4">
              <span className="text-3xl font-extrabold text-[#C6A15B] font-mono">03</span>
              <h3 className="text-xl font-bold text-[#123B2A]">Act</h3>
              <p className="text-sm text-[#526359] leading-relaxed">
                Receive verifiable legal citations, confidence metrics, and download formal PDF compliance reports.
              </p>
            </div>

          </div>
        </section>

        {/* =========================================================================
            8. BOTTOM CONVERSION CTA
        ========================================================================= */}
        <section className="py-24 bg-[#0B281C] text-white text-center relative overflow-hidden">
          <div className="max-w-4xl mx-auto px-6 space-y-6 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center mx-auto border border-[#C6A15B]/30 shadow-xs">
              <Scale className="w-6 h-6" />
            </div>
            <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F7F3E9]">
              Ready to experience regulatory intelligence?
            </h2>
            <p className="text-base text-[#DCE8DF] max-w-xl mx-auto">
              Join innovators, researchers, and AYUSH MSMEs navigating statutory compliance with confidence.
            </p>
            <div className="pt-4 flex justify-center">
              <button
                onClick={() => openAuth("signup")}
                className="text-base font-bold bg-[#C6A15B] hover:bg-[#D4AF37] text-[#0B281C] px-8 py-4 rounded-2xl transition-all shadow-md active:scale-[0.99] flex items-center gap-2 cursor-pointer"
              >
                <span>Get started free</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================================
          9. MINIMAL FOOTER
      ========================================================================= */}
      <footer className="py-12 border-t border-[#DCE8DF] bg-[#FAF8F5] text-xs text-[#718078]">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#123B2A]">IP-SAKTI SAHAYAK</span>
            <span>•</span>
            <span>Multilingual Regulatory Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#product" className="hover:text-[#123B2A]">Product</a>
            <a href="#workflow" className="hover:text-[#123B2A]">Architecture</a>
            <a href="/docs" target="_blank" className="hover:text-[#123B2A]">API Docs</a>
          </div>
        </div>
      </footer>

      {/* =========================================================================
          10. AUTH MODAL (Sign In & Sign Up Drawer)
      ========================================================================= */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-3xl border border-[#DCE8DF] shadow-2xl max-w-md w-full p-8 relative overflow-hidden"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowAuthModal(false)}
                className="absolute top-6 right-6 p-1.5 rounded-full hover:bg-[#EEF4EF] text-[#718078] hover:text-[#123B2A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Modal Header */}
              <div className="space-y-1 mb-6">
                <div className="flex items-center gap-2 text-xs font-bold text-[#123B2A] mb-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#C6A15B]" />
                  <span>IP-SAKTI Secure Access</span>
                </div>
                <h3 className="text-2xl font-extrabold tracking-tight text-[#123B2A]">
                  {authMode === "signin" ? "Welcome back" : "Create your account"}
                </h3>
                <p className="text-xs text-[#526359]">
                  {authMode === "signin" ? "Enter your credentials to access your workspace." : "Get started with grounded regulatory intelligence."}
                </p>
              </div>

              {/* Tab Switcher */}
              <div className="grid grid-cols-2 bg-[#EEF4EF] p-1 rounded-xl mb-6 text-xs font-bold">
                <button
                  onClick={() => { setAuthMode("signin"); setError(""); }}
                  className={`py-2 rounded-lg transition-all cursor-pointer ${authMode === "signin" ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs font-bold" : "text-[#526359] hover:text-[#123B2A]"}`}
                >
                  Sign in
                </button>
                <button
                  onClick={() => { setAuthMode("signup"); setError(""); }}
                  className={`py-2 rounded-lg transition-all cursor-pointer ${authMode === "signup" ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs font-bold" : "text-[#526359] hover:text-[#123B2A]"}`}
                >
                  Register
                </button>
              </div>

              {/* Error & Success Banners */}
              {error && (
                <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="p-3 mb-4 rounded-xl bg-[#EEF4EF] border border-[#C5D8C9] text-xs text-[#123B2A] font-bold">
                  {successMsg}
                </div>
              )}

              {/* Sign In Form */}
              {authMode === "signin" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-[#141E18] mb-1.5">Username or Email</label>
                    <div className="relative flex items-center">
                      <User className="h-4 w-4 text-[#8C6D23] absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={loginIdent}
                        onChange={(e) => setLoginIdent(e.target.value)}
                        placeholder="e.g. vaidyaraj or user@example.com"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl pl-9 pr-4 py-2.5 text-xs text-[#141E18] placeholder-[#8E9E94] focus:outline-none transition-all font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-[#141E18]">Password</label>
                      <button
                        type="button"
                        onClick={() => { setShowAuthModal(false); setShowForgotModal(true); }}
                        className="text-[11px] text-[#526359] hover:text-[#123B2A] font-semibold"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <Lock className="h-4 w-4 text-[#8C6D23] absolute left-3 pointer-events-none" />
                      <input
                        type={showLoginPass ? "text" : "password"}
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl pl-9 pr-10 py-2.5 text-xs text-[#141E18] placeholder-[#8E9E94] focus:outline-none transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPass(!showLoginPass)}
                        className="absolute right-3 text-[#8E9E94] hover:text-[#123B2A]"
                      >
                        {showLoginPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#123B2A] hover:bg-[#0B281C] disabled:opacity-50 text-[#C6A15B] font-bold py-3 rounded-xl text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {isLoading ? "Signing in..." : "Sign in to workspace"}
                    <ArrowRight className="h-3.5 w-3.5 text-inherit" />
                  </button>
                </form>
              ) : (
                /* Sign Up Form */
                <form onSubmit={handleSignUp} className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1">
                  <div>
                    <label className="block text-xs font-bold text-[#141E18] mb-1">Full Name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Sharma"
                      className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none font-medium"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1">Username</label>
                      <input
                        type="text"
                        value={signupUsername}
                        onChange={(e) => setSignupUsername(e.target.value)}
                        placeholder="rajesh_ayush"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none font-medium"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1">Email Address</label>
                      <input
                        type="email"
                        value={signupEmail}
                        onChange={(e) => setSignupEmail(e.target.value)}
                        placeholder="rajesh@msme.in"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#141E18] mb-1">Consultation Role</label>
                    <select
                      value={signupRole}
                      onChange={(e) => setSignupRole(e.target.value)}
                      className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none cursor-pointer font-semibold"
                    >
                      {CONSULTATION_ROLES.map((r) => (
                        <option key={r.value} value={r.value}>{r.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1">Password</label>
                      <input
                        type={showSignupPass ? "text" : "password"}
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1">Confirm</label>
                      <input
                        type={showSignupPass ? "text" : "password"}
                        value={signupConfirmPass}
                        onChange={(e) => setSignupConfirmPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs text-[#141E18] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#123B2A] hover:bg-[#0B281C] disabled:opacity-50 text-[#C6A15B] font-bold py-2.5 rounded-xl text-xs transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    {isLoading ? "Creating account..." : "Complete Registration"}
                    <ArrowRight className="h-3.5 w-3.5 text-inherit" />
                  </button>
                </form>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-3xl border border-[#DCE8DF] shadow-2xl max-w-md w-full p-8 relative"
            >
              <button
                onClick={() => setShowForgotModal(false)}
                className="absolute top-6 right-6 p-1.5 rounded-full hover:bg-[#EEF4EF] text-[#718078] hover:text-[#123B2A] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <h3 className="text-xl font-extrabold tracking-tight text-[#123B2A] mb-2">Reset Password</h3>
              <p className="text-xs text-[#526359] mb-6">
                {forgotStep === "request" ? "Enter your registered email to receive reset instructions." : "Enter verification code and set your new password."}
              </p>

              {forgotError && <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">{forgotError}</div>}
              {forgotMsg && <div className="p-3 mb-4 rounded-xl bg-[#EEF4EF] border border-[#C5D8C9] text-xs text-[#123B2A] font-bold">{forgotMsg}</div>}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {forgotStep === "request" ? (
                  <div>
                    <label className="block text-xs font-bold text-[#141E18] mb-1.5">Email Address</label>
                    <input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="user@example.com"
                      className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-4 py-2.5 text-xs text-[#141E18] focus:outline-none"
                      required
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1.5">Verification Code</label>
                      <input
                        type="text"
                        value={forgotCode}
                        onChange={(e) => setForgotCode(e.target.value)}
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-4 py-2.5 text-xs text-[#141E18] focus:outline-none font-mono font-bold"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#141E18] mb-1.5">New Password</label>
                      <input
                        type="password"
                        value={forgotNewPass}
                        onChange={(e) => setForgotNewPass(e.target.value)}
                        placeholder="••••••••"
                        className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-4 py-2.5 text-xs text-[#141E18] focus:outline-none"
                        required
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] font-bold py-3 rounded-xl text-xs transition-all shadow-xs cursor-pointer"
                >
                  {forgotStep === "request" ? "Generate Reset Instructions" : "Update Password"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
