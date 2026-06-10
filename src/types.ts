export interface Review {
  id: string;
  author: string;
  email: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  helpfulCount: number;
  verifiedPurchase: boolean;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string;
  longDescription: string;
  rating: number;
  reviewCount: number;
  stock: number;
  image: string;
  specs: { [key: string]: string };
  reviews: Review[];
}

export interface CartItem {
  id: string;
  product: Product;
  quantity: number;
}

export interface Order {
  id: string;
  createdAt: string;
  shippingAddress: {
    fullName: string;
    email: string;
    addressLine: string;
    city: string;
    postalCode: string;
    country: string;
  };
  paymentMethod: {
    cardBrand: string;
    lastFour: string;
  };
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
}

export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  suggestedProductIds?: string[];
}
