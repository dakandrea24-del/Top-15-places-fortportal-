import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Loader2,
  LogIn,
  LogOut,
  MessageCircle,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildDakWhatsAppUrl,
  BUSINESS_CATEGORIES,
  getCategoryImage,
  isValidHttpOrLocalImage,
  LISTING_TIERS,
  MAX_LISTINGS_PER_CATEGORY,
  MOMO_PAYMENT_INFO,
  slugify,
} from '../data/editorialContent';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  ListingTier,
  PaidListing,
  PlaceCategory,
  SeoOptimizationResult,
} from '../types';
import { GalleryPhotoPicker } from './GalleryPhotoPicker';
import { VenueImage } from './VenueImage';

interface GetListedModalProps {
  open: boolean;
  onClose: () => void;
}

export const GetListedModal: React.FC<GetListedModalProps> = ({ open, onClose }) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<'submit' | 'mine'>('submit');

  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<Exclude<PlaceCategory, 'All'>>('Restaurants');
  const [neighborhood, setNeighborhood] = useState('Fort Portal Central');
  const [christmasOffer, setChristmasOffer] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [openingHours, setOpeningHours] = useState('Mon–Sun: 8:00 AM – 11:00 PM');
  const [amenitiesInput, setAmenitiesInput] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [selectedTier, setSelectedTier] = useState<ListingTier>('gold');
  const [paymentReference, setPaymentReference] = useState('');

  const [seoData, setSeoData] = useState<SeoOptimizationResult | null>(null);
  const [optimizing, setOptimizing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedListing, setSubmittedListing] = useState<{
    name: string;
    tierLabel: string;
    slug: string;
    paymentRef?: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myListings, setMyListings] = useState<PaidListing[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open || !user || !user.emailVerified) {
      setMyListings([]);
      return;
    }

    const q = query(collection(db, 'listings'), where('ownerUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: PaidListing[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaidListing, 'id'>),
        }));
        setMyListings(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'listings');
      }
    );

    return () => unsub();
  }, [open, user]);

  if (!open) return null;

  const activeTierObj =
    LISTING_TIERS.find((t) => t.id === selectedTier) ?? LISTING_TIERS[1];

  const handleGoogleSignIn = async () => {
    setError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGenerateSeo = async () => {
    if (!businessName.trim()) {
      setError('Enter your business name first to generate an SEO snippet.');
      return;
    }
    setError(null);
    setOptimizing(true);
    try {
      const response = await fetch('/api/gemini/seo-optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          category,
          neighborhood,
          christmasOffer,
        }),
      });
      const payload = (await response.json()) as SeoOptimizationResult & { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || 'Could not generate SEO snippet.');
      }
      setSeoData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to optimize listing copy.');
    } finally {
      setOptimizing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      setError('Please sign in with a verified Google account first to submit your listing.');
      return;
    }

    const cleanName = businessName.trim().slice(0, 120);
    const cleanArea = (neighborhood.trim() || 'Fort Portal Central').slice(0, 100);
    const cleanOffer = (christmasOffer.trim() || 'December 2026 Festive Special').slice(0, 180);
    const cleanWhatsapp = whatsapp.trim().slice(0, 30);
    const cleanRef = paymentReference.trim().slice(0, 120);
    const cleanDesc = description.trim().slice(0, 1000);
    const cleanHours = openingHours.trim().slice(0, 160);
    const cleanCover = isValidHttpOrLocalImage(imageUrl) ? imageUrl.trim().slice(0, 500) : '';

    const parsedAmenities = amenitiesInput
      .split(',')
      .map((item) => item.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);

    const parsedGallery = galleryUrls
      .map((item) => item.trim())
      .filter((item) => isValidHttpOrLocalImage(item))
      .map((item) => item.slice(0, 500))
      .slice(0, 6);

    if (cleanName.length < 2) {
      setError('Business name must be at least 2 characters.');
      return;
    }
    if (cleanArea.length < 2) {
      setError('Neighborhood / Road must be at least 2 characters.');
      return;
    }
    if (cleanOffer.length < 3) {
      setError('Christmas offer must be at least 3 characters.');
      return;
    }
    if (cleanWhatsapp.length < 7) {
      setError('Enter a valid WhatsApp booking number (e.g. +256 7XX XXX XXX).');
      return;
    }

    const listingId = `listing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const slug = slugify(`${cleanName}-${listingId.slice(-4)}`);
    const defaultRank = selectedTier === 'sponsor' ? 1 : selectedTier === 'gold' ? 4 : 10;

    const docPayload: Record<string, unknown> = {
      ownerUid: user.uid,
      businessName: cleanName,
      slug,
      category,
      neighborhood: cleanArea,
      christmasOffer: cleanOffer,
      whatsapp: cleanWhatsapp,
      phone: cleanWhatsapp,
      tier: activeTierObj.id,
      tierPriceUgx: activeTierObj.priceUgx,
      status: 'pending',
      rank: defaultRank,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (cleanRef) docPayload.paymentReference = cleanRef;
    if (seoData?.seoTitle?.trim()) docPayload.seoTitle = seoData.seoTitle.trim().slice(0, 100);
    if (seoData?.metaDescription?.trim()) {
      docPayload.seoDescription = seoData.metaDescription.trim().slice(0, 200);
    }
    if (cleanDesc) docPayload.description = cleanDesc;
    if (cleanHours) docPayload.openingHours = cleanHours;
    if (parsedAmenities.length > 0) docPayload.amenities = parsedAmenities;
    if (cleanCover) docPayload.imageUrl = cleanCover;
    if (parsedGallery.length > 0) docPayload.galleryUrls = parsedGallery;

    setError(null);
    setSubmitting(true);
    try {
      await setDoc(doc(db, 'listings', listingId), docPayload);
      setSubmittedListing({
        name: cleanName,
        tierLabel: activeTierObj.priceLabel,
        slug,
        paymentRef: cleanRef || undefined,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `listings/${listingId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmittedListing(null);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="get-listed-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-emerald-950/10 dark:border-emerald-100/10 bg-[#123524] px-6 py-4 text-white">
          <div>
            <h2 id="get-listed-title" className="font-display text-xl font-semibold">
              List Your Fort Portal Business (Christmas 2026)
            </h2>
            <p className="text-xs text-emerald-100/80">
              Add your details, photos & MoMo payment reference or WhatsApp DAK Digital on{' '}
              {MOMO_PAYMENT_INFO.number}.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close Get Listed modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Auth & Tab Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] px-6 py-3">
          {user ? (
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-emerald-950/80 dark:text-emerald-100/85">
                Signed in as <strong>{user.email}</strong>
              </span>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-950/15 dark:border-emerald-100/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-emerald-950/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs">
              <span className="text-emerald-950/75 dark:text-emerald-100/75">
                Sign in with Google to submit & track your business listing
              </span>
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#123524] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a4932] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LogIn className="h-3.5 w-3.5" />
                )}
                <span>Sign in with Google</span>
              </button>
            </div>
          )}

          {user && (
            <div className="flex items-center gap-1 rounded-lg bg-emerald-950/5 dark:bg-white/5 p-1 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('submit')}
                className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                  activeTab === 'submit'
                    ? 'bg-white dark:bg-[#0b1410] text-[#112219] dark:text-[#E4B65B]'
                    : 'text-emerald-950/70 dark:text-emerald-100/70'
                }`}
              >
                New Listing
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mine')}
                className={`rounded-md px-3 py-1 font-semibold cursor-pointer ${
                  activeTab === 'mine'
                    ? 'bg-white dark:bg-[#0b1410] text-[#112219] dark:text-[#E4B65B]'
                    : 'text-emerald-950/70 dark:text-emerald-100/70'
                }`}
              >
                My Submissions ({myListings.length})
              </button>
            </div>
          )}
        </div>

        {activeTab === 'mine' && user ? (
          <div className="space-y-3 p-6">
            {myListings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-950/20 dark:border-emerald-100/20 p-8 text-center text-sm text-emerald-950/70 dark:text-emerald-100/70">
                You haven&apos;t submitted a listing yet. Switch to New Listing to claim your Top 15
                Christmas spot.
              </div>
            ) : (
              myListings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3 rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <VenueImage
                      src={item.imageUrl || getCategoryImage(item.category)}
                      fallbackSrc={getCategoryImage(item.category)}
                      alt={item.businessName}
                      className="h-16 w-20 shrink-0 rounded-lg object-cover bg-emerald-950/10"
                    />
                    <div>
                      <p className="font-display text-lg font-semibold">{item.businessName}</p>
                      <p className="text-xs text-emerald-950/70 dark:text-emerald-100/70">
                        {item.category} · {item.neighborhood} ·{' '}
                        <span className="font-mono-nums font-semibold">
                          {item.tierPriceUgx.toLocaleString()} UGX
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-emerald-950/80 dark:text-emerald-100/80">
                        Offer: {item.christmasOffer}
                      </p>
                      {item.paymentReference && (
                        <p className="mt-0.5 font-mono-nums text-[11px] text-emerald-950/60 dark:text-emerald-100/60">
                          MoMo Ref: {item.paymentReference}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold uppercase ${
                        item.status === 'approved'
                          ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-300'
                          : item.status === 'rejected'
                          ? 'bg-rose-700/15 text-rose-700 dark:text-rose-300'
                          : 'bg-amber-600/15 text-amber-800 dark:text-[#E4B65B]'
                      }`}
                    >
                      {item.status === 'pending' && <Clock className="h-3.5 w-3.5" />}
                      {item.status}
                    </span>
                    <a
                      href={buildDakWhatsAppUrl(
                        `following up on my listing "${item.businessName}" (${item.tierPriceUgx.toLocaleString()} UGX${
                          item.paymentReference ? `, MoMo Ref: ${item.paymentReference}` : ''
                        }).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-[#15803D]/30 px-2.5 py-1 text-xs font-semibold text-[#15803D] dark:text-[#E4B65B] hover:bg-[#15803D]/10"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp DAK Digital</span>
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : submittedListing ? (
          <div className="p-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[#15803D] dark:text-[#E4B65B]" />
            <h3 className="font-display mt-3 text-2xl font-semibold text-[#112219] dark:text-white">
              Listing Saved for Verification
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-emerald-950/75 dark:text-emerald-100/75">
              <strong>{submittedListing.name}</strong> ({submittedListing.tierLabel}) is now stored in
              our directory queue. Once DAK Digital confirms your Mobile Money payment to{' '}
              <strong className="font-mono-nums">{MOMO_PAYMENT_INFO.number}</strong>, it goes live
              at <span className="font-mono-nums">/place/{submittedListing.slug}</span>.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={buildDakWhatsAppUrl(
                  `I just submitted "${submittedListing.name}" (${submittedListing.tierLabel})${
                    submittedListing.paymentRef
                      ? ` with MoMo Ref ${submittedListing.paymentRef}`
                      : ''
                  } and would like to send extra photos or confirm approval.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp DAK Digital ({MOMO_PAYMENT_INFO.number})</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedListing(null);
                  setActiveTab('mine');
                }}
                className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-5 py-2.5 text-sm font-semibold hover:bg-emerald-950/5 cursor-pointer"
              >
                View My Submissions
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg bg-[#123524] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4932] cursor-pointer"
              >
                Return to Guide
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5 p-6">
            {/* Step 1: Select Listing Package */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                1. Choose Your December 2026 Placement Tier
              </p>
              <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                {LISTING_TIERS.map((tier) => {
                  const active = selectedTier === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTier(tier.id)}
                      className={`flex flex-col rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#C8922B] bg-[#C8922B]/10 ring-2 ring-[#C8922B]/30'
                          : 'border-emerald-950/10 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] hover:border-[#C8922B]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-[#A16D10] dark:text-[#E4B65B]">
                          {tier.badgeText}
                        </span>
                        {active && <Check className="h-4 w-4 text-[#15803D] dark:text-[#E4B65B]" />}
                      </div>
                      <p className="mt-1 font-display text-base font-semibold">{tier.name}</p>
                      <p className="mt-0.5 font-mono-nums text-lg font-bold text-[#123524] dark:text-white">
                        {tier.priceLabel}
                      </p>
                      <p className="mt-1.5 text-[11px] leading-snug text-emerald-950/75 dark:text-emerald-100/75">
                        {tier.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Core Business Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="biz-name" className="block text-xs font-semibold mb-1.5">
                  Business Name *
                </label>
                <input
                  id="biz-name"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Rwenzori View Bistro"
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                />
              </div>

              <div>
                <label htmlFor="biz-cat" className="block text-xs font-semibold mb-1.5">
                  Category *
                </label>
                <select
                  id="biz-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Exclude<PlaceCategory, 'All'>)}
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                >
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-emerald-950/65 dark:text-emerald-100/65">
                  Up to {MAX_LISTINGS_PER_CATEGORY} verified businesses featured per category.
                </p>
              </div>

              <div>
                <label htmlFor="biz-area" className="block text-xs font-semibold mb-1.5">
                  Fort Portal Area / Road *
                </label>
                <input
                  id="biz-area"
                  type="text"
                  required
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="e.g. Boma / Lugard Road / Crater Lakes"
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                />
              </div>

              <div>
                <label htmlFor="biz-whatsapp" className="block text-xs font-semibold mb-1.5">
                  Business WhatsApp / Call Number *
                </label>
                <input
                  id="biz-whatsapp"
                  type="tel"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+256 7XX XXX XXX"
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="biz-offer" className="block text-xs font-semibold mb-1.5">
                Christmas 2026 Special Offer *
              </label>
              <input
                id="biz-offer"
                type="text"
                required
                value={christmasOffer}
                onChange={(e) => setChristmasOffer(e.target.value)}
                placeholder="e.g. 35k UGX Roast Pork & Chapati Platter or 15% Off Holiday Stays"
                className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
              />
            </div>

            {/* Step 3: Venue Details & Images */}
            <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4 space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                <ImageIcon className="h-4 w-4" />
                <span>2. Venue Details & Photos</span>
              </div>

              <div>
                <label htmlFor="biz-desc" className="block text-xs font-semibold mb-1">
                  Full Business Description (Shown on Venue Page)
                </label>
                <textarea
                  id="biz-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your menu, rooms, styling packages, ambience, and why guests should visit this Christmas..."
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="biz-hours" className="block text-xs font-semibold mb-1">
                    December Opening Hours
                  </label>
                  <input
                    id="biz-hours"
                    type="text"
                    value={openingHours}
                    onChange={(e) => setOpeningHours(e.target.value)}
                    placeholder="e.g. Daily 8:00 AM – 11:00 PM"
                    className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                  />
                </div>

                <div>
                  <label htmlFor="biz-amenities" className="block text-xs font-semibold mb-1">
                    Highlights / Amenities (comma separated)
                  </label>
                  <input
                    id="biz-amenities"
                    type="text"
                    value={amenitiesInput}
                    onChange={(e) => setAmenitiesInput(e.target.value)}
                    placeholder="e.g. Free Wi-Fi, Roast Pork, Garden Seating, MoMo Accepted"
                    className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                  />
                </div>
              </div>

              <GalleryPhotoPicker
                coverUrl={imageUrl}
                onChangeCoverUrl={setImageUrl}
                galleryUrls={galleryUrls}
                onChangeGalleryUrls={setGalleryUrls}
                fallbackImage={getCategoryImage(category)}
              />
            </div>

            {/* Step 4: Mobile Money Payment & WhatsApp DAK Digital */}
            <div className="rounded-xl border border-[#C8922B]/35 bg-[#C8922B]/10 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#A16D10] dark:text-[#E4B65B]" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#112219] dark:text-white">
                      Mobile Money Recipient ({activeTierObj.priceLabel})
                    </p>
                    <p className="mt-0.5 text-emerald-950/85 dark:text-emerald-100/85">
                      Send <strong>{activeTierObj.priceLabel}</strong> via{' '}
                      {MOMO_PAYMENT_INFO.networks} to{' '}
                      <strong className="font-mono-nums text-sm">
                        {MOMO_PAYMENT_INFO.number}
                      </strong>{' '}
                      ({MOMO_PAYMENT_INFO.accountName}), then enter your Transaction ID below.
                    </p>
                  </div>
                </div>

                <a
                  href={buildDakWhatsAppUrl(
                    `I want more information about listing "${
                      businessName || 'my business'
                    }" (${activeTierObj.name} - ${activeTierObj.priceLabel}) on Fort Portal Christmas Places 2026.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#166534] whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp DAK Digital ({MOMO_PAYMENT_INFO.number})</span>
                </a>
              </div>

              <div className="mt-3">
                <label htmlFor="momo-ref" className="block text-xs font-semibold mb-1">
                  Mobile Money Transaction ID / Reference (Optional at submission)
                </label>
                <input
                  id="momo-ref"
                  type="text"
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="e.g. MP261204.1422.B89210 or Paid on 0701 220087"
                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-white dark:bg-[#13221B] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
                />
              </div>
            </div>

            {/* Search Engine Optimization Preview & AI Generator */}
            <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D] dark:text-[#E4B65B]">
                  <Globe className="h-4 w-4" />
                  <span>Google Search Snippet & Conversion Preview</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleGenerateSeo()}
                  disabled={optimizing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4B65B] px-3 py-1.5 text-xs font-semibold text-[#112219] hover:bg-[#f0c774] disabled:opacity-60 cursor-pointer"
                >
                  {optimizing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>{optimizing ? 'Optimizing...' : 'Generate SEO Copy with AI'}</span>
                </button>
              </div>

              <div className="mt-3 rounded-lg bg-[#F8F7F3] dark:bg-[#0b1410] p-3.5 text-left">
                <p className="text-[11px] text-emerald-900/60 dark:text-emerald-200/60 truncate">
                  fortportalchristmas.ug › place › {slugify(businessName || 'your-venue')}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-blue-800 dark:text-sky-300">
                  {seoData?.seoTitle ||
                    `${businessName || 'Your Fort Portal Venue'} — Top 15 Christmas 2026`}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-950/80 dark:text-emerald-100/80">
                  {seoData?.metaDescription ||
                    `Discover ${businessName || 'this Fort Portal venue'} in ${neighborhood}. ${
                      christmasOffer || 'December 2026 festive offers available'
                    }. Book instantly via WhatsApp.`}
                </p>

                {seoData && (
                  <div className="mt-3 border-t border-emerald-950/10 dark:border-emerald-100/10 pt-2.5 text-xs space-y-1">
                    <p>
                      <span className="font-semibold">Conversion Pitch:</span>{' '}
                      {seoData.persuasivePitch}
                    </p>
                    <p className="text-emerald-950/70 dark:text-emerald-100/70">
                      <span className="font-semibold">Target Keywords:</span>{' '}
                      {seoData.targetKeywords.join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-4 py-2.5 text-sm font-medium hover:bg-emerald-950/5 cursor-pointer"
              >
                Cancel
              </button>
              {!user ? (
                <button
                  type="button"
                  onClick={() => void handleGoogleSignIn()}
                  disabled={authBusy}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                >
                  {authBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>Sign in with Google to Submit</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Submit {activeTierObj.name} ({activeTierObj.priceLabel})</span>
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
