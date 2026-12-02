import { useEffect, useState } from 'react';
import { getPrivatePhoto } from '../../lib/api';
import type { Photo } from '../../lib/types';

type Props = { photo: Photo; token: string; label: string; className?: string };

export function PrivatePhoto({ photo, token, label, className = '' }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setUrl(null);
    setFailed(false);

    if (photo.available === false) return;

    getPrivatePhoto(token, photo.id)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setUrl(objectUrl);
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photo.id, photo.available, token]);

  return (
    <div className={`photo-frame ${className}`}>
      {url ? (
        <img src={url} alt={photo.altText} />
      ) : (
        <div
          className="photo-frame__placeholder"
          role="img"
          aria-label={
            photo.available === false
              ? `${label} is not uploaded yet`
              : failed
                ? `${label} is temporarily unavailable`
                : `${label} is loading`
          }
        >
          <span className="photo-frame__arc" aria-hidden="true" />
          <span className="photo-frame__placeholder-label">
            {photo.available === false ? 'Photo to come' : failed ? 'Photo unavailable' : label}
          </span>
        </div>
      )}
    </div>
  );
}
