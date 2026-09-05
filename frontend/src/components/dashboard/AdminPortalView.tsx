"use client";

import React from "react";
import { Shield, ArrowLeft, Users, Database, FileText, CheckCircle2, Activity } from "lucide-react";

interface AdminPortalViewProps {
  users: any[];
  diagnostics: any;
  loading: boolean;
  onBackToChat: () => void;
  onRefresh: () => void;
}

export default function AdminPortalView({
  users,
  diagnostics,
  loading,
  onBackToChat,
  onRefresh
}: AdminPortalViewProps) {
  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-[#FFFFFF] p-5 sm:p-6 rounded-3xl border border-[#DCE8DF] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#123B2A] text-[#C6A15B] flex items-center justify-center font-bold">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold text-[#8C6D23] uppercase tracking-wider">
              System Administration &amp; Governance
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#123B2A]">
              Platform Administrator Portal
            </h2>
            <p className="text-xs text-[#526359]">
              Manage registered users, daily query quotas, jurisdiction permissions, and statutory vector store health.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="bg-[#F7F5EE] hover:bg-[#EEF4EF] text-[#123B2A] px-3.5 py-2 rounded-xl font-bold text-xs border border-[#DCE8DF] transition-colors"
          >
            Refresh Telemetry
          </button>

          <button
            type="button"
            onClick={onBackToChat}
            className="bg-[#123B2A] hover:bg-[#0B281C] text-[#C6A15B] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Chat</span>
          </button>
        </div>
      </div>

      {/* Diagnostics Metric Cards */}
      {diagnostics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#DCE8DF] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#718078] font-bold text-[10px] uppercase">Registered Researchers</span>
              <Users className="w-4 h-4 text-[#123B2A]" />
            </div>
            <div className="text-2xl font-black text-[#123B2A]">
              {diagnostics.database?.total_users || users.length || 1}
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#DCE8DF] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#718078] font-bold text-[10px] uppercase">Active Conversations</span>
              <FileText className="w-4 h-4 text-[#123B2A]" />
            </div>
            <div className="text-2xl font-black text-[#123B2A]">
              {diagnostics.database?.total_conversations || 0}
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-4 rounded-2xl border border-[#DCE8DF] shadow-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[#718078] font-bold text-[10px] uppercase">Indexed Statutory Chunks</span>
              <Database className="w-4 h-4 text-[#123B2A]" />
            </div>
            <div className="text-2xl font-black text-[#123B2A]">
              {diagnostics.vector_store?.indexed_statutory_chunks || 43}
            </div>
          </div>
        </div>
      )}

      {/* User Table Container */}
      <div className="bg-[#FFFFFF] p-5 sm:p-6 rounded-3xl border border-[#DCE8DF] shadow-xs space-y-4 text-xs">
        <h3 className="font-extrabold text-sm text-[#123B2A] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#C6A15B]" />
          <span>Registered Researchers &amp; Jurisdiction Permissions</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DCE8DF] text-[#718078] font-bold text-[11px]">
                <th className="py-3 px-3">Name / Handle</th>
                <th className="py-3 px-3">Email</th>
                <th className="py-3 px-3">Consultation Role</th>
                <th className="py-3 px-3">Permitted Jurisdictions</th>
                <th className="py-3 px-3">Daily Quota</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id || u.username} className="border-b border-[#EEF4EF] hover:bg-[#FCFBF7]">
                  <td className="py-3 px-3 font-bold text-[#123B2A]">
                    {u.full_name} <span className="font-normal text-[#718078]">(@{u.username})</span>
                  </td>
                  <td className="py-3 px-3 text-[#526359]">{u.email}</td>
                  <td className="py-3 px-3">
                    <span className="bg-[#EEF4EF] text-[#123B2A] font-bold px-2.5 py-0.5 rounded-full text-[10px] border border-[#DCE8DF]">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#2C3A33] font-semibold">
                    {Array.isArray(u.permitted_jurisdictions) ? u.permitted_jurisdictions.join(", ") : u.permitted_jurisdictions || "India, International"}
                  </td>
                  <td className="py-3 px-3 text-[#526359]">{u.daily_query_limit || 100} queries</td>
                  <td className="py-3 px-3">
                    <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      u.is_active !== false ? "bg-[#EEF4EF] text-[#2E6B4E] border border-[#C5D8C9]" : "bg-red-100 text-red-800"
                    }`}>
                      {u.is_active !== false ? "Active" : "Disabled"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
