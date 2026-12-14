export type DashboardSection =
  | 'Home'
  | 'Pages'
  | 'Events'
  | 'Entertainment'
  | 'Replay'
  | 'Coding'
  | 'News'
  | 'Livestream'
  | 'News RTMP'
  | 'Livestream News RTMP'
  | 'Music'
  | 'Movies'
  | 'Idents'
  | 'Public Affairs'
  | 'Mukbang'
  | 'Gaming'
  | 'Tech'
  | 'Vlog'
  | 'Smash'
  | 'Archives'
  | 'Mothers'
  | 'Fathers'
  | 'Solo Parent'
  | 'Specials'
  | 'Sports'
  | 'Radio 1st'
  | 'Radio 2nd'
  | 'Grandmothers'
  | 'Grandfathers'
  | 'Granddaughters'
  | 'Grandsons'
  | 'Daughters'
  | 'Sons'
  | 'Sisters'
  | 'Brothers'
  | 'Boyfriend'
  | 'Girlfriend'
  | 'Wife'
  | 'Husband'
  | 'Auntie'
  | 'Uncle'
  | 'Cousin'
  | 'Nephew'
  | 'Niece'
  | 'Quota'
  | 'Upgrade'
  | 'Settings'
  | 'Activity Log'
  | 'Help'
  | 'About'
  | 'Community Standards'
  | 'TV Schedule'
  | 'Weather'
  | 'Catch Now'
  | 'Gemini'
  | 'Generate AI Image'
  | 'Games'
  | 'Timer'
  | 'DMM Media App'
  | 'Tags'
  | 'Terms of Service'
  | 'Privacy Policy';
export type SubTab =
  | 'Videos'
  | 'Showbiz News'
  | 'Photos'
  | 'Polls'
  | 'Quiz'
  | 'Quizzes'
  | 'Shorts'
  | 'Products'
  | 'Shopping'
  | 'Google'
  | 'X (formerly Twitter)'
  | 'Instagram'
  | 'TikTok'
  | 'Patreon'
  | 'Twitch'
  | 'Bilibili'
  | 'Threads'
  | 'Dailymotion'
  | 'Vimeo';

export type AppLanguage =
  | 'Default Language'
  | 'English'
  | 'Tagalog'
  | 'Cebuano'
  | 'Ilocano'
  | 'Pangasinan';

export interface UserProfile {
  uid?: string;
  fullName?: string;
  username?: string;
  email?: string;
  photoURL?: string;
  role?: 'admin' | 'editor' | 'viewer';
  isAdmin?: boolean;
  quota?: number;
  language?: string;
  createdAt?: any;
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  paymentMethod?: {
    cardholderName: string;
    cardNumber: string;
    expiry: string;
    cvv: string;
  };
}

export interface PageItem {
  id?: string;
  coverPhoto: string;
  title: string;
  username?: string;
  pageUsername?: string;
  creatorUsername?: string;
  description: string;
  visibility: 'Published' | 'Unpublished';
  pageLocation?: string;
  tags?: string[];
  section?: DashboardSection;
  createdAt?: any;
  updatedAt?: any;
  isDeleted?: boolean;
  deletedAt?: any;
}

export interface EventItem {
  id?: string;
  coverPhoto: string;
  title: string;
  description: string;
  visibility: 'Public' | 'Private';
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  eventLocation?: string;
  tags?: string[];
  isReminded?: boolean;
  section?: DashboardSection;
  createdAt?: any;
  updatedAt?: any;
  isDeleted?: boolean;
  deletedAt?: any;
}

export type CollaboratorRole = 'Editor' | 'Viewer';
export type CollaborationStatus = 'Pending' | 'Accepted' | 'Declined';

export interface CollaboratorItem {
  id: string;
  email: string;
  role: CollaboratorRole;
  status: CollaborationStatus;
  invitedAt: string;
  respondedAt?: string;
  invitedByUid?: string;
  invitedByEmail?: string;
  invitedByName?: string;
}

export interface CollaborationInvite {
  id: string;
  itemId: string;
  colName: string;
  subTab: SubTab;
  section: DashboardSection;
  itemTitle: string;
  coverPhoto?: string;
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  collaboratorEmail: string;
  role: CollaboratorRole;
  status: CollaborationStatus;
  invitedAt: string;
  respondedAt?: string;
  itemSnapshot?: any;
}

