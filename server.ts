import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const FORT_PORTAL_COORDS = {
  latitude: 0.6546,
  longitude: 30.2745,
};

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
]);

interface ListingRecord {
  id: string;
  businessName: string;
  category: string;
  christmasOffer: string;
  phone: string;
  whatsapp: string;
  neighborhood: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: string;
}

interface InquiryRecord {
  id: string;
  placeName: string;
  guestName: string;
  partySize: number;
  visitDate: string;
  channel: 'whatsapp' | 'call';
  createdAt: string;
}

interface VenueMetricRecord {
  placeId: string;
  placeName: string;
  views: number;
  whatsappClicks: number;
  callClicks: number;
  lastUpdated: string;
}

const submittedListings: ListingRecord[] = [];
const recordedInquiries: InquiryRecord[] = [];
const venueMetrics = new Map<string, VenueMetricRecord>();

const SEO_ROUTES: Record<string, { title: string; description: string; h1: string }> = {
  '/': {
    title: 'Fort Portal City Top 15 Christmas Places 2026 | DAK Digital Guide',
    description:
      'Discover the top 15 verified lodges, 35k UGX Christmas restaurants, salons, boutiques & December 2026 events in Fort Portal City, Uganda.',
    h1: 'Fort Portal City Top 15 Christmas Places 2026',
  },
  '/lodges': {
    title: 'Best Christmas Lodges & Hotels in Fort Portal 2026 | DAK Digital',
    description:
      'Compare verified mountain lodges, resorts, and festive stay-and-dine Christmas 2026 packages in Fort Portal City with instant WhatsApp booking.',
    h1: 'Best Christmas Lodges & Hotels in Fort Portal City 2026',
  },
  '/restaurants': {
    title: 'Top Christmas Restaurants & 35k UGX Platters in Fort Portal 2026',
    description:
      'Find Fort Portal best Christmas dining spots, roast pork platters from 35k UGX, family feasts, and live WhatsApp table reservations.',
    h1: 'Top Christmas Restaurants & 35k UGX Platters in Fort Portal 2026',
  },
  '/salons': {
    title: 'Best Holiday Salons & Spa in Fort Portal City 2026 | DAK Digital',
    description:
      'Book Christmas braids from 35k UGX, festive hair styling, makeup, and spa appointments at top-rated Fort Portal beauty salons.',
    h1: 'Top Holiday Salons & Beauty Studios in Fort Portal 2026',
  },
  '/boutiques': {
    title: 'Top Christmas Boutiques, Outfits & Gift Hampers in Fort Portal 2026',
    description:
      'Shop Christmas outfits, festive hampers, cakes, and gifts across Fort Portal City boutiques with direct WhatsApp inquiries.',
    h1: 'Top Christmas Boutiques & Gift Shops in Fort Portal 2026',
  },
  '/attractions': {
    title: 'Fort Portal Christmas Attractions, Gardens & Markets 2026',
    description:
      'Explore Tooro Botanical Gardens, Amabeere Caves, crater lakes, and festive markets around Fort Portal City this December 2026.',
    h1: 'Fort Portal Christmas Attractions, Gardens & Markets 2026',
  },
  '/bakeries': {
    title: 'Christmas Cakes & Bakeries in Fort Portal City 2026 | DAK Digital',
    description:
      'Order custom Christmas cakes, pastries, corporate dessert hampers, and festive bakes from verified Fort Portal bakeries.',
    h1: 'Christmas Cakes & Bakeries in Fort Portal City 2026',
  },
  '/catering': {
    title: 'Festive Events, Tents & Outside Catering in Fort Portal 2026',
    description:
      'Book trusted Fort Portal Christmas outside catering, party tents, decorators, MCs, and sound systems via WhatsApp.',
    h1: 'Events, Tents & Outside Catering in Fort Portal 2026',
  },
  '/transport': {
    title: 'Fort Portal Car Hire, Airport Shuttles & Crater Lake Safaris 2026',
    description:
      'Reserve reliable 4x4 car rentals, Kibale transfers, and festive group transport in Fort Portal City.',
    h1: 'Car Hire, Airport Shuttles & Safaris in Fort Portal 2026',
  },
  '/supermarkets': {
    title: 'Supermarkets, Wines & Festive Drinks in Fort Portal City 2026',
    description:
      'Stock up on Christmas groceries, wines, spirits, and festive hampers from trusted Fort Portal supermarkets & liquor stores.',
    h1: 'Supermarkets, Wines & Festive Drinks in Fort Portal 2026',
  },
  '/photography': {
    title: 'Christmas Family Photographers & Studios in Fort Portal 2026',
    description:
      'Book festive family portraits, Christmas event photography, and drone video coverage in Fort Portal City.',
    h1: 'Christmas Photographers & Studios in Fort Portal 2026',
  },
  '/events': {
    title: 'December 2026 Christmas Events & Fireworks in Fort Portal City',
    description:
      'RSVP for Christmas Eve Gala Dinners, Midnight Mass at St. Johns Cathedral, and New Year Eve Fireworks at Boma Grounds Fort Portal.',
    h1: 'December 2026 Christmas Events in Fort Portal City',
  },
};

