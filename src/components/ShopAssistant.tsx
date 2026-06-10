import React, { useState, useRef, useEffect } from "react";
import { Sparkles, Send, X, Bot, User, ArrowRight, CornerDownLeft, Loader2 } from "lucide-react";
import { Message, Product } from "../types";
import { motion, AnimatePresence } from "motion/react";

interface ShopAssistantProps {
  currentProduct: Product | null;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export default function ShopAssistant({ currentProduct, products, onSelectProduct }: ShopAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      content: "Hello there! I'm your Smart Shop Assistant. I can recommend premium products, answer tech questions, or summarize customer reviews for the item you are looking at. What are you looking to buy today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  // Handle message submission
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userMsg: Message = {
      role: "user",
      content: inputMessage,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Build conversations payload
      const payloadMessages = [...messages, userMsg].map(m => ({
        role: m.role,
        content: m.content
      }));

      const res = await fetch("/api/gemini/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: payloadMessages,
          currentProductId: currentProduct?.id || null
        })
      });

      if (!res.ok) throw new Error("Assistant response failed");
      const data = await res.json();

      setMessages(prev => [...prev, {
        role: "model",
        content: data.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedProductIds: data.suggestedProductIds || []
      }]);

    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
        role: "model",
        content: "Oh dear! I ran into a bit of trouble reaching my knowledge server. Please verify your GEMINI_API_KEY under Settings or try typing again shortly.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper to ask a quick suggested prompt
  const handleQuickQuestion = (text: string) => {
    setInputMessage(text);
    setTimeout(() => {
      // Trigger submission trigger
      const fakeBtn = document.getElementById("assistant-submit-btn");
      fakeBtn?.click();
    }, 50);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        id="shop-assistant-toggle"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 bg-neutral-900 border border-neutral-800 text-white px-5 py-3.5 rounded-full shadow-2xl hover:bg-neutral-800 transition-all font-display font-medium tracking-tight text-sm hover:scale-105 active:scale-95 group focus:ring-2 focus:ring-offset-2 focus:ring-neutral-950"
      >
        <Sparkles className="w-4 h-4 text-amber-400 group-hover:rotate-12 transition-transform" />
        <span>Ask AI Assistant</span>
        {currentProduct && (
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        )}
      </button>

      {/* Slide-out Panel Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop Blur overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.25 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-neutral-950 z-40 cursor-pointer"
            />

            {/* Chat Drawer container */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white border-l border-neutral-100 shadow-2xl z-50 flex flex-col h-full"
            >
              {/* Header section with brand and clear action */}
              <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-neutral-900 text-amber-400 rounded-xl shadow-inner">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-semibold text-neutral-900 leading-none">Smart Shop Advisor</h3>
                    <p className="text-[11px] text-neutral-500 mt-1 flex items-center gap-1.5 font-mono">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
                      Powered by Gemini 3.5 Flash
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Current Context Card banner */}
              {currentProduct && (
                <div className="bg-amber-50 px-5 py-2.5 border-b border-amber-100 flex items-center justify-between text-xs text-amber-900">
                  <div className="flex items-center gap-2 truncate">
                    <Bot className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="font-medium truncate">Context: Summarizing {currentProduct.name}</span>
                  </div>
                  <button
                    onClick={() => handleQuickQuestion(`Can you summarize user reviews for ${currentProduct.name}?`)}
                    className="shrink-0 font-medium text-amber-800 hover:text-amber-950 underline transition-colors"
                  >
                    Summarize Reviews
                  </button>
                </div>
              )}

              {/* Messages viewport */}
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-3 max-w-[85%] ${
                      msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 border shadow-sm ${
                        msg.role === "user"
                          ? "bg-neutral-100 border-neutral-200 text-neutral-700"
                          : "bg-neutral-900 border-neutral-950 text-white"
                      }`}
                    >
                      {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-amber-400" />}
                    </div>

                    <div className="space-y-2">
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-neutral-950 text-white rounded-tr-none"
                            : "bg-neutral-50 text-neutral-800 border border-neutral-100 rounded-tl-none font-sans"
                        }`}
                      >
                        {msg.content.split('\n').map((para, pIdx) => (
                          <p key={pIdx} className={pIdx > 0 ? "mt-2" : ""}>{para}</p>
                        ))}
                      </div>

                      {/* Display Suggested dynamic widgets */}
                      {msg.suggestedProductIds && msg.suggestedProductIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {msg.suggestedProductIds.map(id => {
                            const foundProduct = products.find(p => p.id === id);
                            if (!foundProduct) return null;
                            return (
                              <button
                                key={id}
                                onClick={() => {
                                  onSelectProduct(foundProduct);
                                  // Auto close panel to show details or let them decide
                                }}
                                className="flex items-center gap-1.5 bg-neutral-900 border border-neutral-800 hover:bg-neutral-800 text-white text-[11px] font-medium py-1 px-2.5 rounded-lg transition-colors shadow-sm cursor-pointer hover:scale-[1.02] active:scale-95"
                              >
                                <span>View {foundProduct.name}</span>
                                <ArrowRight className="w-3 h-3 text-amber-400" />
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <span className="block text-[10px] text-neutral-400 text-right mt-0.5">
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-3 max-w-[80%] mr-auto items-start">
                    <div className="h-8 w-8 rounded-full bg-neutral-900 border border-neutral-950 flex items-center justify-center shrink-0 text-white">
                      <Bot className="w-4 h-4 text-amber-400 animate-bounce" />
                    </div>
                    <div className="bg-neutral-50 border border-neutral-100 rounded-2xl rounded-tl-none px-4 py-3 text-sm text-neutral-500 flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-600" />
                      <span>AI Advisor is crafting response...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Pre-canned Help Starters */}
              <div className="px-5 pb-2.5 pt-1.5 border-t border-neutral-50 flex gap-1.5 overflow-x-auto whitespace-nowrap bg-white">
                <button
                  type="button"
                  onClick={() => handleQuickQuestion("Which products hold the best customer rating score?")}
                  className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-100 rounded-lg text-[11px] px-2.5 py-1.5 font-medium text-neutral-600 transition-colors shrink-0"
                >
                  🏆 Top Rated Products
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickQuestion("What are the water specifications of the SwiftTrack Watch?")}
                  className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-100 rounded-lg text-[11px] px-2.5 py-1.5 font-medium text-neutral-600 transition-colors shrink-0"
                >
                  🏃 Watch Waterproof Spec
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickQuestion("Is there free shipping on checkout items?")}
                  className="bg-neutral-50 hover:bg-neutral-100 border border-neutral-100 rounded-lg text-[11px] px-2.5 py-1.5 font-medium text-neutral-600 transition-colors shrink-0"
                >
                  🚚 Free Shipping Limits
                </button>
              </div>

              {/* Chat Input form footer */}
              <form onSubmit={handleSendMessage} className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={currentProduct ? `Ask about "${currentProduct.name}"...` : "Type a message or request recommendations..."}
                  disabled={isLoading}
                  className="flex-1 bg-white border border-neutral-200 focus:border-neutral-900 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-colors shadow-inner"
                />
                <button
                  id="assistant-submit-btn"
                  type="submit"
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-100 disabled:text-neutral-400 text-white p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 group shadow flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
