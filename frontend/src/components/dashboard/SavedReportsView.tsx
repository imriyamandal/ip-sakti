"use client";

import React, { useState } from "react";
import { FileText, ArrowLeft, Trash2, Plus, Download, Copy, Check, ExternalLink } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface SavedReportItem {
  id: string | number;
  title: string;
  created_at?: string;
  jurisdiction?: string;
  content_markdown?: string;
  answer?: string;
  query?: string;
}

interface SavedReportsViewProps {
  reports: SavedReportItem[];
  onBackToChat: () => void;
  onRefresh: () => void;
  onStartNewInquiry: () => void;
}

export default function SavedReportsView({
  reports,
  onBackToChat,
  onRefresh,
  onStartNewInquiry
}: SavedReportsViewProps) {
  const [copiedId, setCopiedId] = useState<string | number | null>(null);

  const handleDelete = async (id: string | number) => {
    if (!confirm("Are you sure you want to delete this saved report?")) return;
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    try {
      await apiFetch(`/api/chat/saved-reports/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      onRefresh();
    } catch {}
  };

  const handleCopy = (text: string, id: string | number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-[#FFFFFF] p-5 sm:p-6 rounded-3xl border border-[#DCE8DF] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider">
              Legal &amp; Regulatory Intelligence Dossiers
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123B2A]">
              Saved Research Reports
            </h2>
            <p className="text-xs text-[#526359]">
              Dossiers, answers, and statutory analyses saved from your consultations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onStartNewInquiry}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ New Inquiry</span>
          </button>

          <button
            type="button"
            onClick={onBackToChat}
            className="bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 border border-[#DCE8DF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Chat</span>
          </button>
        </div>
      </div>

      {/* Reports Feed */}
      {reports.length === 0 ? (
        <div className="bg-[#FFFFFF] p-12 rounded-3xl text-center space-y-3 border border-[#DCE8DF] shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF4EF] text-[#123B2A] flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6 text-[#123B2A]" />
          </div>
          <h4 className="font-extrabold text-sm text-[#123B2A]">No Saved Reports Yet</h4>
          <p className="text-xs text-[#526359] max-w-sm mx-auto">
            When you ask a question in the AI consultation workspace, click &ldquo;Save to Reports&rdquo; or &ldquo;Export Report&rdquo; to store your compliance findings here.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {reports.map((r) => {
            const bodyText = r.content_markdown || r.answer || "";
            return (
              <div
                key={r.id}
                className="bg-[#FFFFFF] p-5 sm:p-6 rounded-3xl border border-[#DCE8DF] hover:border-[#123B2A]/40 shadow-xs space-y-3.5 transition-all text-xs"
              >
                <div className="flex items-start justify-between gap-2 border-b border-[#EEF4EF] pb-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider block">
                      Saved Dossier
                    </span>
                    <h3 className="font-extrabold text-sm sm:text-base text-[#123B2A] mt-0.5">
                      {r.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-[#718078]">
                      <span>
                        Created: {r.created_at ? new Date(r.created_at).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "Recent"}
                      </span>
                      {r.jurisdiction && (
                        <span className="bg-[#EEF4EF] text-[#123B2A] px-2 py-0.5 rounded-full font-bold text-[10px]">
                          {r.jurisdiction} Scope
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(bodyText, r.id)}
                      className="px-2.5 py-1 bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] rounded-xl font-semibold flex items-center gap-1 border border-[#DCE8DF] transition-colors"
                      title="Copy dossier text"
                    >
                      {copiedId === r.id ? <Check className="w-3.5 h-3.5 text-[#2E6B4E]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === r.id ? "Copied" : "Copy"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="p-1.5 text-[#718078] hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                      title="Delete saved report"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Content Box */}
                <div className="bg-[#FCFBF7] p-4 rounded-2xl border border-[#DCE8DF] text-[#1C2520] whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto custom-scrollbar font-normal text-xs sm:text-[13px]">
                  {bodyText}
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
