"use client";

import React, { useState, useEffect } from "react";
import { ScrollText, Search, Filter, ShieldCheck, Clock, UserCheck, RefreshCw } from "lucide-react";

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("ALL");
  const [entityFilter, setEntityFilter] = useState("ALL");

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/audit?action=${actionFilter}&entity=${entityFilter}`);
      const json = await res.json();
      if (res.ok) setLogs(json.logs || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [actionFilter, entityFilter]);

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Immutable System Audit Ledger</h2>
          <p className="text-xs text-slate-500">
            Cryptographically tracked audit trail recording all product creations, stock deltas, POS transactions, and configuration changes.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Ledger
        </button>
      </div>

      {/* Filter Row */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-600">Action:</span>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800"
          >
            <option value="ALL">All Actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="INWARD">INWARD</option>
            <option value="OUTWARD">OUTWARD</option>
            <option value="DAMAGE">DAMAGE</option>
            <option value="POS_SALE">POS SALE</option>
            <option value="REORDER_APPROVED">REORDER APPROVED</option>
            <option value="SETTINGS_CHANGE">SETTINGS CHANGE</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-600">Entity:</span>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800"
          >
            <option value="ALL">All Entities</option>
            <option value="PRODUCT">PRODUCT</option>
            <option value="STOCK">STOCK</option>
            <option value="SALE">SALE</option>
            <option value="CATEGORY">CATEGORY</option>
            <option value="SUPPLIER">SUPPLIER</option>
            <option value="EVENT">EVENT</option>
            <option value="SETTINGS">SETTINGS</option>
          </select>
        </div>
      </div>

      {/* Audit Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Responsible User</th>
                <th className="py-3 px-4">IP Address</th>
                <th className="py-3 px-4">Transaction Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 font-sans">
                    No audit logs matching selection.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          log.action === "POS_SALE"
                            ? "bg-emerald-100 text-emerald-800"
                            : log.action === "INWARD"
                            ? "bg-blue-100 text-blue-800"
                            : log.action === "DAMAGE"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-700">{log.entity}</td>
                    <td className="py-2.5 px-4 font-sans text-slate-900 font-medium">
                      {log.user?.fullName || "System Engine"}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">{log.ipAddress || "127.0.0.1"}</td>
                    <td className="py-2.5 px-4 font-sans text-slate-700">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
