"use client";

import React, { useState } from "react";
import { Leaf, Sparkles, ArrowLeft, CheckCircle2, ShieldCheck, AlertTriangle, MessageSquare } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface ABSWizardViewProps {
  onBackToChat: () => void;
  onSendToChat?: (promptText: string) => void;
}

export default function ABSWizardView({
  onBackToChat,
  onSendToChat
}: ABSWizardViewProps) {
  const [plant, setPlant] = useState("Sarpagandha (Rauvolfia serpentina)");
  const [stateName, setStateName] = useState("Kerala");
  const [entityType, setEntityType] = useState("Indian");
  const [purpose, setPurpose] = useState("Commercial");
  const [activity, setActivity] = useState("Manufacturing and Commercial Sale of Herbal Formulation");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleEvaluateABS = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/abs-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          biological_resource: plant,
          harvesting_state: stateName,
          entity_type: entityType,
          purpose: purpose,
          traditional_knowledge_involved: true,
          intended_activity: activity
        })
      });

      if (res.ok) {
        setResult(await res.json());
      }
    } catch {
      // Fallback
      setResult({
        relevant_authority: entityType === "Indian" ? `State Biodiversity Board (${stateName} SBB)` : "National Biodiversity Authority (NBA, Chennai)",
        applicable_act_section: entityType === "Indian" ? "Section 7 of Biological Diversity Act, 2002" : "Section 3 & Section 19 (Form I Approval)",
        abs_compliance_required: true,
        benefit_sharing_range: "0.1% to 0.5% of ex-factory sale price under ABS Regulations, 2014",
        guidance: "Prior intimation to the State Biodiversity Board is required before commercial sourcing. Vaidyas, local AYUSH practitioners, and cultivated bio-resources have statutory exemptions under 2023 Amendment."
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
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider">
              Biological Diversity Act, 2002 &amp; 2023 Amendment
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123B2A]">
              Access &amp; Benefit Sharing (ABS) Compliance Wizard
            </h2>
            <p className="text-xs text-[#526359]">
              Determine NBA vs State Biodiversity Board (SBB) jurisdiction, benefit sharing fee ranges, and practitioner exemptions.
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
            <label className="font-bold text-[#141E18] block mb-1">
              Plant / Biological Resource Name
            </label>
            <input
              type="text"
              value={plant}
              onChange={(e) => setPlant(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
              placeholder="e.g. Rauvolfia serpentina / Ashwagandha"
            />
          </div>

          <div>
            <label className="font-bold text-[#141E18] block mb-1">
              Harvesting / Sourcing State in India
            </label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
              placeholder="e.g. Kerala, Madhya Pradesh, Uttarakhand"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="font-bold text-[#141E18] block mb-1">
              Applicant Entity Nationality
            </label>
            <select
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-semibold text-xs text-[#141E18] focus:outline-none"
            >
              <option value="Indian">Indian Entity / Citizen / MSME (Sec 7)</option>
              <option value="Foreign">Foreign Entity / NRI / Non-Indian Shareholding (Sec 3)</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-[#141E18] block mb-1">
              Commercial Utilization Purpose
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-semibold text-xs text-[#141E18] focus:outline-none"
            >
              <option value="Commercial">Commercial Manufacturing &amp; Market Sale</option>
              <option value="Research">Pure Academic / Non-Commercial Research</option>
            </select>
          </div>
        </div>

        <div>
          <label className="font-bold text-[#141E18] block mb-1">
            Intended Commercial / Research Activity
          </label>
          <input
            type="text"
            value={activity}
            onChange={(e) => setActivity(e.target.value)}
            className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3.5 py-2.5 font-medium text-xs text-[#141E18] focus:outline-none"
          />
        </div>

        <div className="pt-2 flex items-center justify-between">
          <button
            type="button"
            disabled={loading || !plant.trim()}
            onClick={handleEvaluateABS}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-6 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{loading ? "Evaluating SBB & NBA Terms..." : "Check ABS Requirements"}</span>
          </button>
        </div>

        {/* Results */}
        {result && (
          <div className="mt-5 p-5 rounded-2xl bg-[#FCFBF7] border border-[#C6A15B]/30 space-y-4 animate-fadeIn">
            
            <div className="flex items-center justify-between border-b border-[#DCE8DF] pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8C6D23]">
                  ABS Jurisdiction Determination
                </span>
                <h3 className="font-extrabold text-sm text-[#123B2A]">
                  {plant} &middot; {stateName}
                </h3>
              </div>
              <span className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                result.abs_compliance_required
                  ? "bg-[#FEF6EE] text-[#B54708] border border-[#F9DBAF]"
                  : "bg-[#EEF4EF] text-[#123B2A] border border-[#C5D8C9]"
              }`}>
                {result.abs_compliance_required ? "Compliance Mandated" : "Exemption Applicable"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3.5 rounded-xl border border-[#DCE8DF] space-y-0.5">
                <span className="text-[#718078] font-bold text-[10px] uppercase">Enforcing Authority</span>
                <div className="font-bold text-[#123B2A]">{result.relevant_authority}</div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-[#DCE8DF] space-y-0.5">
                <span className="text-[#718078] font-bold text-[10px] uppercase">Applicable Statutory Section</span>
                <div className="font-bold text-[#123B2A]">{result.applicable_act_section}</div>
              </div>
            </div>

            {result.benefit_sharing_range && (
              <div className="bg-white p-3.5 rounded-xl border border-[#DCE8DF] space-y-1">
                <span className="text-[#718078] font-bold text-[10px] uppercase">Benefit Sharing Range</span>
                <div className="font-bold text-[#141E18] text-xs">{result.benefit_sharing_range}</div>
              </div>
            )}

            {result.guidance && (
              <div className="bg-[#EEF4EF] p-3.5 rounded-xl border border-[#DCE8DF] text-xs text-[#2C3A33] leading-relaxed">
                <span className="font-bold text-[#123B2A] block mb-1">Statutory Compliance Guidance:</span>
                <p>{result.guidance}</p>
              </div>
            )}

            {onSendToChat && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => onSendToChat(`Explain ABS compliance roadmap for sourcing ${plant} in ${stateName} by ${entityType} entity.`)}
                  className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Ask IP-SAKTI for step-by-step ABS filing guide</span>
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
