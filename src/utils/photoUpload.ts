import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

const MEMORY_PHOTO_CACHE = new Map<string, string>();
const MAX_DATA_URL_LENGTH = 200000;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Selected file could not be read as an image.'));
    };
    img.src = objectUrl;
  });
}

function renderCompressedDataUrl(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const naturalW = img.naturalWidth || img.width || 800;
  const naturalH = img.naturalHeight || img.height || 600;
  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to initialize image compressor.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageFile(file: File): Promise<{
  dataUrl: string;
  mimeType: 'image/jpeg';
}> {
  const img = await loadImageFromFile(file);

  const attempts: Array<{ dim: number; q: number }> = [
    { dim: 960, q: 0.78 },
    { dim: 800, q: 0.7 },
    { dim: 640, q: 0.6 },
    { dim: 480, q: 0.5 },
  ];

  for (const attempt of attempts) {
    const dataUrl = renderCompressedDataUrl(img, attempt.dim, attempt.q);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return { dataUrl, mimeType: 'image/jpeg' };
    }
  }

  throw new Error('Image is still too large after compression. Please pick a smaller photo.');
}

export async function uploadVenuePhotoFromDevice(file: File): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google first to upload photos from your gallery.');
  }

  const { dataUrl, mimeType } = await compressImageFile(file);
  const photoId = `vp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  try {
    await setDoc(doc(db, 'venuePhotos', photoId), {
      ownerUid: user.uid,
      dataUrl,
      mimeType,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `venuePhotos/${photoId}`);
  }

  MEMORY_PHOTO_CACHE.set(photoId, dataUrl);
  try {
    sessionStorage.setItem(`vp_cache_${photoId}`, dataUrl);
  } catch {
    // Ignore sessionStorage quota issues
  }

  return `fsphoto://${photoId}`;
}

export function getCachedVenuePhotoSync(src: string): string | null {
  if (!src.startsWith('fsphoto://')) return src;
  const photoId = src.slice('fsphoto://'.length).trim();
  if (!photoId) return null;
  if (MEMORY_PHOTO_CACHE.has(photoId)) {
    return MEMORY_PHOTO_CACHE.get(photoId) ?? null;
  }
  try {
    const cached = sessionStorage.getItem(`vp_cache_${photoId}`);
    if (cached) {
      MEMORY_PHOTO_CACHE.set(photoId, cached);
      return cached;
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

export async function resolveVenuePhotoUrl(src: string): Promise<string> {
  if (!src.startsWith('fsphoto://')) return src;
  const sync = getCachedVenuePhotoSync(src);
  if (sync) return sync;

  const photoId = src.slice('fsphoto://'.length).trim();
  if (!photoId || !/^[a-zA-Z0-9_-]+$/.test(photoId)) {
    throw new Error('Invalid photo ID');
  }

  const snap = await getDoc(doc(db, 'venuePhotos', photoId));
  if (!snap.exists()) {
    throw new Error('Photo not found');
  }
  const data = snap.data() as { dataUrl?: string };
  if (!data.dataUrl) {
    throw new Error('Missing photo data');
  }

  MEMORY_PHOTO_CACHE.set(photoId, data.dataUrl);
  try {
    sessionStorage.setItem(`vp_cache_${photoId}`, data.dataUrl);
  } catch {
    // Ignore storage write error
  }
  return data.dataUrl;
}
