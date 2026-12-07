import { NextRequest, NextResponse } from 'next/server';

interface NominatimReverseResponse {
  display_name?: string;
  name?: string;
  address?: {
    road?: string;
    house_number?: string;
    neighbourhood?: string;
    suburb?: string;
    village?: string;
    city_district?: string;
    city?: string;
    town?: string;
    county?: string;
    state?: string;
  };
}

function formatReadableAddress(data: NominatimReverseResponse, lat: number, lng: number): string {
  const addr = data.address;
  if (addr) {
    const roadLine = [addr.road, addr.house_number].filter(Boolean).join(' No. ').trim();
    const parts = [
      data.name && data.name !== addr.road ? data.name : '',
      roadLine,
      addr.neighbourhood,
      addr.suburb || addr.village,
      addr.city_district,
      addr.city || addr.town || addr.county,
    ].filter((part): part is string => Boolean(part && part.trim().length > 0));

    const unique = Array.from(new Set(parts));
    if (unique.length >= 2) {
      return unique.join(', ');
    }
  }

  if (data.display_name && data.display_name.trim().length > 0) {
    return data.display_name.trim();
  }

  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export async function GET(request: NextRequest) {
  const lat = Number(request.nextUrl.searchParams.get('lat'));
  const lng = Number(request.nextUrl.searchParams.get('lng'));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ address: 'Koordinat tidak valid' }, { status: 400 });
  }

  const fallbackCoords = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=id`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'AyamCedepeBSD/1.0' },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      return NextResponse.json({ address: fallbackCoords });
    }

    const data = (await response.json()) as NominatimReverseResponse;
    return NextResponse.json({ address: formatReadableAddress(data, lat, lng) });
  } catch {
    return NextResponse.json({ address: fallbackCoords });
  }
}
