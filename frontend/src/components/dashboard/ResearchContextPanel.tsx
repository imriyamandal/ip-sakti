"use client";

import React, { useState } from "react";
import { 
  Scale, BookOpen, ShieldCheck, Share2, Layers, 
  ExternalLink, FileText, ChevronRight, X, Sparkles, 
  CheckCircle2, ArrowRight
} from "lucide-react";
import { CitationItem, Message } from "./types";

interface ResearchContextPanelProps {
  isOpen: boolean;
  jurisdiction: "India" | "International" | "Compare";
  messages: Message[];
  onClose: () => void;
  onInspectCitation: (citation: CitationItem) => void;
  onOpenGraph: () => void;
  onOpenTool: (tabName: string) => void;
  onExportReport: () => void;
}

export default function ResearchContextPanel({
  isOpen,
  jurisdiction,
  messages,
  onClose,
  onInspectCitation,
  onOpenGraph,
  onOpenTool,
  onExportReport
}: ResearchContextPanelProps) {
  // Aggregate all unique citations in the active session
  const allCitations: CitationItem[] = [];
  const seenIds = new Set<string>();

  messages.forEach((m) => {
    if (m.citations) {
      m.citations.forEach((c) => {
        const key = `${c.title}-${c.section}`;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          allCitations.push(c);
        }
      });
    }
  });

  // Latest assistant message confidence
  const lastBotMsg = [...messages].reverse().find((m) => m.role === "assistant");
  const currentConfidence = lastBotMsg?.confidence || 95.0;

  if (!isOpen) return null;

  return (
    <aside className="w-80 sm:w-88 bg-[#FCFBF7] border-l border-[#DCE8DF] flex flex-col justify-between shrink-0 h-full overflow-hidden shadow-lg lg:shadow-none z-30 animate-fadeIn">
      
      {/* Panel Header */}
      <div className="p-4 border-b border-[#DCE8DF] flex items-center justify-between bg-[#F7F5EE]/60">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#123B2A] text-[#C6A15B] flex items-center justify-center">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <h3 className="font-extrabold text-xs text-[#123B2A] tracking-tight uppercase">
              Research Context
            </h3>
            <span className="text-[10px] text-[#718078] font-semibold">
              Live Regulatory Intelligence
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-[#718078] hover:text-[#123B2A] p-1 rounded-lg hover:bg-white transition-colors"
          title="Close context panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Panel Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs custom-scrollbar">
        
        {/* 1. Active Jurisdiction Scope Card */}
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#718078] uppercase tracking-wider">
              Active Jurisdiction
            </span>
            <span className="text-[10px] bg-[#EEF4EF] text-[#123B2A] font-extrabold px-2 py-0.5 rounded-full border border-[#DCE8DF]">
              {jurisdiction} Scope
            </span>
          </div>

          <div className="text-[11px] text-[#2C3A33] space-y-1">
            <div className="font-bold text-[#123B2A]">
              {jurisdiction === "India"
                ? "Indian Statutory & Regulatory Frameworks"
                : jurisdiction === "International"
                ? "WIPO, PCT, TRIPS & Nagoya Protocol"
                : "Harmonized Cross-Jurisdictional Compare"}
            </div>
            <p className="text-[10.5px] text-[#526359] leading-snug">
              Isolation boundaries active. All answers citation-grounded in authoritative repositories.
            </p>
          </div>
        </div>

        {/* 2. Regulatory Domain Areas Triggered */}
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs space-y-2">
          <div className="text-[10px] font-bold text-[#718078] uppercase tracking-wider">
            Covered Regulatory Acts
          </div>
          
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center gap-2 text-[#123B2A] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A]" />
              <span>Indian Patents Act, 1970 &middot; Sec 3(p), 3(j), 3(e)</span>
            </div>
            <div className="flex items-center gap-2 text-[#123B2A] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A]" />
              <span>Biological Diversity Act, 2002 &middot; ABS Rules</span>
            </div>
            <div className="flex items-center gap-2 text-[#123B2A] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A]" />
              <span>CDSCO Drugs &amp; Cosmetics Rules &middot; Rule 158-B</span>
            </div>
            <div className="flex items-center gap-2 text-[#123B2A] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A]" />
              <span>FSSAI (Ayurveda Aahar) Regulations, 2022</span>
            </div>
          </div>
        </div>

        {/* 3. Session Citations & Sources */}
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#718078] uppercase tracking-wider flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-[#C6A15B]" />
              <span>Session Citations ({allCitations.length})</span>
            </span>
          </div>

          {allCitations.length === 0 ? (
            <div className="text-center py-4 text-[#8E9E94] text-[11px]">
              No statutory citations retrieved yet in this session. Ask a regulatory question to populate sources.
            </div>
          ) : (
            <div className="space-y-2">
              {allCitations.map((cit, idx) => (
                <div
                  key={idx}
                  onClick={() => onInspectCitation(cit)}
                  className="bg-[#FBF9F3] hover:bg-[#F5EFE0] p-2.5 rounded-xl border border-[#C6A15B]/30 hover:border-[#C6A15B] cursor-pointer transition-all space-y-1"
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-bold text-[#123B2A] text-[11px] leading-tight line-clamp-1">
                      {cit.title}
                    </span>
                    <span className="text-[9px] bg-[#123B2A] text-white px-1.5 py-0.2 rounded font-bold uppercase shrink-0">
                      {cit.jurisdiction}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-[#8C6D23] truncate">
                    {cit.section}
                  </div>
                  <div className="text-[9.5px] text-[#718078] truncate">
                    Authority: {cit.authority}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Mini Knowledge Graph Preview */}
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-[#718078] uppercase tracking-wider flex items-center gap-1">
              <Share2 className="w-3 h-3 text-[#C6A15B]" />
              <span>Knowledge Graph Preview</span>
            </span>
            <button
              type="button"
              onClick={onOpenGraph}
              className="text-[#123B2A] hover:underline font-bold text-[10.5px] flex items-center gap-0.5"
            >
              <span>Full Graph</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* Mini SVG Diagram */}
          <div className="bg-[#F7F5EE] rounded-xl p-3 border border-[#E2ECE5] flex items-center justify-center">
            <svg viewBox="0 0 240 120" className="w-full h-28">
              {/* Lines */}
              <line x1="40" y1="60" x2="120" y2="30" stroke="#123B2A" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1="40" y1="60" x2="120" y2="90" stroke="#123B2A" strokeWidth="1.5" strokeDasharray="3 3" />
              <line x1="120" y1="30" x2="200" y2="60" stroke="#C6A15B" strokeWidth="2" />
              <line x1="120" y1="90" x2="200" y2="60" stroke="#C6A15B" strokeWidth="2" />

              {/* Nodes */}
              {/* Node 1: Herb */}
              <circle cx="40" cy="60" r="14" fill="#123B2A" />
              <text x="40" y="63" fill="#FFFFFF" fontSize="7" fontWeight="bold" textAnchor="middle">Herb</text>
              <text x="40" y="84" fill="#141E18" fontSize="7" fontWeight="bold" textAnchor="middle">Triphala</text>

              {/* Node 2: TK */}
              <circle cx="120" cy="30" r="13" fill="#0D9488" />
              <text x="120" y="33" fill="#FFFFFF" fontSize="6.5" fontWeight="bold" textAnchor="middle">TKDL</text>
              <text x="120" y="14" fill="#141E18" fontSize="7" fontWeight="bold" textAnchor="middle">Prior Art</text>

              {/* Node 3: Biological resource */}
              <circle cx="120" cy="90" r="13" fill="#2E6B4E" />
              <text x="120" y="93" fill="#FFFFFF" fontSize="6.5" fontWeight="bold" textAnchor="middle">ABS</text>
              <text x="120" y="112" fill="#141E18" fontSize="7" fontWeight="bold" textAnchor="middle">Bio-Res</text>

              {/* Node 4: Statute Bar */}
              <circle cx="200" cy="60" r="15" fill="#C6A15B" />
              <text x="200" y="63" fill="#0B281C" fontSize="7" fontWeight="bold" textAnchor="middle">Sec 3(p)</text>
              <text x="200" y="85" fill="#141E18" fontSize="7" fontWeight="bold" textAnchor="middle">Patent Bar</text>
            </svg>
          </div>

          <div className="text-[10px] text-[#718078] leading-tight text-center">
            Interactive relational ontology linking traditional knowledge records to statutory exclusions.
          </div>
        </div>

        {/* 5. Quick Regulatory Tools Shortcuts */}
        <div className="bg-[#FFFFFF] p-3.5 rounded-2xl border border-[#DCE8DF] shadow-2xs space-y-2">
          <span className="text-[10px] font-bold text-[#718078] uppercase tracking-wider block">
            Regulatory Tools
          </span>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onOpenTool("patentability")}
              className="w-full flex items-center justify-between p-2 rounded-xl bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] text-[11px] font-bold transition-all border border-[#E2ECE5]"
            >
              <span>⚖️ Patentability Analyzer</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9E94]" />
            </button>

            <button
              type="button"
              onClick={() => onOpenTool("formulation")}
              className="w-full flex items-center justify-between p-2 rounded-xl bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] text-[11px] font-bold transition-all border border-[#E2ECE5]"
            >
              <span>📋 Rule 158-B Classification</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9E94]" />
            </button>

            <button
              type="button"
              onClick={() => onOpenTool("abs")}
              className="w-full flex items-center justify-between p-2 rounded-xl bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] text-[11px] font-bold transition-all border border-[#E2ECE5]"
            >
              <span>🌿 ABS Compliance Wizard</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#8E9E94]" />
            </button>
          </div>
        </div>

      </div>

      {/* Panel Footer */}
      <div className="p-3 border-t border-[#DCE8DF] bg-[#F7F5EE]/80">
        <button
          type="button"
          onClick={onExportReport}
          className="w-full bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors"
        >
          <FileText className="w-3.5 h-3.5 text-inherit" />
          <span>Export Research Dossier</span>
        </button>
      </div>

    </aside>
  );
}
