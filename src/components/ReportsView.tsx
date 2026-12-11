"use client";

import React, { useState, useEffect } from "react";
import {
  FileSpreadsheet,
  Download,
  FileText,
  Table,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

export const ReportsView: React.FC = () => {
  const [selectedType, setSelectedType] = useState<string>("products");
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const reportTypes = [
    { id: "products", name: "Product Catalog Report", desc: "SKUs, categories, brands, price margins, and reorder levels" },
    { id: "inventory", name: "Inventory Valuation Report", desc: "Current stock units, cost valuation, retail value, and stock state" },
    { id: "sales", name: "POS Sales & Revenue Report", desc: "Recent invoices, payment methods, customer names, and line items" },
    { id: "low_stock", name: "Low-Stock & Critical Items", desc: "Products at or below reorder threshold with supplier lead time" },
    { id: "movements", name: "Stock Movement Audit Ledger", desc: "Chronological inward, outward, and damaged inventory movements" },
    { id: "damaged", name: "Damaged Stock Loss Report", desc: "Write-off log with verified damage reasons and estimated monetary loss" },
    { id: "reorder", name: "Intelligent Reorder Plan", desc: "Recommended purchase orders with lead-time demand & safety buffers" },
    { id: "audit", name: "System Audit Ledger Report", desc: "Security and administrative audit trail with user actions and IP records" },
  ];

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?type=${selectedType}&format=json`);
      const json = await res.json();
      if (res.ok) setReportData(json.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedType]);

  const handleDownloadCsv = () => {
    window.location.href = `/api/reports?type=${selectedType}&format=csv`;
  };

  const columns = reportData.length > 0 ? Object.keys(reportData[0]) : [];

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Reports Center & 1-Click CSV Export</h2>
          <p className="text-xs text-slate-500">
            Export comprehensive regulatory, financial, stock audit, and sales ledgers in RFC-4180 standard CSV format.
          </p>
        </div>

        <button
          onClick={handleDownloadCsv}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
        >
          <Download className="h-4 w-4" />
          Download CSV File
        </button>
      </div>

      {/* Report Type Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {reportTypes.map((t) => {
          const isSelected = selectedType === t.id;
          return (
            <div
              key={t.id}
              onClick={() => setSelectedType(t.id)}
              className={`cursor-pointer rounded-xl border p-3 transition text-left ${
                isSelected
                  ? "border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-500"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <h4 className={`text-xs font-bold ${isSelected ? "text-blue-900" : "text-slate-800"}`}>
                {t.name}
              </h4>
              <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{t.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Report Table Preview */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-bold text-slate-900">
              Live Preview: {reportTypes.find((t) => t.id === selectedType)?.name}
            </span>
            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
              {reportData.length} records
            </span>
          </div>

          <button
            onClick={fetchReport}
            className="flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
            <RefreshCw className="h-6 w-6 animate-spin text-blue-600 mb-2" />
            <p className="text-xs text-slate-500">Generating report preview...</p>
          </div>
        ) : reportData.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">No records available for this report type.</div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200 sticky top-0 z-10">
                <tr>
                  {columns.map((col, idx) => (
                    <th key={idx} className="py-2.5 px-3.5 whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/80 transition font-sans">
                    {columns.map((col, cIdx) => (
                      <td key={cIdx} className="py-2.5 px-3.5 whitespace-nowrap">
                        {String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
