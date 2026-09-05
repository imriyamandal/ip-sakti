"use client";

import React from "react";
import { Scale, ChevronRight, BookOpen, ShieldCheck, Leaf, Globe } from "lucide-react";

interface EmptyStateProps {
  userName?: string;
  onSelectPrompt: (prompt: string) => void;
}

export default function EmptyState({ userName, onSelectPrompt }: EmptyStateProps) {
  const promptCards = [
    {
      category: "PATENTABILITY & PRIOR ART",
      title: "Triphala Patentability",
      prompt: "Can Triphala or traditional polyherbal formulations qualify for patent protection under Indian Patent Law?",
      description: "Analysis under Patents Act Section 3(p), traditional knowledge bars, and non-obvious synergism standards.",
      icon: Scale,
      accent: "text-[#123B2A]"
    },
    {
      category: "CDSCO & DRUG LICENSING",
      title: "Rule 158-B Classification",
      prompt: "Classify this Ayurvedic formulation under CDSCO Rule 158-B (Classical vs Patent & Proprietary).",
      description: "Evaluation of Shastriya Aushadhi, clinical trial exemptions, and FSSAI Ayurveda-Aahar boundaries.",
      icon: BookOpen,
      accent: "text-[#123B2A]"
    },
    {
      category: "BIODIVERSITY COMPLIANCE",
      title: "Ashwagandha ABS Clearance",
      prompt: "Does commercial utilization of Ashwagandha require Access and Benefit Sharing (ABS) compliance under Biological Diversity Act?",
      description: "Evaluation of NBA approval vs State Biodiversity Board intimation for Indian MSMEs.",
      icon: Leaf,
      accent: "text-[#123B2A]"
    },
    {
      category: "INTERNATIONAL IP & TREATIES",
      title: "Nagoya & WIPO Comparison",
      prompt: "Compare Indian Biological Diversity Act requirements with the Nagoya Protocol and WIPO GRATK Treaty.",
      description: "Harmonization of traditional knowledge disclosure and benefit sharing across international jurisdictions.",
      icon: Globe,
      accent: "text-[#123B2A]"
    }
  ];

  return (
    <div className="py-8 sm:py-12 max-w-2xl mx-auto text-center space-y-6 animate-fadeIn">
      
      {/* Emblem & Title */}
      <div className="space-y-3">
        <div className="w-16 h-16 rounded-3xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center mx-auto shadow-md border-2 border-[#C6A15B]/30 relative group">
          <Scale className="w-8 h-8" />
          <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[#2E6B4E] text-white flex items-center justify-center border border-white text-[9px] font-bold">
            ✓
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#8C6D23]">
            Official Regulatory &amp; Statutory Guidance
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#123B2A] tracking-tight">
            Start a regulatory consultation{userName ? `, ${userName}` : ""}
          </h2>
          <p className="text-xs text-[#526359] max-w-md mx-auto leading-relaxed">
            Ask about Ayurvedic patentability, formulation classification under Rule 158-B, ABS biodiversity compliance, or international IP frameworks.
          </p>
        </div>
      </div>

      {/* 4 Research Shortcut Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        {promptCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPrompt(card.prompt)}
              className="group relative bg-[#FFFFFF] hover:bg-[#FCFBF7] p-4 rounded-2xl border border-[#DCE8DF] hover:border-[#123B2A] hover:shadow-md transition-all duration-200 text-left space-y-2 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-[#EEF4EF] group-hover:bg-[#123B2A] text-[#123B2A] group-hover:text-[#C6A15B] flex items-center justify-center transition-colors">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[10px] font-extrabold tracking-wider text-[#8C6D23] uppercase">
                    {card.category}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#8E9E94] group-hover:text-[#123B2A] group-hover:translate-x-0.5 transition-all" />
              </div>

              <div>
                <h4 className="font-bold text-xs sm:text-[13px] text-[#123B2A] group-hover:text-[#0B281C]">
                  {card.title}
                </h4>
                <p className="text-[11px] text-[#526359] leading-snug mt-1">
                  {card.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Trust reassurance banner */}
      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EEF4EF] text-[#123B2A] text-[11px] font-semibold border border-[#DCE8DF]">
        <ShieldCheck className="w-3.5 h-3.5 text-[#2E6B4E]" />
        <span>Grounded in Patents Act 1970, Biological Diversity Act 2002, CDSCO, FSSAI &amp; WIPO</span>
      </div>

    </div>
  );
}
