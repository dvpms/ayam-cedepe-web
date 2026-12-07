import { NextRequest, NextResponse } from 'next/server';
import { OUTLET_CONFIG } from '@/config/site';

export interface GeocodeSearchResult {
  id: string;
  label: string;
  address: string;
  lat: number;
  lng: number;
}

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number;
    osm_type?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    county?: string;
    state?: string;
    countrycode?: string;
  };
}

interface NominatimSearchItem {
  place_id?: number;
  display_name?: string;
  name?: string;
  lat?: string;
  lon?: string;
}

function buildPhotonAddress(props: NonNullable<PhotonFeature['properties']>): {
  label: string;
  address: string;
} {
  const streetLine = [props.street, props.housenumber].filter(Boolean).join(' ').trim();
  const primary = (props.name || streetLine || props.district || props.city || '').trim();
  const parts = [
    props.name,
    streetLine && streetLine !== props.name ? streetLine : '',
    props.district && props.district !== props.name ? props.district : '',
    props.locality && props.locality !== props.district ? props.locality : '',
    props.city || props.county,
    props.state,
  ].filter((part): part is string => Boolean(part && part.trim().length > 0));

  const uniqueParts = Array.from(new Set(parts));
  const address = uniqueParts.join(', ');
  return {
    label: primary || uniqueParts[0] || 'Lokasi Ditemukan',
    address: address || primary || 'Lokasi Ditemukan',
  };
}

async function searchWithPhoton(query: string): Promise<GeocodeSearchResult[]> {
  const { lat, lng } = OUTLET_CONFIG.coordinates;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&lat=${lat}&lon=${lng}&limit=6`;

  const response = await fetch(url, {
    headers: { 'User-Agent': 'AyamCedepeBSD/1.0' },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return [];

  const data = (await response.json()) as { features?: PhotonFeature[] };
  const features = Array.isArray(data.features) ? data.features : [];

  const results: GeocodeSearchResult[] = [];
  for (let i = 0; i < features.length; i += 1) {
    const feature = features[i];
    const coords = feature.geometry?.coordinates;
    const props = feature.properties ?? {};
    if (!coords || coords.length < 2) continue;
    if (props.countrycode && props.countrycode.toUpperCase() !== 'ID') continue;

    const [lonVal, latVal] = coords;
    if (!Number.isFinite(latVal) || !Number.isFinite(lonVal)) continue;

    const { label, address } = buildPhotonAddress(props);
    results.push({
      id: `photon-${props.osm_type ?? 'n'}-${props.osm_id ?? i}`,
      label,
      address,
      lat: latVal,
      lng: lonVal,
    });
  }
  return results;
}

async function searchWithNominatim(query: string): Promise<GeocodeSearchResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&limit=6&q=${encodeURIComponent(query)}&accept-language=id`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'AyamCedepeBSD/1.0' },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return [];

  const items = (await response.json()) as NominatimSearchItem[];
  if (!Array.isArray(items)) return [];

  const results: GeocodeSearchResult[] = [];
  for (const item of items) {
    const latVal = Number(item.lat);
    const lonVal = Number(item.lon);
    if (!Number.isFinite(latVal) || !Number.isFinite(lonVal) || !item.display_name) continue;
    const label =
      (item.name && item.name.trim()) || item.display_name.split(',')[0]?.trim() || 'Lokasi';
    results.push({
      id: `nom-${item.place_id ?? `${latVal}-${lonVal}`}`,
      label,
      address: item.display_name,
      lat: latVal,
      lng: lonVal,
    });
  }
  return results;
}

export async function GET(request: NextRequest) {
  const rawQuery = request.nextUrl.searchParams.get('q') ?? '';
  const query = rawQuery.trim();
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    let results = await searchWithPhoton(query);
    if (results.length === 0) {
      results = await searchWithNominatim(query);
    }
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
