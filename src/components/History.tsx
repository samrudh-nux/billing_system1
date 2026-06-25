import React, { useState, useMemo } from "react";
import { Bill, BillItem } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Search, Eye, FileDown, Calendar, Phone, DollarSign, Receipt, Sparkles, Filter, Printer } from "lucide-react";

interface HistoryProps {
  bills: Bill[];
  billItems: BillItem[];
}

export default function History({ bills, billItems }: HistoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [activeBillDetails, setActiveBillDetails] = useState<Bill | null>(null);

  // Filtered bills
  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const term = searchTerm.toLowerCase().trim();
      return (
        b.bill_id.toString().includes(term) ||
        b.customer_name.toLowerCase().includes(term) ||
        b.customer_phone.toLowerCase().includes(term) ||
        b.bill_date.toLowerCase().includes(term)
      );
    });
  }, [bills, searchTerm]);

  // Aggregate stats on filtered set
  const filteredTotal = useMemo(() => {
    return filteredBills.reduce((sum, b) => sum + b.total, 0);
  }, [filteredBills]);

  // Fetch items for details popup
  const currentBillItems = useMemo(() => {
    if (!activeBillDetails) return [];
    return billItems.filter((item) => item.bill_id === activeBillDetails.bill_id);
  }, [activeBillDetails, billItems]);

  // Export receipt text function (same as POS, replicating Python CLI file layout)
  const handleDownloadInvoiceText = (bill: Bill, items: BillItem[]) => {
    const billText: string[] = [];
    billText.push("=".repeat(50));
    billText.push("              BILL INVOICE");
    billText.push("=".repeat(50));
    billText.push(`Bill No: ${bill.bill_id}`);
    billText.push(`Date   : ${bill.bill_date}`);
    billText.push(`Customer: ${bill.customer_name}`);
    billText.push(`Phone   : ${bill.customer_phone}`);
    billText.push("-".repeat(50));
    
    const padItem = (str: string, len: number) => str.substring(0, len).padEnd(len, " ");
    const padVal = (str: string, len: number) => str.padStart(len, " ");

    billText.push(`${padItem("Item", 15)}${padVal("Qty", 6)}${padVal("Price", 10)}${padVal("Amount", 12)}`);
    billText.push("-".repeat(50));

    items.forEach((item) => {
      const nameCol = padItem(item.product_name, 15);
      const qtyCol = padVal(item.quantity.toString(), 6);
      const priceCol = padVal(item.price.toFixed(2), 10);
      const amountCol = padVal(item.amount.toFixed(2), 12);
      billText.push(`${nameCol}${qtyCol}${priceCol}${amountCol}`);
    });

    billText.push("-".repeat(50));
    billText.push(`Subtotal: Rs.${bill.subtotal.toFixed(2)}`);
    billText.push(`GST (${bill.gst_rate.toFixed(2)}%): Rs.${bill.gst.toFixed(2)}`);
    billText.push(`TOTAL: Rs.${bill.total.toFixed(2)}`);
    billText.push("=".repeat(50));

    const blob = new Blob([billText.join("\n")], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `bill_${bill.bill_id}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans">
      {/* Header */}
      <div className="border-b-2 border-slate-200 pb-4">
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight font-sans uppercase">Billing & Invoice Archives</h1>
        <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">Search and review historic client transactions and text records</p>
      </div>

      {/* Analytics Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 border-2 border-slate-200 rounded-none">
          <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Filtered Sales</span>
          <div className="text-xl font-bold text-slate-950 font-mono mt-1">Rs.{filteredTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
        </div>
        <div className="bg-white p-4 border-2 border-slate-200 rounded-none">
          <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Filtered Audits</span>
          <div className="text-xl font-bold text-slate-950 font-mono mt-1">{filteredBills.length} Invoices</div>
        </div>
        <div className="bg-white p-4 border-2 border-slate-200 rounded-none">
          <span className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">Average Value</span>
          <div className="text-xl font-bold text-indigo-600 font-mono mt-1">
            Rs.{(filteredBills.length > 0 ? filteredTotal / filteredBills.length : 0).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="bg-white p-5 border-2 border-slate-200 rounded-none flex gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search archives by Bill ID, Customer name, Phone, or Date..."
            className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
          />
        </div>
      </div>

      {/* Archive Table */}
      <div className="bg-white border-2 border-slate-200 rounded-none overflow-hidden">
        {filteredBills.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <Receipt className="h-10 w-10 text-slate-200 mx-auto mb-3" />
            <p className="text-sm font-bold font-mono uppercase tracking-wider">No matching invoice audits found.</p>
            <p className="text-xs text-slate-400 mt-1 font-mono">Try relaxing your keywords or generating more bills.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y-2 divide-slate-200 text-sm text-left">
              <thead className="bg-slate-50 text-xs font-bold text-slate-900 uppercase font-mono tracking-wider border-b-2 border-slate-200">
                <tr>
                  <th className="px-6 py-4">Bill ID</th>
                  <th className="px-6 py-4">Timestamp</th>
                  <th className="px-6 py-4">Customer Details</th>
                  <th className="px-6 py-4 text-right">Subtotal</th>
                  <th className="px-6 py-4 text-right">Tax (GST)</th>
                  <th className="px-6 py-4 text-right font-bold text-slate-900">Grand Total</th>
                  <th className="px-6 py-4 text-right">Export</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredBills.map((b) => {
                  return (
                    <tr key={b.bill_id} className="hover:bg-slate-50/40 transition">
                      {/* Bill ID */}
                      <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800">
                        {b.bill_id}
                      </td>

                      {/* Date */}
                      <td className="px-6 py-4 text-slate-500 font-mono text-xs font-semibold">
                        {b.bill_date}
                      </td>

                      {/* Customer Name */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-950 font-sans">{b.customer_name}</div>
                        {b.customer_phone !== "N/A" && (
                          <div className="text-xs text-slate-400 font-mono font-medium flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3 text-indigo-600" />
                            {b.customer_phone}
                          </div>
                        )}
                      </td>

                      {/* Subtotal */}
                      <td className="px-6 py-4 text-right font-mono font-semibold text-slate-500">
                        Rs.{b.subtotal.toFixed(2)}
                      </td>

                      {/* GST */}
                      <td className="px-6 py-4 text-right font-mono text-slate-500 font-semibold">
                        Rs.{b.gst.toFixed(2)} <span className="text-[10px] text-slate-400">({b.gst_rate}%)</span>
                      </td>

                      {/* Grand Total */}
                      <td className="px-6 py-4 text-right font-mono font-bold text-slate-950">
                        Rs.{b.total.toFixed(2)}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setActiveBillDetails(b)}
                            title="Audit Receipt details"
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-none border-2 border-transparent hover:border-slate-200 transition cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => {
                              const items = billItems.filter((i) => i.bill_id === b.bill_id);
                              handleDownloadInvoiceText(b, items);
                            }}
                            title="Download TXT Invoice"
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-none border-2 border-transparent hover:border-slate-200 transition cursor-pointer"
                          >
                            <FileDown className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RECEIPT DRILL-DOWN AUDIT MODAL */}
      <AnimatePresence>
        {activeBillDetails && (
          <div className="fixed inset-0 z-50 overflow-y-auto" id="receipt-modal">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              
              {/* Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActiveBillDetails(null)}
                className="fixed inset-0 transition-opacity bg-slate-900/60 backdrop-blur-xs z-40"
              />

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

              {/* Receipt card */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                onClick={(e) => e.stopPropagation()}
                className="relative z-50 inline-block w-full max-w-md p-6 overflow-hidden text-left align-bottom transition-all transform bg-white border-4 border-slate-950 rounded-none shadow-none sm:my-8 sm:align-middle"
              >
                <div className="flex items-center justify-between pb-3 border-b-2 border-slate-200 mb-4">
                  <h3 className="text-md font-bold text-slate-950 font-sans uppercase tracking-tight">
                    Audit Invoice Ledger
                  </h3>
                  <button
                    onClick={() => setActiveBillDetails(null)}
                    className="text-slate-500 hover:text-slate-900 font-mono text-xs font-bold uppercase tracking-wider"
                  >
                    Close
                  </button>
                </div>

                {/* Print design wrapper */}
                <div className="bg-slate-50 p-6 border-2 border-slate-200 rounded-none font-mono text-xs text-slate-700 space-y-4">
                  <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
                    <div className="text-slate-900 font-bold text-sm uppercase">Apex Retailer</div>
                    <div className="text-[10px] text-slate-400 font-bold">Receipt ID: {activeBillDetails.bill_id}</div>
                  </div>

                  <div className="space-y-1">
                    <div>Customer: <span className="text-slate-900 font-bold">{activeBillDetails.customer_name}</span></div>
                    {activeBillDetails.customer_phone !== "N/A" && (
                      <div>Phone   : <span className="text-slate-900">{activeBillDetails.customer_phone}</span></div>
                    )}
                    <div>Date    : <span className="text-slate-500">{activeBillDetails.bill_date}</span></div>
                  </div>

                  <div className="border-t border-dashed border-slate-300 pt-3">
                    <div className="grid grid-cols-12 gap-1 font-bold text-slate-950 mb-2 uppercase text-[10px] tracking-wider">
                      <span className="col-span-6">Item</span>
                      <span className="col-span-2 text-right">Qty</span>
                      <span className="col-span-4 text-right">Amt</span>
                    </div>

                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {currentBillItems.map((item) => (
                        <div key={item.item_id} className="grid grid-cols-12 gap-1">
                          <span className="col-span-6 truncate">{item.product_name}</span>
                          <span className="col-span-2 text-right font-semibold">{item.quantity}</span>
                          <span className="col-span-4 text-right text-slate-900 font-bold">{item.amount.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-dashed border-slate-300 pt-3 space-y-1 text-slate-600">
                    <div className="flex justify-between font-bold text-[10px] uppercase">
                      <span>Subtotal</span>
                      <span>Rs.{activeBillDetails.subtotal.toFixed(2)}</span>
                    </div>
                    {activeBillDetails.gst_rate > 0 && (
                      <div className="flex justify-between font-bold text-[10px] uppercase">
                        <span>GST ({activeBillDetails.gst_rate}%)</span>
                        <span>Rs.{activeBillDetails.gst.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-slate-950 text-sm pt-2 border-t-2 border-slate-300">
                      <span>TOTAL</span>
                      <span className="text-indigo-600">Rs.{activeBillDetails.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
                    System Audit Record - End of Log
                  </div>
                </div>

                {/* Print or Download buttons */}
                <div className="grid grid-cols-2 gap-3 mt-5 pt-3 border-t-2 border-slate-200">
                  <button
                    onClick={() => handleDownloadInvoiceText(activeBillDetails, currentBillItems)}
                    className="w-full flex justify-center py-2.5 px-4 border-2 border-slate-300 rounded-none text-xs font-bold uppercase tracking-wider text-slate-700 bg-white hover:bg-slate-50 transition items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="h-4 w-4 text-slate-400" />
                    TXT Record
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="w-full flex justify-center py-2.5 px-4 border-2 border-slate-950 rounded-none text-xs font-bold uppercase tracking-widest text-white bg-slate-950 hover:bg-slate-800 transition items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-4 w-4" />
                    Print Receipt
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
