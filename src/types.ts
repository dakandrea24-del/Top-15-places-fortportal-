export type PlaceCategory =
  | 'All'
  | 'Hotels & Lodges'
  | 'Restaurants'
  | 'Salons & Beauty'
  | 'Boutiques & Gifts'
  | 'Attractions & Markets'
  | 'Bakeries & Cakes'
  | 'Events & Catering'
  | 'Car Hire & Safaris'
  | 'Supermarkets & Liquor'
  | 'Photographers & Studios';

export type ListingTier = 'standard' | 'gold' | 'sponsor';
export type ListingStatus = 'pending' | 'approved' | 'rejected';

export interface PlaceReview {
  author: string;
  rating: number;
  relativeTime: string;
  text: string;
}

export interface PlaceItem {
  id: string;
  slug: string;
  rank: number;
  name: string;
  category: Exclude<PlaceCategory, 'All'>;
  address: string;
  location: {
    lat: number;
    lng: number;
  };
  rating: number | null;
  reviewCount: number;
  phone: string | null;
  googleMapsUri: string;
  editorialSummary: string;
  christmasOffer: string;
  isGoldFeatured: boolean;
  featuredAtHero?: boolean;
  paidTier?: ListingTier;
  websiteUrl?: string;
  videoUrl?: string;
  socialHandle?: string;
  isOpenNow?: boolean;
  openingHours?: string[];
  amenities: string[];
  imageUrl: string;
  galleryUrls: string[];
  reviews: PlaceReview[];
  distanceKm: number;
}

export interface PaidListing {
  id: string;
  ownerUid: string;
  businessName: string;
  slug: string;
  category: Exclude<PlaceCategory, 'All'>;
  neighborhood: string;
  christmasOffer: string;
  whatsapp: string;
  phone?: string;
  tier: ListingTier;
  tierPriceUgx: number;
  paymentReference?: string;
  status: ListingStatus;
  rank: number;
  featuredAtHero?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  description?: string;
  openingHours?: string;
  amenities?: string[];
  imageUrl?: string;
  galleryUrls?: string[];
  websiteUrl?: string;
  videoUrl?: string;
  socialHandle?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VenueMetric {
  placeId: string;
  placeName: string;
  views: number;
  whatsappClicks: number;
  callClicks: number;
  lastUpdated: string;
}

export interface AnalyticsSummary {
  totals: {
    views: number;
    whatsappClicks: number;
    callClicks: number;
  };
  venues: VenueMetric[];
}

export interface FestiveEvent {
  id: string;
  dateLabel: string;
  title: string;
  venue: string;
  area: string;
  ticketInfo: string;
  highlight: string;
  whatsappPhone: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface MapGroundingLink {
  title: string;
  uri: string;
  reviewSnippets: string[];
}

export interface ConciergeMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mapLinks?: MapGroundingLink[];
}

export interface SeoOptimizationResult {
  seoTitle: string;
  metaDescription: string;
  persuasivePitch: string;
  targetKeywords: string[];
  whatsappHook: string;
}
