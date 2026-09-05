"use client";

import React, { useState } from "react";
import { 
  Scale, Plus, Search, Pin, PinOff, Edit3, Trash2, 
  FileText, Shield, User, LogOut, X, ChevronRight, MessageSquare
} from "lucide-react";
import { ChatSessionItem, HistoryCategorized, UserProfile } from "./types";

interface SidebarProps {
  isOpen: boolean;
  activeSessionId: string;
  history: HistoryCategorized;
  currentUser: UserProfile;
  savedReportsCount: number;
  activeTab: string;
  onClose: () => void;
  onStartNewChat: () => void;
  onSelectSession: (id: string) => void;
  onTogglePin: (id: string, e: React.MouseEvent) => void;
  onRenameSession: (id: string, currentTitle: string) => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onOpenProfile: () => void;
  onOpenSavedReports: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export default function Sidebar({
  isOpen,
  activeSessionId,
  history,
  currentUser,
  savedReportsCount,
  activeTab,
  onClose,
  onStartNewChat,
  onSelectSession,
  onTogglePin,
  onRenameSession,
  onDeleteSession,
  onOpenProfile,
  onOpenSavedReports,
  onOpenAdmin,
  onLogout
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filterSessions = (list: ChatSessionItem[]) => {
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((s) => s.title.toLowerCase().includes(q));
  };

  const pinnedList = filterSessions(history.pinned || []);
  const todayList = filterSessions(history.today || []);
  const yesterdayList = filterSessions(history.yesterday || []);
  const olderList = filterSessions(history.older || []);

  const hasAnySessions = 
    pinnedList.length > 0 || 
    todayList.length > 0 || 
    yesterdayList.length > 0 || 
    olderList.length > 0;

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden transition-opacity"
        />
      )}

      <aside className={`
        fixed lg:static top-0 left-0 bottom-0
        ${isOpen ? "w-72 sm:w-80 translate-x-0" : "w-0 -translate-x-full lg:w-0"}
        bg-[#0B281C] text-[#F7F3E9] flex flex-col justify-between shrink-0
        transition-all duration-300 ease-in-out border-r border-[#123B2A] z-40 h-screen overflow-hidden shadow-2xl lg:shadow-none
      `}>
        
        {/* Top Header & New Consultation */}
        <div className="p-3.5 space-y-3 shrink-0">
          
