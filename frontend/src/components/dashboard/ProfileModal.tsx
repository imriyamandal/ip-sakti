"use client";

import React from "react";
import { X, User, Shield, LogOut, CheckCircle2, Globe, Mail, Briefcase } from "lucide-react";
import { UserProfile } from "./types";

interface ProfileModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  onClose: () => void;
  onLogout: () => void;
}

export default function ProfileModal({
  isOpen,
  currentUser,
  onClose,
  onLogout
}: ProfileModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-[#FFFFFF] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#DCE8DF] space-y-4 text-xs">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EEF4EF] pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold text-xs">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#123B2A]">
                User Profile &amp; Settings
              </h3>
              <span className="text-[10px] text-[#718078] font-medium">
                Active Research Session Metadata
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-[#718078] hover:text-[#123B2A] p-1 rounded-lg hover:bg-[#EEF4EF] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Details List */}
        <div className="space-y-3">
          
          <div className="bg-[#FCFBF7] p-3 rounded-2xl border border-[#DCE8DF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#C6A15B] text-[#0B281C] flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
              {(currentUser.full_name || currentUser.username || "U")[0].toUpperCase()}
            </div>
            <div>
              <div className="font-extrabold text-sm text-[#123B2A]">
                {currentUser.full_name || currentUser.username}
              </div>
              <div className="text-[11px] text-[#526359] font-medium">
                @{currentUser.username}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            <div className="bg-[#FFFFFF] p-2.5 rounded-xl border border-[#DCE8DF] flex items-center justify-between">
              <span className="text-[#718078] font-medium flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#8C6D23]" />
                <span>Email Address:</span>
              </span>
              <span className="font-semibold text-[#141E18]">{currentUser.email || "researcher@ayush.gov.in"}</span>
            </div>

            <div className="bg-[#FFFFFF] p-2.5 rounded-xl border border-[#DCE8DF] flex items-center justify-between">
              <span className="text-[#718078] font-medium flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-[#8C6D23]" />
                <span>Consultation Role:</span>
              </span>
              <span className="font-bold text-[#123B2A] bg-[#EEF4EF] px-2 py-0.5 rounded-md border border-[#DCE8DF]">
                {currentUser.role}
              </span>
            </div>

            <div className="bg-[#FFFFFF] p-2.5 rounded-xl border border-[#DCE8DF] flex items-center justify-between">
              <span className="text-[#718078] font-medium flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-[#8C6D23]" />
                <span>Permitted Jurisdictions:</span>
              </span>
              <span className="font-semibold text-[#141E18]">
                {currentUser.permitted_jurisdictions?.join(", ") || "India, International"}
              </span>
            </div>

            <div className="bg-[#FFFFFF] p-2.5 rounded-xl border border-[#DCE8DF] flex items-center justify-between">
              <span className="text-[#718078] font-medium flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#8C6D23]" />
                <span>Account Status:</span>
              </span>
              <span className="font-bold text-[#2E6B4E] flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-[#2E6B4E]" />
                <span>Active &amp; Verified</span>
              </span>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[#EEF4EF] flex items-center justify-between">
          <button
            type="button"
            onClick={onLogout}
            className="text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold transition-colors shadow-xs"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
