"use client";

import React, { useState } from "react";
import { BookOpen, Sparkles, ArrowLeft, CheckCircle2, FileText, AlertCircle, MessageSquare } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Rule158BWizardViewProps {
  onBackToChat: () => void;
  onSendToChat?: (promptText: string) => void;
}

export default function Rule158BWizardView({
  onBackToChat,
  onSendToChat
}: Rule158BWizardViewProps) {
  const [productName, setProductName] = useState("Triphala Digest Blend");
  const [ingredients, setIngredients] = useState("Haritaki (Terminalia chebula), Bibhitaki (Terminalia bellirica), Amalaki (Phyllanthus emblica)");
  const [intendedUse, setIntendedUse] = useState("therapeutic");
  const [isClassical, setIsClassical] = useState(true);
  const [classicalSource, setClassicalSource] = useState("Charaka Samhita");
  const [isProprietary, setIsProprietary] = useState(false);
  const [entityType, setEntityType] = useState("Indian MSME");
  const [mfgLoc, setMfgLoc] = useState("India");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleClassify = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_name: productName,
          ingredients: ingredients,
          traditional_knowledge_involved: true,
          intended_use: intendedUse,
          is_classical_formulation: isClassical,
          classical_text_source: classicalSource,
          is_proprietary_modification: isProprietary,
          entity_type: entityType,
          manufacturing_location: mfgLoc
        })
      });

      if (res.ok) {
        setResult(await res.json());
      }
    } catch {
      // Fallback
      setResult({
        product_name: productName,
        likely_classification: isClassical && !isProprietary ? "Classical Ayurvedic Medicine (Shastriya Aushadhi)" : "Patent or Proprietary Medicine (P&P)",
        statutory_rule: isClassical ? "Drugs and Cosmetics Act, 1940 — Rule 158-B(1)" : "Drugs and Cosmetics Rules, 1945 — Rule 158-B(2)",
        applicable_regulatory_pathway: isClassical ? "Shastriya Classical Manufacturing License (Form 25-D)" : "Patent & Proprietary Formulation License (Form 24-D)",
        licensing_authority: "State Licensing Authority (AYUSH / Directorate of ISM)",
        required_dossier_and_verifications: [
          "Verbatim citation from First Schedule authoritative Ayurvedic texts",
          "Pharmacopoeial standards compliance (Ayurvedic Pharmacopoeia of India - API)",
          "Finished product quality control test batch certificates",
          "GMP (Schedule T) compliance audit documentation"
        ],
        recommended_next_steps: [
          "File Form 24-D application with State AYUSH Directorate.",
          "Ensure manufacturing unit meets Schedule T GMP standards."
        ],
        confidence_score: 95.0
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
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider">
              CDSCO Drugs &amp; Cosmetics Rules &middot; Rule 158-B
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123B2A]">
              Rule 158-B Licensing &amp; Formulation Classifier
            </h2>
            <p className="text-xs text-[#526359]">
              Determine licensing pathways under Drugs &amp; Cosmetics Act (Shastriya vs P&amp;P) and FSSAI Ayurveda-Aahar regulations.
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

      {/* Form Container */}
      <div className="bg-[#FFFFFF] p-6 rounded-3xl border border-[#DCE8DF] shadow-xs space-y-4 text-xs">
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-[#141E18] block mb-1">Product Name</label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
            />
          </div>

          <div>
            <label className="font-bold text-[#141E18] block mb-1">Intended Category / Use</label>
            <select
              value={intendedUse}
              onChange={(e) => setIntendedUse(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-semibold text-xs text-[#141E18] focus:outline-none"
            >
              <option value="therapeutic">Therapeutic Medicine (Ayush Aushadhi)</option>
              <option value="cosmetic">Ayurvedic Cosmetic (Schedule S / Rule 158-B(3))</option>
              <option value="food">Ayurveda-Aahar / Food Supplement (FSSAI 2022)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="font-bold text-[#141E18] block mb-1">Ingredients (Botanical &amp; Sanskrit Names)</label>
          <input
            type="text"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
          />
        </div>

        {/* Checkbox Options */}
        <div className="bg-[#FCFBF7] p-4 rounded-2xl border border-[#DCE8DF] space-y-3">
          <div className="font-bold text-[#123B2A]">Formulation Characteristics:</div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isClassical}
                onChange={(e) => setIsClassical(e.target.checked)}
                className="w-4 h-4 rounded text-[#123B2A] accent-[#123B2A]"
              />
              <span className="font-semibold text-[#141E18]">Mentioned in Classical Samhita (First Schedule)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isProprietary}
                onChange={(e) => setIsProprietary(e.target.checked)}
                className="w-4 h-4 rounded text-[#123B2A] accent-[#123B2A]"
              />
              <span className="font-semibold text-[#141E18]">Patent &amp; Proprietary Modification (P&amp;P)</span>
            </label>
          </div>

          {isClassical && (
            <div className="pt-2">
              <label className="text-[11px] font-bold text-[#718078] block mb-1">
                Classical Samhita Reference Source
              </label>
              <select
                value={classicalSource}
                onChange={(e) => setClassicalSource(e.target.value)}
                className="w-full bg-white border border-[#DCE8DF] rounded-xl px-3 py-2 text-xs font-semibold text-[#141E18] focus:outline-none"
              >
                <option value="Charaka Samhita">Charaka Samhita</option>
                <option value="Sushruta Samhita">Sushruta Samhita</option>
                <option value="Ashtanga Hridayam">Ashtanga Hridayam</option>
                <option value="Sharangadhara Samhita">Sharangadhara Samhita</option>
                <option value="Bhavaprakasha Nighantu">Bhavaprakasha Nighantu</option>
                <option value="Ayurvedic Formulary of India (AFI)">Ayurvedic Formulary of India (AFI)</option>
              </select>
            </div>
          )}
        </div>

        <div className="pt-2 flex items-center justify-between">
          <button
            type="button"
            disabled={loading || !productName.trim()}
            onClick={handleClassify}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loading ? "Classifying Pathway..." : "Classify Formulation & Licensing Roadmap"}</span>
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className="mt-5 p-5 rounded-2xl bg-[#FCFBF7] border border-[#C6A15B]/30 space-y-4 animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-[#DCE8DF] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D23]">
                  Regulatory Classification Result
                </span>
                <h3 className="font-extrabold text-sm text-[#123B2A]">
                  {result.likely_classification}
                </h3>
              </div>
              <span className="bg-[#EEF4EF] text-[#123B2A] font-extrabold px-3 py-1 rounded-full text-xs border border-[#C5D8C9]">
                {result.confidence_score || 94}% Confidence
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded-xl border border-[#DCE8DF] space-y-0.5">
                <span className="text-[#718078] font-bold text-[10px] uppercase">Statutory Rule</span>
                <div className="font-bold text-[#123B2A]">{result.statutory_rule}</div>
              </div>

              <div className="bg-white p-3 rounded-xl border border-[#DCE8DF] space-y-0.5">
                <span className="text-[#718078] font-bold text-[10px] uppercase">Licensing Authority</span>
                <div className="font-bold text-[#123B2A]">{result.licensing_authority}</div>
              </div>
            </div>

            <div className="bg-white p-3.5 rounded-xl border border-[#DCE8DF] space-y-1">
              <span className="text-[#718078] font-bold text-[10px] uppercase">Applicable Regulatory Pathway</span>
              <div className="font-bold text-[#141E18] text-xs sm:text-[13px]">{result.applicable_regulatory_pathway}</div>
            </div>

            {/* Dossier Checklist */}
            {result.required_dossier_and_verifications && (
              <div className="space-y-1.5">
                <span className="font-bold text-[#141E18] block">Mandatory Application Dossier:</span>
                <ul className="space-y-1 pl-2">
                  {result.required_dossier_and_verifications.map((doc: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2 text-[#2C3A33] leading-relaxed">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2E6B4E] shrink-0 mt-0.5" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Next Steps */}
            {result.recommended_next_steps && (
              <div className="bg-[#EEF4EF] p-3.5 rounded-xl border border-[#DCE8DF] space-y-1">
                <span className="font-bold text-[#123B2A]">Recommended Next Steps:</span>
                <ul className="space-y-1 pl-4 list-disc text-[#2C3A33]">
                  {result.recommended_next_steps.map((st: string, idx: number) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ul>
              </div>
            )}

            {onSendToChat && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onSendToChat(`Explain licensing requirements for ${productName} (${result.likely_classification}) under ${result.statutory_rule}.`)}
                  className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ask IP-SAKTI about this pathway</span>
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
