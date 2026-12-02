import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { CURATED_VENUE_IMAGES, isValidHttpOrLocalImage } from '../data/editorialContent';
import { auth, signInWithGoogle } from '../firebase';
import { uploadVenuePhotoFromDevice } from '../utils/photoUpload';
import { VenueImage } from './VenueImage';

interface GalleryPhotoPickerProps {
  coverUrl: string;
  onChangeCoverUrl: (url: string) => void;
  galleryUrls: string[];
  onChangeGalleryUrls: (urls: string[]) => void;
  fallbackImage: string;
  compact?: boolean;
}

export const GalleryPhotoPicker: React.FC<GalleryPhotoPickerProps> = ({
  coverUrl,
  onChangeCoverUrl,
  galleryUrls,
  onChangeGalleryUrls,
  fallbackImage,
  compact = false,
}) => {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const ensureSignedIn = async (): Promise<boolean> => {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      return true;
    }
    try {
      const user = await signInWithGoogle();
      return Boolean(user && user.emailVerified);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Sign in with Google to upload gallery images.'
      );
      return false;
    }
  };

  const handleCoverFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    const ok = await ensureSignedIn();
    if (!ok) return;

    setUploadingCover(true);
    try {
      const refUrl = await uploadVenuePhotoFromDevice(file);
      onChangeCoverUrl(refUrl);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload cover photo.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 6 - galleryUrls.length);
    if (remainingSlots === 0) {
      setUploadError('Maximum 6 gallery photos reached. Remove one to add another.');
      return;
    }

    setUploadError(null);
    const ok = await ensureSignedIn();
    if (!ok) return;

    setUploadingGallery(true);
    try {
      const batch = files.slice(0, remainingSlots);
      const uploadedRefs: string[] = [];
      for (const file of batch) {
        const refUrl = await uploadVenuePhotoFromDevice(file);
        uploadedRefs.push(refUrl);
      }
      onChangeGalleryUrls([...galleryUrls, ...uploadedRefs].slice(0, 6));
      if (!coverUrl && uploadedRefs[0]) {
        onChangeCoverUrl(uploadedRefs[0]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload gallery photos.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleAddManualUrl = () => {
    const trimmed = urlInput.trim();
    if (!isValidHttpOrLocalImage(trimmed)) {
      setUploadError('Enter a valid https:// image URL.');
      return;
    }
    setUploadError(null);
    if (galleryUrls.length < 6) {
      onChangeGalleryUrls([...galleryUrls, trimmed].slice(0, 6));
    }
    if (!coverUrl) {
      onChangeCoverUrl(trimmed);
    }
    setUrlInput('');
  };

  const activeCover = isValidHttpOrLocalImage(coverUrl) ? coverUrl : fallbackImage;

  return (
    <div className="space-y-4">
      {/* Cover Image Uploader + Preview */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px] items-start">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold">Cover Photo (Main Directory Image)</p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handleCoverFileSelected(e)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploadingCover}
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#123524] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1a4932] disabled:opacity-60 cursor-pointer"
            >
              {uploadingCover ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploadingCover ? 'Uploading...' : 'Choose Cover from Gallery'}</span>
            </button>

            {coverUrl && (
              <button
                type="button"
                onClick={() => onChangeCoverUrl('')}
                className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-2.5 py-2 text-xs font-medium hover:bg-emerald-950/5 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CURATED_VENUE_IMAGES.map((preset) => (
              <button
                key={preset.url}
                type="button"
                onClick={() => onChangeCoverUrl(preset.url)}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  coverUrl === preset.url
                    ? 'border-[#C8922B] bg-[#C8922B]/15 text-[#A16D10] dark:text-[#E4B65B]'
                    : 'border-emerald-950/15 dark:border-emerald-100/20 hover:border-[#C8922B]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-emerald-950/5">
          <VenueImage
            src={activeCover}
            fallbackSrc={fallbackImage}
            alt="Business cover preview"
            className="aspect-[4/3] w-full object-cover"
          />
        </div>
      </div>

      {/* Multi-Photo Gallery Uploader + Thumbnails */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold">
            Photo Gallery ({galleryUrls.length}/6 photos)
          </p>

          <div>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => void handleGalleryFilesSelected(e)}
              className="sr-only"
            />
            <button
              type="button"
              disabled={uploadingGallery || galleryUrls.length >= 6}
              onClick={() => galleryInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E4B65B] px-3.5 py-2 text-xs font-semibold text-[#112219] hover:bg-[#f0c774] disabled:opacity-60 cursor-pointer"
            >
              {uploadingGallery ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              <span>
                {uploadingGallery ? 'Compressing & Uploading...' : 'Add Photos from Device Gallery'}
              </span>
            </button>
          </div>
        </div>

        {galleryUrls.length > 0 ? (
          <div className={`grid gap-2.5 ${compact ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-3 sm:grid-cols-6'}`}>
            {galleryUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="group relative overflow-hidden rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-emerald-950/5"
              >
                <VenueImage
                  src={url}
                  fallbackSrc={fallbackImage}
                  alt={`Gallery photo ${idx + 1}`}
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeCoverUrl(url)}
                    className="rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-black cursor-pointer"
                  >
                    {coverUrl === url ? 'Cover' : 'Set Cover'}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove gallery photo ${idx + 1}`}
                    onClick={() =>
                      onChangeGalleryUrls(galleryUrls.filter((_, i) => i !== idx))
                    }
                    className="inline-flex h-5 w-5 items-center justify-center rounded bg-rose-700/90 text-white hover:bg-rose-800 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-emerald-950/20 dark:border-emerald-100/20 px-3 py-3 text-center text-xs text-emerald-950/65 dark:text-emerald-100/65">
            No extra gallery photos yet. Tap <strong>Add Photos from Device Gallery</strong> to
            upload up to 6 photos from your phone or computer.
          </p>
        )}

        {/* Optional paste-URL fallback */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste an https:// image link and click Add"
            className="flex-1 rounded-lg border border-emerald-950/15 dark:border-emerald-100/15 bg-[#F8F7F3] dark:bg-[#0b1410] px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#C8922B]"
          />
          <button
            type="button"
            onClick={handleAddManualUrl}
            className="rounded-lg border border-emerald-950/15 dark:border-emerald-100/20 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-950/5 cursor-pointer"
          >
            Add URL
          </button>
        </div>

        {uploadError && (
          <p role="alert" className="text-xs font-medium text-rose-700 dark:text-rose-300">
            {uploadError}
          </p>
        )}
      </div>
    </div>
  );
};
