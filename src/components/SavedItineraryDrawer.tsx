import React, { useState } from 'react';
import { Bookmark, Check, Copy, Trash2, X } from 'lucide-react';
import { PlaceItem } from '../types';

interface SavedItineraryDrawerProps {
  open: boolean;
  onClose: () => void;
  savedPlaces: PlaceItem[];
  onRemovePlace: (placeId: string) => void;
  onSelectPlace: (place: PlaceItem) => void;
}

export const SavedItineraryDrawer: React.FC<SavedItineraryDrawerProps> = ({
  open,
  onClose,
  savedPlaces,
  onRemovePlace,
  onSelectPlace,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyItinerary = async () => {
    const summary = savedPlaces
      .map(
        (p, idx) =>
          `${idx + 1}. ${p.name} (${p.category}) - ${p.christmasOffer}\n   ${p.address}\n   Map: ${p.googleMapsUri}`
      )
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(
        `My Fort Portal Christmas 2026 Shortlist:\n\n${summary}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 border-l border-emerald-950/15 dark:border-emerald-100/15 shadow-2xl">
        <div className="flex items-center justify-between bg-[#123524] px-5 py-4 text-white">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#E4B65B]" />
            <h2 id="saved-drawer-title" className="font-display text-lg font-semibold">
              Saved Christmas Shortlist
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Saved Places"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {savedPlaces.length === 0 ? (
            <div className="rounded-xl border border-dashed border-emerald-950/20 dark:border-emerald-100/20 p-8 text-center">
              <Bookmark className="mx-auto h-8 w-8 text-[#C8922B]" />
              <p className="mt-3 font-display text-lg font-semibold">No saved places yet</p>
              <p className="mt-1 text-xs text-emerald-950/65 dark:text-emerald-100/65">
                Tap the bookmark icon on any lodge, restaurant, or salon to build your Fort Portal
                Christmas 2026 plan.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {savedPlaces.map((place) => (
                <div
                  key={place.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B]">
                      {place.category}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPlace(place);
                        onClose();
                      }}
                      className="mt-0.5 block truncate text-left text-sm font-semibold hover:underline cursor-pointer"
                    >
                      {place.name}
                    </button>
                    <p className="mt-1 text-xs text-emerald-950/70 dark:text-emerald-100/70 truncate">
                      {place.christmasOffer}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePlace(place.id)}
                    aria-label={`Remove ${place.name}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-emerald-950/60 dark:text-emerald-100/60 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {savedPlaces.length > 0 && (
          <div className="border-t border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
            <button
              type="button"
              onClick={() => void handleCopyItinerary()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#123524] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1b4a33] cursor-pointer"
            >
              {copied ? <Check className="h-4 w-4 text-[#E4B65B]" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Shortlist Copied!' : 'Copy Shareable Shortlist'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
