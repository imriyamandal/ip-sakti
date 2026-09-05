"use client";

import React from "react";
import { 
  Scale, User, Copy, Check, Volume2, VolumeX, RefreshCw, 
  ThumbsUp, ThumbsDown, FileText, Download, AlertTriangle, 
  ShieldCheck, Sparkles, BookOpen
} from "lucide-react";
import { Message, CitationItem } from "./types";
import CitationCard from "./CitationCard";
import ConfidenceIndicator from "./ConfidenceIndicator";
import ResearchPipelineTracker from "./ResearchPipelineTracker";

interface MessageItemProps {
  message: Message;
  previousUserMessage?: string;
  isSpeaking: boolean;
  copiedId: string | null;
  onCopy: (text: string, id: string) => void;
  onSpeak: (text: string, id: string) => void;
  onRegenerate: (query: string) => void;
  onFeedback: (messageId: string, isPositive: boolean) => void;
  onSaveReport: (message: Message) => void;
  onExportReport: (message: Message) => void;
  onInspectCitation: (citation: CitationItem) => void;
}

export default function MessageItem({
  message,
  previousUserMessage,
  isSpeaking,
  copiedId,
  onCopy,
  onSpeak,
  onRegenerate,
  onFeedback,
  onSaveReport,
  onExportReport,
  onInspectCitation
}: MessageItemProps) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex flex-col items-end my-3 animate-fadeIn">
        <div className="flex items-start gap-2.5 max-w-2xl sm:max-w-3xl">
          <div className="bg-[#123B2A] text-[#F7F3E9] px-4 py-3 rounded-2xl rounded-tr-xs text-xs sm:text-sm font-medium shadow-sm leading-relaxed border border-[#0B281C]">
            <div className="text-[10px] font-bold text-[#C6A15B] uppercase tracking-wider mb-1 flex items-center gap-1">
              <span>YOU &middot; REGULATORY INQUIRY</span>
            </div>
            <div className="whitespace-pre-wrap">{message.content}</div>
          </div>
          
          <div className="w-8 h-8 rounded-xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold text-xs shrink-0 border border-[#C6A15B]/30 shadow-xs mt-0.5">
            <User className="w-4 h-4" />
          </div>
        </div>
      </div>
    );
  }

  // Assistant Message
  return (
    <div className="flex flex-col items-start my-4 w-full animate-fadeIn">
      <div className="flex items-start gap-3 w-full max-w-4xl">
        
        {/* IP-SAKTI Emblem */}
        <div className="w-9 h-9 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center shrink-0 border border-[#C6A15B]/40 shadow-xs mt-1">
          <Scale className="w-4 h-4" />
        </div>

        {/* Main Response Container */}
        <div className="flex-1 bg-[#FFFFFF] border border-[#DCE8DF] rounded-3xl rounded-tl-xs p-5 sm:p-6 shadow-sm space-y-4 text-xs sm:text-sm text-[#141E18] min-w-0">
          
          {/* Top Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-[#EEF4EF] text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-xs text-[#123B2A] tracking-tight flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#2E6B4E] animate-pulse"></span>
                <span>IP-SAKTI SAHAYAK</span>
              </span>

              <span className="bg-[#EEF4EF] text-[#123B2A] font-bold text-[10px] px-2.5 py-0.5 rounded-full border border-[#DCE8DF]">
                {message.confidence_label || "Statutory Grounded Guidance"}
              </span>

              {message.latency_ms && (
                <span className="text-[10px] font-mono text-[#718078]">
                  {(message.latency_ms / 1000).toFixed(1)}s
                </span>
              )}
            </div>

            {/* Quick Export & Save Actions */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onExportReport(message)}
                className="bg-[#EEF4EF] hover:bg-[#DCE8DF] text-[#123B2A] px-2.5 py-1 rounded-xl font-bold text-[10.5px] flex items-center gap-1 transition-all border border-[#DCE8DF]"
                title="Download full compliance report"
              >
                <Download className="w-3 h-3 text-[#123B2A]" />
                <span>Export Report</span>
              </button>

              <button
                type="button"
                onClick={() => onSaveReport(message)}
                className="bg-[#FCFBF7] hover:bg-[#EEF4EF] text-[#8C6D23] px-2.5 py-1 rounded-xl font-bold text-[10.5px] flex items-center gap-1 transition-all border border-[#C6A15B]/30"
                title="Save answer to your Saved Reports"
              >
                <FileText className="w-3 h-3 text-[#C6A15B]" />
                <span>Save</span>
              </button>
            </div>
          </div>

          {/* Caution Alert Message if flagged */}
          {message.caution_message && (
            <div className="bg-[#FEF6EE] border border-[#F9DBAF] text-[#B54708] p-3 rounded-2xl flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[#D92D20] shrink-0 mt-0.5" />
              <div className="leading-relaxed font-medium">
                {message.caution_message}
              </div>
            </div>
          )}

          {/* Main Answer Content */}
          <div className="leading-relaxed space-y-3 font-normal text-[#1C2520] selection:bg-[#EEF4EF] selection:text-[#123B2A]">
            {renderFormattedAnswer(message.content)}
          </div>

          {/* Research Pipeline Tracker (Collapsible) */}
          <ResearchPipelineTracker
            timeline={message.timeline}
            intent={message.intent}
            latencyMs={message.latency_ms}
          />

          {/* Statutory Citations Section */}
          {message.citations && message.citations.length > 0 && (
            <div className="pt-3 border-t border-[#EEF4EF] space-y-2.5">
              <div className="text-[10.5px] font-bold text-[#123B2A] uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#C6A15B]" />
                <span>Verified Statutory Sources &amp; Official References ({message.citations.length}):</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {message.citations.map((cit, idx) => (
                  <CitationCard
                    key={idx}
                    citation={cit}
                    onInspect={onInspectCitation}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Confidence Indicator Widget */}
          <ConfidenceIndicator
            confidence={message.confidence}
            confidenceLabel={message.confidence_label}
            breakdown={message.confidence_breakdown}
          />

          {/* Bottom Action Bar (Copy, TTS, Regenerate, Thumbs) */}
          <div className="pt-3 border-t border-[#EEF4EF] flex flex-wrap items-center justify-between gap-2 text-xs text-[#718078]">
            
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Copy */}
              <button
                type="button"
                onClick={() => onCopy(message.content, message.id)}
                className="px-2.5 py-1 bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] rounded-xl font-semibold flex items-center gap-1.5 border border-[#DCE8DF] transition-all"
                title="Copy entire guidance"
              >
                {copiedId === message.id ? (
                  <Check className="w-3 h-3 text-[#2E6B4E]" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedId === message.id ? "Copied!" : "Copy"}</span>
              </button>

              {/* TTS Listen */}
              <button
                type="button"
                onClick={() => onSpeak(message.content, message.id)}
                className={`px-2.5 py-1 rounded-xl font-semibold flex items-center gap-1.5 transition-all border ${
                  isSpeaking
                    ? "bg-[#FEF3F2] border-[#FECDCA] text-[#B42318] animate-pulse font-bold"
                    : "bg-[#F7F5EE] hover:bg-[#EEF4EF] border-[#DCE8DF] text-[#123B2A]"
                }`}
                title={isSpeaking ? "Stop audio" : "Listen to guidance"}
              >
                {isSpeaking ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                <span>{isSpeaking ? "Stop Audio" : "Listen 🔊"}</span>
              </button>

              {/* Regenerate if previous query exists */}
              {previousUserMessage && (
                <button
                  type="button"
                  onClick={() => onRegenerate(previousUserMessage)}
                  className="px-2.5 py-1 bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] rounded-xl font-semibold flex items-center gap-1 border border-[#DCE8DF] transition-all"
                  title="Re-run query with active corpus"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>

            {/* Helpful Feedback */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[#8E9E94] mr-1 hidden sm:inline">Helpful?</span>
              <button
                type="button"
                onClick={() => onFeedback(message.id, true)}
                className={`p-1.5 rounded-xl border transition-all ${
                  message.feedback === "positive"
                    ? "bg-[#EEF4EF] border-[#2E6B4E] text-[#123B2A] font-bold"
                    : "bg-[#F7F5EE] border-[#DCE8DF] text-[#718078] hover:text-[#123B2A] hover:bg-[#EEF4EF]"
                }`}
                title="Helpful guidance"
              >
                <ThumbsUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onFeedback(message.id, false)}
                className={`p-1.5 rounded-xl border transition-all ${
                  message.feedback === "negative"
                    ? "bg-[#FEF3F2] border-[#D92D20] text-[#B42318] font-bold"
                    : "bg-[#F7F5EE] border-[#DCE8DF] text-[#718078] hover:text-[#123B2A] hover:bg-[#EEF4EF]"
                }`}
                title="Not helpful"
              >
                <ThumbsDown className="w-3.5 h-3.5" />
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}

/**
 * Enhanced markdown/text formatter that parses headers, bold keywords,
 * lists, and statutory callouts cleanly for professional legal reading.
 */
function renderFormattedAnswer(text: string) {
  if (!text) return null;

  const paragraphs = text.split(/\n\n+/);

  return paragraphs.map((para, pIdx) => {
    const trimmed = para.trim();
    if (!trimmed) return null;

    // Check for Section Headings like "### Conclusion", "### Legal Basis", "**RECOMMENDED NEXT STEPS**"
    if (/^(#{1,4}\s+|(\*\*)[A-Z\s]{4,}(\*\*):?)/.test(trimmed)) {
      const headingText = trimmed.replace(/^#{1,4}\s+/, "").replace(/^\*\*|\*\*$/g, "");
      return (
        <div key={pIdx} className="pt-2 pb-1">
          <h4 className="font-extrabold text-sm text-[#123B2A] tracking-tight border-b border-[#DCE8DF]/60 pb-1 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B]"></span>
            <span>{headingText}</span>
          </h4>
        </div>
      );
    }

    // Check for bullet lists
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || /^\d+\.\s/.test(trimmed)) {
      const lines = trimmed.split("\n");
      return (
        <ul key={pIdx} className="space-y-1.5 pl-2 my-1.5">
          {lines.map((line, lIdx) => {
            const cleanLine = line.replace(/^[-*]\s+|\d+\.\s+/, "");
            return (
              <li key={lIdx} className="flex items-start gap-2 text-xs sm:text-[13px] leading-relaxed">
                <span className="w-1.5 h-1.5 rounded-full bg-[#123B2A] mt-1.5 shrink-0" />
                <span>{renderInlineFormatting(cleanLine)}</span>
              </li>
            );
          })}
        </ul>
      );
    }

    // Regular paragraph
    return (
      <p key={pIdx} className="text-xs sm:text-[13px] leading-relaxed">
        {renderInlineFormatting(trimmed)}
      </p>
    );
  });
}

/**
 * Replaces **bold** and *italic* and `code` with styled React nodes
 */
function renderInlineFormatting(str: string): React.ReactNode {
  // Simple tokenizing for bold
  const parts = str.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold text-[#123B2A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="bg-[#EEF4EF] text-[#123B2A] px-1.5 py-0.5 rounded-md font-mono text-[11px] border border-[#DCE8DF]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}
