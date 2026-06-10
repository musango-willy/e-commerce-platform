import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { Product, Review, Order } from "./src/types";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini client if API key is provided
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
} else {
  console.warn("GEMINI_API_KEY environment variable is not defined. The shopping assistant will run in offline demo mode.");
}

// In-memory data store for products (fully synchronized)
let products: Product[] = [
  {
    id: "prod-1",
    name: "ElectroFlow Max Pro Headphones",
    price: 299.99,
    category: "Electronics",
    description: "Premium wireless over-ear active noise-cancelling headphones.",
    longDescription: "The ElectroFlow Max Pro redefines portable audio. Built with custom 40mm dynamic drivers and an industry-leading active noise-cancelling (ANC) sensor grid, it provides near-silent auditory background insulation. Features premium memory-foam leatherette earcups and up to 45 hours of charge longevity.",
    rating: 4.8,
    reviewCount: 4,
    stock: 14,
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
    specs: {
      "Frequency Range": "4Hz - 40kHz",
      "Drivers": "40mm Bio-Cellulose",
      "Connectivity": "Bluetooth 5.3 & 3.5mm",
      "Battery Life": "Up to 45 hours (ANC off)",
      "Charging": "USB-C Rapid Charge (10 min for 5 hours)"
    },
    reviews: [
      {
        id: "rev-1-1",
        author: "Mark S.",
        email: "mark.s@example.com",
        rating: 5,
        title: "Breathtaking clarity!",
        comment: "I have owned many headphones, but this has a depth that was missing in others. The soundstage is remarkably broad and the ANC kills the hum of my office completely.",
        date: "2026-05-12",
        helpfulCount: 22,
        verifiedPurchase: true
      },
      {
        id: "rev-1-2",
        author: "Elena R.",
        email: "elena.r@example.com",
        rating: 4,
        title: "Incredible comfort, slightly bassy",
        comment: "Extremely comfortable for long listening sessions during programming. The default sound profile has a slight sub-bass boost, which sounds rich but might be strong for reference monitoring.",
        date: "2026-05-28",
        helpfulCount: 9,
        verifiedPurchase: true
      },
      {
        id: "rev-1-3",
        author: "Julius B.",
        email: "julius.b@example.com",
        rating: 5,
        title: "Life-saver on long flights",
        comment: "Purchased this right before a 14-hour flight. Absolute silence! Slept like a baby. The battery didn't even drop below 70%. Best investment this year.",
        date: "2026-06-02",
        helpfulCount: 15,
        verifiedPurchase: true
      },
      {
        id: "rev-1-4",
        author: "Sarah P.",
        email: "sarah.p@example.com",
        rating: 5,
        title: "Amazing quality",
        comment: "Worth every penny. The build quality feels solid and sturdy, yet lightweight. Microphones are outstanding for conference calls too.",
        date: "2026-06-08",
        helpfulCount: 3,
        verifiedPurchase: true
      }
    ]
  },
  {
    id: "prod-2",
    name: "SwiftTrack GPS Sport Watch",
    price: 189.99,
    category: "Sports & Fitness",
    description: "Rugged multi-sport tracker with biometric heart rate and long battery.",
    longDescription: "Engineered for harsh environments and endurance athletics, the SwiftTrack GPS watch provides dual-frequency positioning capabilities, real-time arterial oxygen mapping, VO2 max estimation, and rugged IP68 sweat-proof and pressure-tested water resistance up to 50 meters.",
    rating: 4.5,
    reviewCount: 2,
    stock: 22,
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
    specs: {
      "Display": "1.3-inch Always-on MIP transflective",
      "Sensors": "Optical Heart Rate, SpO2, Barometric Altimeter, 3-Axis Gyro",
      "Water Resistance": "5 ATM (50 meters)",
      "Battery Life": "14 days smartwatch mode / 36 hours continuous GPS tracking",
      "Strap Material": "Hypoallergenic breathable silicone"
    },
    reviews: [
      {
        id: "rev-2-1",
        author: "Marcus Aurelius",
        email: "marcus@rome.com",
        rating: 5,
        title: "Impeccable trail tracking",
        comment: "The precision of the dual-frequency GPS in deep woods is incredible. Compared it with my dedicated navigation tool and the tracking lines overlaid precisely. Heart rate readings are stable and matches my chest strap.",
        date: "2026-04-18",
        helpfulCount: 14,
        verifiedPurchase: true
      },
      {
        id: "rev-2-2",
        author: "Devin K.",
        email: "devin.k@example.com",
        rating: 4,
        title: "Excellent watch, app is a bit simple",
        comment: "Physically, this is an A+ product. The battery lasts forever. However, the mobile companion software could use a bit more analytical metrics for advanced training splits.",
        date: "2026-05-15",
        helpfulCount: 8,
        verifiedPurchase: true
      }
    ]
  },
  {
    id: "prod-3",
    name: "EeroBrew Precision Kettle",
    price: 129.50,
    category: "Home & Kitchen",
    description: "Gooseneck temperature-controlled electric pouring kettle.",
    longDescription: "Crafted for specialty coffee brewers, the EeroBrew Precision Kettle offers micro-degree temperature modulation (+/- 0.5 degrees), an elegant counterbalanced handle, and an ergonomic gooseneck spout engineered for the optimal laminar pour rate.",
    rating: 4.6,
    reviewCount: 3,
    stock: 8,
    image: "https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=800&auto=format&fit=crop&q=80",
    specs: {
      "Capacity": "0.9 Liters",
      "Material": "316 Food-Grade Brushed Stainless Steel",
      "Power": "1200 Watts prompt heating base",
      "Temp Control": "104°F to 212°F adjustable",
      "Hold Temperature": "Up to 60 minutes automatic hold"
    },
    reviews: [
      {
        id: "rev-3-1",
        author: "Liam O.",
        email: "liam@coffeehub.net",
        rating: 5,
        title: "The pour-over holy grail",
        comment: "Flow control is immaculate! Perfect gooseneck shape that lets you pour in a steady, thin stream. Holding temperature is absolutely spot-on, verify it with a digital thermometer.",
        date: "2026-05-01",
        helpfulCount: 35,
        verifiedPurchase: true
      },
      {
        id: "rev-3-2",
        author: "Amanda C.",
        email: "amanda@cookery.com",
        rating: 4,
        title: "Very fast and beautiful",
        comment: "Heats up the water in under 2 and a half minutes. It's a gorgeous centerpiece on our Scandinavian styled countertop. Deducted one star because the cord length is slightly sparse.",
        date: "2026-05-20",
        helpfulCount: 4,
        verifiedPurchase: true
      },
      {
        id: "rev-3-3",
        author: "Gerry M.",
        email: "gerry@test.com",
        rating: 5,
        title: "Outstanding design",
        comment: "Intuitive knob controls, clear digital display showing current vs set temperatures. Loving it every morning.",
        date: "2026-06-01",
        helpfulCount: 1,
        verifiedPurchase: true
      }
    ]
  },
  {
    id: "prod-4",
    name: "Apex Leather Travel Duffle",
    price: 245.00,
    category: "Fashion",
    description: "Handcrafted full-grain leather classic weekend bag.",
    longDescription: "Our signature duffle is fashioned from top-tier full-grain vegetable-tanned leather, which gains a beautiful bespoke patina over time. Outfitted with reinforced solid brass hardware, YKK zippers, a lined water-repellent interior, and a dedicated breathable shoe compartment.",
    rating: 4.9,
    reviewCount: 2,
    stock: 5,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80",
    specs: {
      "Material": "Full-grain vegetable-tanned bovine leather",
      "Dimensions": "22\" L x 11\" W x 11\" H (TSA Carry-on authorized)",
      "Capacity": "40 Liters",
      "Zippers": "YKK rust-free self-healing zippers",
      "Pockets": "1 main, 2 side sleeves, 1 dry shoe cubby, 1 internal secure passport sleeve"
    },
    reviews: [
      {
        id: "rev-4-1",
        author: "Christopher K.",
        email: "chk@vanguard.org",
        rating: 5,
        title: "An absolute head-turner!",
        comment: "Excellent craftsmanship. The stitching is thick, robust, and straight. The hardware screams luxury. Got multiple compliments on my very first business trip. Highly recommended.",
        date: "2026-03-30",
        helpfulCount: 19,
        verifiedPurchase: true
      },
      {
        id: "rev-4-2",
        author: "Tariq J.",
        email: "tariq@travels.com",
        rating: 5,
        title: "Bespoke beauty",
        comment: "Extremely spacious. Shoe compartment keeps dirty boots away from my crisp white shirts. Smells incredibly high-grade.",
        date: "2026-05-24",
        helpfulCount: 11,
        verifiedPurchase: true
      }
    ]
  },
  {
    id: "prod-5",
    name: "AuraLit Ambient LED Lantern",
    price: 79.99,
    category: "Home & Kitchen",
    description: "Minimalist portable rechargeable task light and speaker.",
    longDescription: "The AuraLit is a masterpiece of hybrid utility. Melding a high-CRI warm LED light diffuser with an integrated 360-degree omnidirectional acoustic speaker, it sets the perfect mood for a camping trip, beach picnic, or cozy bedside reading.",
    rating: 4.4,
    reviewCount: 3,
    stock: 30,
    image: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=800&auto=format&fit=crop&q=80",
    specs: {
      "Illumination": "CRI >92, 5 - 350 Lumens adjustable",
      "Color Temp": "1800K - 3000K (Candle flicker mode available)",
      "Speaker Type": "5W Omnidirectional Speaker, Bluetooth 5.1",
      "Battery": "5200mAh Lithium-ion (Up to 80 hours light-only, 8 hours light+music)",
      "Durability": "IP54 Splash-proof body"
    },
    reviews: [
      {
        id: "rev-5-1",
        author: "Clara V.",
        email: "clara.v@example.com",
        rating: 5,
        title: "Stunning cozy atmosphere",
        comment: "The candle flicker mode is hypnotic. Sound quality of the speaker is surprisingly punchy and clear for its size. Ideal for dinner on our patio.",
        date: "2026-04-10",
        helpfulCount: 16,
        verifiedPurchase: true
      },
      {
        id: "rev-5-2",
        author: "Tom D.",
        email: "tom.d@example.com",
        rating: 4,
        title: "Perfect camp companion",
        comment: "Excellent battery longevity. Survived a heavy unexpected drizzle with no issue (rubber seals on charging port work great). Deducted a star because connecting to bluetooth takes a few seconds.",
        date: "2026-04-29",
        helpfulCount: 5,
        verifiedPurchase: true
      },
      {
        id: "rev-5-3",
        author: "Ariadne S.",
        email: "ariadne@myth.gr",
        rating: 4,
        title: "Beautiful and practical",
        comment: "Very elegant build. Use it as a nursing nightlight and soft lullaby speaker. Highly recommend.",
        date: "2026-05-18",
        helpfulCount: 3,
        verifiedPurchase: true
      }
    ]
  },
  {
    id: "prod-6",
    name: "VeloCore Hydration Backpack",
    price: 64.00,
    category: "Sports & Fitness",
    description: "Ultralight weight trail running and mountain biking pack.",
    longDescription: "Designed for intensive trail marathons and single-track biking, the VeloCore combines an ultralight 3D mesh harness with an included 2-liter BPA-free leakproof hydration reservoir. Outfitted with multiple front-access nutrient and smartphone pouches.",
    rating: 4.2,
    reviewCount: 2,
    stock: 18,
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80", // Will use a placeholder or nice hiking backpack image from Unsplash
    specs: {
      "Bladder Volume": "2.0 Liters (Leakproof slide closure)",
      "Carrying Capacity": "6.0 Liters total gear storage",
      "Weight": "320 grams (excluding water)",
      "Harness Type": "Dual sternum strap adjustable chest grid",
      "Material": "210D Ripstop Honeycomb Weather-resistant Nylon"
    },
    reviews: [
      {
        id: "rev-6-1",
        author: "Rick F.",
        email: "ricky@trails.org",
        rating: 4,
        title: "Stays locked in place!",
        comment: "Amazing fit. Stays glued to my back even when I am jumping mountain biking rollers. Bladder is extremely easy to dry because of the wide slide pouch top. Only con is the drinking tube clip is slightly frail.",
        date: "2026-05-02",
        helpfulCount: 10,
        verifiedPurchase: true
      },
      {
        id: "rev-6-2",
        author: "Meera L.",
        email: "meera.l@runner.com",
        rating: 4,
        title: "Very lightweight",
        comment: "Feels completely weightless. Front slots perfectly fit my electrolyte gels and phone. Easy hydration flow. Recommending for runners.",
        date: "2026-05-11",
        helpfulCount: 6,
        verifiedPurchase: true
      }
    ]
  }
];

