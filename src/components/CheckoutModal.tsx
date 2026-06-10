import React, { useState } from "react";
import { X, CreditCard, Shield, Truck, Sparkles, Receipt, FileText, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { CartItem, Order } from "../types";

interface CheckoutModalProps {
  cartItems: CartItem[];
  subtotal: number;
  onClose: () => void;
  onOrderSuccess: (receipt: Order) => void;
}

export default function CheckoutModal({ cartItems, subtotal, onClose, onOrderSuccess }: CheckoutModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("United States");

  const [cardNumber, setCardNumber] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [cvv, setCvv] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [authorizedReceipt, setAuthorizedReceipt] = useState<Order | null>(null);

  // Auto detect card brand during typing
  const getCardBrand = (num: string) => {
    const cleanNum = num.replace(/\s+/g, '');
    if (cleanNum.startsWith('4')) return 'Visa';
    if (cleanNum.startsWith('5')) return 'Mastercard';
    if (cleanNum.startsWith('3')) return 'American Express';
    return 'Credit Card';
  };

  // Human friendly card formatting
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    const matches = value.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      setCardNumber(parts.join(' '));
    } else {
      setCardNumber(value);
    }
  };

  // Human friendly expiration formatting (MM/YY)
  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '');
    if (value.length > 2) {
      value = `${value.slice(0, 2)}/${value.slice(2, 4)}`;
    }
    setExpiryDate(value);
  };

  const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCvv(value);
  };

  const salesTax = parseFloat((subtotal * 0.085).toFixed(2));
  const shippingCharge = subtotal > 150 ? 0 : 15.00;
  const orderTotal = parseFloat((subtotal + salesTax + shippingCharge).toFixed(2));

  // Handle Order Submit Checkout
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    // Validate inputs
    if (!fullName.trim()) return setErrorMsg("Shipping recipient name is required.");
    if (!email.trim() || !email.includes("@")) return setErrorMsg("A valid contact email is required for shipping updates.");
    if (!addressLine.trim() || !city.trim() || !postalCode.trim()) return setErrorMsg("Complete delivery address is required.");
    if (!cardNumber.trim() || cardNumber.replace(/\s+/g, '').length < 15) return setErrorMsg("A valid 15-16 credit card number is required.");
    if (!expiryDate.trim() || !expiryDate.includes("/")) return setErrorMsg("Card expiry date (MM/YY) is required.");
    if (cvv.length < 3) return setErrorMsg("Please input a valid security card verification code (CVV).");

    setIsLoading(true);

    try {
      const checkoutPayload = {
        cartItems: cartItems.map(item => ({
          id: item.product.id,
          quantity: item.quantity
        })),
        shippingAddress: {
          fullName,
          email,
          addressLine,
          city,
          postalCode,
          country
        },
        paymentDetails: {
          cardNumber,
          expiryDate,
          cvv
        }
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checkoutPayload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Payment Authorization Denied");
      }

      setAuthorizedReceipt(data.receipt);
      onOrderSuccess(data.receipt);

    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process transaction securely.");
    } finally {
      setIsLoading(false);
    }
  };

  const cardBrand = getCardBrand(cardNumber);

  return (
    <div className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-neutral-100 animate-scaleUp">
        {/* Custom Header section */}
        <div className="p-6 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-neutral-900 rounded-xl text-white shadow-md">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="font-display font-bold text-neutral-900 text-lg leading-tight">Secure Payment Gateway</h2>
              <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1.5 font-mono">
                256-bit AES Server-Side Verification Active
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {authorizedReceipt ? (
          /* Receipt Invoice Display Screen */
          <div className="p-6 sm:p-10 overflow-y-auto text-neutral-800 space-y-6">
            <div className="text-center space-y-2 py-4">
              <div className="inline-flex p-3 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-600 mb-2">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="font-display font-extrabold text-neutral-900 text-2xl">Payment Authorized!</h3>
              <p className="text-neutral-500 text-sm max-w-md mx-auto">
                Thank you for your purchase. Your digital secure receipt has been compiled and cataloged natively.
              </p>
            </div>

            {/* Receipt Invoice Grid layout block */}
            <div className="border border-neutral-200 rounded-2xl overflow-hidden shadow-sm bg-neutral-50/50">
              <div className="bg-neutral-900 text-white p-5 flex flex-col sm:flex-row justify-between gap-2.5">
                <div>
                  <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono">OFFICIAL RECEIPT INVOICE</span>
                  <h4 className="font-display font-bold text-lg">{authorizedReceipt.id}</h4>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 uppercase tracking-widest font-mono">DATE AUTHORIZED</span>
                  <p className="text-sm font-medium">{new Date(authorizedReceipt.createdAt).toLocaleString()}</p>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-neutral-600 border-b border-neutral-150">
                <div className="space-y-1">
                  <span className="font-semibold text-neutral-900 block font-sans">Delivered To:</span>
                  <p className="font-medium text-neutral-800 text-[13px]">{authorizedReceipt.shippingAddress.fullName}</p>
                  <p>{authorizedReceipt.shippingAddress.addressLine}</p>
                  <p>{authorizedReceipt.shippingAddress.city}, {authorizedReceipt.shippingAddress.postalCode}</p>
                  <p>{authorizedReceipt.shippingAddress.country}</p>
                </div>

                <div className="space-y-1 sm:text-right">
                  <span className="font-semibold text-neutral-900 block font-sans">Charged To:</span>
                  <p className="flex items-center gap-1 sm:justify-end text-neutral-800 font-medium text-[13px]">
                    <CreditCard className="w-4 h-4 text-neutral-600" />
                    {authorizedReceipt.paymentMethod.cardBrand} (•••• {authorizedReceipt.paymentMethod.lastFour})
                  </p>
                  <p className="text-[11px] text-emerald-600 font-bold mt-1 font-mono">STATUS: PAID & READY TO SHIP</p>
                </div>
              </div>

              {/* Items summary */}
              <div className="p-6 space-y-4">
                <span className="font-semibold text-neutral-900 text-xs block font-sans">Purchased Items:</span>
                <div className="space-y-3">
                  {authorizedReceipt.items.map((item, id) => (
                    <div key={id} className="flex justify-between text-sm items-center border-b border-neutral-100 pb-2 last:border-0 last:pb-0">
                      <div>
                        <p className="font-semibold text-neutral-800 text-[13px]">{item.name}</p>
                        <p className="text-xs text-neutral-400 font-mono">Quantity: {item.quantity} × ${item.price.toFixed(2)}</p>
                      </div>
                      <span className="font-bold text-neutral-900 font-mono">${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total tallies */}
              <div className="bg-neutral-50 px-6 py-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-neutral-200">
                <p className="text-xs text-neutral-400 self-center">
                  This transaction is fully protected and verified by server validation rules. Price manipulation is prohibited.
                </p>
                <div className="space-y-1.5 text-right text-xs">
                  <div className="flex justify-between sm:justify-end gap-10">
                    <span className="text-neutral-500">Subtotal:</span>
                    <span className="text-neutral-800 font-mono">${authorizedReceipt.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between sm:justify-end gap-10">
                    <span className="text-neutral-500">Shipping:</span>
                    <span className="text-neutral-800 font-mono">{authorizedReceipt.shipping === 0 ? "FREE" : `$${authorizedReceipt.shipping.toFixed(2)}`}</span>
                  </div>
                  <div className="flex justify-between sm:justify-end gap-10">
                    <span className="text-neutral-500">Estimated Sales Tax (8.5%):</span>
                    <span className="text-neutral-800 font-mono">${authorizedReceipt.tax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between sm:justify-end gap-10 border-t border-neutral-200 pt-2.5">
                    <span className="text-sm font-semibold text-neutral-900 font-sans">Authorized Total Paid:</span>
                    <span className="text-base font-extrabold text-neutral-900 font-mono">${authorizedReceipt.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-3 pt-4">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-neutral-800 font-medium text-sm py-2.5 px-6 rounded-xl transition-all cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
              <button
                onClick={onClose}
                className="bg-neutral-900 hover:bg-neutral-800 text-white font-semibold text-sm py-2.5 px-8 rounded-xl transition-all cursor-pointer shadow"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          /* Billing and Payment Forms Screen */
          <form onSubmit={handleCheckoutSubmit} className="flex-1 overflow-y-auto p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 text-neutral-800">
            {/* Left columns form inputs */}
            <div className="lg:col-span-7 space-y-6">
              {errorMsg && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-950 text-xs rounded-xl flex items-center gap-2.5">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                  <p>{errorMsg}</p>
                </div>
              )}

              {/* Shipping forms block */}
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-neutral-900 text-sm uppercase tracking-wide border-b border-neutral-100 pb-2">
                  1. Shipping Information
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Full Name</label>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Jane Smith"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Email Address</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jane.s@example.com"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Street Address</label>
                  <input
                    required
                    type="text"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="123 Ocean Blvd, Apt 4B"
                    className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">City</label>
                    <input
                      required
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Los Angeles"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Postal Code</label>
                    <input
                      required
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="90001"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Country</label>
                    <select
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-3 text-sm text-neutral-800 transition-all font-sans"
                    >
                      <option value="United States">United States</option>
                      <option value="Canada">Canada</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="Japan">Japan</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Secure Payment details fields */}
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-neutral-900 text-sm uppercase tracking-wide border-b border-neutral-100 pb-2 flex items-center justify-between">
                  <span>2. Payment Details</span>
                  <span className="text-[10px] text-neutral-400 font-mono normal-case tracking-normal">Demo Mode Allowed</span>
                </h3>

                <div className="p-4 bg-neutral-50 border border-neutral-100 rounded-2xl flex items-start gap-3">
                  <Shield className="w-5 h-5 text-emerald-500 shrink-0 self-center" />
                  <p className="text-[11px] text-neutral-500 leading-relaxed font-sans">
                    Stripe Server proxy enabled. You can submit standard mock Visa cards starting with <strong className="text-neutral-800 font-semibold font-mono">4242</strong> with any expiration and CVV to test authorization gates!
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Card Number</label>
                  <div className="relative">
                    <input
                      required
                      type="text"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      placeholder="4242 4242 4242 4242"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl pl-11 pr-4 py-2.5 text-sm text-neutral-800 transition-all font-sans font-mono tracking-wider"
                    />
                    <CreditCard className="w-5 h-5 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
                    {cardNumber.length > 0 && (
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold font-mono bg-neutral-200 text-neutral-800 px-2 py-0.5 rounded uppercase">
                        {cardBrand}
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Expiration Date</label>
                    <input
                      required
                      type="text"
                      value={expiryDate}
                      onChange={handleExpiryChange}
                      maxLength={5}
                      placeholder="MM/YY"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-neutral-500 uppercase">Security Code (CVV)</label>
                    <input
                      required
                      type="password"
                      value={cvv}
                      onChange={handleCvvChange}
                      maxLength={4}
                      placeholder="123"
                      className="w-full bg-neutral-50 border border-neutral-200 focus:bg-white focus:border-neutral-950 rounded-xl px-4 py-2.5 text-sm text-neutral-800 transition-all font-sans font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Cart Price summary review */}
            <div className="lg:col-span-5 bg-neutral-50 rounded-3xl p-5 border border-neutral-100 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h3 className="font-display font-semibold text-neutral-900 text-sm uppercase tracking-wide border-b border-neutral-200 pb-2">
                  Cart Order Summary
                </h3>

                {/* Items preview list */}
                <div className="space-y-3 max-h-[180px] overflow-y-auto pr-1">
                  {cartItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 justify-between items-center text-xs">
                      <div className="truncate flex-1">
                        <p className="font-semibold text-neutral-800 truncate">{item.product.name}</p>
                        <p className="text-neutral-400 font-mono">Qty: {item.quantity} × ${item.product.price.toFixed(2)}</p>
                      </div>
                      <span className="font-bold text-neutral-800 font-mono shrink-0">
                        ${(item.product.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Tallies details */}
                <div className="space-y-2 pt-4 border-t border-neutral-200 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Cart Subtotal:</span>
                    <span className="font-semibold font-mono">${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5" /> Shipping Delivery:
                    </span>
                    <span className="font-semibold font-mono">
                      {shippingCharge === 0 ? <span className="text-emerald-600 font-bold font-sans uppercase">Free</span> : `$${shippingCharge.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Estimated Sales Tax (8.5%):</span>
                    <span className="font-semibold font-mono">${salesTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm border-t border-neutral-200 pt-3">
                    <span className="font-semibold text-neutral-900 font-sans">Grand Total:</span>
                    <span className="font-extrabold text-neutral-900 font-mono text-base">${orderTotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3.5 pt-4">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-350 text-white font-semibold text-sm py-3 px-5 rounded-2xl transition-all shadow-lg flex items-center justify-center gap-2 group cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Authorizing Secure Gateway...</span>
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                      <span>Authorize Payment & Confirm</span>
                    </>
                  )}
                </button>
                <p className="text-[10px] text-neutral-400 text-center leading-normal">
                  By clicking, you authorize server secure total validation check against original item databases. Transaction secured by SHA-256 protocols.
                </p>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
