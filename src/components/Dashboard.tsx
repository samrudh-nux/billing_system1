import React, { useState } from "react";
import { Product, Bill } from "../types";
import { TrendingUp, FileText, Package, AlertTriangle, ArrowUpRight, ArrowDownRight, RefreshCw, ShoppingCart } from "lucide-react";

interface DashboardProps {
  products: Product[];
  bills: Bill[];
  onRestockProduct: (productId: string, amount: number) => void;
  onNavigateToBilling: () => void;
}

export default function Dashboard({ products, bills, onRestockProduct, onNavigateToBilling }: DashboardProps) {
  const [hoveredData, setHoveredData] = useState<{ date: string; amount: number; count: number } | null>(null);

  // Stats calculation
  const totalRevenue = bills.reduce((sum, b) => sum + b.total, 0);
  const totalBillsCount = bills.length;
  const totalProductsCount = products.length;
  const lowStockThreshold = 15;
  const lowStockCount = products.filter((p) => p.stock_quantity < lowStockThreshold).length;

  // Process sales data for last 7 dates that have transactions
  // Or general sales dates
  const getSalesHistory = () => {
    const datesMap: { [key: string]: { amount: number; count: number } } = {};
    
    // Fill in last 7 days defaults if empty
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      datesMap[dateStr] = { amount: 0, count: 0 };
    }

    // Accumulate existing bills
    bills.forEach((b) => {
      try {
        const d = new Date(b.bill_date);
        const dateStr = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        if (datesMap[dateStr]) {
          datesMap[dateStr].amount += b.total;
          datesMap[dateStr].count += 1;
        } else {
          // If past the last 7 days window, we can add it or just limit to windows
          datesMap[dateStr] = { amount: b.total, count: 1 };
        }
      } catch (e) {
        // Fallback
      }
    });

    return Object.entries(datesMap).map(([date, val]) => ({
      date,
      amount: val.amount,
      count: val.count,
    })).slice(-7); // Keep last 7 items
  };

  const salesData = getSalesHistory();
  const maxAmount = Math.max(...salesData.map((d) => d.amount), 100);

  // Low stock list
  const lowStockItems = products
    .filter((p) => p.stock_quantity < lowStockThreshold)
    .sort((a, b) => a.stock_quantity - b.stock_quantity)
    .slice(0, 5);

  // Top products calculation based on past bills
  // (In real POS, we'd look up bill items, but we can aggregate some trends or show catalog trends)
  const sortedByStock = [...products].sort((a, b) => a.stock_quantity - b.stock_quantity).slice(0, 4);

  return (
    <div className="space-y-8 animate-fadeIn font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b-2 border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight font-sans uppercase">Business Dashboard</h1>
          <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">Real-time point of sale and stock metrics</p>
        </div>
        <button
          onClick={onNavigateToBilling}
          className="flex items-center gap-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-indigo-700 text-xs font-bold uppercase tracking-widest transition-all cursor-pointer rounded-none"
        >
          <ShoppingCart className="h-4 w-4" />
          New Billing Invoice
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Revenue */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Total Revenue</span>
            <div className="text-2xl font-bold text-slate-950 font-mono">Rs.{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <div className="flex items-center gap-1 text-xs text-indigo-600 font-bold uppercase tracking-wider font-mono">
              <ArrowUpRight className="h-3 w-3" />
              <span>Active Terminal</span>
            </div>
          </div>
          <div className="bg-indigo-50 border border-indigo-150 text-indigo-600 p-3 rounded-none">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        {/* Bills count */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Invoices Issued</span>
            <div className="text-2xl font-bold text-slate-950 font-mono">{totalBillsCount}</div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
              <span>Avg: Rs.{totalBillsCount > 0 ? (totalRevenue / totalBillsCount).toFixed(2) : "0.00"} / bill</span>
            </div>
          </div>
          <div className="bg-indigo-50 border border-indigo-150 text-indigo-600 p-3 rounded-none">
            <FileText className="h-5 w-5" />
          </div>
        </div>

        {/* Total Products */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Product Inventory</span>
            <div className="text-2xl font-bold text-slate-950 font-mono">{totalProductsCount}</div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
              <span>Total Catalog Size</span>
            </div>
          </div>
          <div className="bg-indigo-50 border border-indigo-150 text-indigo-600 p-3 rounded-none">
            <Package className="h-5 w-5" />
          </div>
        </div>

        {/* Low Stock count */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none flex items-start justify-between">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase font-mono">Low Stock Alerts</span>
            <div className={`text-2xl font-bold font-mono ${lowStockCount > 0 ? "text-amber-600" : "text-slate-950"}`}>{lowStockCount}</div>
            <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
              <span>Threshold: &lt; {lowStockThreshold} units</span>
            </div>
          </div>
          <div className={`${lowStockCount > 0 ? "bg-amber-50 border border-amber-250 text-amber-600" : "bg-slate-50 border border-slate-200 text-slate-500"} p-3 rounded-none`}>
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Section: Chart & Stock Warning Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white p-6 border-2 border-slate-200 rounded-none">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-slate-950 text-md uppercase tracking-wider font-sans">Daily Sales Revenue</h3>
              <p className="text-xs text-slate-400 font-mono">Transaction amounts over the last 7 active periods</p>
            </div>
            {hoveredData && (
              <div className="text-right">
                <span className="text-xs text-slate-400 font-mono uppercase tracking-wider">Selected:</span>
                <div className="text-sm font-bold text-indigo-600 font-mono">{hoveredData.date}: Rs.{hoveredData.amount.toFixed(2)} ({hoveredData.count} bills)</div>
              </div>
            )}
          </div>

          {/* SVG Custom Interactive Line Chart */}
          <div className="relative h-64 w-full">
            <svg viewBox="0 0 500 200" className="w-full h-full" preserveAspectRatio="none">
              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((p, idx) => (
                <line
                  key={idx}
                  x1="40"
                  y1={20 + p * 140}
                  x2="480"
                  y2={20 + p * 140}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
              ))}

              {/* Chart Line Path */}
              {(() => {
                const points = salesData.map((d, index) => {
                  const x = 40 + (index * 440) / (salesData.length - 1);
                  const normalizedY = d.amount / maxAmount;
                  const y = 160 - normalizedY * 120; // Bound between 40 and 160
                  return { x, y, ...d };
                });

                const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                const areaPath = points.length > 0 
                  ? `${linePath} L ${points[points.length - 1].x} 160 L ${points[0].x} 160 Z`
                  : "";

                return (
                  <>
                    {/* Area shading */}
                    {areaPath && (
                      <path
                        d={areaPath}
                        fill="url(#chart-gradient)"
                        className="transition-all duration-300"
                      />
                    )}
                    {/* Line outline */}
                    {linePath && (
                      <path
                        d={linePath}
                        fill="none"
                        stroke="#4f46e5"
                        strokeWidth="3"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                        className="transition-all duration-300"
                      />
                    )}
                    
                    {/* Gradients */}
                    <defs>
                      <linearGradient id="chart-gradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Interactive dots */}
                    {points.map((p, idx) => (
                      <g
                        key={idx}
                        className="cursor-pointer group"
                        onMouseEnter={() => setHoveredData(p)}
                        onMouseLeave={() => setHoveredData(null)}
                      >
                        <rect
                          x={p.x - 4}
                          y={p.y - 4}
                          width="8"
                          height="8"
                          fill="#ffffff"
                          stroke="#4f46e5"
                          strokeWidth={hoveredData?.date === p.date ? "4" : "2"}
                          className="transition-all duration-150"
                        />
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>

            {/* X-Axis Labels */}
            <div className="absolute bottom-0 inset-x-0 flex justify-between px-8 text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider">
              {salesData.map((d, i) => (
                <span key={i} className="text-center w-12">{d.date}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Low Stock Warning Panel */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none flex flex-col h-full justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-3">
              <h3 className="font-semibold text-slate-950 text-md uppercase tracking-wider font-sans">Stock Alerts</h3>
              <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-none border border-amber-200 font-bold font-mono">
                {lowStockCount} ALERT{lowStockCount !== 1 ? "S" : ""}
              </span>
            </div>

            {lowStockItems.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-indigo-600 font-bold mb-2 uppercase tracking-wider font-mono">🎉 Catalog Healthy</div>
                <p className="text-xs text-slate-400">Every item in your store has healthy stock levels.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">Restock recommendations:</p>
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto pr-1">
                  {lowStockItems.map((item) => (
                    <div key={item.product_id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{item.product_name}</div>
                        <div className="text-xs text-slate-500 font-mono">ID: {item.product_id} | Qty: <span className="font-bold text-red-600">{item.stock_quantity}</span></div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onRestockProduct(item.product_id, 50)}
                          className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-950 rounded-none text-xs font-bold uppercase tracking-wider text-white transition flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          +50
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 mt-4">
            <div className="text-[11px] text-slate-500 font-mono uppercase tracking-wide">
              Tip: Standard automated re-order processes can be initiated dynamically from the Inventory tab.
            </div>
          </div>
        </div>
      </div>

      {/* Catalog quick look */}
      <div className="bg-white p-6 border-2 border-slate-200 rounded-none">
        <h3 className="font-semibold text-slate-950 text-md mb-4 uppercase tracking-wider font-sans border-b border-slate-100 pb-2">Inventory Quick Monitor</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {sortedByStock.map((p) => {
            const ratio = Math.min(p.stock_quantity / 100, 1);
            const isLow = p.stock_quantity < lowStockThreshold;
            return (
              <div key={p.product_id} className="p-4 border-2 border-slate-200 rounded-none bg-slate-50/50 space-y-2">
                <div className="flex justify-between items-start gap-1">
                  <div className="font-bold text-sm text-slate-900 truncate" title={p.product_name}>
                    {p.product_name}
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-none font-mono font-bold border uppercase tracking-wider ${isLow ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-indigo-50 text-indigo-800 border-indigo-200'}`}>
                    {p.stock_quantity} Left
                  </span>
                </div>
                <div className="text-xs text-slate-500 font-mono font-semibold">
                  Price: Rs.{p.price.toFixed(2)}
                </div>
                <div className="w-full bg-slate-200 h-2 rounded-none overflow-hidden border border-slate-300">
                  <div
                    className={`h-full transition-all duration-500 ${isLow ? 'bg-amber-500' : 'bg-indigo-600'}`}
                    style={{ width: `${ratio * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
