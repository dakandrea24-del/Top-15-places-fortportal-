import { FaqItem, FestiveEvent, ListingTier, PlaceCategory } from '../types';

export const FORT_PORTAL_CENTER = {
  lat: 0.6546,
  lng: 30.2745,
};

export const GENERATED_IMAGES = {
  hero: '/src/assets/images/hero_fort_portal_christmas_1795590556716.jpg',
  restaurant: '/src/assets/images/dining_festive_feast_1795590556749.jpg',
  lodge: '/src/assets/images/lodge_clouds_mountain_1795590556965.jpg',
  salon: '/src/assets/images/salon_holiday_glam_1795590557910.jpg',
  boutique: '/src/assets/images/boutique_christmas_fashion_1795590558163.jpg',
  bakery: '/src/assets/images/bakery_christmas_cakes_1795595350757.jpg',
  catering: '/src/assets/images/events_catering_tents_1795595350193.jpg',
  safari: '/src/assets/images/safari_car_hire_1795595350980.jpg',
  supermarket: '/src/assets/images/supermarket_wine_hampers_1795595351055.jpg',
  photography: '/src/assets/images/photography_festive_studio_1795595352881.jpg',
} as const;

export const MAX_LISTINGS_PER_CATEGORY = 15;

export const CATEGORY_CONFIG: Array<{
  id: PlaceCategory;
  label: string;
  shortLabel: string;
  offerHeadline: string;
  searchQuery: string;
  image: string;
  isRecommendedService?: boolean;
}> = [
  {
    id: 'All',
    label: 'All Categories',
    shortLabel: 'All',
    offerHeadline: 'Curated Festive Guide',
    searchQuery: '',
    image: GENERATED_IMAGES.hero,
  },
  {
    id: 'Hotels & Lodges',
    label: 'Hotels & Lodges',
    shortLabel: 'Lodges',
    offerHeadline: 'Stay & Dine Festive Packages',
    searchQuery: 'best hotels mountain lodges resorts Fort Portal Uganda',
    image: GENERATED_IMAGES.lodge,
  },
  {
    id: 'Restaurants',
    label: 'Restaurants & Dining',
    shortLabel: 'Restaurants',
    offerHeadline: 'Christmas Offer · 35k UGX Platters',
    searchQuery: 'best restaurants cafes dining Fort Portal Uganda',
    image: GENERATED_IMAGES.restaurant,
  },
  {
    id: 'Salons & Beauty',
    label: 'Salons & Holiday Glam',
    shortLabel: 'Salons',
    offerHeadline: 'Festive Braids & Spa from 35k UGX',
    searchQuery: 'beauty salons hair stylists spa Fort Portal Uganda',
    image: GENERATED_IMAGES.salon,
  },
  {
    id: 'Boutiques & Gifts',
    label: 'Boutiques & Gifts',
    shortLabel: 'Boutiques',
    offerHeadline: 'Christmas Outfits & Gift Hampers',
    searchQuery: 'clothing boutiques fashion shopping Fort Portal Uganda',
    image: GENERATED_IMAGES.boutique,
  },
  {
    id: 'Attractions & Markets',
    label: 'Attractions & Markets',
    shortLabel: 'Attractions',
    offerHeadline: 'Botanical Gardens, Caves & Lakes',
    searchQuery: 'botanical gardens attractions markets Fort Portal Uganda',
    image: GENERATED_IMAGES.hero,
  },
  {
    id: 'Bakeries & Cakes',
    label: 'Bakeries & Christmas Cakes',
    shortLabel: 'Bakeries',
    offerHeadline: 'Custom Cakes, Pastries & Hampers',
    searchQuery: 'bakeries christmas cakes pastries Fort Portal Uganda',
    image: GENERATED_IMAGES.bakery,
    isRecommendedService: true,
  },
  {
    id: 'Events & Catering',
    label: 'Events, Tents & Catering',
    shortLabel: 'Events & Catering',
    offerHeadline: 'Party Catering, Decor, DJs & Tents',
    searchQuery: 'catering events tents decor Fort Portal Uganda',
    image: GENERATED_IMAGES.catering,
    isRecommendedService: true,
  },
  {
    id: 'Car Hire & Safaris',
    label: 'Car Hire, Shuttles & Safaris',
    shortLabel: 'Car Hire',
    offerHeadline: '4x4 Rentals, Airport & Park Transfers',
    searchQuery: 'car hire safari tours airport transfer Fort Portal Uganda',
    image: GENERATED_IMAGES.safari,
    isRecommendedService: true,
  },
  {
    id: 'Supermarkets & Liquor',
    label: 'Supermarkets, Wines & Liquor',
    shortLabel: 'Supermarkets',
    offerHeadline: 'Holiday Drinks, Hampers & Groceries',
    searchQuery: 'supermarkets wines spirits groceries Fort Portal Uganda',
    image: GENERATED_IMAGES.supermarket,
    isRecommendedService: true,
  },
  {
    id: 'Photographers & Studios',
    label: 'Photographers & Photo Studios',
    shortLabel: 'Photography',
    offerHeadline: 'Family Christmas Shoots & Event Video',
    searchQuery: 'photography studio event videography Fort Portal Uganda',
    image: GENERATED_IMAGES.photography,
    isRecommendedService: true,
  },
];

