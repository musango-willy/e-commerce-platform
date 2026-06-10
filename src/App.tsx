import { useState, useEffect } from "react";
import { 
  ShoppingBag, 
  Sparkles, 
  Search, 
  Trash2, 
  X, 
  Check, 
  Plus, 
  Minus, 
  TrendingUp, 
  Star, 
  ChevronRight, 
  Undo2, 
  ShieldCheck, 
  ExternalLink,
  ChevronLeft,
  ShoppingBagIcon
} from "lucide-react";
import { Product, CartItem, Order } from "./types";
import ShopAssistant from "./components/ShopAssistant";
import ReviewsSection from "./components/ReviewsSection";
import CheckoutModal from "./components/CheckoutModal";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  
  // Navigation Routing States
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Shopping Cart States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Success Checkout notification banners
  const [recentOrder, setRecentOrder] = useState<Order | null>(null);

  // Fetch product library from Express server
  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        
        // If they are currently inspecting a product, keep that item synchronized
        if (selectedProduct) {
          const fresh = data.find((p: Product) => p.id === selectedProduct.id);
          if (fresh) setSelectedProduct(fresh);
        }
      }
    } catch (err) {
      console.error("Failed to fetch products: ", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Sync products again when order completes or reviews submit
  const handleReviewSubmitted = (updatedProduct: Product) => {
    // Settle product display details
    setSelectedProduct(updatedProduct);
    // Reload full server catalog for lists
    fetchProducts();
  };

  // Cart operations
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        // Limit additions beyond available stocks
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 } 
            : item
        );
      }
      return [...prev, { id: product.id, product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const updateCartQuantity = (productId: string, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          // Block quantity higher than stock limit
          if (nextQty > item.product.stock) return item;
          return { ...item, quantity: nextQty };
        }
        return item;
      }).filter((item): item is CartItem => item !== null);
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const handleOrderSuccess = (receipt: Order) => {
    setRecentOrder(receipt);
    clearCart();
    setIsCheckoutOpen(false);
    fetchProducts(); // refresh remaining quantities stock counts on the platform website Catalog
  };

  // Computed tallies
  const categoriesList = ["All", ...Array.from(new Set(products.map(p => p.category)))];
  
  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const cartSubtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const cartItemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col justify-between selection:bg-neutral-900 selection:text-white">
      {/* Top Professional Header Branding */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-neutral-100/80 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div 
            onClick={() => setSelectedProduct(null)}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="p-2.5 bg-neutral-900 text-white rounded-2xl group-hover:scale-105 transition-transform shadow-md">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h1 className="font-display font-bold text-neutral-900 text-lg leading-tight tracking-tight">Boutique Store</h1>
              <p className="text-[10px] text-neutral-400 mt-0.5 tracking-wider font-mono">SECURE PAYMENTS PLATFORM</p>
            </div>
          </div>

          {/* Catalog Categories Navigation Tabs */}
          <div className="hidden md:flex items-center gap-1 bg-neutral-100 p-1 rounded-xl border border-neutral-200/55">
            {categoriesList.map(cat => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  setSelectedProduct(null);
                }}
                className={`text-xs font-semibold px-4 py-2 rounded-lg transition-all ${
                  selectedCategory === cat
                    ? "bg-white text-neutral-900 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Animated Shopping Cart Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 rounded-xl border border-neutral-200 bg-white text-neutral-850 hover:bg-neutral-50 hover:text-neutral-900 transition-all font-medium flex items-center justify-center gap-2"
            >
              <ShoppingBagIcon className="w-5 h-5 text-neutral-800" />
              {cartItemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-neutral-900 text-white text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center border-2 border-white animate-scaleUp">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        
        {/* Recent Ordered Receipt Success Banner notifications */}
        <AnimatePresence>
          {recentOrder && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-6 overflow-hidden"
            >
              <div className="p-4 sm:p-5 bg-emerald-50 border border-emerald-100 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-emerald-100 rounded-xl text-emerald-700 shrink-0 mt-0.5">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-emerald-950 text-sm">Order Logged & Registered Natively!</h4>
                    <p className="text-emerald-700 text-xs mt-1">
                      Receipt Code <strong className="font-mono font-bold text-emerald-900">{recentOrder.id}</strong>. Paid total: <strong className="font-mono">${recentOrder.total.toFixed(2)}</strong>. You can print the receipt or view details in assistant log.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setSelectedProduct(null);
                      // Scroll to top or do something
                    }}
                    className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 px-4 rounded-xl transition-colors"
                  >
                    Details Done
                  </button>
                  <button
                    onClick={() => setRecentOrder(null)}
                    className="p-1 rounded text-emerald-400 hover:text-emerald-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-neutral-400">
            <span className="w-10 h-10 border-4 border-neutral-250 border-t-neutral-900 rounded-full animate-spin"></span>
            <p className="text-xs font-mono font-bold uppercase tracking-wider">Syncing premium inventory catalogs...</p>
          </div>
        ) : selectedProduct ? (
          /* ========================================================= */
          /* SINGLE PRODUCT DETAILED ROUTE INTERFACE */
          /* ========================================================= */
          <div className="space-y-8 animate-fadeIn">
            {/* Breadcrumbs actions */}
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSelectedProduct(null)}
                className="flex items-center gap-2 group text-xs text-neutral-500 hover:text-neutral-900 transition-colors font-semibold"
              >
                <Undo2 className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                <span>Back to boutique catalog grid</span>
              </button>

              <span className="text-xs text-neutral-400 font-mono">Category: {selectedProduct.category}</span>
            </div>

            {/* Core Product Grid specifications layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Product Media Column left */}
              <div className="lg:col-span-5 bg-white border border-neutral-100 rounded-3xl p-4 shadow-sm space-y-4">
                <div className="aspect-square w-full bg-neutral-50 rounded-2xl overflow-hidden relative border border-neutral-100/40">
                  <img
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    className="object-cover w-full h-full hover:scale-105 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  {selectedProduct.stock <= 5 && selectedProduct.stock > 0 && (
                    <span className="absolute top-4 left-4 bg-red-500 text-white text-[10px] uppercase font-bold py-1 px-2.5 rounded-lg tracking-wider shadow">
                      Limited Stocks: Only {selectedProduct.stock} left!
                    </span>
                  )}
                  {selectedProduct.stock === 0 && (
                    <span className="absolute inset-0 bg-white/70 flex items-center justify-center text-xs font-bold text-neutral-900 uppercase tracking-widest font-mono">
                      TEMPORARILY OUT OF STOCK
                    </span>
                  )}
                </div>
              </div>

              {/* Product Configurations Column right */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono bg-neutral-900 text-white px-2.5 py-0.5 rounded-lg border border-neutral-800">
                      ID: {selectedProduct.id}
                    </span>
                    <div className="flex items-center gap-1 text-xs font-medium text-amber-500 bg-amber-50 border border-amber-100 py-0.5 px-2 rounded-lg">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>{selectedProduct.rating} ({selectedProduct.reviews.length} reviews)</span>
                    </div>
                  </div>

                  <h2 className="font-display font-extrabold text-neutral-900 text-2xl sm:text-3xl tracking-tight leading-snug">
                    {selectedProduct.name}
                  </h2>
                  
                  <p className="text-2xl font-mono font-bold text-neutral-950">${selectedProduct.price.toFixed(2)}</p>
                </div>

                <div className="space-y-4 pt-4 border-t border-neutral-100">
                  <h4 className="font-display font-bold text-neutral-900 text-xs uppercase tracking-wide">Product Biography</h4>
                  <p className="text-neutral-600 text-sm leading-relaxed">{selectedProduct.longDescription}</p>
                </div>

                {/* Technical Specifications listing block */}
                <div className="space-y-4 pt-4 border-t border-neutral-100">
                  <h4 className="font-display font-bold text-neutral-900 text-xs uppercase tracking-wide">Technical Specs</h4>
                  <div className="border border-neutral-100 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-xs text-left text-neutral-600">
                      <tbody>
                        {Object.entries(selectedProduct.specs).map(([key, value], idx) => (
                          <tr key={idx} className="border-b border-neutral-50 last:border-none bg-neutral-50/50 hover:bg-neutral-50/100 transition-colors">
                            <td className="px-4 py-3 font-semibold text-neutral-800 w-1/3 truncate">{key}</td>
                            <td className="px-4 py-3 font-medium text-neutral-600 font-sans">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Secure checkout triggers */}
                <div className="pt-4 flex items-center gap-3">
                  <button
                    onClick={() => addToCart(selectedProduct)}
                    disabled={selectedProduct.stock === 0}
                    className="flex-1 bg-neutral-900 border border-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-bold text-sm py-3 px-6 rounded-2xl transition-all shadow flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-98 group cursor-pointer"
                  >
                    <span>Add to Shopping Cart</span>
                    <ShoppingBagIcon className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform" />
                  </button>
                </div>
              </div>
            </div>

            {/* Injected Detailed Reviews section */}
            <ReviewsSection 
              product={selectedProduct} 
              onReviewSubmitted={handleReviewSubmitted} 
            />
          </div>
        ) : (
          /* ========================================================= */
          /* CATEGORIES INVENTORY GRID DASHBOARD */
          /* ========================================================= */
          <div className="space-y-8 animate-fadeIn">
            {/* Search filtering fields */}
            <div className="bg-white border border-neutral-100 rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
              <div className="relative w-full md:max-w-md">
                <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search premium catalog..."
                  className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-900 rounded-2xl pl-11 pr-4 py-3 text-sm text-neutral-800 transition-all font-sans shadow-inner"
                />
              </div>

              {/* Mobile View category filter slide block */}
              <div className="flex md:hidden gap-1.5 overflow-x-auto w-full pb-1">
                {categoriesList.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-xs font-semibold px-4 py-2 rounded-xl shrink-0 transition-all ${
                      selectedCategory === cat
                        ? "bg-neutral-900 border border-neutral-950 text-white shadow"
                        : "bg-neutral-200/50 text-neutral-505 text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-1 px-3 py-1 bg-amber-50 border border-amber-100 rounded-full text-xs text-amber-900 font-medium">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Ask Gemini Assistant below for real-time item suggestions!</span>
              </div>
            </div>

            {/* Products grid cards */}
            {filteredProducts.length === 0 ? (
              <div className="p-20 text-center bg-white border border-neutral-100 rounded-3xl text-neutral-400">
                <ShoppingBag className="w-12 h-12 text-neutral-200 mx-auto mb-3" />
                <p className="font-semibold text-neutral-700">No premium items match your query.</p>
                <p className="text-xs text-neutral-400 mt-1">Try resetting category tabs or searching for headphones!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((p) => {
                  return (
                    <div
                      key={p.id}
                      className="bg-white border border-neutral-100 rounded-3xl overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-xl hover:border-neutral-250 transition-all group duration-300 relative"
                    >
                      {/* Interactive Badge ID */}
                      <span className="absolute top-4 left-4 z-10 bg-neutral-900/80 backdrop-blur-sm border border-neutral-800/20 text-[10px] text-white py-1 px-2.5 rounded-lg font-mono font-bold">
                        {p.category}
                      </span>

                      {/* Image header */}
                      <div 
                        onClick={() => setSelectedProduct(p)}
                        className="aspect-square bg-neutral-50 overflow-hidden cursor-pointer relative"
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                        {p.stock === 0 && (
                          <div className="absolute inset-0 bg-white/70 flex items-center justify-center font-mono font-bold text-xs uppercase tracking-widest text-neutral-900">
                            Out of Stock
                          </div>
                        )}
                      </div>

                      {/* Info Content body */}
                      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-neutral-400 font-mono font-bold uppercase">{p.id}</span>
                            <div className="flex items-center gap-1 font-bold text-amber-500 text-[11px] bg-amber-50 border border-amber-100 px-1.5 py-0.5 rounded">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              <span>{p.rating} ({p.reviews.length})</span>
                            </div>
                          </div>

                          <h3 
                            onClick={() => setSelectedProduct(p)}
                            className="font-display font-bold text-neutral-900 text-base leading-tight hover:text-neutral-700 cursor-pointer transition-colors line-clamp-1"
                          >
                            {p.name}
                          </h3>
                          <p className="text-neutral-500 text-xs line-clamp-2 leading-relaxed">{p.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-neutral-50 gap-2">
                          <span className="font-mono font-bold text-neutral-950 text-sm">${p.price.toFixed(2)}</span>
                          
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              onClick={() => setSelectedProduct(p)}
                              className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 font-semibold text-xs py-2 px-3.5 rounded-xl transition-all flex items-center gap-1"
                            >
                              Detail Specs
                            </button>
                            <button
                              onClick={() => addToCart(p)}
                              disabled={p.stock === 0}
                              className="bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-200 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-sm disabled:cursor-not-allowed"
                            >
                              Add Cart
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer information section */}
      <footer className="bg-neutral-900 border-t border-neutral-950 text-neutral-400 py-10 px-4 sm:px-8 mt-20">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-neutral-400">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
              <span className="font-display font-bold">Boutique Platform</span>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed font-sans">
              A high-security, full-stack React + Express playground featuring automated server key-shielding, robust reviews validation constraints, and custom Google Gemini shopping intelligence integration.
            </p>
          </div>
          <div className="space-y-2 text-xs">
            <h4 className="font-display font-semibold text-white uppercase tracking-wider">Payments Security</h4>
            <div className="flex items-center gap-2 text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Full anti-tamper server price checks in active sandbox mode.</span>
            </div>
            <p className="text-neutral-500">Prices are synchronized securely at runtime to prevent client payload manipulation.</p>
          </div>
          <div className="space-y-2 text-xs">
            <h4 className="font-display font-semibold text-white uppercase tracking-wider">Mock Cards Allowed In Demo</h4>
            <p className="text-neutral-500 font-sans">
              This is a sandboxed evaluation environment. To authorize secure test checkouts, enter card numbers starting with <strong>4242 4242</strong>.
            </p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-8 mt-8 border-t border-neutral-800 flex flex-col sm:flex-row justify-between text-[11px] text-neutral-500">
          <p>© 2026 Boutique E-commerce Platform. All rights reserved.</p>
          <div className="flex gap-4 mt-2 sm:mt-0 font-mono">
            <span>PORT: 3000 (SECURE INGRESS)</span>
            <span>NODE_ENV: PRODUCTION</span>
          </div>
        </div>
      </footer>

      {/* ========================================================= */}
      {/* SHOPPING CART SLIDING DRAWER BAR */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.35 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-neutral-950 z-40 cursor-pointer"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-sm bg-white border-l border-neutral-100 shadow-2xl z-50 flex flex-col h-full"
            >
              {/* Header */}
              <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
                <span className="font-display font-bold text-neutral-950 text-base flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-neutral-800" />
                  Your Cart Inventory ({cartItemCount})
                </span>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="p-1 text-neutral-400 hover:text-neutral-900 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {cart.length === 0 ? (
                  <div className="text-center py-20 text-neutral-400 space-y-2">
                    <ShoppingBag className="w-10 h-10 text-neutral-250 mx-auto" />
                    <p className="text-xs font-medium">Your shopping cart is empty.</p>
                    <p className="text-[11px] text-neutral-400">Add custom items from our boutique collection!</p>
                  </div>
                ) : (
                  cart.map((item, id) => (
                    <div key={id} className="flex gap-3 justify-between items-center border-b border-neutral-50 pb-3 last:border-0 last:pb-0">
                      <div className="h-12 w-12 rounded-lg bg-neutral-100 overflow-hidden shrink-0 relative border border-neutral-100">
                        <img src={item.product.image} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-neutral-850 truncate">{item.product.name}</p>
                        <p className="text-xs font-mono font-bold text-neutral-900 mt-0.5">${item.product.price.toFixed(2)}</p>
                        
                        {/* Adjust quantities */}
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <button
                            onClick={() => updateCartQuantity(item.product.id, -1)}
                            className="p-0.5 border border-neutral-200 text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-mono font-bold w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQuantity(item.product.id, 1)}
                            className="p-0.5 border border-neutral-200 text-neutral-600 hover:bg-neutral-100 rounded-md transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Checkout actions */}
              {cart.length > 0 && (
                <div className="p-5 border-t border-neutral-100 bg-neutral-50 space-y-4">
                  <div className="space-y-1.5 text-xs text-neutral-600">
                    <div className="flex justify-between">
                      <span>Calculated Subtotal:</span>
                      <span className="font-bold text-neutral-850 font-mono">${cartSubtotal.toFixed(2)}</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 leading-normal">Shipping and taxes will be validated dynamically at checkout.</p>
                  </div>
                  <button
                    onClick={() => {
                      setIsCartOpen(false);
                      setIsCheckoutOpen(true);
                    }}
                    className="w-full bg-neutral-950 hover:bg-neutral-850 text-white font-semibold text-sm py-3 px-5 rounded-xl transition-all shadow flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <span>Proceed to Secure Checkout</span>
                    <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* SECURE CHECKOUT IFRAME-SAFE PAYMENT gateway MODAL */}
      {/* ========================================================= */}
      {isCheckoutOpen && (
        <CheckoutModal 
          cartItems={cart}
          subtotal={cartSubtotal}
          onClose={() => setIsCheckoutOpen(false)}
          onOrderSuccess={handleOrderSuccess}
        />
      )}

      {/* ========================================================= */}
      {/* SMART SHOP AI ASSISTANT PANEL COMPONENT */}
      {/* ========================================================= */}
      <ShopAssistant 
        currentProduct={selectedProduct} 
        products={products}
        onSelectProduct={(prod) => {
          setSelectedProduct(prod);
        }}
      />
    </div>
  );
}
