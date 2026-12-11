"use client";

import React from "react";
import { Printer, X, ShoppingBag, AlertTriangle } from "lucide-react";

interface ReceiptModalProps {
  sale: any;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ sale, onClose }) => {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const dairyExpiryItems = (sale.items || []).filter((item: any) => {
    const catCode = item.product?.category?.code || item.categoryCode;
    return catCode === "DAIRY" && item.product?.expiryDate;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Receipt Content Printable Area */}
        <div id="printable-receipt" className="space-y-4 font-mono text-xs text-slate-800">
          {/* Header */}
          <div className="text-center pb-3 border-b border-dashed border-slate-300">
            <div className="flex justify-center mb-1 text-blue-600">
              <ShoppingBag className="h-7 w-7" />
            </div>
            <h2 className="text-sm font-bold tracking-tight uppercase text-slate-900 font-sans">
              FreshMart Supermarket &amp; General Store
            </h2>
            <p className="text-[11px] text-slate-500 font-sans">
              Shop #14, University Commercial Arcade, City Centre
            </p>
            <p className="text-[10px] text-slate-500 font-sans">
              Phone: +91 98765 43210 • GSTIN: 27AABCP1234F1Z8
            </p>
          </div>

          {/* Meta Details */}
          <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 border-b border-dashed border-slate-300 pb-2">
            <div>
              <span className="text-slate-400">Invoice:</span> {sale.invoiceNo}
            </div>
            <div className="text-right">
              <span className="text-slate-400">Date:</span>{" "}
              {new Date(sale.createdAt).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}
            </div>
            <div>
              <span className="text-slate-400">Customer:</span> {sale.customerName || "Walk-in"}
            </div>
            <div className="text-right">
              <span className="text-slate-400">Cashier:</span> {sale.cashier?.fullName || "Staff"}
            </div>
            <div>
              <span className="text-slate-400">Payment:</span> {sale.paymentMethod}
            </div>
            <div className="text-right">
              <span className="text-slate-400">Status:</span> PAID
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-1.5 py-1">
            <div className="grid grid-cols-12 font-bold text-slate-900 text-[11px] pb-1 border-b border-slate-200">
              <div className="col-span-6">ITEM</div>
              <div className="col-span-2 text-center">QTY</div>
              <div className="col-span-2 text-right">RATE</div>
              <div className="col-span-2 text-right">AMT</div>
            </div>

            {sale.items?.map((item: any, idx: number) => {
              const isDairy = (item.product?.category?.code || item.categoryCode) === "DAIRY";
              const expDate = item.product?.expiryDate ? new Date(item.product.expiryDate) : null;
              return (
                <div key={idx} className="py-0.5">
                  <div className="grid grid-cols-12 text-[11px]">
                    <div className="col-span-6 truncate font-sans font-medium text-slate-800">
                      {item.product?.name || item.name}
                    </div>
                    <div className="col-span-2 text-center text-slate-600">{item.quantity}</div>
                    <div className="col-span-2 text-right text-slate-600">₹{item.unitPrice}</div>
                    <div className="col-span-2 text-right font-semibold text-slate-900">
                      ₹{item.subtotal || item.quantity * item.unitPrice}
                    </div>
                  </div>
                  {isDairy && expDate && (
                    <div className="text-[10px] font-sans font-semibold text-amber-800 pl-1">
                      * Dairy Best Before:{" "}
                      {expDate.toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Totals */}
          <div className="border-t border-dashed border-slate-300 pt-2 space-y-1 text-[11px]">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>₹{sale.subtotal?.toFixed(2)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount</span>
                <span>-₹{sale.discount?.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST 5%)</span>
              <span>₹{sale.tax?.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-300">
              <span>GRAND TOTAL</span>
              <span>₹{sale.grandTotal?.toFixed(2)}</span>
            </div>
          </div>

          {/* Printed Dairy Expiration Alert Box */}
          {dairyExpiryItems.length > 0 && (
            <div className="rounded-lg border border-amber-400 bg-amber-50 p-2.5 text-[11px] font-sans text-amber-950 space-y-1">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-wide text-amber-900">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-700 flex-shrink-0" />
                <span>Dairy Expiration Alert (Refrigerate &amp; Use Before)</span>
              </div>
              {dairyExpiryItems.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between gap-2 text-[10px]">
                  <span className="truncate font-medium">• {item.product?.name || item.name}</span>
                  <span className="font-bold flex-shrink-0">
                    Exp:{" "}
                    {new Date(item.product.expiryDate).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Footer Note */}
          <div className="text-center pt-3 border-t border-dashed border-slate-300 text-[10px] text-slate-500 font-sans">
            <p>Thank you for shopping at FreshMart Supermarket!</p>
            <p>Goods once sold can be exchanged within 7 days with bill.</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            Done
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition active:scale-95"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
