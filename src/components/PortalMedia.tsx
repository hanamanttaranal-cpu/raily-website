import { useState } from 'react';
import { TrainFront } from 'lucide-react';

interface PortalMediaProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function PortalMedia({ src, alt, className = '', fallbackTitle }: PortalMediaProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 text-slate-200 p-8 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <TrainFront className="w-10 h-10 text-blue-300 mb-3" />
        <span className="text-sm font-medium">{fallbackTitle}</span>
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
}
