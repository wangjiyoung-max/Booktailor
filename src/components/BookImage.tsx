import {useState} from 'react';
import {BookOpen} from 'lucide-react';

interface BookImageProps {
  src: string;
  alt: string;
  title: string;
  tone?: string;
  className?: string;
}

export function BookImage({
  src,
  alt,
  title,
  tone = '#435a86',
  className = '',
}: BookImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
        style={{
          background: `linear-gradient(155deg, ${tone} 0%, #23324f 100%)`,
        }}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-7 h-7 text-white/75 mb-3" strokeWidth={1.5} />
        <span className="font-serif-kr text-sm font-medium text-white/95 line-clamp-2 text-balance">
          {title}
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden @container">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={className}
      />
      <div
        aria-hidden="true"
        className="hidden @min-[76px]:block pointer-events-none select-none absolute inset-x-0 bottom-0 pt-3 pb-1 px-1.5 bg-gradient-to-t from-black/60 via-black/25 to-transparent text-right"
      >
        <span className="block font-sans text-[6pt] leading-[1.2] tracking-tight text-white/95 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
          이 이미지는 Google AI Studio에서 제작된 이미지입니다.
        </span>
      </div>
    </div>
  );
}
