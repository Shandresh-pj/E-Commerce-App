export const MIN_DELIVERY_MINUTES = 10;
export const DEFAULT_PICKUP_HUB = {
  lat: 10.0206,
  lng: 77.9614,
  label: 'SVK MART Express Hub',
};

export interface DeliveryEtaEstimate {
  distanceKm: number;
  minMinutes: number;
  maxMinutes: number;
  etaRangeLabel: string;
  pickup: { lat: number; lng: number; label: string };
  drop: { lat: number; lng: number; label: string };
  routePoints: Array<{
    RouteId: string;
    latitude: number;
    longitude: number;
  }>;
}

const toRad = (deg: number) => (deg * Math.PI) / 180;

export const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return 2.4;
  }
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.4, Number((R * c).toFixed(2)));
};

/**
 * Computes delivery ETA strictly bounded from a 10-minute minimum floor up to
 * the estimated Google Maps driving travel time between pickup hub and drop point.
 */
export const estimateGoogleMapsDeliveryEta = (params?: {
  pickupLat?: number;
  pickupLng?: number;
  pickupLabel?: string;
  dropLat?: number;
  dropLng?: number;
  dropLabel?: string;
}): DeliveryEtaEstimate => {
  const pickupLat = Number.isFinite(Number(params?.pickupLat)) && Number(params?.pickupLat) !== 0
    ? Number(params?.pickupLat)
    : DEFAULT_PICKUP_HUB.lat;
  const pickupLng = Number.isFinite(Number(params?.pickupLng)) && Number(params?.pickupLng) !== 0
    ? Number(params?.pickupLng)
    : DEFAULT_PICKUP_HUB.lng;
  const dropLat = Number.isFinite(Number(params?.dropLat)) && Number(params?.dropLat) !== 0
    ? Number(params?.dropLat)
    : pickupLat + 0.018;
  const dropLng = Number.isFinite(Number(params?.dropLng)) && Number(params?.dropLng) !== 0
    ? Number(params?.dropLng)
    : pickupLng + 0.022;

  const distanceKm = calculateDistanceKm(pickupLat, pickupLng, dropLat, dropLng);
  // Road-adjusted factor (1.35x) at ~26 km/h urban speed + 5 min dispatch prep, clamped >= 10 mins
  const estimatedTravelMins = Math.round((distanceKm * 1.35 / 26) * 60 + 5);
  const maxMinutes = Math.max(MIN_DELIVERY_MINUTES, Math.min(90, estimatedTravelMins));

  const pickupLabel = params?.pickupLabel || DEFAULT_PICKUP_HUB.label;
  const dropLabel = params?.dropLabel || 'Delivery Pin';

  const midLat = (pickupLat + dropLat) / 2;
  const midLng = (pickupLng + dropLng) / 2;

  return {
    distanceKm,
    minMinutes: MIN_DELIVERY_MINUTES,
    maxMinutes,
    etaRangeLabel:
      maxMinutes <= MIN_DELIVERY_MINUTES
        ? `${MIN_DELIVERY_MINUTES} mins`
        : `${MIN_DELIVERY_MINUTES}–${maxMinutes} mins`,
    pickup: { lat: pickupLat, lng: pickupLng, label: pickupLabel },
    drop: { lat: dropLat, lng: dropLng, label: dropLabel },
    routePoints: [
      { RouteId: 'pickup-drop', latitude: pickupLat, longitude: pickupLng },
      { RouteId: 'pickup-drop', latitude: midLat, longitude: midLng },
      { RouteId: 'pickup-drop', latitude: dropLat, longitude: dropLng },
    ],
  };
};

export const buildGoogleMapsDirectionsUrl = (
  pickupLat: number,
  pickupLng: number,
  dropLat: number,
  dropLng: number,
): string =>
  `https://www.google.com/maps/dir/?api=1&origin=${pickupLat},${pickupLng}&destination=${dropLat},${dropLng}&travelmode=driving`;
