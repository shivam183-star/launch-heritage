/*
 * Pieces of the launch hero:
 *  - Medallion: a round, gold-ringed seal or logo.
 */
import { useState } from 'react';

/**
 * Round, gold-ringed seal, with a caption below when it has a `title`. `sizeClass` overrides the diameter;
 * `padClass` sets the space around a `contain` image.
 */
export function Medallion({ src, alt, contain = false, padClass = 'p-2.5 sm:p-3', sizeClass, title, subtitle, hi, c }) {
  const [failed, setFailed] = useState(false);
  const size = sizeClass ?? 'size-[4.5rem] sm:size-24 lg:size-28';
  return (
    <figure className="flex w-full max-w-56 flex-col items-center text-center">
      <div className="rounded-full bg-gradient-to-br from-gold-500 via-gold-500 to-terracotta-500 p-[3px] shadow-lift">
        <div className={`${size} overflow-hidden rounded-full border-2 border-white/90 bg-white`}>
          {!failed && (
            <img
              src={src}
              alt={alt}
              decoding="async"
              onError={() => setFailed(true)}
              className={`size-full ${contain ? `object-contain ${padClass}` : 'object-cover object-top'}`}
            />
          )}
        </div>
      </div>
      {title && (
        <figcaption className={`mt-2.5 ${c.glow}`}>
          <span className={`block font-semibold leading-tight ${c.capTitle} ${hi ? 'text-[13px] sm:text-base' : 'text-xs sm:text-[15px]'}`}>
            {title}
          </span>
          {subtitle && <span className={`mt-0.5 block text-[10px] sm:text-xs leading-snug font-medium ${c.capSub}`}>{subtitle}</span>}
        </figcaption>
      )}
    </figure>
  );
}
