const MODEL_IMAGE_PATTERNS: [RegExp, string][] = [
  [/nexon/i, '/cars/tata-nexon.webp'],
  [/harrier/i, '/cars/tata-harrier.webp'],
  [/creta/i, '/cars/hyundai-creta.webp'],
  [/verna/i, '/cars/hyundai-verna.webp'],
  [/xuv\s*700/i, '/cars/mahindra-xuv700.webp'],
  [/scorpio/i, '/cars/mahindra-scorpio-n.webp'],
  [/grand\s*vitara/i, '/cars/maruti-grand-vitara.webp'],
  [/baleno/i, '/cars/maruti-baleno.webp'],
  [/seltos/i, '/cars/kia-seltos.webp'],
  [/hyryder/i, '/cars/toyota-hyryder.webp'],
  [/virtus/i, '/cars/volkswagen-virtus.webp'],
  [/slavia/i, '/cars/skoda-slavia.webp'],
];

const BODY_TYPE_FALLBACKS: Record<string, string> = {
  SUV: '/cars/mahindra-xuv700.webp',
  Sedan: '/cars/volkswagen-virtus.webp',
  Hatchback: '/cars/maruti-baleno.webp',
  MUV: '/cars/mahindra-scorpio-n.webp',
  EV: '/cars/tata-nexon.webp',
};

/**
 * Resolves a real photograph URL for a vehicle model, preferring an explicit
 * catalog URL and falling back to verified local model or body-type photos.
 */
export function resolveCarImageUrl(
  modelName?: string | null,
  bodyType?: string | null,
  explicitImageUrl?: string | null
): string {
  const trimmed = explicitImageUrl?.trim();
  if (trimmed) {
    return trimmed;
  }

  if (modelName) {
    for (const [pattern, path] of MODEL_IMAGE_PATTERNS) {
      if (pattern.test(modelName)) {
        return path;
      }
    }
  }

  if (bodyType && BODY_TYPE_FALLBACKS[bodyType]) {
    return BODY_TYPE_FALLBACKS[bodyType];
  }

  return '/cars/tata-nexon.webp';
}
