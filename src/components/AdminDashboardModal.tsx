import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BarChart3,
  Check,
  Edit3,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  BUSINESS_CATEGORIES,
  getCategoryImage,
  isValidHttpOrLocalImage,
  LISTING_TIERS,
  MAX_LISTINGS_PER_CATEGORY,
  MOMO_PAYMENT_INFO,
  slugify,
} from '../data/editorialContent';
import { STARTER_SAMPLE_LISTINGS } from '../data/starterListings';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  AnalyticsSummary,
  ListingStatus,
  ListingTier,
  PaidListing,
  PlaceCategory,
} from '../types';
import { GalleryPhotoPicker } from './GalleryPhotoPicker';
import { VenueImage } from './VenueImage';

interface AdminDashboardModalProps {
  open: boolean;
  onClose: () => void;
}

interface AdminListingFormState {
  businessName: string;
  category: Exclude<PlaceCategory, 'All'>;
  neighborhood: string;
  christmasOffer: string;
  whatsapp: string;
  tier: ListingTier;
  rank: number;
  status: ListingStatus;
  paymentReference: string;
  description: string;
  openingHours: string;
  amenitiesText: string;
  imageUrl: string;
  galleryUrls: string[];
  featuredAtHero: boolean;
  websiteUrl: string;
  videoUrl: string;
  socialHandle: string;
}

function createEmptyForm(): AdminListingFormState {
  return {
    businessName: '',
    category: 'Restaurants',
    neighborhood: 'Fort Portal Central',
    christmasOffer: '',
    whatsapp: '+256 ',
    tier: 'gold',
    rank: 1,
    status: 'approved',
    paymentReference: '',
    description: '',
    openingHours: 'Daily: 8:00 AM – 11:00 PM',
    amenitiesText: '',
    imageUrl: '',
    galleryUrls: [],
    featuredAtHero: false,
    websiteUrl: '',
    videoUrl: '',
    socialHandle: '',
  };
}

