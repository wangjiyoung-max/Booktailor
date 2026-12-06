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
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
