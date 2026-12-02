import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Hourglass,
  MapPin,
  MessageCircle,
  MessageSquare,
  Moon,
  Phone,
  Search,
  Sparkles,
  Star,
  Sun,
} from 'lucide-react';
import { GENERATED_IMAGES, getCategoryImage } from '../data/editorialContent';
import { PlaceItem } from '../types';
import { VenueImage } from './VenueImage';
import { VoiceSearchButton } from './VoiceSearchButton';

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenConcierge: () => void;
  onOpenSaved: () => void;
  savedCount: number;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  totalPlacesCount: number;
  featuredHeroPlaces: PlaceItem[];
  onSelectPlace: (place: PlaceItem) => void;
  onBookWhatsApp: (place: PlaceItem) => void;
  onTrackCall: (place: PlaceItem) => void;
}

function getChristmasCountdown() {
  const target = new Date('2026-12-25T00:00:00+03:00').getTime();
  const now = Date.now();
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return { days, hours, minutes };
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  searchQuery,
  onSearchChange,
  onOpenConcierge,
  onOpenSaved,
  savedCount,
  darkMode,
  onToggleDarkMode,
  totalPlacesCount,
  featuredHeroPlaces,
  onSelectPlace,
  onBookWhatsApp,
  onTrackCall,
}) => {
  const [countdown, setCountdown] = useState(getChristmasCountdown);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(getChristmasCountdown());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="top" className="relative">
      {/* Main Hero Banner */}
      <div className="relative overflow-hidden bg-[#123524] text-white">
        {!heroImgFailed ? (
          <img
            src={GENERATED_IMAGES.hero}
            alt="Festive Christmas terrace overlooking Fort Portal and the Rwenzori Mountains at twilight"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#123524] via-[#1b4a33] to-[#0b1f15]"
          />
        )}

        {/* Measured contrast scrim for WCAG AA legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0b1f15]/80 via-[#0d261a]/70 to-[#091810]/90"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <h1
              className="font-display text-balance font-semibold tracking-tight text-white"
              style={{ fontSize: 'clamp(2.15rem, 4.2vw, 3.6rem)', lineHeight: 1.08 }}
            >
              Fort Portal City Top 15 Christmas Places 2026
            </h1>

            <p className="mt-2.5 text-sm sm:text-base font-medium tracking-wide text-[#E4B65B]">
              Live Guide · Updated for December 2026
            </p>

            {/* Countdown Panel matching mockup */}
            <div className="mx-auto mt-5 inline-flex flex-col items-center rounded-2xl border border-[#E4B65B]/55 bg-[#0d271a]/88 px-6 py-3 backdrop-blur-sm shadow-lg">
              <div className="flex items-center gap-2 text-sm sm:text-lg font-bold tracking-wide text-white">
                <Hourglass className="h-4 w-4 text-[#E4B65B]" />
                <span>
                  Countdown to Christmas:{' '}
                  <span className="font-mono-nums text-[#E4B65B]">
                    {countdown.days} DAYS TO GO
                  </span>
                </span>
              </div>
              <p className="mt-0.5 text-[11px] sm:text-xs text-emerald-100/85">
                Christmas is on 25th Dec 2026 · {String(countdown.hours).padStart(2, '0')}h{' '}
                {String(countdown.minutes).padStart(2, '0')}m left · Plan your festive visits now
              </p>
            </div>

            {/* Dual Hero CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#directory"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#E4B65B] px-6 py-2.5 text-sm font-bold text-[#112219] shadow-md transition-colors hover:bg-[#f0c774] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap"
              >
                <Star className="h-4 w-4 text-[#112219]" />
                <span>Explore Top 15 Places</span>
              </a>

              <a
                href="#map-explorer"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E4B65B]/55 bg-[#0f291c]/90 px-6 py-2.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[#173a29] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B65B] whitespace-nowrap"
              >
                <MapPin className="h-4 w-4 text-[#E4B65B]" />
                <span>View on Map</span>
              </a>
            </div>

            {/* Compact Search + Voice Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="mx-auto mt-6 flex max-w-2xl flex-col gap-2 rounded-xl border border-white/20 dark:border-emerald-100/20 bg-white/95 dark:bg-[#13221B]/95 p-1.5 shadow-2xl sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-2.5 px-3 py-1">
                <Search className="h-4 w-4 shrink-0 text-[#123524] dark:text-[#E4B65B]" />
                <label htmlFor="directory-search" className="sr-only">
                  Search Fort Portal hotels, 35k UGX restaurants, salons, or places
                </label>
                <input
                  id="directory-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setVoiceError(null);
                    onSearchChange(e.target.value);
                  }}
                  placeholder="Search lodges, 35k UGX roast pork, salons, cakes..."
                  className="w-full bg-transparent text-sm text-[#112219] dark:text-emerald-50 placeholder:text-[#112219]/50 dark:placeholder:text-emerald-100/55 focus:outline-none"
                />
                <VoiceSearchButton
                  size="sm"
                  onTranscript={(text) => {
                    setVoiceError(null);
                    onSearchChange(text);
                    document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  onError={(msg) => setVoiceError(msg)}
                />
              </div>

              <button
                type="submit"
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
                <span>
                  {totalPlacesCount > 0 ? `Search (${totalPlacesCount})` : 'Search'}
                </span>
              </button>
            </form>

            {voiceError && (
              <p
                role="alert"
                className="mx-auto mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-rose-950/90 px-3 py-1.5 text-xs text-rose-100"
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                <span>{voiceError}</span>
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Featured Businesses at Hero Showcase (Directly beneath Hero banner) */}
      {featuredHeroPlaces.length > 0 && (
        <div
          aria-labelledby="hero-featured-heading"
          className="border-b border-emerald-950/10 dark:border-emerald-100/10 bg-[#F8F7F3] dark:bg-[#0d1913] py-10 sm:py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2
                id="hero-featured-heading"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white text-balance"
              >
                Featured Businesses
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-emerald-950/70 dark:text-emerald-100/70">
                Your festive spotlight at the top of Fort Portal City this Christmas
              </p>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
              {featuredHeroPlaces.map((place) => {
                const badgeLabel =
                  place.paidTier === 'sponsor'
                    ? 'Featured · Sponsor'
                    : place.isGoldFeatured
                    ? 'Featured · Gold'
                    : 'Hero Featured';
                const cleanArea = place.address.replace(', Fort Portal City, Uganda', '');

                return (
                  <article
                    key={`hero-featured-${place.id}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-emerald-950/12 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    {/* Top Image & Offer Ribbon */}
                    <button
                      type="button"
                      onClick={() => onSelectPlace(place)}
                      className="relative block aspect-[4/3] w-full overflow-hidden bg-emerald-950/10 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B]"
                    >
                      <VenueImage
                        src={place.imageUrl}
                        fallbackSrc={getCategoryImage(place.category)}
                        alt={`${place.name} — ${place.category}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25"
                      />

                      {/* Top-Left Gold Label matching mockup */}
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md bg-[#E4B65B] px-2.5 py-1 text-[11px] font-bold text-[#112219] shadow-sm">
                        <Star className="h-3 w-3 fill-[#112219] text-[#112219]" />
                        <span>{badgeLabel}</span>
                      </span>

                      {/* Bottom Offer Strip */}
                      <div className="absolute inset-x-3 bottom-2.5">
                        <span className="inline-block max-w-full truncate rounded-md bg-[#F6E2B3] px-2.5 py-1 text-[11px] font-bold text-[#112219] shadow-xs">
                          Christmas Offer · {place.christmasOffer}
                        </span>
                      </div>
                    </button>

                    {/* Centered Details & Direct WhatsApp / Call Buttons */}
                    <div className="flex flex-1 flex-col p-5 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                        {place.category} · {cleanArea}
                      </p>

                      <h3 className="mt-1 font-display text-xl font-semibold leading-snug text-[#112219] dark:text-white">
                        <button
                          type="button"
                          onClick={() => onSelectPlace(place)}
                          className="hover:text-[#15803D] dark:hover:text-[#E4B65B] focus-visible:outline-none focus-visible:underline cursor-pointer"
                        >
                          {place.name}
                        </button>
                      </h3>

                      <p className="mt-2 line-clamp-2 text-xs sm:text-sm leading-relaxed text-emerald-950/75 dark:text-emerald-100/75">
                        {place.editorialSummary}
                      </p>

                      <div className="mt-auto pt-4 flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onBookWhatsApp(place)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap cursor-pointer"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>WhatsApp</span>
                        </button>

                        {place.phone ? (
                          <a
                            href={`tel:${place.phone.replace(/\s+/g, '')}`}
                            onClick={() => onTrackCall(place)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-950/20 dark:border-emerald-100/20 bg-white dark:bg-[#0f1d16] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-emerald-50 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 whitespace-nowrap"
                          >
                            <Phone className="h-4 w-4" />
                            <span>Call</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectPlace(place)}
                            className="inline-flex flex-1 items-center justify-center rounded-lg border border-emerald-950/20 dark:border-emerald-100/20 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#112219] dark:text-emerald-50 hover:bg-emerald-950/5 whitespace-nowrap cursor-pointer"
                          >
                            View Details
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Concierge, Saved Shortlist & Theme Utility Bar */}
      <div className="border-b border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#111f18]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="text-xs sm:text-sm font-medium text-emerald-950/70 dark:text-emerald-100/70">
            Verified local stays, dining, salons & December 2026 events in Fort Portal City
          </p>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenConcierge}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-900/20 dark:border-emerald-100/20 bg-emerald-950/5 dark:bg-white/5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#123524] dark:text-[#E4B65B] transition-colors hover:bg-emerald-950/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Festive Concierge</span>
            </button>

            <button
              type="button"
              onClick={onOpenSaved}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-900/20 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#112219] dark:text-emerald-50 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bookmark className="h-4 w-4 text-[#C8922B]" />
              <span>Saved</span>
              <span className="font-mono-nums text-xs font-semibold text-[#15803D] dark:text-[#E4B65B]">
                ({savedCount})
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center rounded-lg border border-emerald-900/20 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] p-2 text-[#112219] dark:text-emerald-100 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] min-h-[38px] min-w-[38px] cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4 text-[#E4B65B]" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

