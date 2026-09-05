"use client";

import React from "react";
import { X, BookOpen, ExternalLink, ShieldCheck, Scale } from "lucide-react";
import { CitationItem } from "./types";

interface CitationModalProps {
  citation: CitationItem | null;
  onClose: () => void;
}

export default function CitationModal({ citation, onClose }: CitationModalProps) {
  if (!citation) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-end z-50 animate-fadeIn">
      <div className="bg-[#FFFFFF] w-full max-w-lg h-full shadow-2xl p-6 flex flex-col justify-between border-l border-[#DCE8DF] overflow-hidden">
        
        {/* Modal Header */}
        <div className="space-y-4 overflow-y-auto pr-1 custom-scrollbar flex-1">
          
          <div className="flex items-center justify-between border-b border-[#EEF4EF] pb-3">
            <div className="flex items-center gap-2">
              <span className="bg-[#123B2A] text-[#C6A15B] px-3 py-1 rounded-full font-bold text-[10px] tracking-wide border border-[#C6A15B]/40">
                {citation.id || "CORPUS-CHUNK"}
              </span>
              <span className="text-[10px] font-bold text-[#123B2A] bg-[#EEF4EF] px-2.5 py-0.5 rounded-full border border-[#DCE8DF]">
                {citation.jurisdiction || "India"}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-[#718078] hover:text-[#123B2A] p-1 rounded-lg hover:bg-[#EEF4EF] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Statutory Title & Section */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D23]">
              Official Statutory Reference
            </span>
            <h3 className="text-lg font-extrabold text-[#123B2A] leading-snug">
              {citation.title}
            </h3>
            <div className="text-xs font-bold text-[#2E6B4E]">
              {citation.section || "Statutory Provision"}
            </div>
          </div>

          {/* Authority and Reliability Metadata */}
          <div className="bg-[#FCFBF7] p-3.5 rounded-2xl border border-[#DCE8DF] space-y-2 text-xs">
            <div className="flex items-start justify-between">
              <span className="font-bold text-[#141E18]">Enforcing Authority:</span>
              <span className="text-[#526359] text-right font-medium">{citation.authority}</span>
            </div>
            {citation.reliability_rank && (
              <div className="flex items-start justify-between border-t border-[#EEF4EF] pt-2">
                <span className="font-bold text-[#141E18]">Corpus Reliability:</span>
                <span className="text-[#2E6B4E] font-semibold text-right flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {citation.reliability_rank}
                </span>
              </div>
            )}
            {citation.last_verified && (
              <div className="flex items-start justify-between border-t border-[#EEF4EF] pt-2">
                <span className="font-bold text-[#141E18]">Last Verified:</span>
                <span className="text-[#718078] font-mono text-[11px]">{citation.last_verified}</span>
              </div>
            )}
          </div>

          {/* Verbatim Statutory Excerpt Chunk */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#718078] block">
              Verbatim Statutory Chunk
            </span>
            <div className="bg-[#FBF9F3] border-l-4 border-[#C6A15B] p-4 rounded-r-2xl text-[#1C2520] leading-relaxed text-xs sm:text-[13px] italic shadow-2xs">
              &ldquo;{citation.excerpt || "Statutory provision text extracted directly from official legislative corpus."}&rdquo;
            </div>
          </div>

          {/* Additional Notes */}
          {citation.notes && (
            <div className="bg-[#EEF4EF] p-3 rounded-xl border border-[#DCE8DF] text-[11px] text-[#123B2A] space-y-0.5">
              <span className="font-bold">Prior-Art Note:</span>
              <p>{citation.notes}</p>
            </div>
          )}

        </div>

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-[#EEF4EF] flex items-center justify-between gap-3 shrink-0">
          {citation.url ? (
            <a
              href={citation.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-colors"
            >
              <span>View in Official Repository</span>
              <ExternalLink className="w-3.5 h-3.5 text-inherit" />
            </a>
          ) : (
            <span className="text-xs text-[#718078]">Internal Corpus Provision</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] border border-[#DCE8DF] rounded-xl font-bold text-xs transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
