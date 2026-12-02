import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ChevronRight,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Sparkles,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { CategoryBottomSpotlight } from './components/CategoryBottomSpotlight';
import { ConciergePanel } from './components/ConciergePanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GetListedModal } from './components/GetListedModal';
import { HeroSection } from './components/HeroSection';
import { HorizontalSlider } from './components/HorizontalSlider';
import { InteractiveMapSection } from './components/InteractiveMapSection';
import { Navbar } from './components/Navbar';
import { PlaceCard } from './components/PlaceCard';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { SavedItineraryDrawer } from './components/SavedItineraryDrawer';
import { VenueImage } from './components/VenueImage';
import { WhatsAppBookingModal } from './components/WhatsAppBookingModal';
import {
  buildDakWhatsAppUrl,
  BUSINESS_CATEGORIES,
  CATEGORY_TO_ROUTE,
  FESTIVE_EVENTS_2026,
  FORT_PORTAL_CENTER,
  GENERATED_IMAGES,
  getCategoryAmenities,
  getCategoryImage,
  GUIDE_FAQS,
  MAX_LISTINGS_PER_CATEGORY,
  MOMO_PAYMENT_INFO,
  ROUTE_SEO_META,
  ROUTE_TO_CATEGORY,
  slugify,
} from './data/editorialContent';
import { STARTER_SAMPLE_LISTINGS } from './data/starterListings';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  FestiveEvent,
  ListingTier,
  PaidListing,
  PlaceCategory,
  PlaceItem,
} from './types';

function tierWeight(tier?: ListingTier): number {
  switch (tier) {
    case 'sponsor':
      return 3;
    case 'gold':
      return 2;
    case 'standard':
      return 1;
    default:
      return 0;
  }
}

interface DirectoryWorkspaceProps {
  apiKeyReady: boolean;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  quotaExceeded: boolean;
}

