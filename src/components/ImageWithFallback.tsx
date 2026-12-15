import React, { useState } from 'react';
import { Flame } from 'lucide-react';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  className?: string;
}

export const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#1B4332] to-[#132A1E] p-6 text-center text-[#FAF8F3] ${className}`}
      >
        <Flame className="h-8 w-8 text-[#FBBF24]" />
        <p className="mt-2 max-w-xs text-xs font-medium text-[#E5E1D8]">{alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
