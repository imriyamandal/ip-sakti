"use client";

import React from "react";
import { 
  Menu, Scale, Languages, PanelRightClose, PanelRightOpen, 
  BookOpen, Sparkles, Globe, Shield, LayoutDashboard, FileText
} from "lucide-react";
import { SUPPORTED_LANGUAGES, UserProfile } from "./types";

interface TopBarProps {
  sidebarOpen: boolean;
  contextPanelOpen: boolean;
  jurisdiction: "India" | "International" | "Compare";
  language: string;
  currentUser: UserProfile;
  activeTab: string;
  onToggleSidebar: () => void;
  onToggleContextPanel: () => void;
  onSelectJurisdiction: (jur: "India" | "International" | "Compare") => void;
  onSelectLanguage: (lang: string) => void;
  onSelectTab: (tab: any) => void;
}

export default function TopBar({
  sidebarOpen,
  contextPanelOpen,
  jurisdiction,
  language,
  currentUser,
  activeTab,
  onToggleSidebar,
  onToggleContextPanel,
  onSelectJurisdiction,
  onSelectLanguage,
  onSelectTab
}: TopBarProps) {
  const jurisdictions: Array<"India" | "International" | "Compare"> = ["India", "International", "Compare"];

  return (
    <header className="bg-[#FFFFFF] border-b border-[#DCE8DF] px-3 sm:px-5 py-2.5 flex items-center justify-between shrink-0 shadow-2xs z-20 gap-2">
      
      {/* Left: Sidebar Toggle & Brand Title */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="p-1.5 sm:p-2 rounded-xl bg-[#F7F5EE] hover:bg-[#123B2A] hover:text-white text-[#123B2A] border border-[#DCE8DF] transition-all"
          title={sidebarOpen ? "Collapse sidebar" : "Open sidebar"}
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="cursor-pointer" onClick={() => onSelectTab("chat")}>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="font-extrabold text-xs sm:text-sm text-[#123B2A] tracking-tight">
              IP-SAKTI SAHAYAK
            </span>
            <span className="hidden sm:inline-block text-[9px] font-extrabold uppercase tracking-wider bg-[#123B2A] text-[#C6A15B] px-2 py-0.5 rounded-full border border-[#C6A15B]/30">
              REGULATORY INTELLIGENCE
            </span>
          </div>
          <p className="text-[10px] text-[#718078] font-medium hidden md:block">
            Grounded in India Code, NBA, CDSCO, FSSAI &amp; WIPO
          </p>
        </div>
      </div>

      {/* Center / Right: Jurisdiction Selector, Language & Intelligent Tools */}
      <div className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto py-0.5">
        
        {/* Jurisdiction Segmented Control */}
        <div className="flex bg-[#F7F5EE] p-0.5 sm:p-1 rounded-xl border border-[#DCE8DF] text-xs font-bold shrink-0">
          {jurisdictions.map((jur) => {
            const isPermitted = currentUser.permitted_jurisdictions?.includes(jur) || jur === "India" || currentUser.is_admin;
            const isSelected = jurisdiction === jur;

            return (
              <button
                key={jur}
                type="button"
                disabled={!isPermitted}
                onClick={() => onSelectJurisdiction(jur)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs transition-all ${
                  isSelected
                    ? "bg-[#123B2A] text-[#F7F3E9] shadow-xs"
                    : isPermitted
                    ? "text-[#526359] hover:text-[#123B2A] hover:bg-[#EEF4EF]"
                    : "text-[#CBD5E1] cursor-not-allowed"
                }`}
                title={!isPermitted ? "Not permitted by your consultation profile" : `Switch to ${jur} scope`}
              >
                {jur}
              </button>
            );
          })}
        </div>

        {/* Multilingual Selector */}
        <div className="relative flex items-center shrink-0">
          <Languages className="w-3.5 h-3.5 text-[#8C6D23] absolute left-2.5 pointer-events-none" />
          <select
            value={language}
            onChange={(e) => onSelectLanguage(e.target.value)}
            className="text-[11px] sm:text-xs bg-[#FFFFFF] border border-[#DCE8DF] rounded-xl pl-8 pr-2.5 py-1.5 font-semibold text-[#141E18] focus:outline-none focus:border-[#123B2A] cursor-pointer shadow-2xs hover:bg-[#FCFBF7]"
          >
            {SUPPORTED_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {/* Intelligent Tools Access (Desktop / Tablet) */}
        <div className="hidden xl:flex items-center gap-1 border-l border-[#DCE8DF] pl-2">
          <button
            type="button"
            onClick={() => onSelectTab(activeTab === "patentability" ? "chat" : "patentability")}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1 ${
              activeTab === "patentability"
                ? "bg-[#123B2A] text-[#C6A15B] font-bold shadow-xs"
                : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#2C3A33] border border-[#DCE8DF]"
            }`}
            title="Patentability & Section 3(p) Analyzer"
          >
            <span>⚖️ Patentability</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab(activeTab === "formulation" ? "chat" : "formulation")}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1 ${
              activeTab === "formulation"
                ? "bg-[#123B2A] text-[#C6A15B] font-bold shadow-xs"
                : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#2C3A33] border border-[#DCE8DF]"
            }`}
            title="CDSCO Rule 158-B Licensing Wizard"
          >
            <span>📋 Rule 158-B</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab(activeTab === "abs" ? "chat" : "abs")}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1 ${
              activeTab === "abs"
                ? "bg-[#123B2A] text-[#C6A15B] font-bold shadow-xs"
                : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#2C3A33] border border-[#DCE8DF]"
            }`}
            title="Biodiversity Access & Benefit Sharing Wizard"
          >
            <span>🌿 ABS Wizard</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab(activeTab === "graph" ? "chat" : "graph")}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-all flex items-center gap-1 ${
              activeTab === "graph"
                ? "bg-[#123B2A] text-[#C6A15B] font-bold shadow-xs"
                : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#2C3A33] border border-[#DCE8DF]"
            }`}
            title="Statutory Knowledge Graph Explorer"
          >
            <span>🌐 Graph</span>
          </button>
        </div>

        {/* Right Research Context Toggle */}
        <button
          type="button"
          onClick={onToggleContextPanel}
          className={`p-1.5 sm:p-2 rounded-xl border transition-all flex items-center gap-1 text-xs font-semibold ${
            contextPanelOpen
              ? "bg-[#123B2A] text-[#C6A15B] border-[#123B2A]"
              : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] border-[#DCE8DF]"
          }`}
          title={contextPanelOpen ? "Hide research context panel" : "Open research context panel"}
        >
          {contextPanelOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
          <span className="hidden lg:inline text-[11px]">Context</span>
        </button>

      </div>

    </header>
  );
}
