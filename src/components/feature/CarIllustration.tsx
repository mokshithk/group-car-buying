import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { resolveCarImageUrl } from '@/lib/carImages';

interface CarIllustrationProps {
  bodyType?: 'Hatchback' | 'Sedan' | 'SUV' | 'MUV' | 'EV' | string;
  imageUrl?: string | null;
  modelName?: string | null;
  alt?: string;
  className?: string;
}

export function CarIllustration({
  bodyType = 'SUV',
  imageUrl,
  modelName,
  alt,
  className,
}: CarIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl, modelName, alt]);

  const resolvedSrc = resolveCarImageUrl(
    modelName || alt,
    bodyType,
    imgFailed ? null : imageUrl
  );

  return (
    <div
      className={cn(
        'relative w-full h-56 rounded-none bg-[#F2F1F1] flex items-center justify-center overflow-hidden select-none',
        className
      )}
    >
      <img
        src={resolvedSrc}
        alt={alt || modelName || `${bodyType} car`}
        loading="lazy"
        decoding="async"
        onError={() => {
          if (!imgFailed && imageUrl) {
            setImgFailed(true);
          }
        }}
        className="w-full h-full object-contain object-center p-3 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