// In-memory orders data store
let orders: Order[] = [];

// API: Get products
app.get("/api/products", (req, res) => {
  res.json(products);
});

// API: Get product by ID
app.get("/api/products/:id", (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }
  res.json(product);
});

// API: Submit User Review (with server-side validation and rating recalculated)
app.post("/api/products/:id/review", (req, res) => {
  const { author, email, rating, title, comment } = req.body;
  
  // Validation
  if (!author || typeof author !== "string" || author.trim().length === 0) {
    return res.status(400).json({ error: "Name is a required text field" });
  }
  if (!email || !email.includes("@")) {
    return res.status(400).json({ error: "A valid email address is required" });
  }
  const ratingNum = Number(rating);
  if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
    return res.status(400).json({ error: "Rating must be an integer between 1 and 5" });
  }
  if (!title || typeof title !== "string" || title.trim().length === 0) {
    return res.status(400).json({ error: "Review title is required" });
  }
  if (!comment || typeof comment !== "string" || comment.trim().length === 0) {
    return res.status(400).json({ error: "Review body is required" });
  }

  const productIndex = products.findIndex(p => p.id === req.params.id);
  if (productIndex === -1) {
    return res.status(404).json({ error: "Product not found" });
  }

  // Generate continuous review
  const origin = products[productIndex];
  const newReview: Review = {
    id: `rev-${origin.id}-${Date.now()}`,
    author: author.trim(),
    email: email.trim(),
    rating: ratingNum,
    title: title.trim(),
    comment: comment.trim(),
    date: new Date().toISOString().split('T')[0],
    helpfulCount: 0,
    verifiedPurchase: true // Reviewers inside our platform sandbox are considered verified
  };

  // Add review and recalculate summary rating
  origin.reviews = [newReview, ...origin.reviews];
  origin.reviewCount = origin.reviews.length;
  
  const sum = origin.reviews.reduce((acc, r) => acc + r.rating, 0);
  origin.rating = parseFloat((sum / origin.reviews.length).toFixed(1));

  res.status(201).json({
    success: true,
    product: origin
  });
});

