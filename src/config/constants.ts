import type { HospitalInfo } from '../types';

export const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;

export const GPS_UPDATE_INTERVAL_MS = 4000; // 4 seconds

export const OFFLINE_DB_NAME = 'smartambulance-offline';
export const OFFLINE_DB_VERSION = 1;
export const OFFLINE_ROUTE_STORE = 'cachedRoutes';
export const OFFLINE_TILES_STORE = 'cachedTiles';

// Demo credentials
export const DEMO_DRIVERS = [
  { id: 'DRV001', vehicleNumber: 'AMB-001', name: 'Rajesh Kumar', password: 'driver123' },
  { id: 'DRV002', vehicleNumber: 'AMB-002', name: 'Suresh Patel', password: 'driver123' },
  { id: 'DRV003', vehicleNumber: 'AMB-003', name: 'Priya Singh', password: 'driver456' },
];

export const DEMO_OFFICERS = [
  { id: 'OFF001', badgeNumber: 'officer001', name: 'Insp. Sharma', department: 'Traffic Control HQ', password: 'police123', role: 'commander' as const },
  { id: 'OFF002', badgeNumber: 'officer002', name: 'SI Mehta', department: 'Zone B Traffic', password: 'police123', role: 'viewer' as const },
];

// Fallback hospitals (used when location API unavailable)
export const DEFAULT_HOSPITALS: HospitalInfo[] = [
  {
    id: 'H001',
    name: 'Apollo Hospitals',
    address: 'Jubilee Hills, Hyderabad',
    location: { lat: 17.4239, lng: 78.4738 },
    available_beds: 12,
  },
  {
    id: 'H002',
    name: 'KIMS Hospital',
    address: 'Minister Road, Secunderabad',
    location: { lat: 17.4400, lng: 78.4980 },
    available_beds: 8,
  },
  {
    id: 'H003',
    name: 'Yashoda Hospital',
    address: 'Somajiguda, Hyderabad',
    location: { lat: 17.4326, lng: 78.4471 },
    available_beds: 5,
  },
  {
    id: 'H004',
    name: 'Care Hospital',
    address: 'Banjara Hills, Hyderabad',
    location: { lat: 17.4156, lng: 78.4482 },
    available_beds: 15,
  },
];

export const MAP_STYLES_DARK: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#0d1117' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0d1117' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6b7280' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1a2332' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#0d1117' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#1e2d45' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#0d1117' }] },
  { featureType: 'road.highway', elementType: 'labels.text.fill', stylers: [{ color: '#fed7aa' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0d2137' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#4b5563' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#0f1923' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#0d1117' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#1f2937' }] },
  { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#9ca3af' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#d1d5db' }] },
];
