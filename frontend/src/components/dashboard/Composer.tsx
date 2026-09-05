"use client";

import React, { useRef, useEffect } from "react";
import { Send, Mic, MicOff, Paperclip, Sparkles, Languages, Globe } from "lucide-react";

interface ComposerProps {
  inputVal: string;
  isSending: boolean;
  isListening: boolean;
  speechSupported: boolean;
  jurisdiction: string;
  languageName: string;
  onInputChange: (val: string) => void;
  onSend: (text: string) => void;
  onToggleVoice: () => void;
  onQuickPrompt?: (prompt: string) => void;
}

export default function Composer({
  inputVal,
  isSending,
  isListening,
  speechSupported,
  jurisdiction,
  languageName,
  onInputChange,
  onSend,
  onToggleVoice,
  onQuickPrompt
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [inputVal]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (inputVal.trim() && !isSending) {
        onSend(inputVal.trim());
      }
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-2 sm:px-4 shrink-0 space-y-2">
      
      {/* Main Command Center Container */}
      <div className="bg-[#FFFFFF] rounded-3xl border border-[#DCE8DF] focus-within:border-[#123B2A] focus-within:ring-2 focus-within:ring-[#123B2A]/10 shadow-lg p-3 sm:p-4 transition-all duration-200">
        
        {/* Input Text Area */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={inputVal}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={`Ask IP-SAKTI anything about Ayurvedic patentability, Rule 158-B, ABS compliance, or Section 3(p)...`}
          className="w-full bg-transparent resize-none text-xs sm:text-sm font-normal text-[#141E18] placeholder:text-[#8E9E94] focus:outline-none min-h-[38px] max-h-36 py-1 px-1.5 leading-relaxed selection:bg-[#EEF4EF] selection:text-[#123B2A]"
        />

        {/* Bottom Toolbar */}
        <div className="flex items-center justify-between pt-2 border-t border-[#F5F1E8] gap-2">
          
          {/* Status Chips: Active Jurisdiction & Language */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#123B2A] bg-[#EEF4EF] px-2.5 py-1 rounded-xl border border-[#DCE8DF] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2E6B4E]"></span>
              <span>{jurisdiction}</span>
            </span>

            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#526359] bg-[#F7F5EE] px-2.5 py-1 rounded-xl border border-[#E2ECE5] shrink-0">
              <Languages className="w-3 h-3 text-[#8C6D23]" />
              <span>{languageName}</span>
            </span>
          </div>

          {/* Action Buttons: Voice Input & Send */}
          <div className="flex items-center gap-1.5 shrink-0">
            
            {/* Speech to text */}
            {speechSupported && (
              <button
                type="button"
                onClick={onToggleVoice}
                className={`p-2 rounded-2xl transition-all ${
                  isListening
                    ? "bg-[#FEF3F2] border border-[#FECDCA] text-[#D92D20] animate-pulse shadow-sm"
                    : "bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#526359] hover:text-[#123B2A] border border-[#E2ECE5]"
                }`}
                title={isListening ? "Listening... Click to stop" : "Speak query (Speech to Text)"}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
            )}

            {/* Primary Send Button */}
            <button
              type="button"
              disabled={!inputVal.trim() || isSending}
              onClick={() => onSend(inputVal.trim())}
              className="px-4 py-2 bg-[#123B2A] hover:bg-[#0B281C] disabled:bg-[#E2ECE5] disabled:text-[#8E9E94] text-[#C6A15B] disabled:cursor-not-allowed rounded-2xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all duration-200 cursor-pointer"
              title="Submit consultation query (Enter)"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5 text-inherit" />
            </button>
          </div>

        </div>

      </div>

      {/* Regulatory Legal Disclaimer */}
      <div className="text-[10px] text-[#718078] text-center px-4 leading-tight">
        <span>IP-SAKTI Sahayak provides statutory research guidance and does not constitute formal legal advice.</span>
      </div>

    </div>
  );
}