const CRAWLABLE_DEFAULT_PLACES = [
  'clouds-lodge-fort-portal',
  'fort-portal-highland-gardens',
  'tooro-botanical-gardens',
  'amabeere-caves-fort-portal',
  'st-johns-cathedral-kabarole',
  'boma-grounds-fort-portal',
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBaseOrigin(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function resolveRouteSeo(pathname: string): { title: string; description: string; h1: string } {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (SEO_ROUTES[cleanPath]) {
    return SEO_ROUTES[cleanPath];
  }
  if (cleanPath.startsWith('/place/')) {
    const rawSlug = cleanPath.slice('/place/'.length).split('/')[0] || '';
    const readableName = rawSlug
      .replace(/[^a-z0-9-]+/gi, ' ')
      .replace(/-/g, ' ')
      .trim()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
    const venueLabel = readableName || 'Featured Venue';
    return {
      title: `${venueLabel} | Fort Portal Christmas Places 2026`,
      description: `View Christmas 2026 offers, directions, reviews, and instant WhatsApp reservations for ${venueLabel} in Fort Portal City, Uganda.`,
      h1: `${venueLabel} — Fort Portal Christmas Guide 2026`,
    };
  }
  return SEO_ROUTES['/'];
}

function injectSeoHtml(html: string, req: express.Request): string {
  const origin = getBaseOrigin(req);
  const rawPathname = (req.originalUrl || req.url || '/').split('?')[0] || '/';
  const cleanPath = rawPathname === '/' ? '/' : rawPathname.replace(/\/+$/, '');
  const seo = resolveRouteSeo(cleanPath);
  const canonicalUrl = `${origin}${cleanPath}`;

  const safeTitle = escapeHtml(seo.title);
  const safeDesc = escapeHtml(seo.description);
  const safeCanonical = escapeHtml(canonicalUrl);
  const safeH1 = escapeHtml(seo.h1);

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    );

  const canonicalTags = `    <link rel="canonical" href="${safeCanonical}" />\n    <meta property="og:url" content="${safeCanonical}" />\n  </head>`;
  updated = updated.replace(/<\/head>/i, canonicalTags);

  const noscriptSummary = `<noscript><main style="max-width:780px;margin:2rem auto;font-family:sans-serif;padding:1rem;"><h1>${safeH1}</h1><p>${safeDesc}</p><nav><ul><li><a href="/">All Fort Portal Categories</a></li><li><a href="/lodges">Christmas Lodges &amp; Hotels</a></li><li><a href="/restaurants">35k UGX Restaurants</a></li><li><a href="/salons">Holiday Salons</a></li><li><a href="/boutiques">Christmas Boutiques</a></li><li><a href="/attractions">Attractions &amp; Markets</a></li><li><a href="/bakeries">Bakeries &amp; Cakes</a></li><li><a href="/catering">Events &amp; Catering</a></li><li><a href="/transport">Car Hire &amp; Safaris</a></li><li><a href="/supermarkets">Supermarkets &amp; Liquor</a></li><li><a href="/photography">Photographers &amp; Studios</a></li><li><a href="/events">December 2026 Events</a></li></ul></nav></main></noscript>`;
  updated = updated.replace(/<div id="root"><\/div>/i, `<div id="root"></div>${noscriptSummary}`);

  return updated;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please verify your Gemini API key in Settings > Secrets to use AI features.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI request quota reached momentarily. Please try again in a few moments.',
    };
  }
  return {
    status: 500,
    message: raw || 'An error occurred while communicating with Gemini.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/config', (_req, res) => {
    const googleMapsApiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ||
      process.env.GOOGLE_MAPS_API_KEY?.trim() ||
      '';
    res.json({ googleMapsApiKey });
  });

  app.post('/api/gemini/transcribe', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { base64Audio?: unknown; mimeType?: unknown };
    if (typeof body.base64Audio !== 'string' || body.base64Audio.length < 16) {
      res.status(400).json({ error: 'Valid audio recording data is required.' });
      return;
    }
    if (body.base64Audio.length > 10 * 1024 * 1024) {
      res.status(413).json({ error: 'Audio recording is too large. Keep clips under 60 seconds.' });
      return;
    }

    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.split(';')[0].trim() : 'audio/webm';
    const mimeType = ALLOWED_AUDIO_MIMES.has(rawMime) ? rawMime : 'audio/webm';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: body.base64Audio,
              },
            },
            {
              text: 'Transcribe this spoken search or travel request accurately in English. Return only the transcribed words without commentary.',
            },
          ],
        },
      });

      const transcript = (response.text ?? '').trim();
      res.json({ transcript });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/concierge', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as { query?: unknown; knownPlacesSummary?: unknown };
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (!query || query.length > 800) {
      res.status(400).json({ error: 'Please enter a festive question under 800 characters.' });
      return;
    }

    const contextNote =
      typeof body.knownPlacesSummary === 'string' && body.knownPlacesSummary.trim()
        ? `\n\nDiscovered Fort Portal venues currently loaded in the directory:\n${body.knownPlacesSummary.slice(0, 2500)}`
        : '';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are the Fort Portal City Christmas 2026 Concierge for DAK Digital Business Solutions. Help the visitor discover real, verified places to stay, dine, groom, shop, or celebrate Christmas 2026 in and around Fort Portal City, Uganda (Tooro Kingdom, near Kibale Forest & Crater Lakes). Be practical, warm, specific about neighbourhoods and travel tips, and suggest how to book via WhatsApp or visit.${contextNote}\n\nVisitor question: ${query}`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: FORT_PORTAL_COORDS,
            },
          },
        },
      });

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const mapLinks: Array<{ title: string; uri: string; reviewSnippets: string[] }> = [];

      for (const chunk of rawChunks) {
        const mapsData = (chunk as {
          maps?: {
            title?: string;
            uri?: string;
            placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
          };
        }).maps;
        if (mapsData?.uri) {
          const snippets = (mapsData.placeAnswerSources?.reviewSnippets ?? [])
            .map((s) => s.content?.trim())
            .filter((s): s is string => Boolean(s))
            .slice(0, 2);
          mapLinks.push({
            title: mapsData.title || 'View on Google Maps',
            uri: mapsData.uri,
            reviewSnippets: snippets,
          });
        }
      }

      res.json({
        answer: (response.text ?? '').trim(),
        mapLinks,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/gemini/seo-optimize', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      businessName?: unknown;
      category?: unknown;
      christmasOffer?: unknown;
      neighborhood?: unknown;
    };

    const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const christmasOffer = typeof body.christmasOffer === 'string' ? body.christmasOffer.trim() : '';
    const neighborhood = typeof body.neighborhood === 'string' ? body.neighborhood.trim() : 'Fort Portal City';

    if (!businessName || !category) {
      res.status(400).json({ error: 'Business name and category are required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: `Generate search-engine-optimized and conversion-focused listing copy for a Fort Portal City, Uganda business in the "Top 15 Christmas Places 2026" directory.\nBusiness: ${businessName}\nCategory: ${category}\nArea: ${neighborhood}\nSeasonal Offer: ${christmasOffer || 'Festive December 2026 special'}`,
        config: {
          systemInstruction:
            'You are a local Ugandan SEO and hospitality conversion strategist. Keep titles 45-60 characters, meta descriptions 125-155 characters, and action-oriented.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              seoTitle: { type: Type.STRING },
              metaDescription: { type: Type.STRING },
              persuasivePitch: { type: Type.STRING },
              targetKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              whatsappHook: { type: Type.STRING },
            },
            required: ['seoTitle', 'metaDescription', 'persuasivePitch', 'targetKeywords', 'whatsappHook'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.get('/api/listings', (_req, res) => {
    res.json({ listings: submittedListings });
  });

  app.post('/api/listings', (req, res) => {
    const body = req.body as Partial<ListingRecord>;
    const businessName = typeof body.businessName === 'string' ? body.businessName.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : whatsapp;
    const christmasOffer = typeof body.christmasOffer === 'string' ? body.christmasOffer.trim() : '';
    const neighborhood = typeof body.neighborhood === 'string' ? body.neighborhood.trim() : 'Fort Portal Central';

    if (!businessName || !category || !whatsapp) {
      res.status(400).json({ error: 'Business name, category, and WhatsApp number are required.' });
      return;
    }

    const record: ListingRecord = {
      id: `listing-${Date.now()}`,
      businessName: businessName.slice(0, 120),
      category: category.slice(0, 60),
      christmasOffer: christmasOffer.slice(0, 160) || 'December 2026 Festive Offer',
      phone: phone.slice(0, 30),
      whatsapp: whatsapp.slice(0, 30),
      neighborhood: neighborhood.slice(0, 80),
      seoTitle: typeof body.seoTitle === 'string' ? body.seoTitle.slice(0, 90) : undefined,
      seoDescription: typeof body.seoDescription === 'string' ? body.seoDescription.slice(0, 180) : undefined,
      createdAt: new Date().toISOString(),
    };

    submittedListings.unshift(record);
    res.status(201).json({ listing: record });
  });

  app.post('/api/inquiries', (req, res) => {
    const body = req.body as Partial<InquiryRecord>;
    const placeName = typeof body.placeName === 'string' ? body.placeName.trim() : '';
    const guestName = typeof body.guestName === 'string' ? body.guestName.trim() : 'Guest';
    const visitDate = typeof body.visitDate === 'string' ? body.visitDate.trim() : '2026-12-25';
    const partySize = typeof body.partySize === 'number' && Number.isFinite(body.partySize) ? Math.max(1, Math.min(50, body.partySize)) : 2;
    const channel = body.channel === 'call' ? 'call' : 'whatsapp';

    if (!placeName) {
      res.status(400).json({ error: 'Place name is required.' });
      return;
    }

    const record: InquiryRecord = {
      id: `inq-${Date.now()}`,
      placeName: placeName.slice(0, 120),
      guestName: guestName.slice(0, 80),
      partySize,
      visitDate: visitDate.slice(0, 30),
      channel,
      createdAt: new Date().toISOString(),
    };

    recordedInquiries.unshift(record);
    res.status(201).json({ inquiry: record });
  });

  app.post('/api/analytics/track', (req, res) => {
    const body = req.body as {
      placeId?: unknown;
      placeName?: unknown;
      eventType?: unknown;
    };
    const placeId = typeof body.placeId === 'string' ? body.placeId.trim().slice(0, 128) : '';
    const placeName = typeof body.placeName === 'string' ? body.placeName.trim().slice(0, 120) : '';
    const eventType =
      body.eventType === 'whatsapp' || body.eventType === 'call' ? body.eventType : 'view';

    if (!placeId || !placeName) {
      res.status(400).json({ error: 'placeId and placeName are required.' });
      return;
    }

    const existingMetric = venueMetrics.get(placeId) ?? {
      placeId,
      placeName,
      views: 0,
      whatsappClicks: 0,
      callClicks: 0,
      lastUpdated: new Date().toISOString(),
    };

    existingMetric.placeName = placeName;
    if (eventType === 'whatsapp') {
      existingMetric.whatsappClicks += 1;
    } else if (eventType === 'call') {
      existingMetric.callClicks += 1;
    } else {
      existingMetric.views += 1;
    }
    existingMetric.lastUpdated = new Date().toISOString();
    venueMetrics.set(placeId, existingMetric);

    res.status(201).json({ metric: existingMetric });
  });

  app.get('/api/analytics/summary', (_req, res) => {
    const venues = Array.from(venueMetrics.values()).sort(
      (a, b) =>
        b.whatsappClicks * 3 + b.callClicks * 2 + b.views - (a.whatsappClicks * 3 + a.callClicks * 2 + a.views)
    );
    const totals = venues.reduce(
      (acc, v) => ({
        views: acc.views + v.views,
        whatsappClicks: acc.whatsappClicks + v.whatsappClicks,
        callClicks: acc.callClicks + v.callClicks,
      }),
      { views: 0, whatsappClicks: 0, callClicks: 0 }
    );
    res.json({ totals, venues });
  });

  app.get('/robots.txt', (req, res) => {
    const origin = getBaseOrigin(req);
    const robots = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
    ].join('\n');
    res.type('text/plain').send(robots);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = getBaseOrigin(req);
    const today = new Date().toISOString().split('T')[0];

    const staticPaths = [
      { path: '/', priority: '1.0', changefreq: 'daily' },
      { path: '/lodges', priority: '0.9', changefreq: 'daily' },
      { path: '/restaurants', priority: '0.9', changefreq: 'daily' },
      { path: '/salons', priority: '0.9', changefreq: 'daily' },
      { path: '/boutiques', priority: '0.85', changefreq: 'daily' },
      { path: '/attractions', priority: '0.85', changefreq: 'daily' },
      { path: '/bakeries', priority: '0.85', changefreq: 'daily' },
      { path: '/catering', priority: '0.85', changefreq: 'daily' },
      { path: '/transport', priority: '0.85', changefreq: 'daily' },
      { path: '/supermarkets', priority: '0.85', changefreq: 'daily' },
      { path: '/photography', priority: '0.85', changefreq: 'daily' },
      { path: '/events', priority: '0.85', changefreq: 'daily' },
    ];

    const dynamicPlaceSlugs = new Set<string>(CRAWLABLE_DEFAULT_PLACES);
    for (const listing of submittedListings) {
      const slug = listing.businessName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      if (slug.length >= 2) dynamicPlaceSlugs.add(slug);
    }

    const placePaths = Array.from(dynamicPlaceSlugs).map((slug) => ({
      path: `/place/${slug}`,
      priority: '0.75',
      changefreq: 'weekly',
    }));

    const urlsXml = [...staticPaths, ...placePaths]
      .map(
        (entry) =>
          `  <url>\n    <loc>${escapeHtml(`${origin}${entry.path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const rawHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const seoHtml = injectSeoHtml(transformed, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(seoHtml);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath, { index: false }));
    app.get('*', (req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        const rawHtml = fs.readFileSync(indexFile, 'utf-8');
        const seoHtml = injectSeoHtml(rawHtml, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(seoHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fort Portal Christmas 2026 server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