// API: Increment helpful review count
app.post("/api/products/:id/reviews/:reviewId/helpful", (req, res) => {
  const product = products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: "Product not found" });
  }
  const review = product.reviews.find(r => r.id === req.params.reviewId);
  if (!review) {
    return res.status(404).json({ error: "Review not found" });
  }
  review.helpfulCount += 1;
  res.json({ success: true, helpfulCount: review.helpfulCount });
});

// API: Secure Payment and Checkout Endpoint
// Server-validated total, anti-tamper checking, and security receipt creation
app.post("/api/checkout", (req, res) => {
  const { cartItems, shippingAddress, paymentDetails } = req.body;

  if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
    return res.status(400).json({ error: "Your shopping cart is empty" });
  }
  if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.addressLine || !shippingAddress.city || !shippingAddress.postalCode) {
    return res.status(400).json({ error: "Please provide a complete shipping address" });
  }
  if (!paymentDetails || !paymentDetails.cardNumber || !paymentDetails.expiryDate || !paymentDetails.cvv) {
    return res.status(400).json({ error: "Secure payment details are required to complete this order" });
  }

  // Validate card patterns on the server
  const cleanCardNo = paymentDetails.cardNumber.replace(/\s+/g, '');
  if (cleanCardNo.length < 13 || cleanCardNo.length > 19) {
    return res.status(400).json({ error: "Invalid Credit Card Number format" });
  }
  if (paymentDetails.cvv.length < 3 || paymentDetails.cvv.length > 4) {
    return res.status(400).json({ error: "Invalid Security Code (CVV)" });
  }

  // SERVER-SIDE TOTAL COMPUTATION (Anti-Tamper security measure)
  // Ensure the prices are fetched directly from our server Products Database,
  // making it impossible for a malicious client to modify of tamper with prices in transit.
  let calculatedSubtotal = 0;
  const verifiedItems = [];

  for (const item of cartItems) {
    const verifiedProduct = products.find(p => p.id === item.id);
    if (!verifiedProduct) {
      return res.status(400).json({ error: `Product reference ${item.id} is invalid or has been deprecated` });
    }
    
    // Check and deduct stock if needed (simulation)
    if (verifiedProduct.stock < item.quantity) {
      return res.status(400).json({ error: `Not enough stock remaining for '${verifiedProduct.name}'. Max available: ${verifiedProduct.stock}` });
    }

    const itemPrice = verifiedProduct.price;
    calculatedSubtotal += itemPrice * item.quantity;
    verifiedItems.push({
      id: verifiedProduct.id,
      name: verifiedProduct.name,
      price: itemPrice,
      quantity: item.quantity
    });
  }

  // Shipping & Tax calculations
  const shippingCharge = calculatedSubtotal > 150 ? 0 : 15.00; // Free shipping above $150
  const taxRate = 0.085; // 8.5% Sales Tax
  const taxCharge = parseFloat((calculatedSubtotal * taxRate).toFixed(2));
  const orderTotal = parseFloat((calculatedSubtotal + shippingCharge + taxCharge).toFixed(2));

  // Deduct stocks on success
  for (const item of cartItems) {
    const vProd = products.find(p => p.id === item.id);
    if (vProd) vProd.stock -= item.quantity;
  }

  // Securely build credit card last four and card brand
  const cardBrand = cleanCardNo.startsWith('4') ? 'Visa' : cleanCardNo.startsWith('5') ? 'Mastercard' : 'ExpressCard';
  const lastFour = cleanCardNo.slice(-4);

  // Record completed order
  const newOrder: Order = {
    id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
    createdAt: new Date().toISOString(),
    shippingAddress,
    paymentMethod: {
      cardBrand,
      lastFour
    },
    items: verifiedItems,
    subtotal: calculatedSubtotal,
    shipping: shippingCharge,
    tax: taxCharge,
    total: orderTotal,
    status: 'processing'
  };

  orders.push(newOrder);

  res.status(200).json({
    success: true,
    message: "Smart Payments Verified! Transaction Completed Successfully.",
    receipt: newOrder
  });
});

