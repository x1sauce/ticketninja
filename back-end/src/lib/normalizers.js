export const SEGMENT_IDS = {
  Music: 'KZFzniwnSyZfZ7v7nJ',
  Sports: 'KZFzniwnSyZfZ7v7nE',
  'Arts & Theatre': 'KZFzniwnSyZfZ7v7na',
  Film: 'KZFzniwnSyZfZ7v7nn',
  Miscellaneous: 'KZFzniwnSyZfZ7v7n1',
};

export function pickImage(images) {
  if (!Array.isArray(images) || images.length === 0) return '';
  const candidates = images.filter((img) => img.width >= 800 && img.width <= 2000);
  const sorted = [...(candidates.length ? candidates : images)].sort((a, b) => {
    const aRatio = a.width / a.height;
    const bRatio = b.width / b.height;
    return Math.abs(aRatio - 16 / 9) - Math.abs(bRatio - 16 / 9);
  });
  return sorted[0]?.url || images[0]?.url || '';
}

export function pickGenre(classifications) {
  if (!Array.isArray(classifications) || classifications.length === 0) return '';
  const genreList = classifications.flatMap((c) => [
    c.segment?.name,
    c.genre?.name,
    c.subGenre?.name,
  ]);
  return [...new Set(genreList.filter(Boolean))].join(', ');
}

export function ticketStatusColor(code) {
  const c = (code || '').toLowerCase();
  if (c.includes('onsale')) return 'green';
  if (c.includes('offsale')) return 'red';
  if (c.includes('cancel')) return 'black';
  if (c.includes('postpon') || c.includes('resched')) return 'orange';
  return 'gray';
}

export function fullAddress(venue) {
  if (!venue) return '';
  return [
    venue?.name,
    venue?.address?.line1,
    [venue?.city?.name, venue?.state?.stateCode].filter(Boolean).join(', '),
    venue?.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
}

export function formatPriceRange(ranges) {
  if (!Array.isArray(ranges) || ranges.length === 0) return '';
  const r = ranges[0];
  const min = r?.min != null ? Number(r.min).toFixed(2) : null;
  const max = r?.max != null ? Number(r.max).toFixed(2) : null;
  if (min && max) return `$${min} ~ $${max}`;
  if (min) return `From $${min}`;
  if (max) return `Up to $${max}`;
  return '';
}

export function normEventRow(e) {
  return {
    id: e.id,
    name: e.name ?? '',
    dateLocal: e?.dates?.start?.localDate ?? '',
    imageUrl: pickImage(e.images),
    genre: pickGenre(e.classifications) || 'N/A',
    venue: e?._embedded?.venues?.[0]?.name ?? '',
  };
}
