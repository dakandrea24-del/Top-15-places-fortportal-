import React, { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  Film,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Pause,
  Phone,
  Play,
  Share2,
} from 'lucide-react';
import {
  buildDakWhatsAppUrl,
  getCategoryImage,
  getCategoryMediaAndSocials,
  MOMO_PAYMENT_INFO,
} from '../data/editorialContent';
import { PlaceCategory, PlaceItem } from '../types';
import { VenueImage } from './VenueImage';

interface CategoryBottomSpotlightProps {
  category: Exclude<PlaceCategory, 'All'>;
  places: PlaceItem[];
  onSelectPlace?: (place: PlaceItem) => void;
}

function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.replace('/', '').trim();
      return id ? `https://www.youtube.com/embed/${id}?autoplay=1&rel=0` : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const id = parsed.searchParams.get('v');
      if (id) return `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`;
      if (parsed.pathname.includes('/embed/')) return rawUrl;
    }
  } catch {
    return null;
  }
  return null;
}

function isDirectVideoFile(rawUrl: string): boolean {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(rawUrl.trim());
}

export const CategoryBottomSpotlight: React.FC<CategoryBottomSpotlightProps> = ({
  category,
  places,
  onSelectPlace,
}) => {
  const media = getCategoryMediaAndSocials(category);
  const categoryFallbackImg = getCategoryImage(category);
  const linkedVideoPlace = places.find((p) => Boolean(p.videoUrl?.trim()));
  const linkedVideoUrl = linkedVideoPlace?.videoUrl?.trim() || '';
  const youtubeEmbed = linkedVideoUrl ? getYouTubeEmbedUrl(linkedVideoUrl) : null;
  const directVideo = linkedVideoUrl ? isDirectVideoFile(linkedVideoUrl) : false;

  const [isPlayingReel, setIsPlayingReel] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);

  const slides =
    places.length > 0
      ? places.slice(0, 5).map((p) => ({
          id: p.id,
          title: p.name,
          subtitle: p.christmasOffer,
          imageUrl: p.imageUrl || categoryFallbackImg,
          place: p,
        }))
      : [
          {
            id: `cat-${category}`,
            title: media.videoTitle,
            subtitle: media.videoCaption,
            imageUrl: categoryFallbackImg,
            place: null as PlaceItem | null,
          },
        ];

  useEffect(() => {
    if (!isPlayingReel || slides.length <= 1 || youtubeEmbed || directVideo) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [isPlayingReel, slides.length, youtubeEmbed, directVideo]);

  const activeSlide = slides[slideIndex % slides.length] ?? slides[0];
  const listingHandles = places
    .filter((p) => Boolean(p.socialHandle?.trim()))
    .slice(0, 3)
    .map((p) => ({
      name: p.name,
      handle: p.socialHandle!.trim(),
    }));

  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-emerald-950/12 dark:border-emerald-100/15 bg-white dark:bg-[#13221B]">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Category Video Reel / Embedded Video Showcase */}
        <div className="lg:col-span-5 flex flex-col border-b lg:border-b-0 lg:border-r border-emerald-950/10 dark:border-emerald-100/10 bg-[#0d2217] text-white">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#123524]">
            {isPlayingReel && youtubeEmbed ? (
              <iframe
                src={youtubeEmbed}
                title={media.videoTitle}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : isPlayingReel && directVideo ? (
              <video
                src={linkedVideoUrl}
                poster={activeSlide.imageUrl}
                controls
                autoPlay
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                <VenueImage
                  src={activeSlide.imageUrl}
                  fallbackSrc={categoryFallbackImg}
                  alt={`${category} festive video highlight — ${activeSlide.title}`}
                  className={`h-full w-full object-cover transition-transform duration-[3200ms] ease-out ${
                    isPlayingReel ? 'scale-110' : 'scale-100'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/35"
                />

                {/* Top Reel Header */}
                <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2.5 py-1 text-[#E4B65B] backdrop-blur-xs">
                    <Film className="h-3.5 w-3.5" />
                    <span>{linkedVideoPlace ? `${linkedVideoPlace.name} Video` : media.durationLabel}</span>
                  </span>
                  {slides.length > 1 && (
                    <span className="rounded-md bg-black/60 px-2 py-1 font-mono-nums text-white/90">
                      {(slideIndex % slides.length) + 1}/{slides.length}
                    </span>
                  )}
                </div>

                {/* Center Play/Pause Toggle */}
                <button
                  type="button"
                  onClick={() => setIsPlayingReel((prev) => !prev)}
                  aria-label={isPlayingReel ? `Pause ${category} video reel` : `Play ${category} video reel`}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#E4B65B] text-[#112219] shadow-xl transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
                >
                  {isPlayingReel ? (
                    <Pause className="h-6 w-6 fill-[#112219]" />
                  ) : (
                    <Play className="h-6 w-6 fill-[#112219] ml-0.5" />
                  )}
                </button>

                {/* Bottom Caption Bar */}
                <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {activeSlide.title}
                    </p>
                    <p className="truncate text-xs text-[#E4B65B]">{activeSlide.subtitle}</p>
                  </div>
                  {activeSlide.place && onSelectPlace && (
                    <button
                      type="button"
                      onClick={() => onSelectPlace(activeSlide.place!)}
                      className="shrink-0 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25 cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4 space-y-2.5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h5 className="font-display text-base font-semibold text-white">
                  {media.videoTitle}
                </h5>
                {linkedVideoUrl && !youtubeEmbed && !directVideo && (
                  <a
                    href={linkedVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E4B65B] hover:underline shrink-0"
                  >
                    <span>Watch Video</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/80">
                {media.videoCaption}
              </p>
            </div>

            {slides.length > 1 && !youtubeEmbed && !directVideo && (
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-1.5">
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSlideIndex(idx);
                        setIsPlayingReel(true);
                      }}
                      aria-label={`Show reel frame ${idx + 1}: ${s.title}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === slideIndex % slides.length
                          ? 'w-5 bg-[#E4B65B]'
                          : 'w-2 bg-white/35 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setIsPlayingReel((prev) => !prev)}
                  className="text-xs font-semibold text-[#E4B65B] hover:underline cursor-pointer"
                >
                  {isPlayingReel ? 'Pause Reel' : 'Play Video Reel'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Recommended Features, Social Media Handles & Category Contact Info */}
        <div className="lg:col-span-7 flex flex-col justify-between p-5 space-y-5">
          {/* Recommended Essential Features */}
          <div>
            <h5 className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
              Essential Features in {category}
            </h5>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {media.recommendedFeatures.map((feat) => (
                <div
                  key={feat}
                  className="flex items-start gap-2 text-xs text-emerald-950/85 dark:text-emerald-100/85"
                >
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Social Media Handles & Pages */}
          <div className="border-t border-emerald-950/10 dark:border-emerald-100/10 pt-4">
            <div className="flex items-center justify-between gap-2">
              <h5 className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                Social Media Handles &amp; Pages
              </h5>
              <span className="text-[11px] text-emerald-950/60 dark:text-emerald-100/60">
                Follow for daily December 2026 updates
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {media.socialHandles.map((social) => (
                <a
                  key={social.platform}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 rounded-lg border border-emerald-950/10 dark:border-emerald-100/12 bg-[#F8F7F3]/70 dark:bg-[#0f1c16] px-3 py-2 text-xs transition-colors hover:border-[#C8922B]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {social.platform === 'Instagram' || social.platform === 'TikTok' ? (
                      <Camera className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                    ) : social.platform === 'Facebook' ? (
                      <Share2 className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                    ) : (
                      <Film className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#112219] dark:text-white">
                        {social.platform}: {social.handle}
                      </p>
                      <p className="truncate text-[11px] text-emerald-950/65 dark:text-emerald-100/65">
                        {social.pageName}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-950/45 dark:text-emerald-100/45" />
                </a>
              ))}
            </div>

            {listingHandles.length > 0 && (
              <p className="mt-2.5 text-[11px] text-emerald-950/70 dark:text-emerald-100/70">
                Partner handles:{' '}
                {listingHandles.map((lh, idx) => (
                  <span key={lh.name}>
                    <strong>{lh.name}</strong> ({lh.handle})
                    {idx < listingHandles.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </p>
            )}
          </div>

          {/* Direct Category Contact Info Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-emerald-950/10 dark:border-emerald-100/10 pt-4 text-xs">
            <div className="space-y-1 text-emerald-950/75 dark:text-emerald-100/75">
              <p className="flex items-center gap-1.5 font-medium text-[#112219] dark:text-white">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                <span>Fort Portal City Directory Desk · {category}</span>
              </p>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                <a
                  href={`tel:${MOMO_PAYMENT_INFO.internationalNumber.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1 hover:text-[#15803D] dark:hover:text-[#E4B65B]"
                >
                  <Phone className="h-3 w-3" />
                  <span className="font-mono-nums">{MOMO_PAYMENT_INFO.number}</span>
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href="mailto:dakandrea24@gmail.com"
                  className="inline-flex items-center gap-1 hover:text-[#15803D] dark:hover:text-[#E4B65B]"
                >
                  <Mail className="h-3 w-3" />
                  <span>dakandrea24@gmail.com</span>
                </a>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Globe className="h-3 w-3" />
                  <span>DAK Digital Uganda</span>
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`tel:${MOMO_PAYMENT_INFO.internationalNumber.replace(/\s+/g, '')}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3.5 py-1.5 text-xs font-semibold text-[#112219] dark:text-emerald-50 hover:border-[#C8922B] whitespace-nowrap"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Call {MOMO_PAYMENT_INFO.number}</span>
              </a>
              <a
                href={buildDakWhatsAppUrl(
                  `I want info, video showcase, or booking help for ${category}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Desk</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