// API: AI-Powered Shop Assistant & Reviews Summarizer
app.post("/api/gemini/assistant", async (req, res) => {
  const { messages, currentProductId } = req.body;
  
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Conversation message history array is required" });
  }

  // Safety trigger
  if (!ai) {
    // If no API key is specified, fallback to simulated rule-based shopping advisor
    const userQuery = messages[messages.length - 1].content.toLowerCase();
    let reply = "Hello! I am your visual smart assistant running in simulation mode. To enable my fully smart responses, make sure your GEMINI_API_KEY is configured in the Secrets panel.";
    let suggestedIds: string[] = [];

    if (userQuery.includes("recommend") || userQuery.includes("suggest") || userQuery.includes("best")) {
      reply = "Since you asked for our top recommendations, I suggest looking at the **ElectroFlow Max Pro Headphones** for premium audio quality, or our handcrafted **Apex Leather Travel Duffle** which has an outstanding 4.9 average user rating!";
      suggestedIds = ["prod-1", "prod-4"];
    } else if (userQuery.includes(" headphone") || userQuery.includes("sound") || userQuery.includes("music")) {
      reply = "If you're looking for high-quality audio, our **ElectroFlow Max Pro Headphones** feature up to 45 hours of battery, active noise-cancelling, and premium high-CRI leatherette cushions. Would you like me to tell you more details or read through reviews?";
      suggestedIds = ["prod-1"];
    } else if (userQuery.includes("review") || userQuery.includes("stars") || userQuery.includes("think")) {
      if (currentProductId) {
        const prod = products.find(p => p.id === currentProductId);
        if (prod) {
          reply = `Review Summary for **${prod.name}**: This product currently boasts an average score of **${prod.rating}/5** from **${prod.reviewCount}** verified customers. Enthusiastic users love its build durability and comfort, though a few mentioned small details like the cord length or app options. Overall, customer feedback is exceptionally high.`;
          suggestedIds = [prod.id];
        }
      } else {
        reply = "People are raving about our products! The **Apex Leather Travel Duffle** holds a perfect 4.9-star rating, followed closely by the **ElectroFlow Headphones** at 4.8. What categories do you want to explore reviews for?";
      }
    } else {
      reply = `I can help you navigate our catalog of premium custom products: Tech, Sports/Workout gear, Kitchenware, and Fine Fashion bags. Ask me anything, or request checkout help!`;
    }

    return res.json({
      role: 'model',
      content: reply,
      suggestedProductIds: suggestedIds
    });
  }

  try {
    // Format our catalog details to inject in Gemini Prompt
    const catalogContext = products.map(p => ({
      id: p.id,
      name: p.name,
      price: p.price,
      category: p.category,
      rating: p.rating,
      stock: p.stock,
      specs: p.specs,
      description: p.description,
      reviews_summary: p.reviews.map(r => `[Rating: ${r.rating}*] "${r.title}": ${r.comment}`).join("; ")
    }));

    const currentProduct = currentProductId ? products.find(p => p.id === currentProductId) : null;

    // Build the smart system instruction
    const systemInstruction = `You are the Official Smart Shopping Assistant for our boutique e-commerce web platform.
Below is the live catalog of our active products, including key technical specs and verbatim customer reviews:
${JSON.stringify(catalogContext, null, 2)}

${currentProduct ? `The user is currently viewing the detail page for: "${currentProduct.name}" (ID: ${currentProduct.id}).` : ""}

YOUR INSTRUCTIONS:
1. Be polite, highly professional, helpful, and concise. Avoid rambling or writing huge lists of texts.
2. Recommend items directly from the catalog above. If recommending item(s), you MUST specify their exact product IDs in your response so the client can generate interactive badges for them.
3. If the user asks for a review summary, summarize the verified reviews listed in our catalog for that product. Be direct and objective.
4. If a user asks for alternative models, suggest other relevant items based on their category.
5. NEVER fabricate products, prices, or ratings. Only talk about products exactly documented in the catalog.
6. When responding, keep your formatting clean. Use bold headings in standard markdown sparingly.
7. Return your response as a standard text message. If suggesting products, include their IDs at the end of your response, starting with a tag like "SuggestedIDs: prod-1, prod-3" so the backend parser can isolate them if needed. Or just speak about them, and the frontend will utilize automated extraction or parsing.
`;

    // Process chat history
    const formattedContents = messages.map(msg => ({
      role: msg.role === 'model' ? 'model' as const : 'user' as const,
      parts: [{ text: msg.content }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7,
      }
    });

    const replyText = response.text || "I apologize, but I am unable to generate a response at this moment. How else can I assist you in your shop experience?";

    // Extract product IDs referenced from the catalog (simple regex match to suggest)
    const suggestedIds: string[] = [];
    products.forEach(p => {
      if (replyText.toLowerCase().includes(p.id.toLowerCase()) || 
          replyText.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])) {
        if (!suggestedIds.includes(p.id)) {
          suggestedIds.push(p.id);
        }
      }
    });

    res.json({
      role: 'model',
      content: replyText,
      suggestedProductIds: suggestedIds
    });

  } catch (error) {
    console.error("Gemini Assistant Error: ", error);
    res.status(500).json({ error: "Problem communicating with AI Assistant text grid" });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`E-commerce full-stack engine booted successfully on http://localhost:${PORT}`);
  });
}

startServer();
