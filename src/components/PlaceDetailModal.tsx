import React, { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  ArrowLeft,
  Bookmark,
  Camera,
  Car,
  Check,
  ChevronDown,
  Clock,
  Coffee,
  ExternalLink,
  Film,
  Globe,
  Heart,
  MapPin,
  MessageCircle,
  Music,
  Navigation,
  Phone,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Trees,
  Utensils,
  Wifi,
} from 'lucide-react';
import {
  FORT_PORTAL_CENTER,
  getCategoryButtonConfig,
  getCategoryImage,
  GUIDE_FAQS,
} from '../data/editorialContent';
import { PlaceCategory, PlaceItem } from '../types';
import { VenueImage } from './VenueImage';

interface PlaceDetailModalProps {
  place: PlaceItem | null;
  nearbyPlaces: PlaceItem[];
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (placeId: string) => void;
  onBookWhatsApp: (place: PlaceItem) => void;
  onSelectNearby: (place: PlaceItem) => void;
  onTrackCall?: (place: PlaceItem) => void;
  mapError: boolean;
}

function getDetailHeaderLabel(category: Exclude<PlaceCategory, 'All'>): string {
  switch (category) {
    case 'Hotels & Lodges':
      return 'Hotel & Lodge Details';
    case 'Restaurants':
      return 'Restaurant Details';
    case 'Salons & Beauty':
      return 'Salon & Spa Details';
    case 'Boutiques & Gifts':
      return 'Boutique Details';
    case 'Attractions & Markets':
      return 'Attraction Details';
    case 'Bakeries & Cakes':
      return 'Bakery Details';
    case 'Events & Catering':
      return 'Events & Catering Details';
    case 'Car Hire & Safaris':
      return 'Car Hire & Safari Details';
    case 'Supermarkets & Liquor':
      return 'Store & Cellar Details';
    case 'Photographers & Studios':
      return 'Studio & Photo Details';
  }
}

function getAmenityIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('wi-fi') || lower.includes('wifi')) return Wifi;
  if (lower.includes('parking') || lower.includes('4x4') || lower.includes('pickup') || lower.includes('driver')) return Car;
  if (lower.includes('restaurant') || lower.includes('platter') || lower.includes('menu') || lower.includes('buffet') || lower.includes('cake')) return Utensils;
  if (lower.includes('coffee') || lower.includes('pastry') || lower.includes('breakfast')) return Coffee;
  if (lower.includes('garden') || lower.includes('mountain') || lower.includes('tour') || lower.includes('outdoor')) return Trees;
  if (lower.includes('dj') || lower.includes('sound') || lower.includes('music')) return Music;
  if (lower.includes('photo') || lower.includes('portrait') || lower.includes('video') || lower.includes('drone')) return Camera;
  if (lower.includes('gift') || lower.includes('outfit') || lower.includes('hamper') || lower.includes('grocer')) return ShoppingBag;
  if (lower.includes('momo') || lower.includes('mobile money') || lower.includes('card') || lower.includes('secure')) return ShieldCheck;
  if (lower.includes('hour') || lower.includes('24/7') || lower.includes('fast')) return Clock;
  if (lower.includes('braid') || lower.includes('makeup') || lower.includes('glam') || lower.includes('decor')) return Sparkles;
  return Check;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'FP';
}

