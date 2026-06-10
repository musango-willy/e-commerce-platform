import React, { useState } from "react";
import { Star, MessageSquare, ThumbsUp, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { Product, Review } from "../types";

interface ReviewsSectionProps {
  product: Product;
  onReviewSubmitted: (updatedProduct: Product) => void;
}

export default function ReviewsSection({ product, onReviewSubmitted }: ReviewsSectionProps) {
  const [reviewsList, setReviewsList] = useState<Review[]>(product.reviews);
  const [activeForm, setActiveForm] = useState(false);
  const [author, setAuthor] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  
  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [helpfulClicked, setHelpfulClicked] = useState<{ [key: string]: boolean }>({});

  const distribution = [0, 0, 0, 0, 0]; // 1 to 5 star counts
  product.reviews.forEach(r => {
    const starIdx = Math.max(1, Math.min(5, Math.floor(r.rating))) - 1;
    distribution[starIdx]++;
  });

  const totalReviews = product.reviews.length;

  // Handle helpful click on reviews
  const handleHelpfulClick = async (reviewId: string) => {
    if (helpfulClicked[reviewId]) return;

    try {
      const res = await fetch(`/api/products/${product.id}/reviews/${reviewId}/helpful`, {
        method: "POST"
      });
      if (res.ok) {
        setHelpfulClicked(prev => ({ ...prev, [reviewId]: true }));
        // Settle state update
        const updatedReviews = product.reviews.map(r => {
          if (r.id === reviewId) {
            return { ...r, helpfulCount: r.helpfulCount + 1 };
          }
          return r;
        });
        onReviewSubmitted({ ...product, reviews: updatedReviews });
      }
    } catch (err) {
      console.error("Failed to post helpful vote: ", err);
    }
  };

  // Submit Review Handler
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    
    if (!author.trim()) return setErrorMsg("Please write your name.");
    if (!email.trim() || !email.includes("@")) return setErrorMsg("A valid email address is required.");
    if (!title.trim()) return setErrorMsg("Write a descriptive title for your review.");
    if (!comment.trim()) return setErrorMsg("Write a narrative review comment detailing your experience.");

    setIsSubmitting(true);

    try {
      const res = await fetch(`/api/products/${product.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author,
          email,
          rating,
          title,
          comment
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit review");
      }

      setSuccess(true);
      onReviewSubmitted(data.product);
      
      // Clear inputs
      setAuthor("");
      setEmail("");
      setRating(5);
      setTitle("");
      setComment("");
      
      setTimeout(() => {
        setSuccess(false);
        setActiveForm(false);
      }, 3500);

    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong submiting your review.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id={`product-reviews-${product.id}`} className="mt-12 bg-white border border-neutral-100 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-8 pb-8 border-b border-neutral-100">
        <div>
          <h3 className="font-display font-bold text-neutral-900 text-xl flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-neutral-800" />
            Verified Customer Reviews
          </h3>
          <p className="text-neutral-500 text-sm mt-1">Real reviews written by verified platform buyers.</p>
        </div>
        
        {!activeForm && (
          <button
            onClick={() => setActiveForm(true)}
            className="shrink-0 bg-neutral-900 border border-neutral-950 text-white font-medium text-sm py-2.5 px-5 rounded-xl hover:bg-neutral-800 transition-colors shadow-sm"
          >
            Write a Review
          </button>
        )}
      </div>

      {/* Grid of aggregate and list details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        {/* Aggregate Ratings Panel left */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-100/50 space-y-4">
            <div className="text-center">
              <span className="font-display font-bold text-neutral-900 text-5xl">{product.rating}</span>
              <span className="text-neutral-400 text-lg"> / 5</span>
              <div className="flex justify-center gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= Math.round(product.rating)
                        ? "fill-amber-400 text-amber-500"
                        : "text-neutral-200"
                    }`}
                  />
                ))}
              </div>
              <p className="text-neutral-400 text-xs mt-1">Based on {totalReviews} global review scores</p>
            </div>

            {/* Micro Rating distributions graph */}
            <div className="space-y-2.5 pt-2">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = distribution[stars - 1];
                const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                return (
                  <div key={stars} className="flex items-center gap-3 text-xs">
                    <span className="w-3 text-neutral-500 font-mono text-right">{stars}</span>
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500 shrink-0" />
                    <div className="flex-1 bg-neutral-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-neutral-800 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-8 text-neutral-400 text-right font-mono">
                      {Math.round(percentage)}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Reviews List & Write Review Block right */}
        <div className="lg:col-span-8 space-y-6">
          {activeForm && (
            <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 sm:p-6 shadow-inner space-y-5">
              <div className="flex items-center justify-between">
                <h4 className="font-display font-bold text-neutral-900 text-base">Write your Review</h4>
                <button
                  type="button"
                  onClick={() => {
                    setActiveForm(false);
                    setErrorMsg("");
                  }}
                  className="text-xs text-neutral-500 hover:text-neutral-900 font-medium cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              {success ? (
                <div className="p-5 bg-emerald-50 border border-emerald-100 rounded-xl text-center space-y-2 text-emerald-950 animate-fadeIn">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <p className="font-semibold text-sm">Review Submitted Successfully!</p>
                  <p className="text-xs text-emerald-600">Your genuine review is now securely recorded on our platform server database.</p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  {errorMsg && (
                    <div className="p-3.5 bg-red-50 border border-red-100 text-red-900 rounded-xl flex items-center gap-2.5 text-xs">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <p>{errorMsg}</p>
                    </div>
                  )}

                  {/* Stars input */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-700">Rating Score</label>
                    <div className="flex items-center gap-1.5 py-1">
                      {[1, 2, 3, 4, 5].map((starIdx) => (
                        <button
                          key={starIdx}
                          type="button"
                          onMouseEnter={() => setHoverRating(starIdx)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => setRating(starIdx)}
                          className="p-0.5 text-neutral-300 hover:text-amber-400 transition-colors focus:outline-none"
                        >
                          <Star
                            className={`w-6 h-6 transition-all ${
                              starIdx <= (hoverRating || rating)
                                ? "fill-amber-400 text-amber-500 scale-105"
                                : "text-neutral-200"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="text-xs text-neutral-500 font-medium ml-2 font-mono">
                        {rating} / 5 Stars
                      </span>
                    </div>
                  </div>

                  {/* Two column Name details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-700">Your Full Name</label>
                      <input
                        type="text"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder="John Doe"
                        className="w-full bg-white border border-neutral-200 focus:border-neutral-900 rounded-xl px-4 py-2 text-sm text-neutral-800 transition-all font-sans"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-neutral-700">Your Email Address</label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="john@example.com"
                        className="w-full bg-white border border-neutral-200 focus:border-neutral-900 rounded-xl px-4 py-2 text-sm text-neutral-800 transition-all font-sans"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-700">Review Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Absolutely exceptional clarity, highly recommended!"
                      className="w-full bg-white border border-neutral-200 focus:border-neutral-900 rounded-xl px-4 py-2 text-sm text-neutral-800 transition-all font-sans"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-neutral-700">Review Comments</label>
                    <textarea
                      rows={4}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Detail your firsthand experience testing this high-end item..."
                      className="w-full bg-white border border-neutral-200 focus:border-neutral-900 rounded-xl px-4 py-2 text-sm text-neutral-800 transition-all font-sans resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-neutral-900 hover:bg-neutral-800 disabled:bg-neutral-300 text-white font-semibold text-sm py-3 px-5 rounded-xl transition-all shadow flex items-center justify-center gap-2 group cursor-pointer"
                  >
                    <span>Submit Verified Review</span>
                    <Send className="w-4 h-4 text-neutral-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </form>
              )}
            </div>
          )}

          {/* Individual comments list */}
          <div className="space-y-5">
            {product.reviews.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-neutral-100 rounded-2xl text-neutral-400">
                <Star className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                <p className="text-sm font-medium">No reviews found for this catalog item.</p>
                <p className="text-xs text-neutral-400">Be the first to submit a verified rating score!</p>
              </div>
            ) : (
              product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="border-b border-neutral-100 pb-5 last:border-0 last:pb-0 space-y-2 animate-fadeIn"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-800 text-sm">{rev.author}</span>
                      {rev.verifiedPurchase && (
                        <span className="bg-neutral-100 text-neutral-500 border border-neutral-200/50 rounded text-[10px] py-0.5 px-1.5 font-semibold font-sans">
                          Verified Buyer
                        </span>
                      )}
                    </div>
                    <span className="text-neutral-400 text-xs font-mono">{rev.date}</span>
                  </div>

                  {/* Stars */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= rev.rating
                            ? "fill-amber-400 text-amber-500"
                            : "text-neutral-200"
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-neutral-700 ml-1.5">{rev.title}</span>
                  </div>

                  {/* Description comment */}
                  <p className="text-neutral-600 text-sm leading-relaxed">{rev.comment}</p>

                  {/* Helpfulness counter trigger */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[11px] text-neutral-400 font-mono">
                      Review ID: {rev.id.split('-').slice(-1)[0] || rev.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleHelpfulClick(rev.id)}
                      disabled={helpfulClicked[rev.id]}
                      className={`flex items-center gap-1.5 py-1 px-2.5 rounded-lg border transition-all ${
                        helpfulClicked[rev.id]
                          ? "bg-neutral-50 border-neutral-200 text-neutral-500 scale-95"
                          : "bg-white border-neutral-100 hover:border-neutral-300 text-neutral-600 active:scale-95"
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>
                        {helpfulClicked[rev.id] ? "Thank you!" : "Helpful"}{" "}
                        {rev.helpfulCount > 0 && <span className="font-mono">({rev.helpfulCount})</span>}
                      </span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
