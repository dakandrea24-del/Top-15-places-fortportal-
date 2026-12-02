import React, { useEffect, useState } from 'react';
import { getCachedVenuePhotoSync, resolveVenuePhotoUrl } from '../utils/photoUpload';

interface VenueImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  fallbackSrc?: string;
}

export const VenueImage: React.FC<VenueImageProps> = ({
  src,
  fallbackSrc = '/src/assets/images/hero_fort_portal_christmas_1795590556716.jpg',
  alt,
  onError,
  ...rest
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => {
    const cached = getCachedVenuePhotoSync(src);
    return cached ?? fallbackSrc;
  });

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedVenuePhotoSync(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }

    if (!src.startsWith('fsphoto://')) {
      setResolvedSrc(src || fallbackSrc);
      return;
    }

    resolveVenuePhotoUrl(src)
      .then((dataUrl) => {
        if (!cancelled) setResolvedSrc(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setResolvedSrc(fallbackSrc);
      });

    return () => {
      cancelled = true;
    };
  }, [src, fallbackSrc]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={(e) => {
        if (resolvedSrc !== fallbackSrc) {
          setResolvedSrc(fallbackSrc);
        } else {
          onError?.(e);
        }
      }}
      {...rest}
    />
  );
};
