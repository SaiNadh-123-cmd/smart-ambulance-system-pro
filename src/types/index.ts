export interface GPSCoordinate {
  lat: number;
  lng: number;
  timestamp?: number;
  speed?: number;
  heading?: number;
}

export interface HospitalInfo {
  id: string;
  name: string;
  address: string;
  location: GPSCoordinate;
  distance?: number;
  available_beds?: number;
}

export interface RouteOption {
  id: 'fastest' | 'alternative1' | 'alternative2';
  label: string;
  duration: number; // seconds
  distance: number; // meters
  polyline: google.maps.LatLngLiteral[];
  encodedPolyline?: string;
  trafficDuration?: number;
  summary: string;
}

export interface Driver {
  id: string;
  vehicleNumber: string;
  name: string;
  phone?: string;
  token: string;
}

export interface PoliceOfficer {
  id: string;
  badgeNumber: string;
  name: string;
  department: string;
  role: 'viewer' | 'commander';
  token: string;
}

export type EmergencyStatus =
  | 'initiated'
  | 'route_selected'
  | 'en_route'
  | 'clearance_requested'
  | 'arrived'
  | 'completed';

export interface PatientInfo {
  name?: string;
  age?: number;
  condition?: string;
}

export interface ClearanceAction {
  id: string;
  officerId: string;
  officerName: string;
  intersection: GPSCoordinate;
  intersectionName: string;
  timestamp: number;
  status: 'pending' | 'cleared';
  note?: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  senderRole: 'driver' | 'police';
  senderName: string;
  text: string;
  timestamp: number;
  read: boolean;
}

export interface EmergencySession {
  id: string;
  driverId: string;
  driverName: string;
  vehicleNumber: string;
  status: EmergencyStatus;
  patient?: PatientInfo;
  hospital: HospitalInfo;
  selectedRoute: RouteOption;
  allRoutes?: RouteOption[];
  startTime: number;
  endTime?: number;
  currentLocation: GPSCoordinate;
  locationHistory: GPSCoordinate[];
  assignedOfficerId?: string;
  clearanceActions: ClearanceAction[];
  chatMessages: ChatMessage[];
  eta?: number; // seconds remaining
  distanceRemaining?: number; // meters
  isOfflineMode?: boolean;
}

export interface OfflineCachedRoute {
  sessionId: string;
  route: RouteOption;
  hospital: HospitalInfo;
  cachedAt: number;
  tiles?: string[]; // cached tile URLs
}

export type UserRole = 'driver' | 'police' | null;

export interface AuthState {
  user: Driver | PoliceOfficer | null;
  role: UserRole;
  isAuthenticated: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}
