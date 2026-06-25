import React, { useState, useEffect } from "react";
import { Product, Bill, BillItem } from "./types";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import BillingPOS from "./components/BillingPOS";
import Inventory from "./components/Inventory";
import History from "./components/History";
import { Store, BarChart2, ShoppingCart, Layers, ClipboardList, LogOut, Heart, Terminal, ShieldAlert } from "lucide-react";

const DEFAULT_PRODUCTS: Product[] = [
  // Grocery
  { product_id: "P001", product_name: "Basmati Rice", price: 60.0, stock_quantity: 100, category: "Grocery" },
  { product_id: "P002", product_name: "Organic Sugar", price: 42.0, stock_quantity: 50, category: "Grocery" },
  { product_id: "P003", product_name: "Iodized Salt", price: 20.0, stock_quantity: 120, category: "Grocery" },
  { product_id: "P004", product_name: "Pure Honey", price: 150.0, stock_quantity: 35, category: "Grocery" },
  { product_id: "P005", product_name: "Tea Powder", price: 120.0, stock_quantity: 40, category: "Grocery" },

  // Clothes
  { product_id: "P006", product_name: "Classic Cotton Shirt", price: 899.0, stock_quantity: 25, category: "Clothes" },
  { product_id: "P007", product_name: "Slim Fit Denim Pant", price: 1499.0, stock_quantity: 18, category: "Clothes" },
  { product_id: "P008", product_name: "Graphic T-Shirt", price: 499.0, stock_quantity: 45, category: "Clothes" },
  { product_id: "P009", product_name: "Woolen Sweater", price: 1250.0, stock_quantity: 12, category: "Clothes" },

  // Electronics
  { product_id: "P010", product_name: "Wireless Earbuds", price: 1999.0, stock_quantity: 15, category: "Electronics" },
  { product_id: "P011", product_name: "Fast Charger Adapter", price: 350.0, stock_quantity: 60, category: "Electronics" },
  { product_id: "P012", product_name: "Smart Watch", price: 2999.0, stock_quantity: 8, category: "Electronics" },

  // Cosmetics
  { product_id: "P013", product_name: "Aloe Vera Face Wash", price: 180.0, stock_quantity: 30, category: "Cosmetics" },
  { product_id: "P014", product_name: "Moisturizing Cream", price: 250.0, stock_quantity: 22, category: "Cosmetics" },
];

