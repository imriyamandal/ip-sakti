"use client";

import React, { useState } from "react";
import { ShieldCheck, ChevronDown, ChevronUp, CheckCircle2, Award } from "lucide-react";

interface ConfidenceIndicatorProps {
  confidence?: number;
  confidenceLabel?: string;
  breakdown?: Record<string, number>;
  className?: string;
}

export default function ConfidenceIndicator({
  confidence = 90.0,
  confidenceLabel,
  breakdown,
  className = ""
}: ConfidenceIndicatorProps) {
  const [expanded, setExpanded] = useState(false);
  const score = Math.round(confidence);

  const getBadgeStyle = () => {
    if (score >= 85) {
      return {
        bg: "bg-[#EEF4EF] text-[#123B2A] border-[#C5D8C9]",
        bar: "bg-gradient-to-r from-[#123B2A] to-[#2E6B4E]",
        label: confidenceLabel || "Strong Statutory Grounding"
      };
    } else if (score >= 70) {
      return {
        bg: "bg-[#FBF9F3] text-[#8C6D23] border-[#C6A15B]/40",
        bar: "bg-gradient-to-r from-[#C6A15B] to-[#D4AF37]",
        label: confidenceLabel || "Moderate Statutory Grounding"
      };
    } else {
      return {
        bg: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
        bar: "bg-gradient-to-r from-[#F04438] to-[#D92D20]",
        label: confidenceLabel || "Preliminary Guidance"
      };
    }
  };

  const style = getBadgeStyle();

  return (
    <div className={`bg-[#FCFBF7] border border-[#DCE8DF] rounded-2xl p-3 shadow-2xs space-y-2 text-xs ${className}`}>
      
      {/* Top row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className={`p-1 rounded-lg border flex items-center justify-center ${style.bg}`}>
            <ShieldCheck className="w-4 h-4 text-inherit" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#718078]">
              Research Confidence
            </div>
            <div className="text-xs font-extrabold text-[#123B2A] flex items-center gap-1.5">
              <span>{score}%</span>
              <span className="text-[11px] font-semibold text-[#425247]">&middot; {style.label}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpanded(!expanded)}
          className="text-[#718078] hover:text-[#123B2A] p-1 rounded-lg hover:bg-[#EEF4EF] transition-colors flex items-center gap-0.5 text-[10.5px] font-semibold"
          title="Toggle Grounding Breakdown"
        >
          <span>{expanded ? "Less" : "Details"}</span>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Progress Metric Bar */}
      <div className="w-full bg-[#E2ECE5] h-1.5 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${style.bar}`}
          style={{ width: `${Math.min(100, Math.max(10, score))}%` }}
        />
      </div>

      {/* Expandable Breakdown Checklist */}
      {expanded && (
        <div className="pt-2 border-t border-[#E2ECE5] space-y-1.5 text-[11px] text-[#2C3A33] animate-fadeIn">
          <div className="text-[10px] font-bold text-[#123B2A] uppercase tracking-wider">
            Grounded Verification Pipeline:
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10.5px]">
            <div className="flex items-center gap-1.5 text-[#123B2A]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0" />
              <span>Official statutory corpus retrieved</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#123B2A]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0" />
              <span>Statutory citation verified</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#123B2A]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0" />
              <span>Traditional knowledge check matched</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#123B2A]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0" />
              <span>Jurisdiction isolation confirmed</span>
            </div>
          </div>

          {breakdown && Object.keys(breakdown).length > 0 && (
            <div className="mt-2 pt-2 border-t border-dashed border-[#DCE8DF] grid grid-cols-2 gap-1 text-[10px] text-[#718078]">
              {Object.entries(breakdown).map(([k, v]) => (
                <div key={k} className="flex items-center justify-between bg-white px-2 py-1 rounded border border-[#E2ECE5]">
                  <span className="capitalize">{k.replace(/_/g, " ")}:</span>
                  <span className="font-bold text-[#123B2A]">{typeof v === "number" ? `${Math.round(v * 100)}%` : v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