function listingToFormState(item: PaidListing): AdminListingFormState {
  return {
    businessName: item.businessName,
    category: item.category,
    neighborhood: item.neighborhood,
    christmasOffer: item.christmasOffer,
    whatsapp: item.whatsapp,
    tier: item.tier,
    rank: item.rank,
    status: item.status,
    paymentReference: item.paymentReference || '',
    description: item.description || item.seoDescription || '',
    openingHours: item.openingHours || '',
    amenitiesText: (item.amenities || []).join(', '),
    imageUrl: item.imageUrl || '',
    galleryUrls: item.galleryUrls || [],
    featuredAtHero: Boolean(item.featuredAtHero),
    websiteUrl: item.websiteUrl || '',
    videoUrl: item.videoUrl || '',
    socialHandle: item.socialHandle || '',
  };
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  onClose,
}) => {
  const [user, setUser] = useState<User | null>(() => auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [listings, setListings] = useState<PaidListing[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | ListingStatus>('all');
  const [filterCategory, setFilterCategory] = useState<PlaceCategory>('All');
  const [error, setError] = useState<string | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<AdminListingFormState>(createEmptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<AdminListingFormState>(createEmptyForm);

  const [seedingStarters, setSeedingStarters] = useState(false);

  const isAuthorizedAdmin = Boolean(
    user && user.emailVerified && user.email === ADMIN_EMAIL
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const res = await fetch('/api/analytics/summary');
      if (res.ok) {
        const data = (await res.json()) as AnalyticsSummary;
        setAnalytics(data);
      }
    } catch {
      // Ignore transient analytics fetch failures
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  const seedStarterListings = useCallback(
    async (existingRows: PaidListing[]) => {
      if (!user || !isAuthorizedAdmin) return;
      setSeedingStarters(true);
      setError(null);
      try {
        const existingIds = new Set(existingRows.map((r) => r.id));
        const approvedCountByCat: Record<string, number> = {};
        for (const r of existingRows) {
          if (r.status === 'approved') {
            approvedCountByCat[r.category] = (approvedCountByCat[r.category] ?? 0) + 1;
          }
        }

        const tasks: Promise<void>[] = [];
        for (const item of STARTER_SAMPLE_LISTINGS) {
          if (existingIds.has(item.id)) continue;
          const catCount = approvedCountByCat[item.category] ?? 0;
          if (catCount >= MAX_LISTINGS_PER_CATEGORY) continue;
          approvedCountByCat[item.category] = catCount + 1;

          const payload: Record<string, unknown> = {
            ownerUid: user.uid,
            businessName: item.businessName,
            slug: item.slug,
            category: item.category,
            neighborhood: item.neighborhood,
            christmasOffer: item.christmasOffer,
            whatsapp: item.whatsapp,
            phone: item.phone || item.whatsapp,
            tier: item.tier,
            tierPriceUgx: item.tierPriceUgx,
            status: 'approved',
            rank: item.rank,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (item.description) payload.description = item.description.slice(0, 1000);
          if (item.openingHours) payload.openingHours = item.openingHours.slice(0, 160);
          if (item.amenities && item.amenities.length > 0) {
            payload.amenities = item.amenities.slice(0, 10);
          }
          if (item.imageUrl && isValidHttpOrLocalImage(item.imageUrl)) {
            payload.imageUrl = item.imageUrl.slice(0, 500);
          }
          if (item.galleryUrls && item.galleryUrls.length > 0) {
            payload.galleryUrls = item.galleryUrls.slice(0, 6);
          }
          if (item.featuredAtHero) {
            payload.featuredAtHero = true;
          }

          tasks.push(setDoc(doc(db, 'listings', item.id), payload));
        }

        if (tasks.length > 0) {
          await Promise.all(tasks);
        }
        try {
          localStorage.setItem('fp_starter_imported_v1', 'true');
        } catch {
          // Ignore storage errors
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'listings');
      } finally {
        setSeedingStarters(false);
      }
    },
    [user, isAuthorizedAdmin]
  );

  useEffect(() => {
    if (!open || !isAuthorizedAdmin) {
      setListings([]);
      return;
    }

    void loadAnalytics();
    let autoSeedChecked = false;

    const unsub = onSnapshot(
      collection(db, 'listings'),
      (snapshot) => {
        const rows: PaidListing[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PaidListing, 'id'>),
        }));
        rows.sort((a, b) => a.rank - b.rank);
        setListings(rows);

        if (!autoSeedChecked) {
          autoSeedChecked = true;
          let alreadyImported = false;
          try {
            alreadyImported = localStorage.getItem('fp_starter_imported_v1') === 'true';
          } catch {
            alreadyImported = false;
          }
          if (rows.length < 10 && !alreadyImported) {
            void seedStarterListings(rows);
          }
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'listings');
      }
    );

    return () => unsub();
  }, [open, isAuthorizedAdmin, loadAnalytics, seedStarterListings]);

  const stats = useMemo(() => {
    let approvedRevenue = 0;
    let pendingRevenue = 0;
    let approvedCount = 0;
    let pendingCount = 0;

    for (const item of listings) {
      if (item.status === 'approved') {
        approvedCount += 1;
        approvedRevenue += item.tierPriceUgx || 0;
      } else if (item.status === 'pending') {
        pendingCount += 1;
        pendingRevenue += item.tierPriceUgx || 0;
      }
    }

    return {
      approvedRevenue,
      pendingRevenue,
      approvedCount,
      pendingCount,
      totalCount: listings.length,
    };
  }, [listings]);

  const approvedByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of listings) {
      if (item.status === 'approved') {
        counts[item.category] = (counts[item.category] ?? 0) + 1;
      }
    }
    return counts;
  }, [listings]);

  const visibleListings = useMemo(() => {
    return listings.filter((l) => {
      const statusOk = filterStatus === 'all' || l.status === filterStatus;
      const catOk = filterCategory === 'All' || l.category === filterCategory;
      return statusOk && catOk;
    });
  }, [listings, filterStatus, filterCategory]);

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCreatePaidBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorizedAdmin) return;

    const cleanName = addForm.businessName.trim().slice(0, 120);
    const cleanArea = (addForm.neighborhood.trim() || 'Fort Portal Central').slice(0, 100);
    const cleanOffer = (addForm.christmasOffer.trim() || 'December 2026 Festive Special').slice(0, 180);
    const cleanWhatsapp = addForm.whatsapp.trim().slice(0, 30);

    if (cleanName.length < 2 || cleanWhatsapp.length < 7) {
      setError('Business name (min 2 chars) and WhatsApp number (min 7 chars) are required.');
      return;
    }

    if (
      addForm.status === 'approved' &&
      (approvedByCategory[addForm.category] ?? 0) >= MAX_LISTINGS_PER_CATEGORY
    ) {
      setError(
        `Category limit reached: ${addForm.category} already has ${MAX_LISTINGS_PER_CATEGORY}/${MAX_LISTINGS_PER_CATEGORY} approved listings.`
      );
      return;
    }

    const tierObj = LISTING_TIERS.find((t) => t.id === addForm.tier) ?? LISTING_TIERS[1];
    const listingId = `listing-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const slug = slugify(`${cleanName}-${listingId.slice(-4)}`);
    const cleanAmenities = addForm.amenitiesText
      .split(',')
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);
    const cleanGallery = addForm.galleryUrls
      .map((s) => s.trim())
      .filter((s) => isValidHttpOrLocalImage(s))
      .map((s) => s.slice(0, 500))
      .slice(0, 6);

    const payload: Record<string, unknown> = {
      ownerUid: user.uid,
      businessName: cleanName,
      slug,
      category: addForm.category,
      neighborhood: cleanArea,
      christmasOffer: cleanOffer,
      whatsapp: cleanWhatsapp,
      phone: cleanWhatsapp,
      tier: tierObj.id,
      tierPriceUgx: tierObj.priceUgx,
      status: addForm.status,
      rank: Math.max(1, Math.min(MAX_LISTINGS_PER_CATEGORY, Math.round(addForm.rank) || 1)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (addForm.paymentReference.trim()) {
      payload.paymentReference = addForm.paymentReference.trim().slice(0, 120);
    }
    if (addForm.description.trim()) {
      payload.description = addForm.description.trim().slice(0, 1000);
    }
    if (addForm.openingHours.trim()) {
      payload.openingHours = addForm.openingHours.trim().slice(0, 160);
    }
    if (cleanAmenities.length > 0) {
      payload.amenities = cleanAmenities;
    }
    if (isValidHttpOrLocalImage(addForm.imageUrl)) {
      payload.imageUrl = addForm.imageUrl.trim().slice(0, 500);
    }
    if (cleanGallery.length > 0) {
      payload.galleryUrls = cleanGallery;
    }
    if (addForm.featuredAtHero) {
      payload.featuredAtHero = true;
    }
    if (addForm.websiteUrl.trim().startsWith('http')) {
      payload.websiteUrl = addForm.websiteUrl.trim().slice(0, 500);
    }
    if (addForm.videoUrl.trim().startsWith('http')) {
      payload.videoUrl = addForm.videoUrl.trim().slice(0, 500);
    }
    if (addForm.socialHandle.trim()) {
      payload.socialHandle = addForm.socialHandle.trim().slice(0, 120);
    }

    setError(null);
    setBusyId('create-new');
    try {
      await setDoc(doc(db, 'listings', listingId), payload);
      setAddForm(createEmptyForm());
      setShowAddForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `listings/${listingId}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveDetailsEdit = async (listing: PaidListing) => {
    const cleanName = editForm.businessName.trim().slice(0, 120);
    const cleanArea = (editForm.neighborhood.trim() || 'Fort Portal Central').slice(0, 100);
    const cleanOffer = (editForm.christmasOffer.trim() || 'December 2026 Festive Special').slice(0, 180);
    const cleanWhatsapp = editForm.whatsapp.trim().slice(0, 30);

    if (cleanName.length < 2 || cleanWhatsapp.length < 7) {
      setError('Business name and WhatsApp number are required.');
      return;
    }

    const otherApprovedInTargetCat = listings.filter(
      (l) => l.id !== listing.id && l.status === 'approved' && l.category === editForm.category
    ).length;
    if (editForm.status === 'approved' && otherApprovedInTargetCat >= MAX_LISTINGS_PER_CATEGORY) {
      setError(
        `Category limit reached: ${editForm.category} already has ${MAX_LISTINGS_PER_CATEGORY}/${MAX_LISTINGS_PER_CATEGORY} approved listings.`
      );
      return;
    }

    const tierObj = LISTING_TIERS.find((t) => t.id === editForm.tier) ?? LISTING_TIERS[1];
    const cleanAmenities = editForm.amenitiesText
      .split(',')
      .map((s) => s.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);
    const cleanGallery = editForm.galleryUrls
      .map((s) => s.trim())
      .filter((s) => isValidHttpOrLocalImage(s))
      .map((s) => s.slice(0, 500))
      .slice(0, 6);

    const updatePayload: Record<string, unknown> = {
      businessName: cleanName,
      category: editForm.category,
      neighborhood: cleanArea,
      christmasOffer: cleanOffer,
      whatsapp: cleanWhatsapp,
      phone: cleanWhatsapp,
      tier: tierObj.id,
      tierPriceUgx: tierObj.priceUgx,
      rank: Math.max(1, Math.min(MAX_LISTINGS_PER_CATEGORY, Math.round(editForm.rank) || 1)),
      status: editForm.status,
      paymentReference: editForm.paymentReference.trim()
        ? editForm.paymentReference.trim().slice(0, 120)
        : deleteField(),
      description: editForm.description.trim()
        ? editForm.description.trim().slice(0, 1000)
        : deleteField(),
      openingHours: editForm.openingHours.trim()
        ? editForm.openingHours.trim().slice(0, 160)
        : deleteField(),
      amenities: cleanAmenities.length > 0 ? cleanAmenities : deleteField(),
      imageUrl: isValidHttpOrLocalImage(editForm.imageUrl)
        ? editForm.imageUrl.trim().slice(0, 500)
        : deleteField(),
      galleryUrls: cleanGallery.length > 0 ? cleanGallery : deleteField(),
      featuredAtHero: editForm.featuredAtHero ? true : deleteField(),
      websiteUrl: editForm.websiteUrl.trim().startsWith('http')
        ? editForm.websiteUrl.trim().slice(0, 500)
        : deleteField(),
      videoUrl: editForm.videoUrl.trim().startsWith('http')
        ? editForm.videoUrl.trim().slice(0, 500)
        : deleteField(),
      socialHandle: editForm.socialHandle.trim()
        ? editForm.socialHandle.trim().slice(0, 120)
        : deleteField(),
      updatedAt: serverTimestamp(),
    };

    setError(null);
    setBusyId(listing.id);
    try {
      await updateDoc(doc(db, 'listings', listing.id), updatePayload);
      setEditingId(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const updateListingStatus = async (listing: PaidListing, status: ListingStatus) => {
    if (status === 'approved') {
      const otherApproved = listings.filter(
        (l) => l.id !== listing.id && l.status === 'approved' && l.category === listing.category
      ).length;
      if (otherApproved >= MAX_LISTINGS_PER_CATEGORY) {
        setError(
          `Category limit reached: ${listing.category} already has ${MAX_LISTINGS_PER_CATEGORY}/${MAX_LISTINGS_PER_CATEGORY} approved listings.`
        );
        return;
      }
    }
    setError(null);
    setBusyId(listing.id);
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const updateListingTier = async (listing: PaidListing, tier: ListingTier) => {
    const tierObj = LISTING_TIERS.find((t) => t.id === tier);
    if (!tierObj) return;
    setBusyId(listing.id);
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        tier: tierObj.id,
        tierPriceUgx: tierObj.priceUgx,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const updateListingRank = async (listing: PaidListing, nextRank: number) => {
    const bounded = Math.max(1, Math.min(100, Math.round(nextRank)));
    setBusyId(listing.id);
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        rank: bounded,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const toggleHeroFeatured = async (listing: PaidListing) => {
    setError(null);
    setBusyId(listing.id);
    try {
      await updateDoc(doc(db, 'listings', listing.id), {
        featuredAtHero: listing.featuredAtHero ? deleteField() : true,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  const removeListing = async (listing: PaidListing) => {
    setBusyId(listing.id);
    try {
      await deleteDoc(doc(db, 'listings', listing.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `listings/${listing.id}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-0 sm:p-4 backdrop-blur-sm"
    >
      <div className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[#F8F7F3] dark:bg-[#0b1410] text-[#112219] dark:text-emerald-50 sm:h-auto sm:max-h-[92vh] sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-100/15 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-950/10 dark:border-emerald-100/10 bg-[#123524] px-6 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#E4B65B]" />
            <div>
              <h2 id="admin-modal-title" className="font-display text-xl font-semibold">
                DAK Digital Revenue & Paid Listings Admin
              </h2>
              <p className="text-xs text-emerald-100/80">
                MoMo Recipient: {MOMO_PAYMENT_INFO.number} · Only approved listings you add appear
                in each category (up to {MAX_LISTINGS_PER_CATEGORY} per category).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin Console"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/10 text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!user ? (
            <div className="mx-auto max-w-md rounded-2xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-[#15803D] dark:text-[#E4B65B]" />
              <h3 className="font-display mt-3 text-xl font-semibold">Admin Sign-In Required</h3>
              <p className="mt-2 text-xs leading-relaxed text-emerald-950/75 dark:text-emerald-100/75">
                Sign in with the verified DAK Digital administrator Google account (
                <strong>{ADMIN_EMAIL}</strong>) to add paid business details, photos, and manage
                revenue.
              </p>
              {error && (
                <p className="mt-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={authBusy}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#123524] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1a4932] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>Sign in with Google</span>
              </button>
            </div>
          ) : !isAuthorizedAdmin ? (
            <div className="mx-auto max-w-md rounded-2xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-8 text-center">
              <h3 className="font-display text-xl font-semibold">Admin Access Restricted</h3>
              <p className="mt-2 text-xs leading-relaxed text-emerald-950/75 dark:text-emerald-100/75">
                You are currently signed in as <strong>{user.email}</strong>. Admin actions are
                restricted to <strong>{ADMIN_EMAIL}</strong>.
              </p>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-4 py-2 text-xs font-semibold hover:bg-emerald-950/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out & Switch Account</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Summary Metrics Grid */}
              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-950/60 dark:text-emerald-100/60">
                    Approved Revenue
                  </p>
                  <p className="mt-1 font-mono-nums text-xl font-bold text-[#15803D] dark:text-[#E4B65B]">
                    {stats.approvedRevenue.toLocaleString()} UGX
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-950/65 dark:text-emerald-100/65">
                    {stats.approvedCount} active listings
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-950/60 dark:text-emerald-100/60">
                    Pending Queue
                  </p>
                  <p className="mt-1 font-mono-nums text-xl font-bold">
                    {stats.pendingRevenue.toLocaleString()} UGX
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-950/65 dark:text-emerald-100/65">
                    {stats.pendingCount} awaiting check
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-950/60 dark:text-emerald-100/60">
                    WhatsApp + Calls
                  </p>
                  <p className="mt-1 font-mono-nums text-xl font-bold">
                    {(analytics?.totals.whatsappClicks ?? 0) +
                      (analytics?.totals.callClicks ?? 0)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-emerald-950/65 dark:text-emerald-100/65">
                    {analytics?.totals.whatsappClicks ?? 0} WA · {analytics?.totals.callClicks ?? 0} calls
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-950/60 dark:text-emerald-100/60">
                    Venue Views
                  </p>
                  <p className="mt-1 font-mono-nums text-xl font-bold">
                    {analytics?.totals.views ?? 0}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadAnalytics()}
                    className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] dark:text-[#E4B65B] hover:underline cursor-pointer"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${loadingAnalytics ? 'animate-spin' : ''}`}
                    />
                    <span>Refresh metrics</span>
                  </button>
                </div>
              </div>

              {/* Filter, Add Paid Business Button & Account Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-emerald-950/5 dark:bg-white/5 p-1 text-xs">
                    {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setFilterStatus(status)}
                        className={`rounded-md px-3 py-1.5 font-semibold capitalize cursor-pointer ${
                          filterStatus === status
                            ? 'bg-white dark:bg-[#13221B] text-[#112219] dark:text-[#E4B65B]'
                            : 'text-emerald-950/70 dark:text-emerald-100/70'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filter admin listings by category"
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value as PlaceCategory)}
                    className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3 py-1.5 text-xs font-semibold"
                  >
                    <option value="All">All Categories ({listings.length})</option>
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label} ({approvedByCategory[cat.id] ?? 0}/{MAX_LISTINGS_PER_CATEGORY})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowAddForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4B65B] px-3.5 py-2 text-xs font-semibold text-[#112219] hover:bg-[#f0c774] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{showAddForm ? 'Close Add Form' : 'Add Paid Business & Photos'}</span>
                  </button>

                  {listings.length < STARTER_SAMPLE_LISTINGS.length && (
                    <button
                      type="button"
                      disabled={seedingStarters}
                      onClick={() => void seedStarterListings(listings)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-white dark:bg-[#13221B] px-3 py-2 text-xs font-semibold text-[#15803D] dark:text-[#E4B65B] hover:border-[#C8922B] disabled:opacity-50 cursor-pointer"
                    >
                      {seedingStarters ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>Load Starter Examples</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-emerald-950/70 dark:text-emerald-100/70">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-950/15 dark:border-emerald-100/20 px-2.5 py-1 font-semibold hover:bg-emerald-950/5 cursor-pointer"
                  >
                    <LogOut className="h-3 w-3" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  {error}
                </p>
              )}

              {/* Admin Direct Add Paid Business Form */}
              {showAddForm && (
                <form
                  onSubmit={(e) => void handleCreatePaidBusiness(e)}
                  className="rounded-xl border border-[#C8922B]/50 bg-white dark:bg-[#13221B] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-lg font-semibold">
                      Publish Paid Business Listing (Direct Entry)
                    </h3>
                    <span className="text-xs text-emerald-950/65 dark:text-emerald-100/65">
                      Recipient: {MOMO_PAYMENT_INFO.number}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Business Name *</label>
                      <input
                        type="text"
                        required
                        value={addForm.businessName}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, businessName: e.target.value }))
                        }
                        placeholder="e.g. Dutchess Hotel & Restaurant"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Category *</label>
                      <select
                        value={addForm.category}
                        onChange={(e) =>
                          setAddForm((f) => ({
                            ...f,
                            category: e.target.value as Exclude<PlaceCategory, 'All'>,
                          }))
                        }
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      >
                        {BUSINESS_CATEGORIES.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.label} ({approvedByCategory[cat.id] ?? 0}/{MAX_LISTINGS_PER_CATEGORY})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Neighborhood / Road *</label>
                      <input
                        type="text"
                        required
                        value={addForm.neighborhood}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, neighborhood: e.target.value }))
                        }
                        placeholder="e.g. Mugurusi Road, Fort Portal"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">WhatsApp / Call *</label>
                      <input
                        type="tel"
                        required
                        value={addForm.whatsapp}
                        onChange={(e) => setAddForm((f) => ({ ...f, whatsapp: e.target.value }))}
                        placeholder="+256 7XX XXX XXX"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Paid Tier</label>
                      <select
                        value={addForm.tier}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, tier: e.target.value as ListingTier }))
                        }
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      >
                        {LISTING_TIERS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} ({t.priceUgx.toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Rank (#1–15)</label>
                      <input
                        type="number"
                        min={1}
                        max={MAX_LISTINGS_PER_CATEGORY}
                        value={addForm.rank}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, rank: Number(e.target.value) || 1 }))
                        }
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm font-mono-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">MoMo Ref / Status</label>
                      <input
                        type="text"
                        value={addForm.paymentReference}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, paymentReference: e.target.value }))
                        }
                        placeholder="e.g. MP2612.8812"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Christmas Offer *</label>
                      <input
                        type="text"
                        required
                        value={addForm.christmasOffer}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, christmasOffer: e.target.value }))
                        }
                        placeholder="e.g. 35k UGX Festive Feast + Complimentary Drink"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Opening Hours</label>
                      <input
                        type="text"
                        value={addForm.openingHours}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, openingHours: e.target.value }))
                        }
                        placeholder="Daily: 8:00 AM – 11:00 PM"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Full Description / Details
                    </label>
                    <textarea
                      rows={2}
                      value={addForm.description}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, description: e.target.value }))
                      }
                      placeholder="Full story, menu highlights, room options, and holiday perks..."
                      className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      Amenities (comma separated)
                    </label>
                    <input
                      type="text"
                      value={addForm.amenitiesText}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, amenitiesText: e.target.value }))
                      }
                      placeholder="Free Wi-Fi, Live Music, Parking, MoMo Accepted"
                      className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Website URL (optional)
                      </label>
                      <input
                        type="url"
                        value={addForm.websiteUrl}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, websiteUrl: e.target.value }))
                        }
                        placeholder="https://example.com"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Promo Video URL (YouTube / MP4)
                      </label>
                      <input
                        type="url"
                        value={addForm.videoUrl}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, videoUrl: e.target.value }))
                        }
                        placeholder="https://youtube.com/watch?v=..."
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Social Handle (IG / FB / TikTok)
                      </label>
                      <input
                        type="text"
                        value={addForm.socialHandle}
                        onChange={(e) =>
                          setAddForm((f) => ({ ...f, socialHandle: e.target.value }))
                        }
                        placeholder="@everybodyskitchenfp"
                        className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <GalleryPhotoPicker
                    coverUrl={addForm.imageUrl}
                    onChangeCoverUrl={(url) =>
                      setAddForm((f) => ({ ...f, imageUrl: url }))
                    }
                    galleryUrls={addForm.galleryUrls}
                    onChangeGalleryUrls={(urls) =>
                      setAddForm((f) => ({ ...f, galleryUrls: urls }))
                    }
                    fallbackImage={getCategoryImage(addForm.category)}
                    compact
                  />

                  <label className="flex items-center gap-2.5 rounded-lg border border-[#C8922B]/35 bg-[#C8922B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#112219] dark:text-[#E4B65B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addForm.featuredAtHero}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, featuredAtHero: e.target.checked }))
                      }
                      className="h-4 w-4 accent-[#15803D]"
                    />
                    <Star className="h-3.5 w-3.5 fill-[#C8922B] text-[#C8922B]" />
                    <span>Feature in Top Hero Showcase (shows right under main Hero banner)</span>
                  </label>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-4 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={busyId === 'create-new'}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-5 py-2 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                    >
                      {busyId === 'create-new' ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Publish Paid Business Live</span>
                    </button>
                  </div>
                </form>
              )}

              {/* Paid Listings Management */}
              <div className="space-y-3">
                {visibleListings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-emerald-950/20 dark:border-emerald-100/20 p-8 text-center text-sm text-emerald-950/70 dark:text-emerald-100/70">
                    No {filterStatus === 'all' ? '' : filterStatus} paid business listings found.
                    Use <strong>Add Paid Business & Photos</strong> above to publish a paying
                    client directly.
                  </div>
                ) : (
                  visibleListings.map((item) => {
                    const isBusy = busyId === item.id;
                    const isEditing = editingId === item.id;
                    const thumb = item.imageUrl || getCategoryImage(item.category);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4 space-y-4"
                      >
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex items-start gap-3">
                            <VenueImage
                              src={thumb}
                              fallbackSrc={getCategoryImage(item.category)}
                              alt={item.businessName}
                              className="h-16 w-20 shrink-0 rounded-lg object-cover bg-emerald-950/10"
                            />
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span
                                  className={`rounded px-2 py-0.5 font-semibold uppercase ${
                                    item.status === 'approved'
                                      ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-300'
                                      : item.status === 'rejected'
                                      ? 'bg-rose-700/15 text-rose-700 dark:text-rose-300'
                                      : 'bg-amber-600/15 text-amber-800 dark:text-[#E4B65B]'
                                  }`}
                                >
                                  {item.status}
                                </span>
                                <span className="font-mono-nums font-semibold">
                                  #{item.rank} · {item.tier.toUpperCase()} (
                                  {item.tierPriceUgx.toLocaleString()} UGX)
                                </span>
                                {item.featuredAtHero && (
                                  <span className="inline-flex items-center gap-1 rounded bg-[#E4B65B] px-2 py-0.5 font-semibold text-[#112219]">
                                    <Star className="h-3 w-3 fill-[#112219]" />
                                    HERO
                                  </span>
                                )}
                                <span className="text-emerald-950/60 dark:text-emerald-100/60">
                                  {item.category} · {item.neighborhood}
                                </span>
                              </div>

                              <h3 className="font-display text-lg font-semibold">
                                {item.businessName}
                              </h3>
                              <p className="text-xs text-emerald-950/80 dark:text-emerald-100/80">
                                Offer: {item.christmasOffer} · WhatsApp:{' '}
                                <span className="font-mono-nums">{item.whatsapp}</span>
                              </p>
                              {item.paymentReference && (
                                <p className="font-mono-nums text-[11px] text-[#A16D10] dark:text-[#E4B65B]">
                                  MoMo Ref: {item.paymentReference}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Moderation & Edit Controls */}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void toggleHeroFeatured(item)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                                item.featuredAtHero
                                  ? 'border-[#C8922B] bg-[#E4B65B] text-[#112219]'
                                  : 'border-emerald-950/15 dark:border-emerald-100/20 text-emerald-950/80 dark:text-emerald-100/80 hover:border-[#C8922B]'
                              }`}
                            >
                              <Star
                                className={`h-3.5 w-3.5 ${
                                  item.featuredAtHero ? 'fill-[#112219]' : 'text-[#C8922B]'
                                }`}
                              />
                              <span>{item.featuredAtHero ? 'At Hero' : 'Add to Hero'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (isEditing) {
                                  setEditingId(null);
                                } else {
                                  setEditForm(listingToFormState(item));
                                  setEditingId(item.id);
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-950/5 dark:hover:bg-white/10 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>{isEditing ? 'Close Editor' : 'Details & Photos'}</span>
                            </button>

                            <select
                              aria-label={`Change tier for ${item.businessName}`}
                              value={item.tier}
                              disabled={isBusy}
                              onChange={(e) =>
                                void updateListingTier(item, e.target.value as ListingTier)
                              }
                              className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-[#F8F7F3] dark:bg-[#0b1410] px-2.5 py-1.5 text-xs font-medium"
                            >
                              {LISTING_TIERS.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} ({t.priceUgx.toLocaleString()})
                                </option>
                              ))}
                            </select>

                            <label className="inline-flex items-center gap-1 text-xs">
                              <span>Rank:</span>
                              <input
                                type="number"
                                min={1}
                                max={100}
                                value={item.rank}
                                disabled={isBusy}
                                onChange={(e) =>
                                  void updateListingRank(
                                    item,
                                    Number(e.target.value) || 1
                                  )
                                }
                                className="w-14 rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 bg-[#F8F7F3] dark:bg-[#0b1410] px-2 py-1 text-xs font-mono-nums"
                              />
                            </label>

                            {item.status !== 'approved' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void updateListingStatus(item, 'approved')}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Approve</span>
                              </button>
                            )}

                            {item.status !== 'rejected' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void updateListingStatus(item, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-700/30 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-700/10 disabled:opacity-60 cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Delete ${item.businessName}`}
                              onClick={() => void removeListing(item)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 text-emerald-950/65 dark:text-emerald-100/65 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Inline Rich Details & Images Editor */}
                        {isEditing && (
                          <div className="border-t border-emerald-950/10 dark:border-emerald-100/10 pt-4 space-y-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Business Name
                                </label>
                                <input
                                  type="text"
                                  value={editForm.businessName}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, businessName: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Category
                                </label>
                                <select
                                  value={editForm.category}
                                  onChange={(e) =>
                                    setEditForm((f) => ({
                                      ...f,
                                      category: e.target.value as Exclude<PlaceCategory, 'All'>,
                                    }))
                                  }
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                >
                                  {BUSINESS_CATEGORIES.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                      {cat.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Neighborhood / Road
                                </label>
                                <input
                                  type="text"
                                  value={editForm.neighborhood}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, neighborhood: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  WhatsApp Number
                                </label>
                                <input
                                  type="text"
                                  value={editForm.whatsapp}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, whatsapp: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Christmas Offer
                                </label>
                                <input
                                  type="text"
                                  value={editForm.christmasOffer}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, christmasOffer: e.target.value }))
                                  }
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Opening Hours
                                </label>
                                <input
                                  type="text"
                                  value={editForm.openingHours}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, openingHours: e.target.value }))
                                  }
                                  placeholder="Mon–Sun: 8:00 AM – 11:00 PM"
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold mb-1">
                                Full Description / Details
                              </label>
                              <textarea
                                rows={2}
                                value={editForm.description}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, description: e.target.value }))
                                }
                                placeholder="Detailed description shown when visitors click this business..."
                                className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold mb-1">
                                Amenities (comma separated)
                              </label>
                              <input
                                type="text"
                                value={editForm.amenitiesText}
                                onChange={(e) =>
                                  setEditForm((f) => ({ ...f, amenitiesText: e.target.value }))
                                }
                                placeholder="Free Wi-Fi, Parking, Outdoor Dining"
                                className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                              />
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Website URL
                                </label>
                                <input
                                  type="url"
                                  value={editForm.websiteUrl}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, websiteUrl: e.target.value }))
                                  }
                                  placeholder="https://..."
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Promo Video URL
                                </label>
                                <input
                                  type="url"
                                  value={editForm.videoUrl}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, videoUrl: e.target.value }))
                                  }
                                  placeholder="https://youtube.com/..."
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold mb-1">
                                  Social Handle
                                </label>
                                <input
                                  type="text"
                                  value={editForm.socialHandle}
                                  onChange={(e) =>
                                    setEditForm((f) => ({ ...f, socialHandle: e.target.value }))
                                  }
                                  placeholder="@businesshandle"
                                  className="w-full rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs"
                                />
                              </div>
                            </div>

                            <GalleryPhotoPicker
                              coverUrl={editForm.imageUrl}
                              onChangeCoverUrl={(url) =>
                                setEditForm((f) => ({ ...f, imageUrl: url }))
                              }
                              galleryUrls={editForm.galleryUrls}
                              onChangeGalleryUrls={(urls) =>
                                setEditForm((f) => ({ ...f, galleryUrls: urls }))
                              }
                              fallbackImage={getCategoryImage(editForm.category)}
                              compact
                            />

                            <label className="flex items-center gap-2 rounded-lg border border-[#C8922B]/35 bg-[#C8922B]/10 px-3 py-2 text-xs font-semibold text-[#112219] dark:text-[#E4B65B] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={editForm.featuredAtHero}
                                onChange={(e) =>
                                  setEditForm((f) => ({
                                    ...f,
                                    featuredAtHero: e.target.checked,
                                  }))
                                }
                                className="h-4 w-4 accent-[#15803D]"
                              />
                              <Star className="h-3.5 w-3.5 fill-[#C8922B] text-[#C8922B]" />
                              <span>Feature in Top Hero Showcase</span>
                            </label>

                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleSaveDetailsEdit(item)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:opacity-60 cursor-pointer"
                              >
                                <Save className="h-3.5 w-3.5" />
                                <span>Save Details & Photos</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Per-Venue Conversion Leaderboard */}
              {analytics && analytics.venues.length > 0 && (
                <div className="rounded-xl border border-emerald-950/10 dark:border-emerald-100/10 bg-white dark:bg-[#13221B] p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#E4B65B]">
                    <BarChart3 className="h-4 w-4" />
                    <span>Live Conversion Attribution by Venue</span>
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-emerald-950/10 dark:border-emerald-100/10 text-emerald-950/60 dark:text-emerald-100/60">
                          <th className="py-2 pr-4 font-semibold">Venue</th>
                          <th className="py-2 px-3 font-semibold">Detail Views</th>
                          <th className="py-2 px-3 font-semibold">WhatsApp Leads</th>
                          <th className="py-2 pl-3 font-semibold">Call Clicks</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-100/10">
                        {analytics.venues.slice(0, 15).map((v) => (
                          <tr key={v.placeId}>
                            <td className="py-2 pr-4 font-medium">{v.placeName}</td>
                            <td className="py-2 px-3 font-mono-nums">{v.views}</td>
                            <td className="py-2 px-3 font-mono-nums font-semibold text-[#15803D] dark:text-[#E4B65B]">
                              {v.whatsappClicks}
                            </td>
                            <td className="py-2 pl-3 font-mono-nums">{v.callClicks}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
