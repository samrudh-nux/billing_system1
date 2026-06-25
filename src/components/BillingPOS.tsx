import React, { useState, useMemo } from "react";
import { Product, Bill, BillItem } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Search, ShoppingBag, Plus, Minus, Trash2, User, Phone, Percent, Receipt, ChevronRight, CheckCircle, FileDown, Printer, CornerDownLeft, Sparkles, ChevronDown, Filter } from "lucide-react";

interface BillingPOSProps {
  products: Product[];
  onAddBill: (bill: Bill, items: BillItem[]) => void;
  onUpdateStocks: (items: { product_id: string; quantity: number }[]) => void;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function BillingPOS({ products, onAddBill, onUpdateStocks }: BillingPOSProps) {
  // Search state
  const [searchTerm, setSearchTerm] = useState("");
  const [manualIdInput, setManualIdInput] = useState("");
  const [manualError, setManualError] = useState("");
  const [selectedSection, setSelectedSection] = useState<string>("all");
  const [isSectionDropdownOpen, setIsSectionDropdownOpen] = useState<boolean>(false);

  // Customer state
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Tax/GST state
  const [applyGst, setApplyGst] = useState(true);
  const [gstRate, setGstRate] = useState(18); // Default 18% GST

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);

  // Checkout Success Modal
  const [lastCompletedBill, setLastCompletedBill] = useState<{ bill: Bill; items: BillItem[] } | null>(null);

  // Dynamically compute unique categories of products
  const categories = useMemo(() => {
    const list = Array.from(new Set(products.map((p) => p.category || "Grocery")));
    // Put Grocery and Clothes first, then sort remaining alphabetically
    return list.sort((a, b) => {
      const orderA = a.toLowerCase() === "grocery" ? 1 : a.toLowerCase() === "clothes" ? 2 : 3;
      const orderB = b.toLowerCase() === "grocery" ? 1 : b.toLowerCase() === "clothes" ? 2 : 3;
      if (orderA !== orderB) return orderA - orderB;
      return a.localeCompare(b);
    });
  }, [products]);