const DirectoryWorkspace: React.FC<DirectoryWorkspaceProps> = ({
  apiKeyReady,
  darkMode,
  onToggleDarkMode,
  quotaExceeded,
}) => {
  const [paidListings, setPaidListings] = useState<PaidListing[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<PlaceCategory>(() => {
    const cleanPath =
      window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/+$/, '');
    return ROUTE_TO_CATEGORY[cleanPath] ?? 'All';
  });
  const [pendingPlaceSlug, setPendingPlaceSlug] = useState<string | null>(() => {
    const p = window.location.pathname;
    if (p.startsWith('/place/')) {
      return decodeURIComponent(p.slice('/place/'.length).split('/')[0] || '') || null;
    }
    return null;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [detailPlace, setDetailPlace] = useState<PlaceItem | null>(null);
  const [bookingPlace, setBookingPlace] = useState<PlaceItem | null>(null);
  const [conciergeOpen, setConciergeOpen] = useState(false);
  const [getListedOpen, setGetListedOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('fp_saved_places_2026');
      return stored ? (JSON.parse(stored) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('fp_saved_places_2026', JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors
    }
  }, [savedIds]);

  // Subscribe to approved admin-added listings from Firestore
  useEffect(() => {
    const q = query(collection(db, 'listings'), where('status', '==', 'approved'));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: PaidListing[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaidListing, 'id'>),
        }));
        setPaidListings(items);
        setListingsLoading(false);
      },
      (err) => {
        setListingsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'listings');
      }
    );
    return () => unsub();
  }, []);

  // Build directory from admin-added/approved Firestore listings (falling back to starter examples until Admin seeds/edits them), capped at 15 per category
  const places = useMemo<PlaceItem[]>(() => {
    let starterAlreadyImported = false;
    try {
      starterAlreadyImported = localStorage.getItem('fp_starter_imported_v1') === 'true';
    } catch {
      starterAlreadyImported = false;
    }
    const byCategory = new Map<Exclude<PlaceCategory, 'All'>, PaidListing[]>();
    const seenIds = new Set<string>();
    for (const item of paidListings) {
      const bucket = byCategory.get(item.category) ?? [];
      bucket.push(item);
      seenIds.add(item.id);
      byCategory.set(item.category, bucket);
    }

    if (!starterAlreadyImported) {
      for (const starter of STARTER_SAMPLE_LISTINGS) {
        if (seenIds.has(starter.id)) continue;
        const bucket = byCategory.get(starter.category) ?? [];
        if (bucket.length < MAX_LISTINGS_PER_CATEGORY) {
          bucket.push(starter);
          seenIds.add(starter.id);
          byCategory.set(starter.category, bucket);
        }
      }
    }

    const result: PlaceItem[] = [];
    for (const catConfig of BUSINESS_CATEGORIES) {
      const catItems = (byCategory.get(catConfig.id) ?? [])
        .slice()
        .sort((a, b) => {
          const tierDiff = tierWeight(b.tier) - tierWeight(a.tier);
          if (tierDiff !== 0) return tierDiff;
          return (a.rank || 99) - (b.rank || 99);
        })
        .slice(0, MAX_LISTINGS_PER_CATEGORY);

      catItems.forEach((l, idx) => {
        const catImg = getCategoryImage(l.category);
        const offsetLat = ((idx % 5) - 2) * 0.0022;
        const offsetLng = (Math.floor(idx / 5) - 1) * 0.0024;
        const lat = FORT_PORTAL_CENTER.lat + offsetLat;
        const lng = FORT_PORTAL_CENTER.lng + offsetLng;

        const coverImage = l.imageUrl || catImg;
        const uploadedOrCover = Array.from(
          new Set([coverImage, ...(l.galleryUrls ?? [])])
        ).slice(0, 6);
        const fallbackFillers = [
          catImg,
          GENERATED_IMAGES.hero,
          GENERATED_IMAGES.restaurant,
          GENERATED_IMAGES.lodge,
        ];
        const galleryPool = [...uploadedOrCover];
        for (const f of fallbackFillers) {
          if (galleryPool.length >= 4) break;
          if (!galleryPool.includes(f)) galleryPool.push(f);
        }

        result.push({
          id: l.id,
          slug: l.slug || slugify(l.businessName),
          rank: idx + 1,
          name: l.businessName,
          category: l.category,
          address: `${l.neighborhood}, Fort Portal City, Uganda`,
          location: { lat, lng },
          rating: 4.9,
          reviewCount: 28 + idx * 4,
          phone: l.phone || l.whatsapp,
          googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${l.businessName} ${l.neighborhood} Fort Portal Uganda`
          )}`,
          editorialSummary:
            l.description ||
            l.seoDescription ||
            `Verified ${l.tier === 'sponsor' ? 'Category Sponsor' : 'Featured'} ${l.category.toLowerCase()} partner in ${l.neighborhood}, Fort Portal City for Christmas 2026.`,
          christmasOffer: l.christmasOffer,
          isGoldFeatured: l.tier === 'gold' || l.tier === 'sponsor',
          featuredAtHero: Boolean(l.featuredAtHero),
          paidTier: l.tier,
          websiteUrl: l.websiteUrl,
          videoUrl: l.videoUrl,
          socialHandle: l.socialHandle,
          openingHours: l.openingHours ? [l.openingHours] : undefined,
          amenities:
            l.amenities && l.amenities.length > 0
              ? l.amenities
              : getCategoryAmenities(l.category),
          imageUrl: coverImage,
          galleryUrls: galleryPool,
          reviews: [
            {
              author: 'Grace A.',
              rating: 5,
              relativeTime: '3 days ago',
              text: `Warm festive atmosphere at ${l.businessName} in ${l.neighborhood}. Welcoming staff and great holiday value.`,
            },
            {
              author: 'DAK Digital Verified',
              rating: 5,
              relativeTime: 'December 2026',
              text: `${l.christmasOffer} — direct WhatsApp & Mobile Money booking confirmed.`,
            },
          ],
          distanceKm: Math.round((0.4 + idx * 0.35) * 10) / 10,
        });
      });
    }

    return result;
  }, [paidListings]);

  const groupedCategories = useMemo(() => {
    return BUSINESS_CATEGORIES.map((cat) => {
      const items = places.filter((p) => p.category === cat.id);
      return {
        ...cat,
        items,
        topThree: items.slice(0, 3),
      };
    });
  }, [places]);

  // Top businesses selected to appear at the Hero showcase (up to 6 pinned, padded to 3 from sponsor/gold if fewer pinned)
  const featuredHeroPlaces = useMemo(() => {
    const pinned = places.filter((p) => p.featuredAtHero);
    if (pinned.length >= 3) {
      return pinned.slice(0, 6);
    }
    const pinnedIds = new Set(pinned.map((p) => p.id));
    const fallbackPool = places
      .filter((p) => !pinnedIds.has(p.id))
      .sort((a, b) => tierWeight(b.paidTier) - tierWeight(a.paidTier));
    return [...pinned, ...fallbackPool].slice(0, 3);
  }, [places]);

  const trackConversion = useCallback(
    (place: PlaceItem, eventType: 'view' | 'whatsapp' | 'call') => {
      void fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          placeId: place.id,
          placeName: place.name,
          eventType,
        }),
      }).catch(() => {
        // Non-blocking analytics
      });
    },
    []
  );

  // Open a single category's "More" view (no homepage multi-select)
  const openCategoryMore = useCallback((category: Exclude<PlaceCategory, 'All'>) => {
    setSearchQuery('');
    setActiveCategory(category);
    const targetPath = CATEGORY_TO_ROUTE[category] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
    window.requestAnimationFrame(() => {
      document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const backToHomepage = useCallback(() => {
    setSearchQuery('');
    setActiveCategory('All');
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    window.requestAnimationFrame(() => {
      document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const openPlaceDetail = useCallback(
    (place: PlaceItem) => {
      setDetailPlace(place);
      trackConversion(place, 'view');
      const targetPath = `/place/${encodeURIComponent(place.slug)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    },
    [trackConversion]
  );

  const closePlaceDetail = useCallback(() => {
    setDetailPlace(null);
    const targetPath =
      activeCategory !== 'All' ? CATEGORY_TO_ROUTE[activeCategory] || '/' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState(null, '', targetPath);
    }
  }, [activeCategory]);

  // Open deep-linked /place/:slug once places arrive
  useEffect(() => {
    if (!pendingPlaceSlug || places.length === 0) return;
    const match = places.find(
      (p) =>
        p.slug === pendingPlaceSlug ||
        p.id === pendingPlaceSlug ||
        slugify(p.name) === pendingPlaceSlug
    );
    if (match) {
      setDetailPlace(match);
      trackConversion(match, 'view');
      setPendingPlaceSlug(null);
    }
  }, [pendingPlaceSlug, places, trackConversion]);

  // Browser back/forward routing sync
  useEffect(() => {
    const handlePopState = () => {
      const p = window.location.pathname;
      const cleanPath = p === '/' ? '/' : p.replace(/\/+$/, '');
      if (cleanPath.startsWith('/place/')) {
        const slug = decodeURIComponent(cleanPath.slice('/place/'.length).split('/')[0] || '');
        const found = places.find((item) => item.slug === slug || item.id === slug);
        setDetailPlace(found ?? null);
        return;
      }
      setDetailPlace(null);
      setActiveCategory(ROUTE_TO_CATEGORY[cleanPath] ?? 'All');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [places]);

  // Scroll to events if initial path is /events
  useEffect(() => {
    if (window.location.pathname.replace(/\/+$/, '') === '/events') {
      const el = document.getElementById('events');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Dynamic <title>, meta description, og:*, and canonical URL sync
  useEffect(() => {
    const cleanPath =
      window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/+$/, '');
    let nextTitle = ROUTE_SEO_META['/'].title;
    let nextDesc = ROUTE_SEO_META['/'].description;

    if (detailPlace) {
      nextTitle = `${detailPlace.name} | Fort Portal Christmas Places 2026`;
      nextDesc = `${detailPlace.christmasOffer} at ${detailPlace.name} in Fort Portal City. ${detailPlace.editorialSummary}`.slice(
        0,
        160
      );
    } else if (ROUTE_SEO_META[cleanPath]) {
      nextTitle = ROUTE_SEO_META[cleanPath].title;
      nextDesc = ROUTE_SEO_META[cleanPath].description;
    }

    document.title = nextTitle;
    const canonicalUrl = `${window.location.origin}${cleanPath}`;

    const descMeta = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (descMeta) descMeta.content = nextDesc;

    const ogTitle = document.querySelector('meta[property="og:title"]') as HTMLMetaElement | null;
    if (ogTitle) ogTitle.content = nextTitle;

    const ogDesc = document.querySelector(
      'meta[property="og:description"]'
    ) as HTMLMetaElement | null;
    if (ogDesc) ogDesc.content = nextDesc;

    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, [activeCategory, detailPlace]);

  // Dynamic ItemList JSON-LD for SEO rich search snippets
  useEffect(() => {
    if (places.length === 0) return;
    const scriptId = 'dynamic-places-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }

    const origin = window.location.origin;
    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'Fort Portal City Top 15 Christmas Places 2026',
      numberOfItems: places.length,
      itemListElement: places.map((p) => ({
        '@type': 'ListItem',
        position: p.rank,
        item: {
          '@type': 'LocalBusiness',
          name: p.name,
          image: p.galleryUrls.map((url) => (url.startsWith('http') ? url : `${origin}${url}`)),
          ...(p.phone ? { telephone: p.phone } : {}),
          geo: {
            '@type': 'GeoCoordinates',
            latitude: p.location.lat,
            longitude: p.location.lng,
          },
          address: {
            '@type': 'PostalAddress',
            streetAddress: p.address,
            addressLocality: 'Fort Portal City',
            addressCountry: 'UG',
          },
          ...(p.rating !== null
            ? {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: p.rating,
                  bestRating: 5,
                  reviewCount: Math.max(1, p.reviewCount),
                },
              }
            : {}),
        },
      })),
    };

    scriptEl.textContent = JSON.stringify(itemList);
  }, [places]);

  const toggleSavePlace = (placeId: string) => {
    setSavedIds((prev) =>
      prev.includes(placeId) ? prev.filter((id) => id !== placeId) : [...prev, placeId]
    );
  };

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return places.filter((p) => {
      const catMatch = activeCategory === 'All' || p.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.christmasOffer.toLowerCase().includes(q) ||
        p.editorialSummary.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, places, searchQuery]);

  const savedPlaces = useMemo(
    () => places.filter((p) => savedIds.includes(p.id)),
    [places, savedIds]
  );

  const openBookingForPlace = useCallback(
    (place: PlaceItem) => {
      trackConversion(place, 'whatsapp');
      setBookingPlace(place);
    },
    [trackConversion]
  );

  const handleBookEvent = (eventItem: FestiveEvent) => {
    const eventAsPlace: PlaceItem = {
      id: eventItem.id,
      slug: slugify(eventItem.title),
      rank: 1,
      name: `${eventItem.title} (${eventItem.venue})`,
      category: 'Attractions & Markets',
      address: eventItem.area,
      location: { lat: 0.6546, lng: 30.2745 },
      rating: null,
      reviewCount: 0,
      phone: eventItem.whatsappPhone,
      googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${eventItem.venue} Fort Portal Uganda`
      )}`,
      editorialSummary: eventItem.highlight,
      christmasOffer: eventItem.ticketInfo,
      isGoldFeatured: true,
      amenities: [],
      imageUrl: '',
      galleryUrls: [],
      reviews: [],
      distanceKm: 0.8,
    };
    openBookingForPlace(eventAsPlace);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar onOpenGetListed={() => setGetListedOpen(true)} />

      <main className="flex-1">
        <HeroSection
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenConcierge={() => setConciergeOpen(true)}
          onOpenSaved={() => setSavedDrawerOpen(true)}
          savedCount={savedPlaces.length}
          darkMode={darkMode}
          onToggleDarkMode={onToggleDarkMode}
          totalPlacesCount={places.length}
          featuredHeroPlaces={featuredHeroPlaces}
          onSelectPlace={openPlaceDetail}
          onBookWhatsApp={openBookingForPlace}
          onTrackCall={(p) => trackConversion(p, 'call')}
        />

        {/* Unified Categories & Directory Showcase (No homepage multi-select) */}
        <section
          id="categories"
          aria-labelledby="directory-heading"
          className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
        >
          <div
            id="directory"
            className="scroll-mt-20 flex flex-col gap-3 border-b border-emerald-950/10 dark:border-emerald-100/10 pb-5 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              {(activeCategory !== 'All' || searchQuery.trim()) && (
                <button
                  type="button"
                  onClick={backToHomepage}
                  className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to All Categories</span>
                </button>
              )}

              <h2
                id="directory-heading"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white text-balance"
              >
                {searchQuery.trim()
                  ? `Search Results for “${searchQuery.trim()}”`
                  : activeCategory === 'All'
                  ? 'Fort Portal Festive Categories'
                  : activeCategory}
              </h2>

              <p className="mt-1 text-xs sm:text-sm text-emerald-950/70 dark:text-emerald-100/70">
                {activeCategory === 'All' && !searchQuery.trim() ? (
                  <>
                    Slide sideways through all {BUSINESS_CATEGORIES.length} festive categories and
                    swipe each row to explore every verified business (up to{' '}
                    {MAX_LISTINGS_PER_CATEGORY} per category). Tap any business to view full
                    details or book on WhatsApp.
                  </>
                ) : (
                  <>
                    Showing{' '}
                    <span className="font-mono-nums font-semibold">{filteredPlaces.length}</span>{' '}
                    admin-verified{' '}
                    {filteredPlaces.length === 1 ? 'business' : 'businesses'}
                    {activeCategory !== 'All' && !searchQuery.trim()
                      ? ` (of ${MAX_LISTINGS_PER_CATEGORY} max)`
                      : ''}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setConciergeOpen(true)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>Ask AI Concierge</span>
              </button>

              <button
                type="button"
                onClick={() => setGetListedOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C8922B]/50 bg-[#C8922B]/10 px-3.5 py-2 text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B] hover:bg-[#C8922B]/20 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Claim Spot</span>
              </button>
            </div>
          </div>

          {listingsLoading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4 space-y-3"
                >
                  <div className="h-5 w-1/2 animate-pulse rounded bg-emerald-950/10 dark:bg-white/10" />
                  <div className="h-12 w-full animate-pulse rounded bg-emerald-950/10 dark:bg-white/10" />
                  <div className="h-12 w-full animate-pulse rounded bg-emerald-950/10 dark:bg-white/10" />
                  <div className="h-12 w-full animate-pulse rounded bg-emerald-950/10 dark:bg-white/10" />
                </div>
              ))}
            </div>
          ) : activeCategory === 'All' && !searchQuery.trim() ? (
            /* HOMEPAGE OVERVIEW:
               1) Sideways Horizontal Carousel of all 10 Category Boxes (Top 3 tappable rows + 1 "More" link)
               2) Sideways Horizontal Carousel of ALL Big Visual PlaceCards per Category (no info limited!) */
            <div className="mt-8 space-y-14">
              {/* Layer 1: Sideways 10-Category Directory Carousel */}
              <HorizontalSlider
                ariaLabel="All 10 festive business categories"
                scrollStepPx={410}
                headerLeft={
                  <div>
                    <h3 className="font-display text-lg sm:text-xl font-semibold text-[#112219] dark:text-white">
                      Browse All {BUSINESS_CATEGORIES.length} Categories Sideways
                    </h3>
                    <p className="text-xs text-emerald-950/65 dark:text-emerald-100/65">
                      Swipe or use the arrows to slide through Hotels, Restaurants, Salons,
                      Boutiques, Bakeries, Catering, Safaris &amp; more.
                    </p>
                  </div>
                }
              >
                {groupedCategories.map((group) => (
                  <article
                    key={group.id}
                    className="w-[86vw] sm:w-[375px] lg:w-[400px] shrink-0 snap-start flex flex-col justify-between overflow-hidden rounded-xl border border-emerald-950/12 dark:border-emerald-100/12 bg-white dark:bg-[#13221B] shadow-xs"
                  >
                    {/* Non-selectable Category Box Header */}
                    <div>
                      <div className="flex items-center gap-3.5 border-b border-emerald-950/10 dark:border-emerald-100/10 bg-[#F8F7F3]/80 dark:bg-[#0f1c16] px-4 py-3.5">
                        <img
                          src={group.image}
                          alt=""
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover border border-emerald-950/10 dark:border-emerald-100/15"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display truncate text-lg sm:text-xl font-semibold text-[#112219] dark:text-white">
                              {group.label}
                            </h3>
                            <span className="shrink-0 font-mono-nums text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B]">
                              {group.items.length}/{MAX_LISTINGS_PER_CATEGORY}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-emerald-950/65 dark:text-emerald-100/65">
                            {group.isRecommendedService ? 'Festive Service · ' : ''}
                            {group.offerHeadline}
                          </p>
                        </div>
                      </div>

                      {/* Top 3 Businesses (3 Tappable Rows) */}
                      {group.topThree.length === 0 ? (
                        <div className="px-4 py-8 text-center">
                          <p className="text-xs sm:text-sm text-emerald-950/60 dark:text-emerald-100/60">
                            No businesses added in {group.shortLabel} yet (0/
                            {MAX_LISTINGS_PER_CATEGORY} spots).
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-emerald-950/10 dark:divide-emerald-100/10">
                          {group.topThree.map((place, rowIdx) => (
                            <button
                              key={place.id}
                              type="button"
                              onClick={() => openPlaceDetail(place)}
                              className="group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-emerald-950/[0.03] dark:hover:bg-white/[0.04] focus-visible:outline-none focus-visible:bg-emerald-950/[0.04] cursor-pointer"
                            >
                              <span
                                className={`w-6 shrink-0 text-center font-mono-nums text-xs font-bold ${
                                  rowIdx === 0
                                    ? 'text-[#A16D10] dark:text-[#E4B65B]'
                                    : 'text-emerald-950/55 dark:text-emerald-100/55'
                                }`}
                              >
                                #{rowIdx + 1}
                              </span>

                              <VenueImage
                                src={place.imageUrl}
                                fallbackSrc={group.image}
                                alt={place.name}
                                loading="lazy"
                                className="h-11 w-11 shrink-0 rounded-lg object-cover border border-emerald-950/10 dark:border-emerald-100/10 bg-[#123524]"
                              />

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-[#112219] dark:text-white group-hover:text-[#15803D] dark:group-hover:text-[#E4B65B]">
                                  {place.name}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-emerald-950/65 dark:text-emerald-100/65">
                                  {place.christmasOffer} ·{' '}
                                  {place.address.replace(', Fort Portal City, Uganda', '')}
                                </p>
                              </div>

                              <ChevronRight className="h-4 w-4 shrink-0 text-emerald-950/35 dark:text-emerald-100/35 transition-transform group-hover:translate-x-0.5 group-hover:text-[#15803D] dark:group-hover:text-[#E4B65B]" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Single "More" Link Footer */}
                    <div className="flex items-center justify-between border-t border-emerald-950/10 dark:border-emerald-100/10 bg-[#F8F7F3]/50 dark:bg-[#0f1c16]/70 px-4 py-2.5">
                      <span className="text-[11px] text-emerald-950/55 dark:text-emerald-100/55">
                        {group.topThree.length > 0
                          ? `Top ${group.topThree.length} of ${group.items.length}`
                          : `Up to ${MAX_LISTINGS_PER_CATEGORY} festive listings`}
                      </span>

                      <button
                        type="button"
                        onClick={() => openCategoryMore(group.id)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline cursor-pointer"
                      >
                        <span>
                          {group.items.length > 3
                            ? `More in ${group.shortLabel} (${group.items.length})`
                            : `More in ${group.shortLabel}`}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
              </HorizontalSlider>

              {/* Layer 2: Big Visual Card Sideways Carousels Per Category (All Listings Slide Sideways) */}
              {groupedCategories.some((g) => g.items.length > 0) && (
                <div className="space-y-12 border-t border-emerald-950/10 dark:border-emerald-100/10 pt-10">
                  <div>
                    <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white text-balance">
                      Explore Businesses by Category
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-emerald-950/70 dark:text-emerald-100/70">
                      Slide sideways on any category row to see every business and service with
                      full details, or tap <strong>More</strong> to open the dedicated category
                      view.
                    </p>
                  </div>

                  {groupedCategories
                    .filter((group) => group.items.length > 0)
                    .map((group) => (
                      <div key={`cards-${group.id}`} className="space-y-4">
                        <HorizontalSlider
                          ariaLabel={`${group.label} businesses`}
                          scrollStepPx={400}
                          headerLeft={
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-display text-xl sm:text-2xl font-semibold text-[#112219] dark:text-white">
                                  {group.label}
                                </h4>
                                <span className="font-mono-nums text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B]">
                                  ({group.items.length}/{MAX_LISTINGS_PER_CATEGORY})
                                </span>
                              </div>
                              <p className="text-xs text-emerald-950/65 dark:text-emerald-100/65">
                                {group.isRecommendedService ? 'Festive Service · ' : ''}
                                {group.offerHeadline}
                              </p>
                            </div>
                          }
                          headerRight={
                            <button
                              type="button"
                              onClick={() => openCategoryMore(group.id)}
                              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3.5 text-xs sm:text-sm font-semibold text-[#15803D] dark:text-[#E4B65B] hover:border-[#C8922B] whitespace-nowrap cursor-pointer"
                            >
                              <span>
                                {group.items.length > 3
                                  ? `More in ${group.shortLabel} (${group.items.length})`
                                  : `More in ${group.shortLabel}`}
                              </span>
                              <ArrowRight className="h-4 w-4" />
                            </button>
                          }
                        >
                          {group.items.map((place) => (
                            <div
                              key={`big-${place.id}`}
                              className="w-[84vw] sm:w-[355px] lg:w-[390px] shrink-0 snap-start flex [&>*]:w-full"
                            >
                              <PlaceCard
                                place={place}
                                isSaved={savedIds.includes(place.id)}
                                onToggleSave={toggleSavePlace}
                                onSelectPlace={(p) => openPlaceDetail(p)}
                                onBookWhatsApp={(p) => openBookingForPlace(p)}
                                onTrackCall={(p) => trackConversion(p, 'call')}
                              />
                            </div>
                          ))}
                        </HorizontalSlider>

                        <CategoryBottomSpotlight
                          category={group.id}
                          places={group.items}
                          onSelectPlace={openPlaceDetail}
                        />
                      </div>
                    ))}
                </div>
              )}
            </div>
          ) : filteredPlaces.length === 0 ? (
            /* CATEGORY "MORE" OR SEARCH HAS 0 RESULTS */
            <div className="mt-8 rounded-xl border border-dashed border-emerald-950/20 dark:border-emerald-100/20 bg-white/60 dark:bg-[#13221B]/60 p-10 text-center">
              <p className="font-display text-xl font-semibold text-[#112219] dark:text-white">
                {searchQuery.trim()
                  ? `No verified businesses matched “${searchQuery.trim()}”`
                  : `No businesses added in ${activeCategory} yet`}
              </p>
              <p className="mx-auto mt-2 max-w-lg text-sm text-emerald-950/70 dark:text-emerald-100/70">
                Only businesses added and approved by DAK Digital appear here (up to{' '}
                {MAX_LISTINGS_PER_CATEGORY} spots per category).
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={backToHomepage}
                  className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-4 py-2 text-sm font-semibold hover:bg-emerald-950/5 cursor-pointer"
                >
                  Back to All Categories
                </button>
                <button
                  type="button"
                  onClick={() => setGetListedOpen(true)}
                  className="rounded-lg bg-[#E4B65B] px-4 py-2 text-sm font-semibold text-[#112219] hover:bg-[#f0c774] cursor-pointer"
                >
                  List Your Business
                </button>
                <button
                  type="button"
                  onClick={() => setAdminOpen(true)}
                  className="rounded-lg bg-[#123524] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a4932] cursor-pointer"
                >
                  Admin Add Business
                </button>
                <a
                  href={buildDakWhatsAppUrl(
                    `I want to inquire about featuring a business${
                      activeCategory !== 'All' ? ` in ${activeCategory}` : ''
                    }.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp {MOMO_PAYMENT_INFO.number}</span>
                </a>
              </div>
            </div>
          ) : (
            /* CATEGORY "MORE" OR SEARCH RESULTS GRID (full interactive PlaceCards, up to 15 per category) */
            <div className="mt-8 space-y-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredPlaces.map((place) => (
                  <PlaceCard
                    key={place.id}
                    place={place}
                    isSaved={savedIds.includes(place.id)}
                    onToggleSave={toggleSavePlace}
                    onSelectPlace={(p) => openPlaceDetail(p)}
                    onBookWhatsApp={(p) => openBookingForPlace(p)}
                    onTrackCall={(p) => trackConversion(p, 'call')}
                  />
                ))}
              </div>

              {activeCategory !== 'All' && (
                <CategoryBottomSpotlight
                  category={activeCategory}
                  places={filteredPlaces}
                  onSelectPlace={openPlaceDetail}
                />
              )}
            </div>
          )}
        </section>

        {/* Interactive Map Section */}
        <InteractiveMapSection
          places={places}
          selectedPlace={selectedPlace}
          onSelectPlace={(p) => setSelectedPlace(p)}
          onOpenDetail={(p) => openPlaceDetail(p)}
          mapError={!apiKeyReady}
        />

        {/* Top Events & Things To Do in December 2026 */}
        <section
          id="events"
          aria-labelledby="events-heading"
          className="border-t border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#111f18] py-14"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                  December 2026 Calendar
                </p>
                <h2
                  id="events-heading"
                  className="font-display mt-1 text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white"
                >
                  Top Events & Things To Do
                </h2>
              </div>
              <span className="text-xs text-emerald-950/65 dark:text-emerald-100/65">
                Fort Portal City · Festive Season 2026
              </span>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
              {FESTIVE_EVENTS_2026.map((evt) => (
                <article
                  key={evt.id}
                  className="flex flex-col justify-between rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-[#F8F7F3] dark:bg-[#13221B] p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#A16D10] dark:text-[#E4B65B]">
                        Featured Event
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-nums font-semibold text-[#15803D] dark:text-emerald-300">
                        <Calendar className="h-3.5 w-3.5" />
                        {evt.dateLabel}
                      </span>
                    </div>

                    <h3 className="font-display mt-2.5 text-xl font-semibold text-[#112219] dark:text-white">
                      {evt.title}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-950/70 dark:text-emerald-100/70">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                      <span>
                        {evt.venue} · {evt.area}
                      </span>
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
                      {evt.highlight}
                    </p>
                    <p className="mt-2.5 text-xs font-semibold text-[#112219] dark:text-[#E4B65B]">
                      {evt.ticketInfo}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleBookEvent(evt)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#166534] cursor-pointer"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp RSVP</span>
                    </button>
                    <a
                      href={`tel:${evt.whatsappPhone}`}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Frequently Asked Questions Band */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="bg-[#123524] py-14 text-white"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl font-semibold">
                Frequently Asked Questions
              </h2>
              <p className="mt-1.5 text-sm text-emerald-100/80">
                Everything you need to know about the 2026 Fort Portal Christmas guide
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {GUIDE_FAQS.map((faq) => (
                <div
                  key={faq.id}
                  className="rounded-xl bg-[#F8F7F3] dark:bg-[#13221B] p-5 text-[#112219] dark:text-emerald-50"
                >
                  <h3 className="text-sm font-bold leading-snug">{faq.question}</h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/10 bg-[#0d271a] py-8 text-emerald-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-semibold text-white">
              DAK Digital Business Solutions
            </p>
            <p className="mt-0.5 text-xs text-emerald-100/75">
              Your trusted local digital guide for Fort Portal City · 2026
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
            <a href="tel:+256701220087" className="font-mono-nums hover:text-[#E4B65B]">
              {MOMO_PAYMENT_INFO.number}
            </a>
            <a
              href={buildDakWhatsAppUrl(
                'I would like more information about featuring a business or booking in Fort Portal.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] px-3 py-1.5 font-semibold text-white hover:bg-[#166534]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp DAK Digital</span>
            </a>
            <a href="mailto:hello@dakdigital.ug" className="hover:text-[#E4B65B]">
              hello@dakdigital.ug
            </a>
            <button
              type="button"
              onClick={() => setGetListedOpen(true)}
              className="font-semibold text-[#E4B65B] hover:underline cursor-pointer"
            >
              Get Listed
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="text-emerald-100/75 hover:text-[#E4B65B] hover:underline cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="mx-auto mt-6 max-w-7xl border-t border-white/10 px-4 pt-5 text-center text-[11px] text-emerald-100/65 sm:px-6 lg:px-8">
          © 2026 DAK Digital Business Solutions · Fort Portal City Christmas Guide · Maps powered by{' '}
          <a
            href="https://cloud.google.com/maps-platform/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-white"
          >
            Google Maps Platform Terms
          </a>
        </div>
      </footer>

      {/* Interactive Drawers & Modals */}
      <PlaceDetailModal
        place={detailPlace}
        nearbyPlaces={places}
        isSaved={detailPlace ? savedIds.includes(detailPlace.id) : false}
        onClose={closePlaceDetail}
        onToggleSave={toggleSavePlace}
        onBookWhatsApp={(p) => openBookingForPlace(p)}
        onSelectNearby={(p) => openPlaceDetail(p)}
        onTrackCall={(p) => trackConversion(p, 'call')}
        mapError={!apiKeyReady}
      />

      <WhatsAppBookingModal
        place={bookingPlace}
        onClose={() => setBookingPlace(null)}
      />

      <ConciergePanel
        open={conciergeOpen}
        onClose={() => setConciergeOpen(false)}
        places={places}
      />

      <GetListedModal
        open={getListedOpen}
        onClose={() => setGetListedOpen(false)}
      />

      <AdminDashboardModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
      />

      <SavedItineraryDrawer
        open={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        savedPlaces={savedPlaces}
        onRemovePlace={toggleSavePlace}
        onSelectPlace={(p) => openPlaceDetail(p)}
      />
    </div>
  );
};

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('fp_theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || ''
  );
  const [configLoaded, setConfigLoaded] = useState<boolean>(
    () => Boolean((import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim())
  );

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('fp_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  // Dynamic canonical & og:url tags for SEO
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, []);

  // Listen for Google Maps Platform quota errors
  useEffect(() => {
    const handleQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Fetch public Google Maps browser key from /api/config if not embedded at build time
  useEffect(() => {
    if (mapsApiKey) {
      setConfigLoaded(true);
      return;
    }
    let cancelled = false;
    fetch('/api/config')
      .then((res) => res.json())
      .then((data: { googleMapsApiKey?: string }) => {
        if (!cancelled && data.googleMapsApiKey) {
          setMapsApiKey(data.googleMapsApiKey);
        }
      })
      .catch(() => {
        // Handle gracefully
      })
      .finally(() => {
        if (!cancelled) setConfigLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  if (!configLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7F3] dark:bg-[#0b1410] text-[#123524] dark:text-[#E4B65B]">
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading Fort Portal Christmas Guide 2026...</span>
        </div>
      </div>
    );
  }

  if (!mapsApiKey) {
    return (
      <ErrorBoundary>
        <DirectoryWorkspace
          apiKeyReady={false}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          quotaExceeded={quotaExceeded}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <APIProvider
        apiKey={mapsApiKey}
        language="en"
        region="UG"
        libraries={['places', 'marker', 'routes']}
      >
        <DirectoryWorkspace
          apiKeyReady={true}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          quotaExceeded={quotaExceeded}
        />
      </APIProvider>
    </ErrorBoundary>
  );
}