          {/* Brand Row */}
          <div className="flex items-center justify-between px-2 pt-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center border border-[#C6A15B]/30 shadow-xs">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <span className="font-extrabold text-sm tracking-tight text-white block">
                  IP-SAKTI
                </span>
                <span className="text-[9px] font-bold text-[#C6A15B] tracking-wider uppercase block -mt-0.5">
                  SAHAYAK INTELLIGENCE
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors lg:hidden"
              title="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* New Consultation Button */}
          <button
            type="button"
            onClick={onStartNewChat}
            className="w-full bg-[#123B2A] hover:bg-[#164834] text-[#F7F3E9] border border-[#C6A15B]/30 hover:border-[#C6A15B] p-2.5 rounded-2xl font-bold text-xs flex items-center justify-between shadow-xs transition-all duration-200 cursor-pointer group"
          >
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-lg bg-[#0B281C] text-[#C6A15B] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Plus className="w-3.5 h-3.5" />
              </div>
              <span className="group-hover:text-white">New Consultation</span>
            </div>
            <span className="text-[10px] text-[#C6A15B] font-mono bg-black/40 px-2 py-0.5 rounded-md border border-[#C6A15B]/20">
              Ctrl+K
            </span>
          </button>

          {/* Instant Search Box */}
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 pointer-events-none" />
            <input
              type="text"
              placeholder="Search consultations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 hover:bg-white/10 focus:bg-black/30 border border-white/10 focus:border-[#C6A15B]/60 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-white/40 focus:outline-none transition-colors"
            />
          </div>

        </div>

        {/* Scrollable Conversation History Feed */}
        <div className="flex-1 overflow-y-auto px-3 space-y-4 text-xs py-1 custom-scrollbar">
          
          {/* Pinned Section */}
          {pinnedList.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-[#C6A15B] uppercase tracking-wider px-2.5 py-1 flex items-center gap-1.5">
                <Pin className="w-3 h-3 text-[#C6A15B]" />
                <span>Pinned Inquiries</span>
              </div>
              {pinnedList.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  isActive={activeSessionId === s.id && activeTab === "chat"}
                  onSelect={() => onSelectSession(s.id)}
                  onTogglePin={(e) => onTogglePin(s.id, e)}
                  onRename={() => onRenameSession(s.id, s.title)}
                  onDelete={(e) => onDeleteSession(s.id, e)}
                />
              ))}
            </div>
          )}

          {/* Today Section */}
          {todayList.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-white/50 uppercase tracking-wider px-2.5 py-1">
                Today
              </div>
              {todayList.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  isActive={activeSessionId === s.id && activeTab === "chat"}
                  onSelect={() => onSelectSession(s.id)}
                  onTogglePin={(e) => onTogglePin(s.id, e)}
                  onRename={() => onRenameSession(s.id, s.title)}
                  onDelete={(e) => onDeleteSession(s.id, e)}
                />
              ))}
            </div>
          )}

          {/* Yesterday Section */}
          {yesterdayList.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-white/50 uppercase tracking-wider px-2.5 py-1">
                Yesterday
              </div>
              {yesterdayList.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  isActive={activeSessionId === s.id && activeTab === "chat"}
                  onSelect={() => onSelectSession(s.id)}
                  onTogglePin={(e) => onTogglePin(s.id, e)}
                  onRename={() => onRenameSession(s.id, s.title)}
                  onDelete={(e) => onDeleteSession(s.id, e)}
                />
              ))}
            </div>
          )}

          {/* Older Section */}
          {olderList.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-white/50 uppercase tracking-wider px-2.5 py-1">
                Previous Consultations
              </div>
              {olderList.map((s) => (
                <SessionRow
                  key={s.id}
                  session={s}
                  isActive={activeSessionId === s.id && activeTab === "chat"}
                  onSelect={() => onSelectSession(s.id)}
                  onTogglePin={(e) => onTogglePin(s.id, e)}
                  onRename={() => onRenameSession(s.id, s.title)}
                  onDelete={(e) => onDeleteSession(s.id, e)}
                />
              ))}
            </div>
          )}

          {/* Empty Conversation State */}
          {!hasAnySessions && (
            <div className="text-center py-10 px-3 text-white/40 space-y-2">
              <MessageSquare className="w-7 h-7 mx-auto text-white/20" />
              <div className="text-[11px] leading-relaxed">
                {searchQuery ? "No matching conversations found." : "No previous consultations yet. Ask your first IP inquiry!"}
              </div>
            </div>
          )}

        </div>

        {/* Sidebar Footer: Saved Reports, Admin & Profile */}
        <div className="p-3 border-t border-white/10 bg-black/30 space-y-2 shrink-0">
          
          {/* Saved Reports Shortcut */}
          <button
            type="button"
            onClick={onOpenSavedReports}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "reports"
                ? "bg-[#C6A15B] text-[#0B281C] font-bold shadow-xs"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              <span>Saved Reports</span>
            </div>
            <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full font-bold">
              {savedReportsCount}
            </span>
          </button>

          {/* Admin Management (if admin) */}
          {currentUser.is_admin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                activeTab === "admin"
                  ? "bg-[#C6A15B] text-[#0B281C] font-bold"
                  : "text-[#C6A15B] hover:bg-white/10"
              }`}
            >
              <Shield className="w-4 h-4" />
              <span>Admin Management</span>
            </button>
          )}

          {/* User Profile Pill */}
          <div
            onClick={onOpenProfile}
            className="flex items-center justify-between p-2 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer transition-all border border-white/5 group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#C6A15B] text-[#0B281C] flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                {(currentUser.full_name || currentUser.username || "U")[0].toUpperCase()}
              </div>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold text-white truncate max-w-[130px]">
                  {currentUser.full_name || currentUser.username}
                </div>
                <div className="text-[10px] text-[#C6A15B] truncate max-w-[130px]">
                  {currentUser.role}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLogout();
              }}
              className="text-white/40 hover:text-red-400 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

      </aside>
    </>
  );
}

interface SessionRowProps {
  session: ChatSessionItem;
  isActive: boolean;
  onSelect: () => void;
  onTogglePin: (e: React.MouseEvent) => void;
  onRename: () => void;
  onDelete: (e: React.MouseEvent) => void;
}

function SessionRow({
  session,
  isActive,
  onSelect,
  onTogglePin,
  onRename,
  onDelete
}: SessionRowProps) {
  return (
    <div
      onClick={onSelect}
      className={`group relative flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer transition-all duration-150 ${
        isActive
          ? "bg-[#123B2A] text-[#F7F3E9] font-bold shadow-xs border-l-2 border-[#C6A15B]"
          : "text-white/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="truncate pr-2 text-xs leading-snug">
        {session.title || "Regulatory Consultation"}
      </span>

      {/* Action Buttons (Opacity on hover) */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          type="button"
          onClick={onTogglePin}
          className="p-1 text-white/50 hover:text-[#C6A15B] rounded"
          title={session.pinned ? "Unpin conversation" : "Pin conversation"}
        >
          {session.pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRename();
          }}
          className="p-1 text-white/50 hover:text-white rounded"
          title="Rename conversation"
        >
          <Edit3 className="w-3 h-3" />
        </button>

        <button
          type="button"
          onClick={onDelete}
          className="p-1 text-white/50 hover:text-red-400 rounded"
          title="Delete conversation"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
