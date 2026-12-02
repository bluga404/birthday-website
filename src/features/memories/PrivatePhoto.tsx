import { useEffect, useState } from 'react';
import type { Photo } from '../../lib/types';
import { loadPrivatePhoto } from './photoCache';

type Props = { photo: Photo; token: string; label: string; className?: string };

export function PrivatePhoto({ photo, token, label, className = '' }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setUrl(null);
    setFailed(false);

    if (photo.available === false) return;

    loadPrivatePhoto(token, photo.id)
      .then((objectUrl) => {
        if (active) setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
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
