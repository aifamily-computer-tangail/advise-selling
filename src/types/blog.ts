export type PaymentMethod = 'bkash' | 'rocket';
export type PurchaseStatus = 'pending' | 'completed' | 'refunded';

export interface SiteSettings {
  featureImageUrl: string;
  featureKicker: string;
  featureTitle: string;
  featureSubtitle: string;
  featurePostId: string;
  bkashNumber: string;
  rocketNumber: string;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  orderIndex: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  excerpt: string;
  coverImage: string;
  freeContent: string;
  isPaywalled: boolean;
  priceBdt: number;
  isPopular: boolean;
  isPublished: boolean;
  authorName: string;
  readTimeMinutes: number;
  publishedAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PremiumContent {
  lockedContent: string;
  updatedAt?: unknown;
}

export interface PurchaseRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  postId: string;
  postTitle: string;
  method: PaymentMethod;
  senderPhone: string;
  trxId: string;
  amountBdt: number;
  status: PurchaseStatus;
  createdAt?: unknown;
}

export interface AdminUser {
  id: string;
  email: string;
  addedBy: string;
  createdAt?: unknown;
}
