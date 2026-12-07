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
        'relative w-full h-48 rounded-xl bg-[#090d14] border border-white/[0.08] flex items-center justify-center overflow-hidden select-none',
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
        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090d14]/85 via-transparent to-[#090d14]/20"
      />
      <div className="absolute bottom-2.5 right-3 text-[10px] font-semibold uppercase tracking-wider text-slate-200 bg-slate-950/75 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-white/15">
        {bodyType}
      </div>
    </div>
  );
}
