import React, { useState } from 'react';
import {
  Bookmark,
  Camera,
  Car,
  FileText,
  Globe,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShoppingBag,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import { getCategoryButtonConfig, getCategoryImage } from '../data/editorialContent';
import { PlaceItem } from '../types';
import { VenueImage } from './VenueImage';

interface PlaceCardProps {
  place: PlaceItem;
  isSaved: boolean;
  onToggleSave: (placeId: string) => void;
  onSelectPlace: (place: PlaceItem) => void;
  onBookWhatsApp: (place: PlaceItem) => void;
  onTrackCall?: (place: PlaceItem) => void;
}

function getSecondaryIcon(kind: ReturnType<typeof getCategoryButtonConfig>['secondaryKind']) {
  switch (kind) {
    case 'website':
      return Globe;
    case 'menu':
      return FileText;
    case 'shop':
      return ShoppingBag;
    case 'directions':
      return Navigation;
    case 'fleet':
      return Car;
    case 'portfolio':
      return Camera;
    case 'services':
    default:
      return Sparkles;
  }
}

export const PlaceCard: React.FC<PlaceCardProps> = ({
  place,
  isSaved,
  onToggleSave,
  onSelectPlace,
  onBookWhatsApp,
  onTrackCall,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const btnConfig = getCategoryButtonConfig(place.category);
  const SecondaryIcon = getSecondaryIcon(btnConfig.secondaryKind);
  const topFeatures = place.amenities.slice(0, 3);

  return (
    <article
      className="group flex flex-col overflow-hidden rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* 4:3 Media Header */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-emerald-950/10 dark:bg-emerald-950">
        {!imgFailed ? (
          <VenueImage
            src={place.imageUrl}
            fallbackSrc={getCategoryImage(place.category)}
            alt={`${place.name} in Fort Portal City - ${place.category}`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#123524] to-[#1e4d35] p-6 text-center text-white">
            <Utensils className="h-7 w-7 text-[#E4B65B]" />
            <span className="mt-2 font-display text-base font-medium">{place.name}</span>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
        />

        {/* Top-right Save Toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(place.id);
          }}
          aria-label={isSaved ? `Remove ${place.name} from saved places` : `Save ${place.name}`}
          aria-pressed={isSaved}
          className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B65B] cursor-pointer"
        >
          <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[#E4B65B] text-[#E4B65B]' : 'text-white'}`} />
        </button>

        {/* Bottom media caption strip */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 text-xs text-white">
          <span className="font-mono-nums font-semibold text-[#E4B65B]">
            #{String(place.rank).padStart(2, '0')} Top Pick
          </span>
          <span className="truncate font-medium text-emerald-50">{place.christmasOffer}</span>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        {/* Zero-Pill Metadata Line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-950/65 dark:text-emerald-100/65">
          {place.paidTier === 'sponsor' ? (
            <>
              <span className="font-semibold text-[#15803D] dark:text-[#E4B65B]">
                Category Sponsor
              </span>
              <span aria-hidden="true">·</span>
            </>
          ) : place.isGoldFeatured ? (
            <>
              <span className="font-semibold text-[#A16D10] dark:text-[#E4B65B]">Featured Gold</span>
              <span aria-hidden="true">·</span>
            </>
          ) : null}
          <span>{place.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-nums">{place.distanceKm} km</span>
          {place.rating !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-nums font-semibold text-[#112219] dark:text-emerald-50">
                <Star className="h-3.5 w-3.5 fill-[#C8922B] text-[#C8922B]" />
                {place.rating.toFixed(1)} ({place.reviewCount})
              </span>
            </>
          )}
        </div>

        {/* Title */}
        <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-[#112219] dark:text-white">
          <button
            type="button"
            onClick={() => onSelectPlace(place)}
            className="text-left hover:text-[#15803D] dark:hover:text-[#E4B65B] focus-visible:outline-none focus-visible:underline cursor-pointer"
          >
            {place.name}
          </button>
        </h3>

        {/* Address */}
        <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-950/65 dark:text-emerald-100/65">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
          <span className="truncate">{place.address}</span>
        </p>

        {/* Description */}
        <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
          {place.editorialSummary}
        </p>

        {/* Key Recommended Service Features (clean unboxed metadata line) */}
        {topFeatures.length > 0 && (
          <p className="mt-2.5 truncate text-[11px] font-medium text-[#15803D] dark:text-[#E4B65B]">
            {topFeatures.join(' · ')}
          </p>
        )}

        {/* Category-Tailored Action Buttons System */}
        <div className="mt-auto pt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onBookWhatsApp(place)}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#166534] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>{btnConfig.whatsappLabel}</span>
          </button>

          {place.phone && (
            <a
              href={`tel:${place.phone.replace(/\s+/g, '')}`}
              onClick={() => onTrackCall?.(place)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3 py-2 text-xs font-semibold text-[#112219] dark:text-emerald-50 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] whitespace-nowrap shrink-0"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" />
              <span>Call</span>
            </a>
          )}

          {place.websiteUrl && btnConfig.secondaryKind === 'website' ? (
            <a
              href={place.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3 py-2 text-xs font-semibold text-[#112219] dark:text-emerald-50 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] whitespace-nowrap shrink-0"
            >
              <SecondaryIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{btnConfig.secondaryLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onSelectPlace(place)}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3 py-2 text-xs font-semibold text-[#112219] dark:text-emerald-50 transition-colors hover:bg-emerald-950/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8922B] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SecondaryIcon className="h-3.5 w-3.5 shrink-0" />
              <span>{btnConfig.secondaryLabel}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

