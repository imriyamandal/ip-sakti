"use client";

import React from "react";
import { BookOpen, ExternalLink, ShieldCheck, Search } from "lucide-react";
import { CitationItem } from "./types";

interface CitationCardProps {
  citation: CitationItem;
  onInspect?: (citation: CitationItem) => void;
}

export default function CitationCard({ citation, onInspect }: CitationCardProps) {
  return (
    <div className="group relative bg-[#FBF9F3] hover:bg-[#F5EFE0] border border-[#C6A15B]/30 hover:border-[#C6A15B] rounded-2xl p-3.5 transition-all duration-200 shadow-xs flex flex-col justify-between space-y-2.5">
      
      {/* Top Header: Badge & Jurisdiction */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-[#123B2A]/10 text-[#123B2A] flex items-center justify-center shrink-0 border border-[#123B2A]/15">
            <BookOpen className="w-3.5 h-3.5 text-[#123B2A]" />
          </div>
          <div>
            <div className="font-bold text-[#123B2A] text-xs leading-snug tracking-tight">
              {citation.title}
            </div>
            <div className="text-[11px] font-semibold text-[#8C6D23] flex items-center gap-1 mt-0.5">
              <span>{citation.section || "Statutory Provision"}</span>
            </div>
          </div>
        </div>

        <span className="text-[9px] bg-[#123B2A] text-[#F7F3E9] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 border border-[#C6A15B]/40 shadow-2xs">
          {citation.jurisdiction || "India"}
        </span>
      </div>

      {/* Authority and Reliability Rank */}
      <div className="text-[10px] text-[#425247] space-y-0.5">
        <div className="truncate">
          <span className="font-bold text-[#141E18]">Authority:</span> {citation.authority || "Official Legal Authority"}
        </div>
        {citation.reliability_rank && (
          <div className="flex items-center gap-1 text-[#25633A] font-semibold">
            <ShieldCheck className="w-3 h-3" />
            <span className="truncate">{citation.reliability_rank}</span>
          </div>
        )}
      </div>

      {/* Verbatim Excerpt */}
      {citation.excerpt && (
        <div className="text-[10.5px] text-[#2C3A33] bg-white/90 p-2.5 rounded-xl border border-[#C6A15B]/20 italic line-clamp-2 leading-relaxed">
          &ldquo;{citation.excerpt}&rdquo;
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-1.5 border-t border-[#C6A15B]/20 text-[11px]">
        {citation.url ? (
          <a
            href={citation.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#123B2A] hover:text-[#0B281C] font-bold flex items-center gap-1 hover:underline transition-all"
          >
            <span>View source</span>
            <ExternalLink className="w-3 h-3 text-[#C6A15B]" />
          </a>
        ) : (
          <span className="text-[10px] text-[#718078] font-medium">Official Corpus Item</span>
        )}

        {onInspect && (
          <button
            type="button"
            onClick={() => onInspect(citation)}
            className="text-[#718078] hover:text-[#123B2A] font-semibold text-[10.5px] flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-white/60 transition-colors"
          >
            <Search className="w-3 h-3" />
            <span>Inspect Chunk</span>
          </button>
        )}
      </div>

    </div>
  );
}