export const PlaceDetailModal: React.FC<PlaceDetailModalProps> = ({
  place,
  nearbyPlaces,
  isSaved,
  onClose,
  onToggleSave,
  onBookWhatsApp,
  onSelectNearby,
  onTrackCall,
  mapError,
}) => {
  const routesLib = useMapsLibrary('routes');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [openFaqId, setOpenFaqId] = useState<string | null>(GUIDE_FAQS[2]?.id ?? GUIDE_FAQS[0]?.id ?? null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [driveEstimate, setDriveEstimate] = useState<string | null>(null);

  useEffect(() => {
    setActivePhotoIndex(0);
    setDriveEstimate(null);
  }, [place?.id]);

  useEffect(() => {
    if (!place || !routesLib) return;
    let cancelled = false;

    async function computeDriveTime() {
      if (!routesLib || !place) return;
      try {
        const RouteClass = routesLib.Route as unknown as {
          computeRoutes: (req: {
            origin: { lat: number; lng: number };
            destination: { lat: number; lng: number };
            travelMode: string;
            fields: string[];
          }) => Promise<{
            routes?: Array<{ localizedValues?: { duration?: { text?: string }; distance?: { text?: string } } }>;
          }>;
        };
        if (typeof RouteClass?.computeRoutes !== 'function') return;

        const res = await RouteClass.computeRoutes({
          origin: FORT_PORTAL_CENTER,
          destination: place.location,
          travelMode: 'DRIVING',
          fields: ['localizedValues'],
        });

        const first = res.routes?.[0];
        const duration = first?.localizedValues?.duration?.text;
        const distance = first?.localizedValues?.distance?.text;
        if (!cancelled && duration && distance) {
          setDriveEstimate(`${distance} · ${duration} drive from city center`);
        }
      } catch {
        // Fallback gracefully to distance already displayed
      }
    }

    void computeDriveTime();
    return () => {
      cancelled = true;
    };
  }, [place, routesLib]);

  if (!place) return null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.location.lat},${place.location.lng}`;
  const detailTitle = getDetailHeaderLabel(place.category);
  const btnConfig = getCategoryButtonConfig(place.category);
  const displayedFaqs = [GUIDE_FAQS[2], GUIDE_FAQS[0], GUIDE_FAQS[1]].filter(Boolean);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/place/${encodeURIComponent(place.slug)}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${place.name} — Fort Portal Christmas Guide 2026`,
          text: `${place.christmasOffer} at ${place.name} in Fort Portal City.`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShare(true);
        window.setTimeout(() => setCopiedShare(false), 2000);
      }
    } catch {
      // Ignore share cancellation
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-sm"
    >
      <div className="relative flex h-full w-full max-w-4xl flex-col overflow-hidden bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 sm:h-auto sm:max-h-[92vh] sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-100/15 shadow-2xl">
        {/* Top Christmas-Green Header Bar (matching mockup) */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-[#123524] px-4 py-3 text-white sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs sm:text-sm font-medium text-emerald-50 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B65B] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span className="truncate">Fort Portal Christmas Guide</span>
          </button>

          <span className="hidden sm:inline truncate text-sm font-semibold text-white">
            {detailTitle}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Share venue link"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
            >
              {copiedShare ? (
                <Check className="h-4 w-4 text-[#E4B65B]" />
              ) : (
                <Share2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(place.id)}
              aria-label={isSaved ? 'Remove from saved' : 'Save venue'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
            >
              {isSaved ? (
                <Bookmark className="h-4 w-4 fill-[#E4B65B] text-[#E4B65B]" />
              ) : (
                <Heart className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Hero Media Frame */}
          <div className="relative h-60 sm:h-76 w-full overflow-hidden bg-[#123524]">
            <VenueImage
              src={place.galleryUrls[activePhotoIndex] || place.imageUrl}
              fallbackSrc={getCategoryImage(place.category)}
              alt={`${place.name} featured gallery view`}
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
            />
            <div className="absolute inset-x-4 bottom-3.5 sm:inset-x-6 sm:bottom-4 flex items-end justify-between gap-3 text-white">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#E4B65B]">
                  {place.paidTier === 'sponsor'
                    ? '★ Category Sponsor'
                    : place.isGoldFeatured
                    ? '★ Gold Featured'
                    : `#${place.rank} Top Pick`}{' '}
                  · {place.category}
                </p>
                <p className="mt-0.5 truncate text-xs text-emerald-100/85">
                  {place.address}
                </p>
              </div>
              <span className="shrink-0 rounded-md bg-black/60 px-2.5 py-1 font-mono-nums text-xs font-semibold text-white backdrop-blur-xs">
                Photos: {place.galleryUrls.length}
              </span>
            </div>
          </div>

          {/* Main Body Sections */}
          <div className="space-y-7 p-5 sm:p-6">
            {/* Title, Rating & Christmas Offer Summary */}
            <div className="border-b border-emerald-950/10 dark:border-emerald-100/10 pb-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <h2
                  id="detail-modal-title"
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white"
                >
                  {place.name}
                </h2>

                {place.rating !== null && (
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#112219] dark:text-emerald-50 shrink-0">
                    <Star className="h-4 w-4 fill-[#C8922B] text-[#C8922B]" />
                    <span className="font-mono-nums">{place.rating.toFixed(1)}</span>
                    <span className="text-xs font-normal text-emerald-950/65 dark:text-emerald-100/65">
                      ({place.reviewCount} reviews)
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[#15803D]/20 bg-[#15803D]/8 dark:bg-[#15803D]/15 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#123524] dark:text-[#E4B65B]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                  <span>{place.christmasOffer}</span>
                </div>
                <span className="font-mono-nums text-xs font-medium text-emerald-950/75 dark:text-emerald-100/75">
                  {driveEstimate || `${place.distanceKm} km from city center`}
                </span>
              </div>
            </div>

            {/* About & Iconified Amenities Strip */}
            <div>
              <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                About {place.name}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
                {place.editorialSummary}
              </p>

              {place.amenities.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
                  {place.amenities.slice(0, 6).map((amenity) => {
                    const IconComp = getAmenityIcon(amenity);
                    return (
                      <div
                        key={amenity}
                        className="flex flex-col items-center justify-center rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-2.5 py-3 text-center"
                      >
                        <IconComp className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                        <span className="mt-1.5 text-[11px] font-medium leading-tight text-[#112219] dark:text-emerald-100">
                          {amenity}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Gallery Strip */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                  Gallery
                </h3>
                <span className="font-mono-nums text-xs text-emerald-950/65 dark:text-emerald-100/65">
                  {place.galleryUrls.length} photos
                </span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {place.galleryUrls.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-[#C8922B] ring-2 ring-[#C8922B]/30'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <VenueImage
                      src={url}
                      fallbackSrc={getCategoryImage(place.category)}
                      alt={`${place.name} photo ${idx + 1}`}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Location Mini-Map + Directions */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                  Location
                </h3>
                <span className="flex items-center gap-1 text-xs text-emerald-950/70 dark:text-emerald-100/70">
                  <MapPin className="h-3.5 w-3.5 text-[#15803D] dark:text-[#E4B65B]" />
                  <span>{place.address}</span>
                </span>
              </div>

              {!mapError && (
                <div className="mt-3 h-48 sm:h-52 w-full overflow-hidden rounded-xl border border-emerald-950/10 dark:border-emerald-100/10">
                  <GoogleMap
                    mapId="DEMO_MAP_ID"
                    defaultCenter={place.location}
                    defaultZoom={15}
                    gestureHandling="cooperative"
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <AdvancedMarker position={place.location} title={place.name}>
                      <Pin background="#123524" borderColor="#E4B65B" glyphColor="#FFFFFF" />
                    </AdvancedMarker>
                  </GoogleMap>
                </div>
              )}

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap"
                >
                  <Navigation className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                  <span>Directions</span>
                </a>
                <a
                  href={place.googleMapsUri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap"
                >
                  <ExternalLink className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                  <span>Open in Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                  ) : (
                    <Share2 className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                  )}
                  <span>{copiedShare ? 'Link Copied' : 'Share Location'}</span>
                </button>
              </div>

              {(place.websiteUrl || place.videoUrl || place.socialHandle) && (
                <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs">
                  {place.websiteUrl && (
                    <a
                      href={place.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3 py-2 font-semibold text-[#15803D] dark:text-[#E4B65B] hover:border-[#C8922B]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Visit Website</span>
                    </a>
                  )}
                  {place.videoUrl && (
                    <a
                      href={place.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3 py-2 font-semibold text-[#15803D] dark:text-[#E4B65B] hover:border-[#C8922B]"
                    >
                      <Film className="h-3.5 w-3.5" />
                      <span>Watch Venue Video</span>
                    </a>
                  )}
                  {place.socialHandle && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 font-medium text-emerald-950/75 dark:text-emerald-100/75">
                      <Share2 className="h-3.5 w-3.5 text-[#15803D] dark:text-[#E4B65B]" />
                      <span>Social: {place.socialHandle}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Opening Hours if available */}
            {place.openingHours && place.openingHours.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#112219] dark:text-white">
                  <Clock className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />
                  Opening Hours
                </span>
                <span className="text-emerald-950/75 dark:text-emerald-100/75">
                  {place.openingHours.join(' · ')}
                </span>
              </div>
            )}

            {/* Booking FAQs + Nearby Places (2-column matching mockup) */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                  How to Book & FAQs
                </h3>
                <div className="mt-3 divide-y divide-emerald-950/10 dark:divide-emerald-100/10 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B]">
                  {displayedFaqs.map((faq) => {
                    const isOpen = openFaqId === faq.id;
                    return (
                      <div key={faq.id} className="p-3.5">
                        <button
                          type="button"
                          onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                          className="flex w-full items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#112219] dark:text-white cursor-pointer"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-2 text-xs leading-relaxed text-emerald-950/75 dark:text-emerald-100/75">
                            {faq.answer}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                  Nearby Places
                </h3>
                <div className="mt-3 space-y-2.5">
                  {nearbyPlaces
                    .filter((np) => np.id !== place.id)
                    .slice(0, 3)
                    .map((np) => (
                      <button
                        key={np.id}
                        type="button"
                        onClick={() => onSelectNearby(np)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-4 py-3 text-left hover:border-[#C8922B] cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MapPin className="h-4 w-4 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#112219] dark:text-white">
                              {np.name}
                            </p>
                            <p className="truncate text-xs text-emerald-950/65 dark:text-emerald-100/65">
                              {np.category} · <span className="font-mono-nums">{np.distanceKm} km</span>
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-[#15803D] dark:text-[#E4B65B]">
                          View →
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            {place.reviews.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
                    Reviews
                  </h3>
                  <span className="text-xs font-semibold text-[#15803D] dark:text-[#E4B65B]">
                    {place.reviewCount} verified reviews
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {place.reviews.map((rev, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123524] text-xs font-bold text-[#E4B65B]">
                          {getInitials(rev.author)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-[#112219] dark:text-white">
                            {rev.author}
                          </p>
                          <p className="font-mono-nums text-[11px] text-[#A16D10] dark:text-[#E4B65B]">
                            {rev.rating.toFixed(1)} ★ · {rev.relativeTime}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
                        {rev.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Conversion Action Bar + Quiet Brand Line */}
        <div className="border-t border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-4 pt-3 pb-2.5 sm:px-6">
          <div className="flex items-center gap-3">
            {place.phone ? (
              <a
                href={`tel:${place.phone.replace(/\s+/g, '')}`}
                onClick={() => onTrackCall?.(place)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-5 py-2.5 text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <Phone className="h-4 w-4" />
                <span>Call</span>
              </a>
            ) : (
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-5 py-2.5 text-sm font-semibold text-[#112219] dark:text-white hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <Navigation className="h-4 w-4" />
                <span>Route</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => onBookWhatsApp(place)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] whitespace-nowrap cursor-pointer"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{btnConfig.whatsappLabel}</span>
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-emerald-950/55 dark:text-emerald-100/55">
            DAK Digital · Fort Portal Christmas Guide 2026
          </p>
        </div>
      </div>
    </div>
  );
};