export const BUSINESS_CATEGORIES = CATEGORY_CONFIG.filter(
  (item): item is (typeof CATEGORY_CONFIG)[number] & { id: Exclude<PlaceCategory, 'All'> } =>
    item.id !== 'All'
);

export const FESTIVE_EVENTS_2026: FestiveEvent[] = [
  {
    id: 'evt-gala',
    dateLabel: 'DEC 24',
    title: 'Christmas Eve Candlelight Gala Dinner',
    venue: 'Fort Portal Highland Gardens',
    area: 'Boma Hill, Fort Portal City',
    ticketInfo: 'From 100k UGX · Live Acoustic Band',
    highlight: 'Five-course festive roast, mulled spiced drinks & Rwenzori sunset terrace.',
    whatsappPhone: '+256701220087',
  },
  {
    id: 'evt-cathedral',
    dateLabel: 'DEC 25',
    title: 'Christmas Midnight Mass & Carols Service',
    venue: 'St. John’s Cathedral, Kabarole',
    area: 'Central Fort Portal City',
    ticketInfo: 'Free Community Entry · Doors 10:30 PM',
    highlight: 'Traditional Tooro choral carols followed by festive fellowship.',
    whatsappPhone: '+256701220087',
  },
  {
    id: 'evt-boma',
    dateLabel: 'DEC 31',
    title: 'New Year Eve Fireworks & Boma Celebration',
    venue: 'Boma Grounds',
    area: 'Boma, Fort Portal City',
    ticketInfo: 'Tickets from 50k UGX · Live DJ & Countdown',
    highlight: 'City-wide midnight fireworks, local food stalls, and family celebration.',
    whatsappPhone: '+256701220087',
  },
];

export const GUIDE_FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Are the 35k UGX Christmas offers valid all December?',
    answer:
      'Yes. Featured 35k UGX festive meal platters and holiday salon styling packages run through 25th December 2026, subject to daily seating and appointment availability. Tap WhatsApp on any listing to confirm before visiting.',
  },
  {
    id: 'faq-2',
    question: 'How are the Fort Portal Top 15 places selected?',
    answer:
      'Places are sourced directly from verified Google Maps ratings, local customer reviews, safety, festive menu value, and seasonal readiness verified by DAK Digital Business Solutions.',
  },
  {
    id: 'faq-3',
    question: 'Can I book directly via WhatsApp and pay with Mobile Money?',
    answer:
      'Yes. Every featured listing supports direct WhatsApp reservations or phone calls, and partner venues accept MTN MoMo, Airtel Money, and cash at check-in.',
  },
  {
    id: 'faq-4',
    question: 'How can my Fort Portal business join the Top 15 guide?',
    answer:
      'Click "Get Listed" in the top bar or WhatsApp DAK Digital directly on 0701 220087 to submit your venue details, photos, Christmas offer, and WhatsApp booking number.',
  },
];

