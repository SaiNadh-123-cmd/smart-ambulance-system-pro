import { openDB, IDBPDatabase } from 'idb';
import { OFFLINE_DB_NAME, OFFLINE_DB_VERSION, OFFLINE_ROUTE_STORE, GOOGLE_MAPS_API_KEY, DEFAULT_HOSPITALS } from '../config/constants';
import type { OfflineCachedRoute, HospitalInfo, GPSCoordinate, RouteOption } from '../types';

let dbInstance: IDBPDatabase | null = null;

async function getDB(): Promise<IDBPDatabase> {
  if (dbInstance) return dbInstance;
  dbInstance = await openDB(OFFLINE_DB_NAME, OFFLINE_DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(OFFLINE_ROUTE_STORE)) {
        db.createObjectStore(OFFLINE_ROUTE_STORE, { keyPath: 'sessionId' });
      }
    },
  });
  return dbInstance;
}

// Call Google Directions API directly (no SDK needed for offline pre-fetch)
async function fetchRoute(
  origin: GPSCoordinate,
  destination: HospitalInfo,
  routeIndex: 0 | 1 | 2 = 0
): Promise<RouteOption | null> {
  const url = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.lat},${origin.lng}&destination=${destination.location.lat},${destination.location.lng}&traffic_model=best_guess&departure_time=now&alternatives=true&key=${GOOGLE_MAPS_API_KEY}`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    if (data.status !== 'OK' || !data.routes?.length) return null;

    const route = data.routes[routeIndex] || data.routes[0];
    const leg = route.legs[0];

    // Decode polyline
    const points = decodePolyline(route.overview_polyline.points);

    return {
      id: 'fastest',
      label: 'Fastest Route',
      duration: leg.duration.value,
      distance: leg.distance.value,
      polyline: points,
      encodedPolyline: route.overview_polyline.points,
      trafficDuration: leg.duration_in_traffic?.value,
      summary: route.summary,
    };
  } catch (e) {
    console.error('Offline route fetch failed:', e);
    return null;
  }
}

// Decode Google Maps encoded polyline
function decodePolyline(encoded: string): google.maps.LatLngLiteral[] {
  const points: google.maps.LatLngLiteral[] = [];
  let index = 0, lat = 0, lng = 0;
  while (index < encoded.length) {
    let b, shift = 0, result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lat += result & 1 ? ~(result >> 1) : result >> 1;
    shift = 0; result = 0;
    do { b = encoded.charCodeAt(index++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
    lng += result & 1 ? ~(result >> 1) : result >> 1;
    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }
  return points;
}

// Find nearest hospitals from current location
function sortHospitalsByDistance(origin: GPSCoordinate, hospitals: HospitalInfo[]): HospitalInfo[] {
  return [...hospitals].sort((a, b) => {
    const distA = Math.sqrt(Math.pow(a.location.lat - origin.lat, 2) + Math.pow(a.location.lng - origin.lng, 2));
    const distB = Math.sqrt(Math.pow(b.location.lat - origin.lat, 2) + Math.pow(b.location.lng - origin.lng, 2));
    return distA - distB;
  });
}

// Download and cache routes to nearest hospitals
export async function downloadOfflineRoutes(origin: GPSCoordinate): Promise<OfflineCachedRoute[]> {
  const db = await getDB();
  const hospitals = sortHospitalsByDistance(origin, DEFAULT_HOSPITALS);
  const cached: OfflineCachedRoute[] = [];

  // Download routes to top 3 nearest hospitals
  for (let i = 0; i < Math.min(3, hospitals.length); i++) {
    const hospital = hospitals[i];
    const route = await fetchRoute(origin, hospital);
    if (route) {
      const entry: OfflineCachedRoute = {
        sessionId: `offline_${hospital.id}`,
        route,
        hospital,
        cachedAt: Date.now(),
      };
      await db.put(OFFLINE_ROUTE_STORE, entry);
      cached.push(entry);
    }
  }

  return cached;
}

// Get cached routes
export async function getCachedRoutes(): Promise<OfflineCachedRoute[]> {
  try {
    const db = await getDB();
    return await db.getAll(OFFLINE_ROUTE_STORE);
  } catch {
    return [];
  }
}

// Get cached route for a specific hospital
export async function getCachedRouteForHospital(hospitalId: string): Promise<OfflineCachedRoute | null> {
  try {
    const db = await getDB();
    return (await db.get(OFFLINE_ROUTE_STORE, `offline_${hospitalId}`)) || null;
  } catch {
    return null;
  }
}

// Check if offline routes are cached and fresh (< 30 min)
export async function hasValidOfflineRoutes(): Promise<boolean> {
  const routes = await getCachedRoutes();
  if (!routes.length) return false;
  const thirtyMin = 30 * 60 * 1000;
  return routes.some((r) => Date.now() - r.cachedAt < thirtyMin);
}

// Clear old cache
export async function clearOfflineCache(): Promise<void> {
  const db = await getDB();
  await db.clear(OFFLINE_ROUTE_STORE);
}

export { decodePolyline };