export default function App() {
  // Authentication State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      return localStorage.getItem("pos_logged_in") === "true";
    } catch (e) {
      return false;
    }
  });

  // Database States
  const [products, setProducts] = useState<Product[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [billItems, setBillItems] = useState<BillItem[]>([]);

  // Navigation Tab State
  const [activeTab, setActiveTab] = useState<"dashboard" | "billing" | "inventory" | "history">("dashboard");

  // Load database tables from LocalStorage or seed defaults on startup
  useEffect(() => {
    try {
      // Products
      const storedProducts = localStorage.getItem("pos_products");
      if (storedProducts) {
        const parsed = JSON.parse(storedProducts) as Product[];
        const migrated = parsed.map((p) => ({
          ...p,
          category: p.category || "Grocery",
        }));
        setProducts(migrated);
      } else {
        localStorage.setItem("pos_products", JSON.stringify(DEFAULT_PRODUCTS));
        setProducts(DEFAULT_PRODUCTS);
      }
    } catch (e) {
      console.warn("LocalStorage product reading/writing blocked, using fallback memory storage:", e);
      setProducts(DEFAULT_PRODUCTS);
    }

    try {
      // Bills
      const storedBills = localStorage.getItem("pos_bills");
      if (storedBills) {
        setBills(JSON.parse(storedBills));
      } else {
        setBills([]);
      }
    } catch (e) {
      console.warn("LocalStorage bill reading blocked:", e);
      setBills([]);
    }

    try {
      // Bill Items
      const storedBillItems = localStorage.getItem("pos_bill_items");
      if (storedBillItems) {
        setBillItems(JSON.parse(storedBillItems));
      } else {
        setBillItems([]);
      }
    } catch (e) {
      console.warn("LocalStorage bill items reading blocked:", e);
      setBillItems([]);
    }
  }, []);

  // Save changes to LocalStorage helpers
  const saveProducts = (updatedProducts: Product[]) => {
    try {
      localStorage.setItem("pos_products", JSON.stringify(updatedProducts));
    } catch (e) {
      console.warn("Failed to write to localStorage:", e);
    }
    setProducts(updatedProducts);
  };

  const saveBills = (updatedBills: Bill[], updatedItems: BillItem[]) => {
    try {
      localStorage.setItem("pos_bills", JSON.stringify(updatedBills));
      localStorage.setItem("pos_bill_items", JSON.stringify(updatedItems));
    } catch (e) {
      console.warn("Failed to write bills/items to localStorage:", e);
    }
    setBills(updatedBills);
    setBillItems(updatedItems);
  };

  // Auth helper
  const handleLoginSuccess = () => {
    try {
      localStorage.setItem("pos_logged_in", "true");
    } catch (e) {
      console.warn("Failed to write auth to localStorage:", e);
    }
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("pos_logged_in");
    } catch (e) {
      console.warn("Failed to clear auth from localStorage:", e);
    }
    setIsLoggedIn(false);
  };

  // Product Operations
  const handleAddOrUpdateProduct = (product: Product) => {
    const exists = products.some((p) => p.product_id === product.product_id);
    let updated: Product[];

    if (exists) {
      // ON CONFLICT DO UPDATE
      updated = products.map((p) => (p.product_id === product.product_id ? product : p));
    } else {
      // INSERT INTO
      updated = [...products, product];
    }
    saveProducts(updated);
  };

  const handleDeleteProduct = (productId: string) => {
    const updated = products.filter((p) => p.product_id !== productId);
    saveProducts(updated);
  };

  const handleRestockProduct = (productId: string, amount: number) => {
    const updated = products.map((p) =>
      p.product_id === productId ? { ...p, stock_quantity: p.stock_quantity + amount } : p
    );
    saveProducts(updated);
  };

  const handleSeedSampleProducts = () => {
    saveProducts(DEFAULT_PRODUCTS);
  };

  // Billing operations
  const handleAddBill = (newBill: Bill, newItems: BillItem[]) => {
    const updatedBills = [newBill, ...bills];
    const updatedItems = [...newItems, ...billItems];
    saveBills(updatedBills, updatedItems);
  };

  const handleUpdateStocksAfterCheckout = (items: { product_id: string; quantity: number }[]) => {
    const updated = products.map((p) => {
      const checkoutItem = items.find((item) => item.product_id === p.product_id);
      if (checkoutItem) {
        return {
          ...p,
          stock_quantity: Math.max(0, p.stock_quantity - checkoutItem.quantity),
        };
      }
      return p;
    });
    saveProducts(updated);
  };

  // If user is not authenticated, load login shell
  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-900 border-8 border-slate-200">
      
      {/* GLOBAL ADMINISTRATIVE NAVIGATION RAIL */}
      <header className="bg-white border-b-2 border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            {/* Logo Brand details */}
            <div className="flex items-center gap-3">
              <div className="bg-indigo-600 p-2.5 rounded-none border border-indigo-700 text-white flex items-center justify-center">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <span className="font-display font-bold text-lg text-slate-950 tracking-tight">Apex Retail POS</span>
                <span className="hidden sm:inline-block ml-2 bg-slate-100 text-slate-600 font-mono text-[10px] px-2 py-0.5 border border-slate-200 font-bold uppercase">
                  Terminal 01
                </span>
              </div>
            </div>

            {/* Navigation tabs */}
            <nav className="hidden md:flex h-full" aria-label="Global Navigation">
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`flex items-center gap-2 px-4 h-16 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === "dashboard"
                    ? "border-indigo-600 text-indigo-600 bg-slate-50/50"
                    : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
                }`}
              >
                <BarChart2 className="h-4 w-4" />
                Dashboard
              </button>

              <button
                onClick={() => setActiveTab("billing")}
                className={`flex items-center gap-2 px-4 h-16 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === "billing"
                    ? "border-indigo-600 text-indigo-600 bg-slate-50/50"
                    : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
                }`}
              >
                <ShoppingCart className="h-4 w-4" />
                Billing Desk
              </button>

              <button
                onClick={() => setActiveTab("inventory")}
                className={`flex items-center gap-2 px-4 h-16 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === "inventory"
                    ? "border-indigo-600 text-indigo-600 bg-slate-50/50"
                    : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
                }`}
              >
                <Layers className="h-4 w-4" />
                Inventory
              </button>

              <button
                onClick={() => setActiveTab("history")}
                className={`flex items-center gap-2 px-4 h-16 text-xs font-bold uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  activeTab === "history"
                    ? "border-indigo-600 text-indigo-600 bg-slate-50/50"
                    : "border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50"
                }`}
              >
                <ClipboardList className="h-4 w-4" />
                Past Invoices
              </button>
            </nav>

            {/* Right side user info & logout choices */}
            <div className="flex items-center gap-3">
              <div className="hidden lg:block text-right">
                <p className="text-xs font-bold text-slate-900">Admin Staff</p>
                <p className="text-[10px] font-mono text-indigo-600 font-bold uppercase tracking-wider">System Online</p>
              </div>

              <div className="h-8 w-px bg-slate-200 hidden lg:block" />

              <button
                onClick={handleLogout}
                title="Sign out of cash register"
                className="flex items-center gap-2 px-4 py-2 border-2 border-slate-950 hover:bg-slate-950 hover:text-white text-xs font-bold uppercase tracking-widest text-slate-900 transition cursor-pointer rounded-none"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>

          </div>
        </div>
      </header>

      {/* MOBILE COMPACT TABS BAR */}
      <div className="md:hidden bg-white border-b-2 border-slate-200 py-2.5 px-4 overflow-x-auto flex gap-2 scrollbar-none">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer rounded-none border-2 ${
            activeTab === "dashboard" ? "bg-slate-950 text-white border-slate-950" : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          <BarChart2 className="h-3.5 w-3.5" />
          Dashboard
        </button>
        <button
          onClick={() => setActiveTab("billing")}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer rounded-none border-2 ${
            activeTab === "billing" ? "bg-slate-950 text-white border-slate-950" : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          Billing Desk
        </button>
        <button
          onClick={() => setActiveTab("inventory")}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer rounded-none border-2 ${
            activeTab === "inventory" ? "bg-slate-950 text-white border-slate-950" : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Inventory
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer rounded-none border-2 ${
            activeTab === "history" ? "bg-slate-950 text-white border-slate-950" : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" />
          Past Invoices
        </button>
      </div>

      {/* MAIN VIEW CONTROLLER */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === "dashboard" && (
          <Dashboard
            products={products}
            bills={bills}
            onRestockProduct={handleRestockProduct}
            onNavigateToBilling={() => setActiveTab("billing")}
          />
        )}

        {activeTab === "billing" && (
          <BillingPOS
            products={products}
            onAddBill={handleAddBill}
            onUpdateStocks={handleUpdateStocksAfterCheckout}
          />
        )}

        {activeTab === "inventory" && (
          <Inventory
            products={products}
            onAddOrUpdateProduct={handleAddOrUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onSeedSampleProducts={handleSeedSampleProducts}
          />
        )}

        {activeTab === "history" && (
          <History
            bills={bills}
            billItems={billItems}
          />
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t-2 border-slate-200 py-6 text-center text-xs text-slate-500 space-y-2">
        <p className="font-mono font-semibold">Apex Retail Management Ledger System v1.2</p>
        <div className="flex items-center justify-center gap-1.5 text-[11px]">
          <span>Powered by SQLite Logical Models</span>
          <span className="text-slate-300">|</span>
          <div className="flex items-center gap-1 text-indigo-600 font-bold font-mono uppercase tracking-wider">
            <Terminal className="h-3.5 w-3.5" />
            <span>Active POS Terminal</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
