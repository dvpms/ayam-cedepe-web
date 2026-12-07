const EARTH_RADIUS_KM = 6371;
const ROAD_DETOUR_FACTOR = 1.25;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function calculateEstimatedRoadDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadKm = EARTH_RADIUS_KM * c * ROAD_DETOUR_FACTOR;
  return Math.max(0.1, Math.round(roadKm * 10) / 10);
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

export function formatDistanceKm(km: number): string {
  return `~${km.toFixed(1).replace('.', ',')} km`;
}
