"use client";

import React, { useState, useEffect } from "react";
import { X, Edit3 } from "lucide-react";

interface RenameModalProps {
  sessionId: string | null;
  initialTitle: string;
  onClose: () => void;
  onSubmit: (sessionId: string, newTitle: string) => void;
}

export default function RenameModal({
  sessionId,
  initialTitle,
  onClose,
  onSubmit
}: RenameModalProps) {
  const [title, setTitle] = useState(initialTitle);

  useEffect(() => {
    setTitle(initialTitle);
  }, [initialTitle]);

  if (!sessionId) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit(sessionId, title.trim());
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-[#FFFFFF] rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-[#DCE8DF] space-y-4 text-xs">
        
        <div className="flex items-center justify-between border-b border-[#EEF4EF] pb-2.5">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-[#123B2A]" />
            <h3 className="font-extrabold text-sm text-[#123B2A]">
              Rename Consultation
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#718078] hover:text-[#123B2A] p-1 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] font-bold text-[#141E18] block mb-1">
              Consultation Title
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#FCFBF7] border border-[#DCE8DF] focus:border-[#123B2A] rounded-xl px-3 py-2 text-xs font-semibold text-[#141E18] focus:outline-none focus:ring-1 focus:ring-[#123B2A]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#EEF4EF]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] rounded-xl font-semibold border border-[#DCE8DF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-4 py-1.5 bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] rounded-xl font-bold shadow-xs transition-colors"
            >
              Save Title
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