  // Filtered Products for catalogue
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const term = searchTerm.toLowerCase().trim();
      const matchesSearch =
        p.product_id.toLowerCase().includes(term) ||
        p.product_name.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      // Section (Category) filter
      if (selectedSection !== "all") {
        const cat = p.category || "Grocery";
        if (cat.toLowerCase() !== selectedSection.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [products, searchTerm, selectedSection]);

  // Add product to cart helper
  const handleAddToCart = (product: Product, desiredQty = 1) => {
    setManualError("");
    
    // Check if product is out of stock
    if (product.stock_quantity <= 0) {
      setManualError(`"${product.product_name}" is currently out of stock!`);
      return;
    }

    const existingIndex = cart.findIndex((item) => item.product.product_id === product.product_id);
    
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty + desiredQty > product.stock_quantity) {
        setManualError(`Cannot add more. Exceeds available stock of ${product.stock_quantity}.`);
        return;
      }
      const updated = [...cart];
      updated[existingIndex].quantity += desiredQty;
      setCart(updated);
    } else {
      if (desiredQty > product.stock_quantity) {
        setManualError(`Cannot add more. Exceeds available stock of ${product.stock_quantity}.`);
        return;
      }
      setCart([...cart, { product, quantity: desiredQty }]);
    }
  };

  // Handle manual product ID submission (simulating Python's CLI behavior)
  const handleManualIdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError("");
    
    const targetId = manualIdInput.trim();
    if (!targetId) return;

    const matchedProduct = products.find(
      (p) => p.product_id.toLowerCase() === targetId.toLowerCase()
    );

    if (!matchedProduct) {
      setManualError(`Product ID "${targetId}" not found in system.`);
      return;
    }

    handleAddToCart(matchedProduct, 1);
    setManualIdInput("");
  };

  // Adjust quantity of cart items
  const handleAdjustQuantity = (productId: string, adjustment: number) => {
    const existingIndex = cart.findIndex((item) => item.product.product_id === productId);
    if (existingIndex === -1) return;

    const currentItem = cart[existingIndex];
    const newQty = currentItem.quantity + adjustment;

    if (newQty <= 0) {
      // Remove item
      setCart(cart.filter((item) => item.product.product_id !== productId));
    } else if (newQty > currentItem.product.stock_quantity) {
      setManualError(`Cannot adjust quantity. Exceeds stock limit of ${currentItem.product.stock_quantity} units.`);
    } else {
      const updated = [...cart];
      updated[existingIndex].quantity = newQty;
      setCart(updated);
    }
  };

  // Remove from cart
  const handleRemoveItem = (productId: string) => {
    setCart(cart.filter((item) => item.product.product_id !== productId));
  };

  // Clear Cart
  const handleClearCart = () => {
    setCart([]);
    setManualError("");
  };

  // Calculations
  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  }, [cart]);

  const gstAmount = useMemo(() => {
    return applyGst ? (subtotal * gstRate) / 100 : 0;
  }, [subtotal, applyGst, gstRate]);

  const total = useMemo(() => {
    return subtotal + gstAmount;
  }, [subtotal, gstAmount]);

  // Perform checkout action
  const handleCheckout = () => {
    if (cart.length === 0) {
      setManualError("Your cart is empty. Add products to generate an invoice.");
      return;
    }

    // Verify stock one last time
    for (const item of cart) {
      const freshProduct = products.find((p) => p.product_id === item.product.product_id);
      if (!freshProduct || freshProduct.stock_quantity < item.quantity) {
        setManualError(`Checkout failed: ${item.product.product_name} is short on stock.`);
        return;
      }
    }

    const billId = Date.now(); // Simulated auto-increment bill_id
    const billDateStr = new Date().toLocaleString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).replace(/\//g, "-").replace(",", ""); // Format: YYYY-MM-DD HH:MM:SS

    const finalBill: Bill = {
      bill_id: billId,
      customer_name: customerName.trim() || "Walk-in Customer",
      customer_phone: customerPhone.trim() || "N/A",
      bill_date: billDateStr,
      subtotal: subtotal,
      gst_rate: applyGst ? gstRate : 0,
      gst: gstAmount,
      total: total,
    };

    const finalItems: BillItem[] = cart.map((item, index) => ({
      item_id: billId + index + 1,
      bill_id: billId,
      product_id: item.product.product_id,
      product_name: item.product.product_name,
      quantity: item.quantity,
      price: item.product.price,
      amount: item.product.price * item.quantity,
    }));

    // Update state (both dashboard stock and bill histories)
    onAddBill(finalBill, finalItems);
    onUpdateStocks(cart.map((c) => ({ product_id: c.product.product_id, quantity: c.quantity })));

    // Keep item in modal context for receipt views and download
    setLastCompletedBill({ bill: finalBill, items: finalItems });

    // Clear POS desk
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setManualError("");
  };

  // Export receipt as text invoice file matching precise Python receipt printing structure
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
    
    // Match visual spacing headers from Python script:
    // {'Item':15}{'Qty':>6}{'Price':>10}{'Amount':>12}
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
      {/* LEFT SIDE: PRODUCT CATALOGUE & MANUAL CODES (7 COLS) */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Top bar search and manual product additions */}
        <div className="bg-white p-5 border-2 border-slate-200 rounded-none space-y-4">
          <div className="flex flex-col xl:flex-row gap-3">
            {/* Catalogue search */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search catalogue by name or product ID..."
                className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
              />
            </div>

            {/* Section Selection Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsSectionDropdownOpen(!isSectionDropdownOpen)}
                className="w-full xl:w-52 flex items-center justify-between gap-2 px-4 py-2 border-2 border-slate-950 bg-white hover:bg-slate-50 text-slate-950 text-xs font-bold uppercase tracking-wider transition rounded-none cursor-pointer select-none h-[44px]"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Filter className="h-3.5 w-3.5 text-slate-500" />
                  <span className="text-slate-400 font-mono normal-case font-normal mr-1">Section:</span>
                  {selectedSection === "all" ? "All Sections" : selectedSection}
                </span>
                <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${isSectionDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {isSectionDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setIsSectionDropdownOpen(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 mt-1 w-full xl:w-52 bg-white border-2 border-slate-950 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] z-20 overflow-hidden"
                    >
                      <div className="py-1 divide-y divide-slate-100 max-h-60 overflow-y-auto">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSection("all");
                            setIsSectionDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                            selectedSection === "all"
                              ? "bg-slate-950 text-white"
                              : "text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          All Sections ({products.length})
                        </button>
                        {categories.map((cat) => {
                          const count = products.filter(p => (p.category || "Grocery").toLowerCase() === cat.toLowerCase()).length;
                          return (
                            <button
                              type="button"
                              key={cat}
                              onClick={() => {
                                setSelectedSection(cat);
                                setIsSectionDropdownOpen(false);
                              }}
                              className={`w-full text-left px-4 py-2 text-xs font-bold uppercase tracking-wider transition flex justify-between items-center ${
                                selectedSection === cat
                                  ? "bg-slate-950 text-white"
                                  : "text-slate-700 hover:bg-slate-100"
                              }`}
                            >
                              <span className="truncate">{cat}</span>
                              <span className={`text-[10px] font-mono font-medium ${selectedSection === cat ? "text-indigo-200" : "text-slate-400"}`}>
                                ({count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Quick manual barcode/ID CLI simulation entry */}
            <form onSubmit={handleManualIdSubmit} className="flex gap-2">
              <div className="relative flex-1 xl:flex-none">
                <input
                  type="text"
                  value={manualIdInput}
                  onChange={(e) => setManualIdInput(e.target.value)}
                  placeholder="Enter Product ID..."
                  className="w-full xl:w-36 px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition font-mono uppercase h-[44px]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 bg-slate-950 hover:bg-slate-800 text-white rounded-none border-2 border-slate-950 text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition h-[44px]"
              >
                <CornerDownLeft className="h-4 w-4" />
                Add
              </button>
            </form>
          </div>

          {manualError && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-rose-700 text-xs font-mono font-bold bg-rose-50 px-3 py-2 border-2 border-rose-200 border-l-4 border-rose-600 rounded-none flex items-center gap-1.5"
            >
              <span>⚠️ {manualError}</span>
            </motion.div>
          )}
        </div>

        {/* Product Grid Catalogue */}
        <div className="bg-white p-6 border-2 border-slate-200 rounded-none space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-950 text-md uppercase tracking-wider font-sans">Product Catalogue</h2>
              <p className="text-xs text-slate-400 font-mono">Click any product to append to active cart</p>
            </div>
            <span className="text-xs font-mono text-slate-500 font-bold uppercase">Showing {filteredProducts.length} items</span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-none bg-slate-50/50">
              <p className="text-sm text-slate-500 font-mono">No matching products found.</p>
              <button
                onClick={() => {
                  setSearchTerm("");
                  setSelectedSection("all");
                }}
                className="mt-3 text-xs font-bold uppercase tracking-widest text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto pr-1">
              {filteredProducts.map((p) => {
                const inCart = cart.find((item) => item.product.product_id === p.product_id);
                const currentQtyInCart = inCart ? inCart.quantity : 0;
                const remainingStock = p.stock_quantity - currentQtyInCart;
                const outOfStock = remainingStock <= 0;

                return (
                  <button
                    key={p.product_id}
                    onClick={() => handleAddToCart(p, 1)}
                    disabled={outOfStock}
                    className={`group relative text-left p-4 border-2 text-slate-900 transition duration-150 flex flex-col justify-between h-36 rounded-none ${
                      outOfStock
                        ? "bg-slate-100 border-dashed border-slate-200 opacity-60 cursor-not-allowed"
                        : "bg-white border-slate-200 hover:border-indigo-600 hover:bg-indigo-50/10 cursor-pointer"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-tight truncate">
                          {p.product_id}
                        </span>
                        {currentQtyInCart > 0 && (
                          <span className="bg-indigo-600 text-white font-bold text-[10px] h-5 w-5 rounded-none flex items-center justify-center animate-scaleIn">
                            {currentQtyInCart}
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-slate-950 text-sm mt-1.5 group-hover:text-indigo-600 truncate w-full" title={p.product_name}>
                        {p.product_name}
                      </h4>
                    </div>

                    <div className="mt-auto pt-2 flex items-end justify-between w-full">
                      <span className="font-bold text-slate-900 text-sm font-mono">
                        Rs.{p.price.toFixed(2)}
                      </span>
                      <span className={`text-[10px] font-mono px-1.5 py-0.5 border uppercase font-bold tracking-wider rounded-none ${
                        outOfStock 
                          ? "bg-red-50 text-red-700 border-red-200" 
                          : remainingStock < 15 
                            ? "bg-amber-50 text-amber-700 border-amber-200" 
                            : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}>
                        {outOfStock ? "Sold Out" : `${remainingStock} Stock`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* CUSTOMER METADATA INPUTS */}
        <div className="bg-white p-5 border-2 border-slate-200 rounded-none">
          <h3 className="font-bold text-slate-950 text-xs uppercase tracking-widest mb-4 flex items-center gap-1.5 font-mono border-b border-slate-100 pb-2">
            <User className="h-4 w-4 text-indigo-600" />
            Customer Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                Customer Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe (or blank)"
                  className="w-full pl-9 pr-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
                />
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                Phone Number
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full pl-9 pr-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition font-mono"
                />
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* RIGHT SIDE: CART DESK & LIVE RECEIPT PREVIEW (5 COLS) */}
      <div className="lg:col-span-5 space-y-6">
        
        {/* Active Cart list */}
        <div className="bg-white p-5 border-2 border-slate-200 rounded-none flex flex-col min-h-[380px] justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b-2 border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-950 text-xs uppercase tracking-widest font-mono">Active Cashier Cart</h3>
              </div>
              {cart.length > 0 && (
                <button
                  onClick={handleClearCart}
                  className="text-xs text-red-600 hover:text-red-800 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition"
                >
                  <Trash2 className="h-3 w-3" />
                  Clear Cart
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="text-center py-20 text-slate-400 flex flex-col items-center justify-center">
                <ShoppingBag className="h-10 w-10 text-slate-200 mb-3 stroke-[1.5]" />
                <p className="text-sm font-mono uppercase tracking-wider">The checkout desk is empty.</p>
                <p className="text-xs text-slate-400 mt-1 font-mono">Select products to construct an invoice.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                <AnimatePresence>
                  {cart.map((item) => (
                    <motion.div
                      key={item.product.product_id}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      className="flex items-center justify-between p-2.5 rounded-none bg-slate-50 border-2 border-slate-200 text-sm gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 truncate" title={item.product.product_name}>
                          {item.product.product_name}
                        </div>
                        <div className="text-xs text-slate-500 font-mono font-medium">
                          Rs.{item.product.price.toFixed(2)} × {item.quantity}
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => handleAdjustQuantity(item.product.product_id, -1)}
                          className="h-7 w-7 rounded-none bg-white hover:bg-slate-100 text-slate-800 flex items-center justify-center border-2 border-slate-200 transition cursor-pointer font-bold"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="font-bold text-slate-900 font-mono w-6 text-center text-xs">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleAdjustQuantity(item.product.product_id, 1)}
                          className="h-7 w-7 rounded-none bg-white hover:bg-slate-100 text-slate-800 flex items-center justify-center border-2 border-slate-200 transition cursor-pointer font-bold"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        
                        <button
                          onClick={() => handleRemoveItem(item.product.product_id)}
                          className="h-7 w-7 rounded-none text-rose-600 hover:bg-rose-50 flex items-center justify-center border border-transparent transition cursor-pointer ml-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Cart Pricing Summary */}
          {cart.length > 0 && (
            <div className="mt-6 border-t-2 border-slate-200 pt-4 space-y-3.5">
              
              {/* GST rate manager */}
              <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between text-xs text-slate-500 font-mono uppercase tracking-wider">
                <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyGst}
                    onChange={(e) => setApplyGst(e.target.checked)}
                    className="rounded-none border-2 border-slate-300 text-indigo-600 focus:ring-0 h-3.5 w-3.5"
                  />
                  <span>Apply GST / Retail Tax</span>
                </label>
                
                {applyGst && (
                  <div className="flex items-center gap-1">
                    <Percent className="h-3.5 w-3.5 text-slate-400" />
                    <input
                      type="number"
                      value={gstRate}
                      onChange={(e) => setGstRate(Math.max(0, parseFloat(e.target.value) || 0))}
                      className="w-14 px-1.5 py-0.5 border-2 border-slate-200 rounded-none text-center text-xs text-slate-700 bg-slate-50 focus:outline-none focus:border-indigo-600 font-mono"
                    />
                    <span>% rate</span>
                  </div>
                )}
              </div>

              {/* Subtotals */}
              <div className="space-y-1.5 text-sm border-t border-slate-50 pt-3">
                <div className="flex justify-between text-slate-500 font-bold font-mono uppercase tracking-wider">
                  <span>Subtotal</span>
                  <span className="font-mono text-slate-900">Rs.{subtotal.toFixed(2)}</span>
                </div>
                {applyGst && (
                  <div className="flex justify-between text-slate-500 font-bold font-mono uppercase tracking-wider">
                    <span>GST ({gstRate}%)</span>
                    <span className="font-mono text-slate-900">Rs.{gstAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-950 text-lg font-bold pt-2 border-t-2 border-slate-200">
                  <span className="font-sans uppercase tracking-wider">Grand Total</span>
                  <span className="text-indigo-600 font-mono">Rs.{total.toFixed(2)}</span>
                </div>
              </div>

              {/* Completion button */}
              <button
                onClick={handleCheckout}
                className="w-full py-3.5 bg-indigo-600 border-2 border-indigo-700 hover:bg-indigo-700 text-white rounded-none text-xs font-bold uppercase tracking-widest transition duration-150 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Receipt className="h-4 w-4" />
                Generate Bill Invoice
              </button>
            </div>
          )}
        </div>

        {/* LIVE RECEIPT LAYOUT */}
        {cart.length > 0 && (
          <div className="bg-slate-900 text-slate-300 p-6 border-2 border-slate-950 rounded-none shadow-none font-mono relative overflow-hidden text-xs space-y-4 select-none">
            {/* Top design accent */}
            <div className="absolute top-0 inset-x-0 h-1 bg-indigo-600" />
            
            <div className="text-center space-y-1 border-b border-dashed border-slate-700 pb-3">
              <div className="text-white font-bold tracking-widest text-sm flex items-center justify-center gap-1.5 uppercase font-sans">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Apex Retailer
              </div>
              <div className="text-[10px] text-slate-500">Receipt Terminal v1.2</div>
              <div className="text-[10px] text-slate-400">Live Invoice Stream</div>
            </div>

            <div className="space-y-1 text-slate-400">
              <div>Customer: <span className="text-white font-bold">{customerName.trim() || "Walk-in Customer"}</span></div>
              {customerPhone && <div>Phone   : <span className="text-white font-mono">{customerPhone}</span></div>}
              <div>Date    : <span className="text-slate-400">{new Date().toLocaleString()}</span></div>
            </div>

            <div className="border-t border-dashed border-slate-700 pt-3">
              <div className="grid grid-cols-12 gap-1 font-bold text-white mb-2 uppercase text-[10px] tracking-wider">
                <span className="col-span-6">Item</span>
                <span className="col-span-2 text-right">Qty</span>
                <span className="col-span-4 text-right">Amount</span>
              </div>

              <div className="space-y-1 max-h-32 overflow-y-auto">
                {cart.map((item) => (
                  <div key={item.product.product_id} className="grid grid-cols-12 gap-1 text-[11px]">
                    <span className="col-span-6 truncate text-slate-300">{item.product.product_name}</span>
                    <span className="col-span-2 text-right font-semibold text-slate-400">{item.quantity}</span>
                    <span className="col-span-4 text-right text-white">{(item.product.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-dashed border-slate-700 pt-3 space-y-1 text-[11px]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rs.{subtotal.toFixed(2)}</span>
              </div>
              {applyGst && (
                <div className="flex justify-between">
                  <span>GST ({gstRate}%)</span>
                  <span>Rs.{gstAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-white text-sm pt-2 border-t border-slate-800">
                <span>TOTAL DUE</span>
                <span className="text-indigo-400">Rs.{total.toFixed(2)}</span>
              </div>
            </div>

            <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-dashed border-slate-700">
              Thank you! Please visit again.
            </div>
          </div>
        )}

      </div>

      {/* CHECKOUT SUCCESS MODAL */}
      <AnimatePresence>
        {lastCompletedBill && (
          <div id="checkout-modal" className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              
              {/* Overlay Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setLastCompletedBill(null)}
                className="fixed inset-0 transition-opacity bg-slate-900/60 backdrop-blur-xs z-40"
              />

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

              {/* Modal Card */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                onClick={(e) => e.stopPropagation()}
                className="relative z-50 inline-block px-6 pt-5 pb-6 overflow-hidden text-left align-bottom transition-all transform bg-white border-4 border-slate-950 rounded-none shadow-none sm:my-8 sm:align-middle sm:max-w-lg sm:w-full"
              >
                <div className="space-y-5">
                  
                  {/* Success Header */}
                  <div className="text-center space-y-2">
                    <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-none bg-indigo-50 border-2 border-indigo-200">
                      <CheckCircle className="h-6 w-6 text-indigo-600" />
                    </div>
                    <h3 className="text-lg font-bold leading-6 text-slate-950 font-sans uppercase tracking-tight">
                      Invoice Generated Successfully!
                    </h3>
                    <p className="text-xs text-slate-500 font-mono">
                      Bill ID: {lastCompletedBill.bill.bill_id}
                    </p>
                  </div>

                  {/* Summary card */}
                  <div className="bg-slate-50 p-4 border-2 border-slate-200 rounded-none text-xs space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-bold uppercase tracking-wider font-mono">Customer:</span>
                      <span className="text-slate-900 font-bold">{lastCompletedBill.bill.customer_name}</span>
                    </div>
                    {lastCompletedBill.bill.customer_phone !== "N/A" && (
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-bold uppercase tracking-wider font-mono">Phone:</span>
                        <span className="text-slate-900 font-mono">{lastCompletedBill.bill.customer_phone}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500 font-bold uppercase tracking-wider font-mono">Invoice Date:</span>
                      <span className="text-slate-900 font-mono">{lastCompletedBill.bill.bill_date}</span>
                    </div>
                    <div className="border-t border-slate-200 my-2 pt-2 flex justify-between font-bold text-slate-900">
                      <span className="uppercase tracking-wider font-mono text-slate-500">Total Invoice Value:</span>
                      <span className="text-indigo-600 font-mono">Rs.{lastCompletedBill.bill.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 leading-relaxed text-center font-mono uppercase tracking-wide">
                    The bill inventory updates have been applied automatically. You can download the physical invoice text log below or inspect past receipt audits in the invoice archives.
                  </div>

                  {/* Action buttons */}
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => handleDownloadInvoiceText(lastCompletedBill.bill, lastCompletedBill.items)}
                      className="w-full flex justify-center py-2.5 px-4 border-2 border-slate-300 rounded-none text-xs font-bold uppercase tracking-wider text-slate-700 bg-white hover:bg-slate-50 transition items-center gap-1.5 cursor-pointer"
                    >
                      <FileDown className="h-4 w-4 text-slate-500" />
                      Download TXT
                    </button>
                    <button
                      onClick={() => setLastCompletedBill(null)}
                      className="w-full flex justify-center py-2.5 px-4 border-2 border-slate-950 rounded-none text-xs font-bold uppercase tracking-widest text-white bg-slate-950 hover:bg-slate-800 transition items-center gap-1.5 cursor-pointer"
                    >
                      Close Desk
                    </button>
                  </div>

                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