export function computeDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function getCategoryFallbackOffer(category: Exclude<PlaceCategory, 'All'>): string {
  switch (category) {
    case 'Restaurants':
      return 'Christmas Offer · 35k UGX Festive Platter';
    case 'Hotels & Lodges':
      return 'Christmas Offer · Stay & Dine Package';
    case 'Salons & Beauty':
      return 'Christmas Offer · Holiday Braids from 35k';
    case 'Boutiques & Gifts':
      return 'Christmas Offer · Holiday Collection & Gift Wrap';
    case 'Attractions & Markets':
      return 'Open for December 2026 Holiday Visits';
    case 'Bakeries & Cakes':
      return 'Custom Christmas Cakes & Pastries Available';
    case 'Events & Catering':
      return 'December Catering, Tents & Event Packages';
    case 'Car Hire & Safaris':
      return 'Holiday 4x4 Rentals & Guided Transfers';
    case 'Supermarkets & Liquor':
      return 'Festive Groceries, Wines & Gift Packs';
    case 'Photographers & Studios':
      return 'Christmas Family Portraits & Event Coverage';
  }
}

export function slugify(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.length >= 2 ? cleaned.slice(0, 120) : 'fort-portal-place';
}

export function getCategoryImage(category: Exclude<PlaceCategory, 'All'>): string {
  switch (category) {
    case 'Restaurants':
      return GENERATED_IMAGES.restaurant;
    case 'Hotels & Lodges':
      return GENERATED_IMAGES.lodge;
    case 'Salons & Beauty':
      return GENERATED_IMAGES.salon;
    case 'Boutiques & Gifts':
      return GENERATED_IMAGES.boutique;
    case 'Attractions & Markets':
      return GENERATED_IMAGES.hero;
    case 'Bakeries & Cakes':
      return GENERATED_IMAGES.bakery;
    case 'Events & Catering':
      return GENERATED_IMAGES.catering;
    case 'Car Hire & Safaris':
      return GENERATED_IMAGES.safari;
    case 'Supermarkets & Liquor':
      return GENERATED_IMAGES.supermarket;
    case 'Photographers & Studios':
      return GENERATED_IMAGES.photography;
  }
}

export const LISTING_TIERS: Array<{
  id: ListingTier;
  name: string;
  priceUgx: number;
  priceLabel: string;
  badgeText: string;
  description: string;
  perks: string[];
}> = [
  {
    id: 'standard',
    name: 'Standard Verified',
    priceUgx: 100000,
    priceLabel: '100,000 UGX',
    badgeText: 'Season Pass',
    description: 'Appears in the live Fort Portal 2026 directory with direct WhatsApp & Call buttons.',
    perks: ['Direct WhatsApp & Call conversion', 'Google Schema SEO snippet', 'Crawlable /place URL'],
  },
  {
    id: 'gold',
    name: 'Gold Featured Top 15',
    priceUgx: 250000,
    priceLabel: '250,000 UGX',
    badgeText: 'Most Popular',
    description: 'Priority Top-15 ranking with Featured Gold tag and highlighted Christmas offer.',
    perks: ['Priority Top 15 placement', 'Featured Gold distinction', 'AI SEO title & description'],
  },
  {
    id: 'sponsor',
    name: 'Category Sponsor',
    priceUgx: 500000,
    priceLabel: '500,000 UGX',
    badgeText: 'Top Slot #1',
    description: 'Guaranteed #1 pinned position in your category plus sitemap & concierge priority.',
    perks: ['#1 Pinned category slot', 'AI Concierge recommendation', 'Top analytics priority'],
  },
];

export const MOMO_PAYMENT_INFO = {
  number: '0701 220087',
  internationalNumber: '+256 701 220087',
  whatsappDigits: '256701220087',
  accountName: 'DAK Digital Business Solutions',
  networks: 'MTN MoMo & Airtel Money Uganda',
};

export function buildDakWhatsAppUrl(topic?: string): string {
  const text = topic
    ? `Hello DAK Digital Business Solutions (0701 220087), ${topic}`
    : 'Hello DAK Digital Business Solutions (0701 220087), I would like more information about the Fort Portal Top 15 Christmas Places 2026 guide.';
  return `https://wa.me/${MOMO_PAYMENT_INFO.whatsappDigits}?text=${encodeURIComponent(text)}`;
}

