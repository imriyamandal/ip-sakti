"use client";

import React, { useState } from "react";
import { Scale, Sparkles, ArrowLeft, BookOpen, AlertTriangle, CheckCircle2, MessageSquare, ExternalLink } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface PatentabilityWizardViewProps {
  onBackToChat: () => void;
  onSendToChat?: (promptText: string) => void;
}

export default function PatentabilityWizardView({
  onBackToChat,
  onSendToChat
}: PatentabilityWizardViewProps) {
  const [title, setTitle] = useState("Synergistic Formulation for Glycemic Support");
  const [herbs, setHerbs] = useState("Curcuma longa, Withania somnifera, Tinospora cordifolia");
  const [details, setDetails] = useState("A standardized botanical extract formulation ratio 1:2:1 exhibiting non-obvious antioxidant synergism.");
  const [novelty, setNovelty] = useState("Empirical synergism demonstrated through DPPH free radical scavenging assays with combination index < 0.8.");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleEvaluate = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/patentability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invention_title: title,
          plant_or_herb_names: herbs,
          formulation_details: details,
          claimed_novelty: novelty
        })
      });
      if (res.ok) {
        setResult(await res.json());
      }
    } catch {
      // Offline fallback
      setResult({
        invention_title: title,
        potential_tk_overlap: true,
        statutory_sections_triggered: [
          "Section 3(p) — Traditional Knowledge Bar",
          "Section 3(e) — Mere Admixture Bar"
        ],
        patentability_analysis: [
          "Under Section 3(p) of the Indian Patents Act, traditional knowledge aggregations are excluded unless clear synergism is proven.",
          "Under Section 3(e), mere combinations without synergistic therapeutic effect are not patentable."
        ],
        research_recommendations: [
          "Conduct comparative in-vitro / in-vivo synergism assays proving non-obvious therapeutic effect over individual herbs.",
          "Explore process patentability (novel extraction method) rather than composition of matter."
        ]
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fadeIn">
      
      {/* Header Card */}
      <div className="bg-[#FFFFFF] p-5 sm:p-6 rounded-3xl border border-[#DCE8DF] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider">
              Indian Patents Act, 1970 &middot; Section 3(p) / 3(j) / 3(e)
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123B2A]">
              Patentability &amp; Prior Art Analyzer
            </h2>
            <p className="text-xs text-[#526359]">
              Evaluate herbal and botanical formulation claims against traditional knowledge exclusions and TKDL prior art.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToChat}
          className="bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 border border-[#DCE8DF] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Consultation</span>
        </button>
      </div>

      {/* Form Input Container */}
      <div className="bg-[#FFFFFF] p-6 rounded-3xl border border-[#DCE8DF] shadow-xs space-y-4 text-xs">
        <div>
          <label className="font-bold text-[#141E18] block mb-1">
            Invention / Formulation Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
            placeholder="e.g. Synergistic Herbal Composition for Liver Support"
          />
        </div>

        <div>
          <label className="font-bold text-[#141E18] block mb-1">
            Botanical Ingredients (Herbs &amp; Biological Resources)
          </label>
          <input
            type="text"
            value={herbs}
            onChange={(e) => setHerbs(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
            placeholder="e.g. Curcuma longa, Zingiber officinale, Piper nigrum"
          />
        </div>

        <div>
          <label className="font-bold text-[#141E18] block mb-1">
            Formulation Details &amp; Extraction Method
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none leading-relaxed"
            placeholder="Describe the extract preparation, ratios, and processing steps..."
          />
        </div>

        <div>
          <label className="font-bold text-[#141E18] block mb-1">
            Claimed Novelty / Non-Obvious Synergism Data
          </label>
          <textarea
            rows={2}
            value={novelty}
            onChange={(e) => setNovelty(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none leading-relaxed"
            placeholder="Empirical assay data, synergy indices, or novel therapeutic bio-enhancement..."
          />
        </div>

        <div className="pt-2 flex items-center justify-between">
          <button
            type="button"
            disabled={loading || !title.trim()}
            onClick={handleEvaluate}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loading ? "Evaluating Statutory Bar..." : "Run Patentability Analysis"}</span>
          </button>
        </div>

        {/* Evaluation Output */}
        {result && (
          <div className="mt-5 p-5 rounded-2xl bg-[#FCFBF7] border border-[#C6A15B]/30 space-y-4 animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-[#DCE8DF] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D23]">
                  Statutory Evaluation Outcome
                </span>
                <h3 className="font-extrabold text-sm text-[#123B2A]">
                  {result.invention_title}
                </h3>
              </div>

              <span className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                result.potential_tk_overlap
                  ? "bg-[#FEF6EE] text-[#B54708] border border-[#F9DBAF]"
                  : "bg-[#EEF4EF] text-[#123B2A] border border-[#C5D8C9]"
              }`}>
                {result.potential_tk_overlap ? "⚠️ Section 3(p) TK Overlap Detected" : "✓ Novel Formulation Profile"}
              </span>
            </div>

            {/* Statutory Sections Triggered */}
            {result.statutory_sections_triggered && (
              <div className="space-y-1.5">
                <span className="font-bold text-[#141E18] block">Statutory Sections Triggered:</span>
                <div className="flex flex-wrap gap-2">
                  {result.statutory_sections_triggered.map((sec: string, idx: number) => (
                    <span key={idx} className="bg-[#123B2A] text-[#F7F3E9] px-2.5 py-1 rounded-lg font-semibold text-[11px]">
                      {sec}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Analysis Points */}
            {result.patentability_analysis && (
              <div className="space-y-1.5">
                <span className="font-bold text-[#141E18] block">Legal Reasoning &amp; Grounds:</span>
                <ul className="space-y-1.5 pl-2">
                  {result.patentability_analysis.map((pt: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-[#2C3A33] leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A] mt-1.5 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Research Recommendations */}
            {result.research_recommendations && (
              <div className="bg-[#EEF4EF] p-3.5 rounded-xl border border-[#DCE8DF] space-y-1.5">
                <span className="font-bold text-[#123B2A] block flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E]" />
                  <span>Strategic Regulatory Next Steps:</span>
                </span>
                <ul className="space-y-1 pl-4 list-disc text-[#2C3A33] text-[11px]">
                  {result.research_recommendations.map((rec: string, idx: number) => (
                    <li key={idx}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Send to chat button */}
            {onSendToChat && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onSendToChat(`Evaluate patentability for ${title} containing ${herbs}. Details: ${details}`)}
                  className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Discuss Further in AI Consultation Workspace</span>
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
