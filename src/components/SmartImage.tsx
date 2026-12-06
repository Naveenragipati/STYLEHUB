import { useState } from 'react';
import { Shirt } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function SmartImage({ src, alt, className = 'w-full h-full object-cover' }: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#F5F2EC] via-[#EAE3D8] to-[#DDD5C7] flex flex-col items-center justify-center p-4 text-center">
        <Shirt className="w-7 h-7 text-[#71717A] mb-2 stroke-[1.5]" />
        <span className="text-xs text-[#52525B] font-medium line-clamp-2 max-w-[18ch]">{alt}</span>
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