export const CURATED_VENUE_IMAGES: Array<{ label: string; url: string }> = [
  { label: 'Mountain Lodge', url: GENERATED_IMAGES.lodge },
  { label: 'Festive Dining', url: GENERATED_IMAGES.restaurant },
  { label: 'Holiday Salon', url: GENERATED_IMAGES.salon },
  { label: 'Christmas Boutique', url: GENERATED_IMAGES.boutique },
  { label: 'Fort Portal Hero', url: GENERATED_IMAGES.hero },
  { label: 'Bakery & Cakes', url: GENERATED_IMAGES.bakery },
  { label: 'Events & Catering', url: GENERATED_IMAGES.catering },
  { label: '4x4 Safari Hire', url: GENERATED_IMAGES.safari },
  { label: 'Wines & Hampers', url: GENERATED_IMAGES.supermarket },
  { label: 'Photo Studio', url: GENERATED_IMAGES.photography },
];

export function isValidHttpOrLocalImage(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  return (
    trimmed.startsWith('fsphoto://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  );
}

export const CATEGORY_TO_ROUTE: Record<PlaceCategory, string> = {
  All: '/',
  'Hotels & Lodges': '/lodges',
  Restaurants: '/restaurants',
  'Salons & Beauty': '/salons',
  'Boutiques & Gifts': '/boutiques',
  'Attractions & Markets': '/attractions',
  'Bakeries & Cakes': '/bakeries',
  'Events & Catering': '/catering',
  'Car Hire & Safaris': '/transport',
  'Supermarkets & Liquor': '/supermarkets',
  'Photographers & Studios': '/photography',
};

export const ROUTE_TO_CATEGORY: Record<string, PlaceCategory> = {
  '/': 'All',
  '/lodges': 'Hotels & Lodges',
  '/restaurants': 'Restaurants',
  '/salons': 'Salons & Beauty',
  '/boutiques': 'Boutiques & Gifts',
  '/attractions': 'Attractions & Markets',
  '/bakeries': 'Bakeries & Cakes',
  '/catering': 'Events & Catering',
  '/transport': 'Car Hire & Safaris',
  '/supermarkets': 'Supermarkets & Liquor',
  '/photography': 'Photographers & Studios',
};

export const ROUTE_SEO_META: Record<
  string,
  { title: string; description: string }
> = {
  '/': {
    title: 'Fort Portal City Top 15 Christmas Places 2026 | DAK Digital Guide',
    description:
      'Discover verified Fort Portal lodges, 35k UGX Christmas restaurants, salons, boutiques, bakeries, catering, car hire & December 2026 events.',
  },
  '/lodges': {
    title: 'Best Christmas Lodges & Hotels in Fort Portal 2026 | DAK Digital',
    description:
      'Compare verified mountain lodges, resorts, and festive stay-and-dine Christmas 2026 packages in Fort Portal City with instant WhatsApp booking.',
  },
  '/restaurants': {
    title: 'Top Christmas Restaurants & 35k UGX Platters in Fort Portal 2026',
    description:
      'Find Fort Portal’s best Christmas dining spots, roast pork platters from 35k UGX, family feasts, and live WhatsApp table reservations.',
  },
  '/salons': {
    title: 'Best Holiday Salons & Spa in Fort Portal City 2026 | DAK Digital',
    description:
      'Book Christmas braids from 35k UGX, festive hair styling, makeup, and spa appointments at top-rated Fort Portal beauty salons.',
  },
  '/boutiques': {
    title: 'Top Christmas Boutiques, Outfits & Gift Hampers in Fort Portal 2026',
    description:
      'Shop Christmas outfits, festive hampers, and gifts across Fort Portal City boutiques with direct WhatsApp inquiries.',
  },
  '/attractions': {
    title: 'Fort Portal Christmas Attractions, Gardens & Markets 2026',
    description:
      'Explore Tooro Botanical Gardens, Amabeere Caves, crater lakes, and festive markets around Fort Portal City this December 2026.',
  },
  '/bakeries': {
    title: 'Christmas Cakes & Bakeries in Fort Portal City 2026 | DAK Digital',
    description:
      'Order custom Christmas cakes, pastries, corporate dessert hampers, and festive bakes from verified Fort Portal bakeries.',
  },
  '/catering': {
    title: 'Festive Events, Tents & Outside Catering in Fort Portal 2026',
    description:
      'Book trusted Fort Portal Christmas outside catering, party tents, decorators, MCs, and sound systems via WhatsApp.',
  },
  '/transport': {
    title: 'Fort Portal Car Hire, Airport Shuttles & Crater Lake Safaris 2026',
    description:
      'Reserve reliable 4x4 car rentals, Kibale transfers, and festive group transport in Fort Portal City.',
  },
  '/supermarkets': {
    title: 'Supermarkets, Wines & Festive Drinks in Fort Portal City 2026',
    description:
      'Stock up on Christmas groceries, wines, spirits, and festive hampers from trusted Fort Portal supermarkets & liquor stores.',
  },
  '/photography': {
    title: 'Christmas Family Photographers & Studios in Fort Portal 2026',
    description:
      'Book festive family portraits, Christmas event photography, and drone video coverage in Fort Portal City.',
  },
  '/events': {
    title: 'December 2026 Christmas Events & Fireworks in Fort Portal City',
    description:
      'RSVP for Christmas Eve Gala Dinners, Midnight Mass at St. John’s Cathedral, and New Year Eve Fireworks at Boma Grounds Fort Portal.',
  },
};

export function getCategoryAmenities(category: Exclude<PlaceCategory, 'All'>): string[] {
  switch (category) {
    case 'Hotels & Lodges':
      return [
        '24/7 Check-In',
        'Free Wi-Fi',
        'Mountain Views',
        'Garden Restaurant',
        'Fireplace Lounge',
        'MoMo & Card',
      ];
    case 'Restaurants':
      return [
        '35k Festive Menu',
        'Outdoor Seating',
        'Family Platters',
        'Takeaway & Delivery',
        'Live Grill',
        'Free Parking',
      ];
    case 'Salons & Beauty':
      return [
        'Braids & Styling',
        'Holiday Glam Makeup',
        'Manicure & Pedicure',
        'Late Dec Hours',
        'Walk-In & Booking',
        'MoMo Accepted',
      ];
    case 'Boutiques & Gifts':
      return [
        'Festive Outfits',
        'Gift Hampers',
        'Custom Fitting',
        'Kids & Adults',
        'Same-Day Pickup',
        'MoMo & Card',
      ];
    case 'Attractions & Markets':
      return [
        'Guided Tours',
        'Family Friendly',
        'Scenic Photo Spots',
        'Holiday Hours',
        'Easy Road Access',
        'Group Rates',
      ];
    case 'Bakeries & Cakes':
      return [
        'Custom X-Mas Cakes',
        'Warm Pastries Daily',
        'Corporate Hampers',
        'City Delivery',
        'Custom Messages',
        'MoMo Pre-Order',
      ];
    case 'Events & Catering':
      return [
        'Outside Catering',
        'Tents & Chairs',
        'Decor & Lighting',
        'Live DJ & Sound',
        'Festive Buffets',
        'WhatsApp Quotes',
      ];
    case 'Car Hire & Safaris':
      return [
        '4x4 Safari Land Cruisers',
        'Driver & Fuel Options',
        'Airport Pickups',
        'Kibale & Crater Tours',
        'Self-Drive Available',
        '24/7 Dispatch',
      ];
    case 'Supermarkets & Liquor':
      return [
        'Holiday Groceries',
        'Chilled Wines & Spirits',
        'Bulk Event Orders',
        'Wrapped Gift Baskets',
        'Late Closing Hours',
        'MoMo & Card',
      ];
    case 'Photographers & Studios':
      return [
        'Family Portraits',
        'Event & Gala Video',
        '4K Drone Coverage',
        'Festive Studio Set',
        '48hr Express Delivery',
        'Prints & Frames',
      ];
  }
}

export interface CategoryButtonConfig {
  whatsappLabel: string;
  secondaryLabel: string;
  secondaryKind: 'website' | 'menu' | 'services' | 'shop' | 'directions' | 'fleet' | 'portfolio';
}

export function getCategoryButtonConfig(
  category: Exclude<PlaceCategory, 'All'>
): CategoryButtonConfig {
  switch (category) {
    case 'Hotels & Lodges':
      return { whatsappLabel: 'WhatsApp Book Now', secondaryLabel: 'Visit Website', secondaryKind: 'website' };
    case 'Restaurants':
      return { whatsappLabel: 'WhatsApp Order', secondaryLabel: 'Menu', secondaryKind: 'menu' };
    case 'Salons & Beauty':
      return { whatsappLabel: 'WhatsApp Book Seat', secondaryLabel: 'Services', secondaryKind: 'services' };
    case 'Boutiques & Gifts':
      return { whatsappLabel: 'WhatsApp Stock', secondaryLabel: 'Visit Shop', secondaryKind: 'shop' };
    case 'Attractions & Markets':
      return { whatsappLabel: 'WhatsApp RSVP', secondaryLabel: 'Directions', secondaryKind: 'directions' };
    case 'Bakeries & Cakes':
      return { whatsappLabel: 'WhatsApp Order', secondaryLabel: 'Cake Menu', secondaryKind: 'menu' };
    case 'Events & Catering':
      return { whatsappLabel: 'WhatsApp RSVP', secondaryLabel: 'Packages', secondaryKind: 'services' };
    case 'Car Hire & Safaris':
      return { whatsappLabel: 'WhatsApp Ride', secondaryLabel: 'Fleet & Rates', secondaryKind: 'fleet' };
    case 'Supermarkets & Liquor':
      return { whatsappLabel: 'WhatsApp Order', secondaryLabel: 'Shop Items', secondaryKind: 'shop' };
    case 'Photographers & Studios':
      return { whatsappLabel: 'WhatsApp Shoot', secondaryLabel: 'Portfolio', secondaryKind: 'portfolio' };
  }
}

export interface CategoryMediaAndSocials {
  videoTitle: string;
  videoCaption: string;
  durationLabel: string;
  recommendedFeatures: string[];
  socialHandles: Array<{
    platform: 'Instagram' | 'Facebook' | 'TikTok' | 'YouTube';
    handle: string;
    pageName: string;
    url: string;
  }>;
  contactLine: string;
}

export function getCategoryMediaAndSocials(
  category: Exclude<PlaceCategory, 'All'>
): CategoryMediaAndSocials {
  const shortTag = slugify(category.split('&')[0] || category).replace(/-/g, '');
  const baseHandles = (
    ig: string,
    fbPage: string,
    tt: string,
    ytChannel: string
  ): CategoryMediaAndSocials['socialHandles'] => [
    {
      platform: 'Instagram',
      handle: ig,
      pageName: `${category} Showcase`,
      url: `https://www.instagram.com/explore/tags/${shortTag}fortportal/`,
    },
    {
      platform: 'Facebook',
      handle: fbPage,
      pageName: `${fbPage} Page`,
      url: `https://www.facebook.com/search/top?q=${encodeURIComponent(`${category} Fort Portal`)}`,
    },
    {
      platform: 'TikTok',
      handle: tt,
      pageName: 'Festive Reels & Tours',
      url: `https://www.tiktok.com/search?q=${encodeURIComponent(`${category} Fort Portal Christmas`)}`,
    },
    {
      platform: 'YouTube',
      handle: ytChannel,
      pageName: 'DAK Digital City Guide',
      url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`Fort Portal ${category} Uganda`)}`,
    },
  ];

  switch (category) {
    case 'Hotels & Lodges':
      return {
        videoTitle: 'Fort Portal Lodges & Crater Resorts 2026 Tour',
        videoCaption:
          'Walk through cozy fireplaces, Rwenzori mountain sunrise balconies, and festive Christmas Eve dinner setups across Fort Portal’s top lodges.',
        durationLabel: '01:45 Reel',
        recommendedFeatures: [
          '24/7 Check-In & Airport/Town Transfers',
          'Christmas Eve Gala Dinner & Bonfire Nights',
          'Family Suites, Kids Play Lawn & Free Breakfast',
          'Backup Power, Hot Showers & High-Speed Wi-Fi',
        ],
        socialHandles: baseHandles(
          '@fortportallodges',
          'Fort Portal Lodges & Stays 2026',
          '@fortportalstays',
          '@dakdigitalug'
        ),
        contactLine: 'Reservations Desk · WhatsApp/Call 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Restaurants':
      return {
        videoTitle: '35k UGX Festive Feasts & Roast Platters Reel',
        videoCaption:
          'See sizzling Nyama Choma, crispy roast pork platters, wood-fired pizzas, and lush garden dining terraces ready for December groups.',
        durationLabel: '01:30 Reel',
        recommendedFeatures: [
          '35k UGX Christmas Specials & Family Sharing Platters',
          'Fast Takeaway & Citywide Rider Delivery',
          'Outdoor Garden Seating & Live Evening Acoustics',
          'MTN MoMo, Airtel Money & Cash Accepted',
        ],
        socialHandles: baseHandles(
          '@fortportaleats',
          'Fort Portal Dining & Grills Guide',
          '@eatfortportal',
          '@dakdigitalug'
        ),
        contactLine: 'Table Bookings & Delivery Desk · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Salons & Beauty':
      return {
        videoTitle: 'Holiday Glam, Braids & Spa Looks 2026',
        videoCaption:
          'Preview trending knotless braids, Christmas Eve bridal glam makeup, gel manicure sets, and VIP barbershop fades in Fort Portal.',
        durationLabel: '01:20 Reel',
        recommendedFeatures: [
          'Festive Knotless Braids & Cornrows from 35k UGX',
          'Express Christmas Eve Makeup & Gel Nail Packages',
          'Extended Late-Night December Appointments',
          'Direct WhatsApp Chair Reservations (Zero Wait)',
        ],
        socialHandles: baseHandles(
          '@tooroglam2026',
          'Fort Portal Salons & Holiday Glam',
          '@fortportalbeauty',
          '@dakdigitalug'
        ),
        contactLine: 'Appointment Desk · WhatsApp 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Boutiques & Gifts':
      return {
        videoTitle: 'Christmas Outfits, Linen & Gift Hampers Showcase',
        videoCaption:
          'Browse festive party dresses, crisp men’s linen shirts, children’s holiday outfits, and wrapped Tooro gift hampers ready for pickup.',
        durationLabel: '01:15 Reel',
        recommendedFeatures: [
          'Live WhatsApp Stock & Size Checks Before Visiting',
          'Complimentary Festive Gift Wrapping & Ribbons',
          'Express Tailoring & Same-Day Fitting Alterations',
          'Corporate & Family Holiday Hamper Bundles',
        ],
        socialHandles: baseHandles(
          '@fortportalstyle',
          'Fort Portal Fashion & Gift Boutiques',
          '@shopfortportal',
          '@dakdigitalug'
        ),
        contactLine: 'Stock & Delivery Inquiries · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Attractions & Markets':
      return {
        videoTitle: 'Crater Lakes, Botanical Gardens & Boma Highlights',
        videoCaption:
          'Explore lush Tooro Botanical trails, Amabeere Caves hikes, Lake Saaka viewpoints, and lively Kabundaire festive market stalls.',
        durationLabel: '02:00 Reel',
        recommendedFeatures: [
          'Certified Local Guides & Safe Family Picnic Zones',
          'Golden-Hour Crater Lake & Mountain Photo Points',
          'Clear Road Access & Secure Gate Parking',
          'Group School, Church & Family Outing Discounts',
        ],
        socialHandles: baseHandles(
          '@visitfortportal',
          'Explore Tooro & Fort Portal Attractions',
          '@fortportaltourism',
          '@dakdigitalug'
        ),
        contactLine: 'Tour & Group Pass Info · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Bakeries & Cakes':
      return {
        videoTitle: 'Custom Christmas Cakes & Fresh Pastry Creations',
        videoCaption:
          'Watch tiered fruitcakes, red velvet festive bakes, butter croissants, and corporate pastry boxes leave Fort Portal ovens warm.',
        durationLabel: '01:10 Reel',
        recommendedFeatures: [
          'Custom-Inscribed Christmas & Family Celebration Cakes',
          '24–48hr Pre-Order Guarantee via WhatsApp',
          'Corporate Gift Tins, Cookies & Bread Baskets',
          'Careful Town & Lodge Cake Delivery',
        ],
        socialHandles: baseHandles(
          '@fortportalbakes',
          'Fort Portal Christmas Cakes & Bakeries',
          '@sweetfortportal',
          '@dakdigitalug'
        ),
        contactLine: 'Cake Pre-Orders · WhatsApp 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Events & Catering':
      return {
        videoTitle: 'December Tents, Buffet Catering & Stage Lighting',
        videoCaption:
          'See elegant white dome tents, chafing-dish Christmas buffets, floral arches, and crisp DJ sound setups across Kabarole.',
        durationLabel: '01:40 Reel',
        recommendedFeatures: [
          'Full Buffet Catering (30 to 500+ Guests)',
          'Waterproof Festive Tents, Banquet Chairs & Linen',
          'Sound Systems, Cordless Mics, MCs & Live DJs',
          'Turnkey Home Party & Corporate Gala Setup',
        ],
        socialHandles: baseHandles(
          '@fortportalevents',
          'Tooro Events, Tents & Outside Catering',
          '@tooroparties',
          '@dakdigitalug'
        ),
        contactLine: 'Event Quotes & Booking · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Car Hire & Safaris':
      return {
        videoTitle: '4x4 Safari Fleet, Chimp Transfers & City Shuttles',
        videoCaption:
          'Inspect well-maintained Land Cruisers, comfortable family Noah vans, and experienced English-speaking Fort Portal drivers.',
        durationLabel: '01:35 Reel',
        recommendedFeatures: [
          '4x4 Safari Cruisers, Rav4s & 7-Seater Family Vans',
          'Entebbe Airport, Kampala & Kibale Park Transfers',
          'Self-Drive or Chauffeur-Driven Flexible Daily Rates',
          '24/7 Roadside Support & Clean A/C Fleet',
        ],
        socialHandles: baseHandles(
          '@fortportalsafaris',
          'Fort Portal 4x4 Car Hire & Safari Tours',
          '@rwenzorirides',
          '@dakdigitalug'
        ),
        contactLine: '24/7 Vehicle Dispatch · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Supermarkets & Liquor':
      return {
        videoTitle: 'Festive Wines, Hampers & Christmas Grocery Aisles',
        videoCaption:
          'Tour stocked aisles of chilled sparkling wines, whiskies, baking ingredients, fresh meats, and ready-to-gift holiday hampers.',
        durationLabel: '01:15 Reel',
        recommendedFeatures: [
          'Bulk Party Crate & Bottle Discounts for December',
          'Custom Corporate & Family Wine-and-Treat Hampers',
          'Chilled Beverages Ready for Same-Day Pickup',
          'Mobile Money, Visa/Mastercard & Cash Till',
        ],
        socialHandles: baseHandles(
          '@fortportalcellars',
          'Fort Portal Supermarkets & Wine Cellars',
          '@fortportalmarts',
          '@dakdigitalug'
        ),
        contactLine: 'Bulk Hamper & Drink Orders · 0701 220087 · dakandrea24@gmail.com',
      };
    case 'Photographers & Studios':
      return {
        videoTitle: 'Christmas Family Studio Portraits & 4K Drone Reels',
        videoCaption:
          'View warm holiday studio backdrops, outdoor Rwenzori golden-hour family shoots, and crisp 4K event highlight films.',
        durationLabel: '01:25 Reel',
        recommendedFeatures: [
          'Themed Christmas Studio Backdrop & Props Included',
          'Same-Day Digital Previews + Framed Canvas Prints',
          '4K Event Videography & Aerial Drone Coverage',
          'Home, Lodge & Garden On-Location Shoots',
        ],
        socialHandles: baseHandles(
          '@fortportalframes',
          'Fort Portal Photo Studios & Film 2026',
          '@tooroshots',
          '@dakdigitalug'
        ),
        contactLine: 'Studio Session Booking · 0701 220087 · dakandrea24@gmail.com',
      };
  }
}