export interface VideoItem {
  id?: string;
  videoUrl: string;
  coverPhoto?: string;
  title: string;
  document: string;
  tags?: string[];
  customLabels?: string[];
  section?: DashboardSection;
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export interface ShowbizNewsItem {
  id?: string;
  coverPhoto: string;
  title: string;
  document: string;
  tags?: string[];
  customLabels?: string[];
  section?: DashboardSection;
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export interface ShortItem {
  id?: string;
  videoUrl: string;
  title: string;
  description: string;
  document?: string;
  tags?: string[];
  customLabels?: string[];
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  section?: DashboardSection;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export interface ProductItem {
  id?: string;
  photo: string;
  title: string;
  description: string;
  document?: string;
  pricing: string;
  price?: number;
  originalPrice?: number;
  discount?: string;
  currency?: string;
  stockStatus?: 'In Stock' | 'Low Stock' | 'Out of Stock' | 'Pre-Order';
  tag?: string;
  tags?: string[];
  customLabels?: string[];
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  section?: DashboardSection;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
  specs?: any;
}

export interface CartItem {
  id?: string;
  productId: string;
  title: string;
  photo?: string;
  pricing: string | number;
  quantity: number;
}

export type OrderTrackingStatus = 'Pending' | 'Processing' | 'In Transit' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  id: string;
  items: {
    productId: string;
    title: string;
    photo?: string;
    pricing: number;
    quantity: number;
  }[];
  totalAmount: number;
  customerName?: string;
  shippingAddress?: string;
  paymentMethod?: string;
  status?: string;
  trackingStatus?: OrderTrackingStatus | string;
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
  cardLast4?: string;
  createdAt?: any;
}

export interface OtherPhotoItem {
  id?: string;
  photo: string;
  title: string;
  description: string;
}

export interface PhotoItem {
  id?: string;
  coverPhoto: string;
  title: string;
  document: string;
  tags?: string[];
  customLabels?: string[];
  otherPhoto: (OtherPhotoItem | string)[];
  section?: DashboardSection;
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export interface PollData {
  question: string;
  imageUrl?: string;
  selectedOptionIndex?: number;
  options: { id: string; text: string; votes?: number }[];
}

export interface PollQuestionItem {
  id: string;
  imageUrl?: string;
  question: string;
  selectedOptionIndex?: number;
  options: { id: string; text: string; votes?: number }[];
}

export interface PollItem {
  id?: string;
  coverPhoto: string;
  title: string;
  document: string;
  tags?: string[];
  customLabels?: string[];
  poll: PollData;
  pollQuestions?: PollQuestionItem[];
  section?: DashboardSection;
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export interface QuizQuestion {
  id: string;
  imageUrl?: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizData {
  title?: string;
  questions: QuizQuestion[];
}

export interface QuizItem {
  id?: string;
  coverPhoto: string;
  title: string;
  document: string;
  tags?: string[];
  customLabels?: string[];
  quiz: QuizData;
  section?: DashboardSection;
  visibility?: string;
  publicationStatus?: 'Published' | 'Draft';
  publishDate?: string;
  publishTime?: string;
  pageLocation?: string;
  eventLocation?: string;
  collaborators?: CollaboratorItem[];
  ownerUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  createdAt?: any;
}

export type EmbedPlatform = 'YouTube' | 'Facebook' | 'Instagram' | 'Threads' | 'Dailymotion' | 'Slideshow Photos' | 'Image' | 'Text';

export type QuotaTierName =
  | 'Free'
  | 'Bronze'
  | 'Silver'
  | 'Ruby'
  | 'Gold'
  | 'Diamond'
  | 'Platinum'
  | 'Sapphire'
  | 'Emerald'
  | 'Amethyst'
  | 'Pearl'
  | 'Obsidian'
  | 'Titanium';

export interface QuotaTierLimits {
  videos: number;
  news: number;
  photos: number;
  polls: number;
  quiz: number;
  shorts: number;
  products: number;
  shopping?: number;
  pages: number;
  events: number;
  tags: number;
  images?: number;
}

export type BillingCycle = 'weekly' | 'monthly' | 'yearly' | 'lifetime';

export interface QuotaTierConfig {
  name: QuotaTierName;
  tagline: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentBg: string;
  progressBarColor: string;
  totalStorageBytes: number;
  totalStorageLabel: string;
  totalItemsLimit: number;
  limits: QuotaTierLimits;
  priceWeekly?: string;
  priceMonthly: string;
  priceAnnual: string;
  priceYearly?: string;
  priceLifetime?: string;
  description: string;
  isPopular?: boolean;
}

export type CatchNowStoryStatus = 'draft' | 'published' | 'scheduled';

export interface CatchNowOptionTranslation {
  id: string;
  language: string;
  title?: string;
  description: string;
  updatedAt?: string;
}

export interface CatchNowStoryTranslation {
  id: string;
  language: string;
  title: string;
  storyAlternate?: string;
  updatedAt?: string;
}

export interface CatchNowOption {
  id?: string;
  optionNumber: number | string;
  title: string;
  description: string;
  gongManEnabled?: boolean;
  gongMenEnabled?: boolean;
  gongStrikeEnabled?: boolean;
  gongHitEnabled?: boolean;
  translations?: CatchNowOptionTranslation[];
}

export interface CatchNowItem {
  id?: string;
  userId?: string;
  authorName?: string;
  authorEmail?: string;
  title: string;
  story: string;
  storyAlternate?: string;
  storyAlternateEnabled?: boolean;
  storyTranslations?: CatchNowStoryTranslation[];
  date: string;
  scheduledDate?: string;
  time?: string;
  status?: CatchNowStoryStatus;
  category?: string;
  coverPhoto?: string;
  options?: CatchNowOption[];
  // Legacy single option support fallback
  optionNumber?: number | string;
  optionTitle?: string;
  optionDescription?: string;
  likes?: number;
  tags?: string[];
  createdAt?: any;
  updatedAt?: any;
  isDeleted?: boolean;
  deletedAt?: any;
}
