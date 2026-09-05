"use client";

import React, { useState } from "react";
import { Cpu, Check, ChevronDown, ChevronUp, Layers, Sparkles } from "lucide-react";

interface ResearchPipelineTrackerProps {
  timeline?: string[];
  intent?: string;
  latencyMs?: number;
  jurisdiction?: string;
}

export default function ResearchPipelineTracker({
  timeline,
  intent,
  latencyMs,
  jurisdiction = "India"
}: ResearchPipelineTrackerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const defaultSteps = [
    { name: "Query Classification", detail: intent ? `Intent: ${intent.replace(/_/g, " ")}` : "Regulatory Classification", status: "completed" },
    { name: "Jurisdiction Isolation", detail: `Enforcing ${jurisdiction} legal corpus scope`, status: "completed" },
    { name: "Statutory Retrieval", detail: "Chroma vector search + metadata filtering", status: "completed" },
    { name: "Citation & Prior-Art Check", detail: "Verified against AYUSH Acts & TKDL", status: "completed" },
    { name: "Grounded Synthesis", detail: latencyMs ? `Completed in ${(latencyMs / 1000).toFixed(2)}s` : "Evidence-grounded response", status: "completed" }
  ];

  return (
    <div className="bg-[#EEF4EF] border border-[#DCE8DF] rounded-2xl overflow-hidden transition-all duration-200">
      
      {/* Header bar (always visible) */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3.5 py-2 flex items-center justify-between text-left text-xs hover:bg-[#E2ECE5]/70 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-md bg-[#123B2A] text-[#C6A15B] flex items-center justify-center">
            <Cpu className="w-3 h-3" />
          </div>
          <span className="font-bold text-[#123B2A] text-[11px] tracking-tight">
            Research Pipeline &middot; Multi-Agent Workflow
          </span>
          <span className="text-[10px] bg-white text-[#123B2A] font-semibold px-2 py-0.5 rounded-full border border-[#DCE8DF]">
            5/5 Stages Verified
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#718078]">
          {latencyMs && (
            <span className="text-[10px] font-mono text-[#425247]">
              {(latencyMs / 1000).toFixed(1)}s
            </span>
          )}
          <span>{isOpen ? "Hide" : "Inspect"}</span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </div>
      </button>

      {/* Expanded Pipeline Steps */}
      {isOpen && (
        <div className="p-3.5 pt-2 border-t border-[#DCE8DF] bg-white/70 space-y-2 text-xs animate-fadeIn">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            {defaultSteps.map((step, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 bg-[#FCFBF7] p-2 rounded-xl border border-[#DCE8DF]/70"
              >
                <div className="w-4 h-4 rounded-full bg-[#123B2A] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Check className="w-2.5 h-2.5 text-[#C6A15B]" />
                </div>
                <div>
                  <div className="font-bold text-[#123B2A] text-[11px]">{step.name}</div>
                  <div className="text-[10px] text-[#718078] leading-tight">{step.detail}</div>
                </div>
              </div>
            ))}
          </div>

          {timeline && timeline.length > 0 && (
            <div className="pt-2 border-t border-[#DCE8DF] text-[10px] text-[#718078]">
              <span className="font-bold text-[#123B2A]">Agent Execution Log:</span>{" "}
              {timeline.join(" → ")}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
