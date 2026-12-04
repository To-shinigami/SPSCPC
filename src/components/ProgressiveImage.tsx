import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ProgressiveImageProps {
  src: string;
  alt: string;
  placeholderSrc?: string;
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  fallbackTitle?: string;
}

export function ProgressiveImage({
  src,
  alt,
  placeholderSrc,
  priority = false,
  className = '',
  imgClassName = '',
  fallbackTitle,
}: ProgressiveImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [shouldLoad, setShouldLoad] = useState(priority);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  // Reset state if src changes
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    if (priority) {
      setShouldLoad(true);
    }
  }, [src, priority]);

  // Lazy-load trigger via IntersectionObserver
  useEffect(() => {
    if (priority || shouldLoad) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            observer.disconnect();
            break;
          }
        }
      },
      { rootMargin: '260px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [priority, shouldLoad]);

  // Handle already-cached images cleanly
  useEffect(() => {
    if (!shouldLoad) return;
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [shouldLoad, src]);

  const hasValidLqip = Boolean(
    placeholderSrc && placeholderSrc.startsWith('data:image/'),
  );

  if (failed) {
    return (
      <div
        className={`relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[var(--placeholder-from)] via-[var(--placeholder-via)] to-[var(--placeholder-to)] text-[var(--muted)] px-4 text-center ${className}`}
      >
        <ImageIcon className="w-6 h-6 mb-2 text-[var(--accent-blue)]" />
        <span className="text-xs font-medium text-[var(--ink)] truncate max-w-full">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[var(--placeholder-from)] via-[var(--placeholder-via)] to-[var(--placeholder-to)] ${className}`}
    >
      {/* Low-Resolution Blur-Up Placeholder Layer */}
      {hasValidLqip ? (
        <img
          src={placeholderSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none select-none absolute inset-0 w-full h-full object-cover scale-110 blur-xl transition-opacity duration-500 ease-out ${
            loaded ? 'opacity-0' : 'opacity-100'
          }`}
        />
      ) : (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--placeholder-from)] via-[var(--placeholder-via)] to-[var(--placeholder-to)] transition-opacity duration-500 ease-out ${
            loaded ? 'opacity-0' : 'opacity-100 animate-pulse'
          }`}
        />
      )}

      {/* Full-Resolution Progressive Image */}
      {shouldLoad && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`relative w-full h-full object-cover transition-[opacity,filter,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[opacity,filter,transform] ${
            loaded
              ? 'opacity-100 blur-0 scale-100'
              : 'opacity-0 blur-md scale-[1.03]'
          } ${imgClassName}`}
        />
      )}
    </div>
  );
}
