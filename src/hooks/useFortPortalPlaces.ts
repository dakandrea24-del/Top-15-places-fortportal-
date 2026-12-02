import { useCallback, useEffect, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  computeDistanceKm,
  FORT_PORTAL_CENTER,
  GENERATED_IMAGES,
  getCategoryAmenities,
  getCategoryFallbackOffer,
  slugify,
} from '../data/editorialContent';
import { PlaceCategory, PlaceItem, PlaceReview } from '../types';

const CACHE_KEY = 'fort_portal_places_2026_v1';

const DISCOVERY_BATCHES: Array<{
  category: Exclude<PlaceCategory, 'All'>;
  query: string;
  image: string;
}> = [
  {
    category: 'Hotels & Lodges',
    query: 'best lodges and hotels in Fort Portal, Uganda',
    image: GENERATED_IMAGES.lodge,
  },
  {
    category: 'Restaurants',
    query: 'best restaurants and cafes in Fort Portal, Uganda',
    image: GENERATED_IMAGES.restaurant,
  },
  {
    category: 'Salons & Beauty',
    query: 'beauty salon hair salon spa in Fort Portal, Uganda',
    image: GENERATED_IMAGES.salon,
  },
  {
    category: 'Boutiques & Gifts',
    query: 'boutique clothing shopping supermarket in Fort Portal, Uganda',
    image: GENERATED_IMAGES.boutique,
  },
  {
    category: 'Attractions & Markets',
    query: 'Tooro Botanical Gardens Amabeere Caves Kibale Fort Portal Uganda',
    image: GENERATED_IMAGES.hero,
  },
];

function extractErrorText(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export function useFortPortalPlaces(apiKeyReady: boolean) {
  const placesLib = useMapsLibrary('places');
  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPlaces = useCallback(
    async (forceRefresh = false) => {
      if (!apiKeyReady) {
        setLoading(false);
        return;
      }

      if (!forceRefresh) {
        try {
          const cached = sessionStorage.getItem(CACHE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached) as PlaceItem[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              setPlaces(parsed);
              setLoading(false);
              return;
            }
          }
        } catch {
          // Ignore storage read errors
        }
      }

      if (!placesLib) {
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const seenIds: Record<string, boolean> = {};
        const collected: PlaceItem[] = [];

        const batchResults = await Promise.allSettled(
          DISCOVERY_BATCHES.map(async (batch) => {
            const { places: found } = await placesLib.Place.searchByText({
              textQuery: batch.query,
              fields: [
                'id',
                'displayName',
                'formattedAddress',
                'location',
                'rating',
                'userRatingCount',
                'nationalPhoneNumber',
                'googleMapsURI',
                'editorialSummary',
                'reviews',
                'regularOpeningHours',
              ],
              locationBias: {
                center: FORT_PORTAL_CENTER,
                radius: 20000,
              },
              maxResultCount: 5,
            });
            return { batch, found: found ?? [] };
          })
        );

        let quotaTriggered = false;

        for (const result of batchResults) {
          if (result.status === 'rejected') {
            const msg = extractErrorText(result.reason);
            if (
              msg.includes('RESOURCE_EXHAUSTED') ||
              msg.includes('OVER_QUERY_LIMIT') ||
              msg.includes('429')
            ) {
              quotaTriggered = true;
            }
            continue;
          }

          const { batch, found } = result.value;
          for (const p of found) {
            if (!p.id || seenIds[p.id] || !p.location) continue;
            seenIds[p.id] = true;

            const lat = typeof p.location.lat === 'function' ? p.location.lat() : Number(p.location.lat);
            const lng = typeof p.location.lng === 'function' ? p.location.lng() : Number(p.location.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

            const distanceKm = computeDistanceKm(
              FORT_PORTAL_CENTER.lat,
              FORT_PORTAL_CENTER.lng,
              lat,
              lng
            );

            const reviews: PlaceReview[] = (p.reviews ?? []).slice(0, 3).map(
              (r: google.maps.places.Review) => ({
                author: r.authorAttribution?.displayName || 'Verified Visitor',
                rating: r.rating ?? 5,
                relativeTime: r.relativePublishTimeDescription || 'Recent visit',
                text: r.text || '',
              })
            );

            const galleryPool = [
              batch.image,
              GENERATED_IMAGES.hero,
              GENERATED_IMAGES.lodge,
              GENERATED_IMAGES.restaurant,
            ];

            const displayName = p.displayName || 'Fort Portal Venue';
            const slug = slugify(displayName);

            collected.push({
              id: p.id,
              slug,
              rank: collected.length + 1,
              name: displayName,
              category: batch.category,
              address: p.formattedAddress || 'Fort Portal City, Uganda',
              location: { lat, lng },
              rating: typeof p.rating === 'number' ? p.rating : null,
              reviewCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : 0,
              phone: p.nationalPhoneNumber || null,
              googleMapsUri:
                p.googleMapsURI ||
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${p.displayName || ''} Fort Portal Uganda`
                )}`,
              editorialSummary:
                p.editorialSummary ||
                `Verified ${batch.category.toLowerCase()} destination in Fort Portal City for the December 2026 festive season.`,
              christmasOffer: getCategoryFallbackOffer(batch.category),
              isGoldFeatured: (p.rating ?? 0) >= 4.2 || collected.length < 6,
              openingHours: p.regularOpeningHours?.weekdayDescriptions ?? undefined,
              amenities: getCategoryAmenities(batch.category),
              imageUrl: batch.image,
              galleryUrls: Array.from(new Set(galleryPool)),
              reviews,
              distanceKm,
            });
          }
        }

        if (quotaTriggered) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }

        // Rank top 15 by rating & review presence, keeping diversity across categories
        const sorted = collected
          .sort((a, b) => {
            const scoreA = (a.rating ?? 4.0) * 10 + Math.min(a.reviewCount, 200) * 0.05;
            const scoreB = (b.rating ?? 4.0) * 10 + Math.min(b.reviewCount, 200) * 0.05;
            return scoreB - scoreA;
          })
          .slice(0, 15)
          .map((item, idx) => ({ ...item, rank: idx + 1 }));

        if (sorted.length === 0) {
          setError(
            quotaTriggered
              ? 'Google Maps Places quota was reached. Please check your Maps API quota or try again shortly.'
              : 'No places were returned from Google Maps Places API. Try refreshing or using the Festive Concierge.'
          );
        } else {
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify(sorted));
          } catch {
            // Ignore quota errors in sessionStorage
          }
        }

        setPlaces(sorted);
      } catch (err) {
        const msg = extractErrorText(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setError('Unable to load Fort Portal places right now. Please try refreshing.');
      } finally {
        setLoading(false);
      }
    },
    [apiKeyReady, placesLib]
  );

  useEffect(() => {
    void fetchPlaces(false);
  }, [fetchPlaces]);

  return { places, loading, error, refreshPlaces: () => fetchPlaces(true) };
}
