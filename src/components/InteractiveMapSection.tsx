import React, { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, Search, Star } from 'lucide-react';
import { FORT_PORTAL_CENTER } from '../data/editorialContent';
import { PlaceItem } from '../types';

interface InteractiveMapSectionProps {
  places: PlaceItem[];
  selectedPlace: PlaceItem | null;
  onSelectPlace: (place: PlaceItem) => void;
  onOpenDetail: (place: PlaceItem) => void;
  mapError: boolean;
}

interface PlaceMarkerItemProps {
  place: PlaceItem;
  isSelected: boolean;
  onSelect: (place: PlaceItem) => void;
  onOpenDetail: (place: PlaceItem) => void;
}

const PlaceMarkerItem: React.FC<PlaceMarkerItemProps> = ({
  place,
  isSelected,
  onSelect,
  onOpenDetail,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={isSelected ? '#E4B65B' : '#123524'}
          borderColor={isSelected ? '#112219' : '#E4B65B'}
          glyphColor={isSelected ? '#112219' : '#FFFFFF'}
          scale={isSelected ? 1.25 : 1.05}
        >
          <span className="text-[11px] font-bold">{place.rank}</span>
        </Pin>
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => onSelect(place)}>
          <div className="p-1 text-[#112219]">
            <p className="text-xs font-semibold text-[#A16D10]">
              #{place.rank} · {place.category}
            </p>
            <h4 className="mt-0.5 text-sm font-bold leading-snug">{place.name}</h4>
            <p className="mt-1 text-xs text-slate-600">{place.christmasOffer}</p>
            {place.rating !== null && (
              <p className="mt-1 flex items-center gap-1 text-xs font-medium">
                <Star className="h-3 w-3 fill-[#C8922B] text-[#C8922B]" />
                {place.rating.toFixed(1)} ({place.reviewCount})
              </p>
            )}
            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDetail(place)}
                className="rounded bg-[#123524] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#1b4a33] cursor-pointer"
              >
                View Details
              </button>
              <a
                href={place.googleMapsUri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline"
              >
                <span>Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface AutocompleteBoxProps {
  onFocusLocation: (location: { lat: number; lng: number }, label: string) => void;
}

const PlacesAutocompleteSearch: React.FC<AutocompleteBoxProps> = ({ onFocusLocation }) => {
  const placesLib = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [sessionToken, setSessionToken] =
    useState<google.maps.places.AutocompleteSessionToken | null>(null);

  useEffect(() => {
    if (placesLib && !sessionToken) {
      setSessionToken(new placesLib.AutocompleteSessionToken());
    }
  }, [placesLib, sessionToken]);

  useEffect(() => {
    if (!placesLib || !query.trim() || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const result = await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query,
          locationBias: {
            center: FORT_PORTAL_CENTER,
            radius: 25000,
          },
          sessionToken: sessionToken ?? undefined,
        });
        if (!cancelled) {
          setSuggestions(result.suggestions.slice(0, 5));
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) setSuggestions([]);
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, sessionToken]);

  const handleSelectSuggestion = async (suggestion: google.maps.places.AutocompleteSuggestion) => {
    const prediction = suggestion.placePrediction;
    if (!prediction || !placesLib) return;

    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName'] });
      if (place.location) {
        const lat =
          typeof place.location.lat === 'function'
            ? place.location.lat()
            : Number(place.location.lat);
        const lng =
          typeof place.location.lng === 'function'
            ? place.location.lng()
            : Number(place.location.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          onFocusLocation({ lat, lng }, place.displayName || query);
        }
      }
      setQuery(prediction.text.text);
      setSuggestions([]);
      setSessionToken(new placesLib.AutocompleteSessionToken());
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2">
        <Search className="h-4 w-4 shrink-0 text-emerald-900/50 dark:text-emerald-200/50" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Jump to a street or venue in Fort Portal..."
          aria-label="Autocomplete search on Fort Portal map"
          className="w-full bg-transparent text-xs sm:text-sm text-[#112219] dark:text-emerald-50 placeholder:text-emerald-950/45 dark:placeholder:text-emerald-200/45 focus:outline-none"
        />
      </div>

      {suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] shadow-lg">
          {suggestions.map((item, idx) => {
            const label = item.placePrediction?.text.text;
            if (!label) return null;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => void handleSelectSuggestion(item)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-[#112219] dark:text-emerald-50 hover:bg-emerald-950/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#15803D] dark:text-[#E4B65B]" />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

const MapCameraController: React.FC<{ focusTarget: { lat: number; lng: number } | null }> = ({
  focusTarget,
}) => {
  const map = useMap();

  useEffect(() => {
    if (map && focusTarget) {
      map.panTo(focusTarget);
      map.setZoom(15);
    }
  }, [map, focusTarget]);

  return null;
};

export const InteractiveMapSection: React.FC<InteractiveMapSectionProps> = ({
  places,
  selectedPlace,
  onSelectPlace,
  onOpenDetail,
  mapError,
}) => {
  const [focusTarget, setFocusTarget] = useState<{ lat: number; lng: number } | null>(null);
  const [focusedLabel, setFocusedLabel] = useState<string | null>(null);

  const handleSelectHighlight = useCallback(
    (place: PlaceItem) => {
      onSelectPlace(place);
      setFocusTarget(place.location);
      setFocusedLabel(place.name);
    },
    [onSelectPlace]
  );

  return (
    <section
      id="map-explorer"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      aria-labelledby="map-section-heading"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
            Fort Portal City Geo-Guide
          </p>
          <h2
            id="map-section-heading"
            className="font-display mt-1 text-2xl sm:text-3xl font-semibold text-[#112219] dark:text-white text-balance"
          >
            Interactive Map & Nearby Highlights
          </h2>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            'Fort Portal City Uganda'
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline whitespace-nowrap shrink-0"
        >
          <Navigation className="h-4 w-4" />
          <span>Open Full Map in Google Maps</span>
        </a>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        {/* Map Viewport (8 cols) */}
        <div className="lg:col-span-8 overflow-hidden rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-emerald-950/5 dark:bg-[#13221B] min-h-[420px]">
          {mapError ? (
            <div className="flex h-[440px] flex-col items-center justify-center p-8 text-center">
              <MapPin className="h-8 w-8 text-[#C8922B]" />
              <h3 className="mt-3 font-display text-lg font-semibold text-[#112219] dark:text-white">
                Interactive Map Unavailable
              </h3>
              <p className="mt-2 max-w-md text-sm text-emerald-950/70 dark:text-emerald-100/70">
                Google Maps could not initialize in this preview. You can still browse every venue
                in Nearby Highlights and open directions directly in Google Maps.
              </p>
            </div>
          ) : (
            <div className="h-[460px] w-full">
              <GoogleMap
                mapId="DEMO_MAP_ID"
                defaultCenter={FORT_PORTAL_CENTER}
                defaultZoom={13}
                gestureHandling="greedy"
                internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                style={{ width: '100%', height: '100%' }}
              >
                <MapCameraController focusTarget={focusTarget} />
                {places.map((place) => (
                  <PlaceMarkerItem
                    key={place.id}
                    place={place}
                    isSelected={selectedPlace?.id === place.id}
                    onSelect={handleSelectHighlight}
                    onOpenDetail={onOpenDetail}
                  />
                ))}
              </GoogleMap>
            </div>
          )}
        </div>

        {/* Nearby Highlights Sidebar (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#112219] dark:text-white">
              Nearby Highlights
            </h3>
            <p className="mt-1 text-xs text-emerald-950/65 dark:text-emerald-100/65">
              Tap a venue to center the map or search any Fort Portal landmark.
            </p>

            <div className="mt-3.5">
              <PlacesAutocompleteSearch
                onFocusLocation={(loc, label) => {
                  setFocusTarget(loc);
                  setFocusedLabel(label);
                }}
              />
            </div>

            {focusedLabel && (
              <p className="mt-2 text-xs font-medium text-[#15803D] dark:text-[#E4B65B]">
                Centered on: {focusedLabel}
              </p>
            )}

            <div className="mt-4 divide-y divide-emerald-950/10 dark:divide-emerald-100/10 max-h-[310px] overflow-y-auto pr-1">
              {places.length === 0 ? (
                <p className="py-4 text-xs leading-relaxed text-emerald-950/65 dark:text-emerald-100/65">
                  No businesses pinned yet. Only admin-approved listings appear here — search any
                  Fort Portal street above or add a business via Admin.
                </p>
              ) : (
                places.slice(0, 6).map((place) => {
                  const active = selectedPlace?.id === place.id;
                  return (
                    <div key={place.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectHighlight(place)}
                          className={`text-left text-sm font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'text-[#15803D] dark:text-[#E4B65B]'
                              : 'text-[#112219] dark:text-white hover:text-[#15803D] dark:hover:text-[#E4B65B]'
                          }`}
                        >
                          {place.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDetail(place)}
                          className="shrink-0 text-xs font-semibold text-[#A16D10] dark:text-[#E4B65B] hover:underline cursor-pointer"
                        >
                          Details
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-emerald-950/65 dark:text-emerald-100/65">
                        {place.category} ·{' '}
                        <span className="font-mono-nums">{place.distanceKm} km</span> ·{' '}
                        <span className="text-[#15803D] dark:text-emerald-300 font-medium">
                          {place.christmasOffer}
                        </span>
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
};
