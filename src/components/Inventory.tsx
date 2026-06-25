import React, { useState, useMemo } from "react";
import { Product } from "../types";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Edit2, Trash2, ArrowUpDown, RefreshCw, Layers, SlidersHorizontal, AlertCircle, ChevronDown, Filter } from "lucide-react";

interface InventoryProps {
  products: Product[];
  onAddOrUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onSeedSampleProducts: () => void;
}

export default function Inventory({ products, onAddOrUpdateProduct, onDeleteProduct, onSeedSampleProducts }: InventoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "instock" | "lowstock" | "outofstock">("all");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedSection, setSelectedSection] = useState<string>("all");
  const [isSectionDropdownOpen, setIsSectionDropdownOpen] = useState<boolean>(false);

  // Form states
  const [formId, setFormId] = useState("");
  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [selectedCategoryType, setSelectedCategoryType] = useState("Grocery");
  const [customCategory, setCustomCategory] = useState("");
  const [formError, setFormError] = useState("");

  const lowStockLimit = 15;

  // Sorting
  const [sortField, setSortField] = useState<keyof Product>("product_id");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const handleSort = (field: keyof Product) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Filter & Sort Products
  const processedProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search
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

        // Status
        if (statusFilter === "all") return true;
        if (statusFilter === "instock") return p.stock_quantity >= lowStockLimit;
        if (statusFilter === "lowstock") return p.stock_quantity < lowStockLimit && p.stock_quantity > 0;
        if (statusFilter === "outofstock") return p.stock_quantity <= 0;
        return true;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (typeof valA === "string") {
          valA = (valA as string).toLowerCase();
          valB = (valB as string).toLowerCase();
        }

        if (valA < valB) return sortDirection === "asc" ? -1 : 1;
        if (valA > valB) return sortDirection === "asc" ? 1 : -1;
        return 0;
      });
  }, [products, searchTerm, statusFilter, sortField, sortDirection, selectedSection]);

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

  // Group filtered products by category
  const groupedProducts = useMemo(() => {
    const groups: { [key: string]: Product[] } = {};
    categories.forEach((cat) => {
      groups[cat] = [];
    });
    processedProducts.forEach((p) => {
      const cat = p.category || "Grocery";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(p);
    });
    return groups;
  }, [processedProducts, categories]);

  // Handle Edit click
  const handleEditClick = (product: Product) => {
    setEditingProduct(product);
    setFormId(product.product_id);
    setFormName(product.product_name);
    setFormPrice(product.price.toString());
    setFormStock(product.stock_quantity.toString());
    
    const cat = product.category || "Grocery";
    const isPredefined = ["Grocery", "Clothes", "Electronics", "Cosmetics", "Kitchenware"].includes(cat);
    if (isPredefined) {
      setSelectedCategoryType(cat);
      setCustomCategory("");
    } else {
      setSelectedCategoryType("Custom (Type below)");
      setCustomCategory(cat);
    }
    
    setFormError("");
  };

  // Close form
  const handleCloseForm = () => {
    setEditingProduct(null);
    setIsAddOpen(false);
    setFormId("");
    setFormName("");
    setFormPrice("");
    setFormStock("");
    setSelectedCategoryType("Grocery");
    setCustomCategory("");
    setFormError("");
  };

  // Submit Product Add/Update (equivalent to Python's sqlite INSERT INTO products ON CONFLICT DO UPDATE)
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    const pid = formId.trim().toUpperCase();
    const name = formName.trim();
    const price = parseFloat(formPrice);
    const stock = parseInt(formStock, 10);
    const category = selectedCategoryType === "Custom (Type below)" ? customCategory.trim() : selectedCategoryType;

    if (!pid || !name || isNaN(price) || isNaN(stock)) {
      setFormError("All fields are required and must contain numeric prices/stocks.");
      return;
    }

    if (price < 0 || stock < 0) {
      setFormError("Price and stock levels cannot be negative values.");
      return;
    }

    if (selectedCategoryType === "Custom (Type below)" && !category) {
      setFormError("Please enter a custom category name.");
      return;
    }

    // Check if ID is unique when adding a new product
    if (!editingProduct && products.some((p) => p.product_id.toUpperCase() === pid)) {
      setFormError(`Product ID "${pid}" already exists in the catalog. Modify that product instead.`);
      return;
    }

    const savedProduct: Product = {
      product_id: pid,
      product_name: name,
      price: price,
      stock_quantity: stock,
      category: category,
    };

    onAddOrUpdateProduct(savedProduct);
    handleCloseForm();
  };

  const handleQuickRestock = (product: Product, amount: number) => {
    const updated: Product = {
      ...product,
      stock_quantity: product.stock_quantity + amount,
    };
    onAddOrUpdateProduct(updated);
  };

  return (
    <div className="space-y-6 animate-fadeIn font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b-2 border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight font-sans uppercase">Inventory Management</h1>
          <p className="text-xs text-slate-500 font-mono uppercase tracking-wider">Add, edit, restock and monitor your product catalog</p>
        </div>
        <div className="flex gap-2">
          {products.length === 0 && (
            <button
              onClick={onSeedSampleProducts}
              className="flex items-center gap-1.5 px-4 py-2 border-2 border-slate-200 hover:bg-slate-50 text-slate-700 bg-white rounded-none text-xs font-bold uppercase tracking-widest cursor-pointer transition"
            >
              <RefreshCw className="h-4 w-4 text-slate-400 animate-spin-once" />
              Seed Demo Items
            </button>
          )}
          <button
            onClick={() => {
              handleCloseForm();
              setIsAddOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-950 hover:bg-white hover:text-slate-950 text-white border-2 border-slate-950 rounded-none text-xs font-bold uppercase tracking-widest cursor-pointer transition"
          >
            <Plus className="h-4 w-4" />
            Add New Product
          </button>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="bg-white p-5 border-2 border-slate-200 rounded-none flex flex-col xl:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto xl:flex-1 max-w-2xl">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search catalog by name or product ID..."
              className="w-full pl-9 pr-4 py-2 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white transition"
            />
          </div>

          {/* Section Selection Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsSectionDropdownOpen(!isSectionDropdownOpen)}
              className="w-full sm:w-56 flex items-center justify-between gap-2 px-4 py-2.5 border-2 border-slate-950 bg-white hover:bg-slate-50 text-slate-950 text-xs font-bold uppercase tracking-wider transition rounded-none cursor-pointer select-none"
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
                  {/* Backdrop to close dropdown on click outside */}
                  <div 
                    className="fixed inset-0 z-10" 
                    onClick={() => setIsSectionDropdownOpen(false)} 
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.15 }}
                    className="relative sm:absolute left-0 mt-1 w-full sm:w-56 bg-white border-2 border-slate-950 rounded-none shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] z-20 overflow-hidden"
                  >
                    <div className="py-1 divide-y divide-slate-100 max-h-60 overflow-y-auto">
                      <button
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
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3.5 py-1.5 border-2 rounded-none text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              statusFilter === "all"
                ? "bg-slate-950 text-white border-slate-950"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            All ({products.length})
          </button>
          <button
            onClick={() => setStatusFilter("instock")}
            className={`px-3.5 py-1.5 border-2 rounded-none text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              statusFilter === "instock"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            Healthy Stock
          </button>
          <button
            onClick={() => setStatusFilter("lowstock")}
            className={`px-3.5 py-1.5 border-2 rounded-none text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              statusFilter === "lowstock"
                ? "bg-amber-500 text-white border-amber-500"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            Low Stock (&lt;15)
          </button>
          <button
            onClick={() => setStatusFilter("outofstock")}
            className={`px-3.5 py-1.5 border-2 rounded-none text-xs font-bold uppercase tracking-wider cursor-pointer transition ${
              statusFilter === "outofstock"
                ? "bg-rose-600 text-white border-rose-600"
                : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"
            }`}
          >
            Out of Stock
          </button>
        </div>
      </div>

      {/* Category Sections */}
      <div className="space-y-8">
        {categories.map((cat) => {
          const catProducts = groupedProducts[cat] || [];
          if (catProducts.length === 0) return null;

          return (
            <div key={cat} className="space-y-3 bg-white p-5 border-2 border-slate-200 rounded-none shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 border-b-2 border-slate-150 mb-2 gap-2">
                <div className="flex items-center gap-2">
                  <div className="bg-indigo-100 text-indigo-700 font-bold font-mono text-xs px-2.5 py-1 uppercase border border-indigo-250">
                    {cat}
                  </div>
                  <h2 className="text-sm font-bold text-slate-800 font-sans uppercase tracking-wider">
                    Section — {catProducts.length} {catProducts.length === 1 ? 'Product' : 'Products'}
                  </h2>
                </div>
                <div className="text-[10px] text-slate-400 font-mono uppercase tracking-wider">
                  Total Category Value: Rs.{catProducts.reduce((sum, p) => sum + p.price * p.stock_quantity, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y-2 divide-slate-200 text-sm text-left">
                  <thead className="bg-slate-50 text-xs font-bold text-slate-900 uppercase font-mono tracking-wider border-b-2 border-slate-200">
                    <tr>
                      <th onClick={() => handleSort("product_id")} className="px-6 py-4 cursor-pointer hover:bg-slate-100 select-none">
                        <div className="flex items-center gap-1.5">
                          Product ID <ArrowUpDown className="h-3 w-3 text-indigo-600" />
                        </div>
                      </th>
                      <th onClick={() => handleSort("product_name")} className="px-6 py-4 cursor-pointer hover:bg-slate-100 select-none">
                        <div className="flex items-center gap-1.5">
                          Product Name <ArrowUpDown className="h-3 w-3 text-indigo-600" />
                        </div>
                      </th>
                      <th onClick={() => handleSort("price")} className="px-6 py-4 cursor-pointer hover:bg-slate-100 select-none text-right">
                        <div className="flex items-center gap-1.5 justify-end">
                          Unit Price <ArrowUpDown className="h-3 w-3 text-indigo-600" />
                        </div>
                      </th>
                      <th onClick={() => handleSort("stock_quantity")} className="px-6 py-4 cursor-pointer hover:bg-slate-100 select-none">
                        <div className="flex items-center gap-1.5">
                          Stock Level <ArrowUpDown className="h-3 w-3 text-indigo-600" />
                        </div>
                      </th>
                      <th className="px-6 py-4 text-center">Quick Restock</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {catProducts.map((p) => {
                      const isLow = p.stock_quantity < lowStockLimit;
                      const isOut = p.stock_quantity <= 0;

                      return (
                        <tr key={p.product_id} className="hover:bg-slate-50/40 transition">
                          {/* Product ID */}
                          <td className="px-6 py-4 font-mono text-xs font-bold text-slate-800 uppercase">
                            {p.product_id}
                          </td>

                          {/* Product Name */}
                          <td className="px-6 py-4 font-bold text-slate-950 font-sans">
                            {p.product_name}
                          </td>

                          {/* Price */}
                          <td className="px-6 py-4 text-right font-mono font-bold text-slate-900">
                            Rs.{p.price.toFixed(2)}
                          </td>

                          {/* Stock Level Slider */}
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3 w-40">
                              <div className="flex-1">
                                <div className="flex justify-between items-baseline mb-1">
                                  <span className={`text-xs font-mono font-bold uppercase tracking-wider ${isOut ? 'text-red-700' : isLow ? 'text-amber-600' : 'text-indigo-600'}`}>
                                    {p.stock_quantity} Items
                                  </span>
                                  <span className="text-[9px] font-mono text-slate-400">/ 150</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2.5 border border-slate-200 rounded-none overflow-hidden">
                                  <div
                                    className={`h-full transition-all duration-300 ${isOut ? 'bg-red-600' : isLow ? 'bg-amber-500' : 'bg-indigo-600'}`}
                                    style={{ width: `${Math.min((p.stock_quantity / 150) * 100, 100)}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Quick Restocks */}
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleQuickRestock(p, 10)}
                                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-[10px] font-bold font-mono text-white border-2 border-slate-950 rounded-none cursor-pointer transition"
                              >
                                +10
                              </button>
                              <button
                                onClick={() => handleQuickRestock(p, 50)}
                                className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-[10px] font-bold font-mono text-white border-2 border-slate-950 rounded-none cursor-pointer transition"
                              >
                                +50
                              </button>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleEditClick(p)}
                                title="Edit Product details"
                                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-none border-2 border-transparent hover:border-slate-200 transition cursor-pointer"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete ${p.product_name} from active lists?`)) {
                                    onDeleteProduct(p.product_id);
                                  }
                                }}
                                title="Delete Product"
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-none border-2 border-transparent hover:border-red-100 transition cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}

        {processedProducts.length === 0 && (
          <div className="bg-white border-2 border-slate-200 rounded-none text-center py-20 text-slate-400">
            <Layers className="h-10 w-10 text-slate-200 mx-auto mb-3" />
            <p className="text-sm font-bold font-mono uppercase tracking-wider">No products found in catalog.</p>
            <p className="text-xs text-slate-400 mt-1 font-mono">Try modifying your search or click "Seed Demo Items" above.</p>
          </div>
        )}
      </div>

      {/* ADD / EDIT SLIDE OVER MODAL */}
      <AnimatePresence>
        {(isAddOpen || editingProduct) && (
          <div className="fixed inset-0 z-50 overflow-y-auto" id="product-modal">
            <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
              
              {/* Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleCloseForm}
                className="fixed inset-0 transition-opacity bg-slate-900/60 backdrop-blur-xs z-40"
              />

              <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

              {/* Form container */}
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 15 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 15 }}
                onClick={(e) => e.stopPropagation()}
                className="relative z-50 inline-block w-full max-w-md p-6 overflow-hidden text-left align-bottom transition-all transform bg-white border-4 border-slate-950 rounded-none shadow-none sm:my-8 sm:align-middle"
              >
                <div className="flex items-center justify-between pb-4 border-b-2 border-slate-200 mb-5">
                  <h3 className="text-md font-bold text-slate-950 font-sans uppercase tracking-tight">
                    {editingProduct ? "Modify Product Details" : "Register New Product"}
                  </h3>
                  <button
                    onClick={handleCloseForm}
                    className="text-slate-500 hover:text-slate-900 font-mono text-xs font-bold uppercase tracking-wider"
                  >
                    Cancel
                  </button>
                </div>

                <form onSubmit={handleFormSubmit} className="space-y-4">
                  {formError && (
                    <div className="p-3 bg-red-50 border-2 border-rose-200 border-l-4 border-rose-600 rounded-none text-rose-700 text-xs font-mono font-bold flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {/* Product ID */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                      Product ID (UPC Code)
                    </label>
                    <input
                      type="text"
                      required
                      value={formId}
                      onChange={(e) => setFormId(e.target.value)}
                      disabled={!!editingProduct}
                      placeholder="e.g. P005"
                      className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 focus:bg-white uppercase font-mono"
                    />
                    {!editingProduct && (
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">This code is unique. Product lookup checks this key.</p>
                    )}
                  </div>

                  {/* Product Name */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                      Product Name
                    </label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Basmati Rice"
                      className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white"
                    />
                  </div>

                  {/* Product Category */}
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                      Product Category
                    </label>
                    <select
                      value={selectedCategoryType}
                      onChange={(e) => setSelectedCategoryType(e.target.value)}
                      className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white mb-2"
                    >
                      <option value="Grocery">Grocery (sugar, salt, rice, honey...)</option>
                      <option value="Clothes">Clothes (shirt, pant, T-shirt...)</option>
                      <option value="Electronics">Electronics (chargers, earbuds...)</option>
                      <option value="Cosmetics">Cosmetics (creams, face wash...)</option>
                      <option value="Kitchenware">Kitchenware</option>
                      <option value="Custom (Type below)">Custom (Type below)</option>
                    </select>

                    {selectedCategoryType === "Custom (Type below)" && (
                      <input
                        type="text"
                        required
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="e.g. Stationary, Toys"
                        className="w-full px-3 py-2.5 border-2 border-indigo-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-indigo-50/30 focus:bg-white placeholder-slate-400 font-sans"
                      />
                    )}
                  </div>

                  {/* Price and Stock row */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                        Unit Price (Rs)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        required
                        value={formPrice}
                        onChange={(e) => setFormPrice(e.target.value)}
                        placeholder="e.g. 75.00"
                        className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase font-mono mb-1 tracking-wider">
                        Stock Quantity
                      </label>
                      <input
                        type="number"
                        required
                        value={formStock}
                        onChange={(e) => setFormStock(e.target.value)}
                        placeholder="e.g. 100"
                        className="w-full px-3 py-2.5 border-2 border-slate-200 rounded-none focus:outline-none focus:border-indigo-600 text-sm text-slate-900 bg-slate-50 focus:bg-white font-mono"
                      />
                    </div>
                  </div>

                  {/* Action row */}
                  <div className="flex gap-2 pt-4 border-t-2 border-slate-200">
                    <button
                      type="button"
                      onClick={handleCloseForm}
                      className="w-1/2 py-2.5 px-4 border-2 border-slate-300 text-slate-700 bg-white hover:bg-slate-50 rounded-none text-xs font-bold uppercase tracking-wider transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="w-1/2 py-2.5 px-4 bg-slate-950 hover:bg-white hover:text-slate-950 text-white border-2 border-slate-950 rounded-none text-xs font-bold uppercase tracking-widest transition cursor-pointer"
                    >
                      {editingProduct ? "Save Changes" : "Create Product"}
                    </button>
                  </div>

                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
