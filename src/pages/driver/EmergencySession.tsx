import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GoogleMap, Polyline, Marker, useJsApiLoader
} from '@react-google-maps/api';
import {
  Navigation, Clock, Gauge, Send, Radio, CheckCircle,
  ArrowLeft, AlertTriangle, MessageSquare, ChevronUp, ChevronDown, WifiOff, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGeolocation } from '../../hooks/useGeolocation';
import { useToast } from '../../context/ToastContext';
import { createSession, updateSession, sendChatMessage, subscribeToMessages, subscribeToSessions } from '../../config/firebase';
import { getCachedRoutes } from '../../utils/offlineStorage';
import { GOOGLE_MAPS_API_KEY, DEFAULT_HOSPITALS, MAP_STYLES_DARK } from '../../config/constants';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import type { EmergencySession, RouteOption, HospitalInfo, ChatMessage, Driver } from '../../types';

const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry'];

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${s > 0 ? s + 's' : ''}`;
}
function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

export default function EmergencySession() {
  const { user } = useAuth();
  const driver = user as Driver;
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { location, isTracking } = useGeolocation(true);

  const { isLoaded } = useJsApiLoader({ id: 'google-map-script', googleMapsApiKey: GOOGLE_MAPS_API_KEY, libraries: LIBRARIES });

  const [step, setStep] = useState<'hospital' | 'route' | 'navigate'>('hospital');
  const [selectedHospital, setSelectedHospital] = useState<HospitalInfo | null>(null);
  const [routeOptions, setRouteOptions] = useState<RouteOption[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<RouteOption | null>(null);
  const [session, setSession] = useState<EmergencySession | null>(null);
  const [sessionId] = useState(`SES_${Date.now()}`);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
  const [mapRef, setMapRef] = useState<google.maps.Map | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [clearanceStatus, setClearanceStatus] = useState<string | null>(null);
  const [showEndModal, setShowEndModal] = useState(false);
  const [eta, setEta] = useState<number | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const directionsServiceRef = useRef<google.maps.DirectionsService | null>(null);

  useEffect(() => {
    const onOffline = () => { setIsOffline(true); addToast({ type: 'warning', title: 'Offline Mode', message: 'Using cached offline maps' }); };
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => { window.removeEventListener('offline', onOffline); window.removeEventListener('online', onOnline); };
  }, []);

  // Load routes using Directions API
  const loadRoutes = useCallback(async (hospital: HospitalInfo) => {
    if (!location) return;
    setIsLoadingRoutes(true);
    setRouteOptions([]);

    // Try offline first if no network
    if (isOffline) {
      const cached = await getCachedRoutes();
      const match = cached.find((c) => c.hospital.id === hospital.id);
      if (match) {
        setRouteOptions([{ ...match.route, id: 'fastest', label: 'Cached Route (Offline)' }]);
        setIsLoadingRoutes(false);
        return;
      }
    }

    if (!isLoaded) { setIsLoadingRoutes(false); return; }
    const svc = new google.maps.DirectionsService();
    directionsServiceRef.current = svc;

    const alternatives: RouteOption[] = [];

    svc.route({
      origin: { lat: location.lat, lng: location.lng },
      destination: { lat: hospital.location.lat, lng: hospital.location.lng },
      travelMode: google.maps.TravelMode.DRIVING,
      provideRouteAlternatives: true,
      drivingOptions: { departureTime: new Date(), trafficModel: google.maps.TrafficModel.BEST_GUESS },
    }, (result, status) => {
      if (status === google.maps.DirectionsStatus.OK && result) {
        result.routes.slice(0, 3).forEach((route, i) => {
          const leg = route.legs[0];
          const path = route.overview_path.map((p) => ({ lat: p.lat(), lng: p.lng() }));
          alternatives.push({
            id: i === 0 ? 'fastest' : i === 1 ? 'alternative1' : 'alternative2',
            label: i === 0 ? '⚡ Fastest (Traffic-Optimized)' : i === 1 ? '🔄 Alternative Route' : '🛣️ Scenic Route',
            duration: leg.duration?.value || 0,
            distance: leg.distance?.value || 0,
            polyline: path,
            trafficDuration: (leg as any).duration_in_traffic?.value,
            summary: route.summary,
          });
        });
        setRouteOptions(alternatives);
      } else {
        addToast({ type: 'error', title: 'Route Error', message: 'Failed to fetch directions. Using offline cache.' });
        // Fallback to offline
        getCachedRoutes().then((cached) => {
          const match = cached.find((c) => c.hospital.id === hospital.id);
          if (match) setRouteOptions([{ ...match.route, id: 'fastest', label: 'Offline Cached Route' }]);
        });
      }
      setIsLoadingRoutes(false);
    });
  }, [location, isOffline, isLoaded]);

  const handleHospitalSelect = (hospital: HospitalInfo) => {
    setSelectedHospital(hospital);
    setStep('route');
    loadRoutes(hospital);
  };

  const handleRouteSelect = async (route: RouteOption) => {
    if (!location || !selectedHospital) return;
    setSelectedRoute(route);

    const newSession: EmergencySession = {
      id: sessionId,
      driverId: driver.id,
      driverName: driver.name,
      vehicleNumber: driver.vehicleNumber,
      status: 'en_route',
      hospital: selectedHospital,
      selectedRoute: route,
      allRoutes: routeOptions,
      startTime: Date.now(),
      currentLocation: location,
      locationHistory: [location],
      clearanceActions: [],
      chatMessages: [],
      eta: route.duration,
      distanceRemaining: route.distance,
      isOfflineMode: isOffline,
    };
    setSession(newSession);
    setEta(route.duration);
    await createSession(newSession);

    addToast({ type: 'success', title: 'Emergency Active', message: 'Police notified. Live tracking started.' });
    setStep('navigate');
  };

  // Publish GPS updates
  useEffect(() => {
    if (!session || step !== 'navigate' || !location) return;
    const updates = {
      currentLocation: location,
      locationHistory: [...(session.locationHistory || []), location].slice(-50),
      eta: eta ? Math.max(0, eta - 4) : undefined,
    };
    setSession((prev) => prev ? { ...prev, ...updates } : prev);
    updateSession(sessionId, updates);
  }, [location, step]);

  // ETA countdown
  useEffect(() => {
    if (step !== 'navigate' || !eta) return;
    const t = setInterval(() => setEta((e) => e !== null ? Math.max(0, e - 1) : null), 1000);
    return () => clearInterval(t);
  }, [step, eta]);

  // Subscribe to chat
  useEffect(() => {
    if (step !== 'navigate') return;
    const unsub = subscribeToMessages(sessionId, (msgs) => {
      setChatMessages(msgs);
      if (!chatOpen) setUnreadCount((u) => u + 1);
    });
    return unsub;
  }, [step, sessionId, chatOpen]);

  // Subscribe to session (to receive clearance updates)
  useEffect(() => {
    if (step !== 'navigate') return;
    const unsub = subscribeToSessions((sessions) => {
      const s = sessions[sessionId];
      if (s?.clearanceActions?.length) {
        const last = s.clearanceActions[s.clearanceActions.length - 1];
        if (last.status === 'cleared') setClearanceStatus(`Route cleared at ${last.intersectionName}!`);
      }
    });
    return unsub;
  }, [step, sessionId]);

  // Center map on ambulance location
  useEffect(() => {
    if (mapRef && location) {
      mapRef.panTo({ lat: location.lat, lng: location.lng });
    }
  }, [location, mapRef]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sessionId,
      senderId: driver.id,
      senderRole: 'driver',
      senderName: driver.name,
      text: newMessage.trim(),
      timestamp: Date.now(),
      read: false,
    };
    await sendChatMessage(sessionId, msg);
    setNewMessage('');
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleRequestClearance = async () => {
    await updateSession(sessionId, { status: 'clearance_requested' });
    addToast({ type: 'info', title: 'Clearance Requested', message: 'Alert sent to traffic police officers' });
  };

  const handleArrived = async () => {
    await updateSession(sessionId, { status: 'arrived', endTime: Date.now() });
    // Save to localStorage history
    const hist = JSON.parse(localStorage.getItem('ams_trip_history') || '[]');
    hist.unshift({ ...session, status: 'arrived', endTime: Date.now() });
    localStorage.setItem('ams_trip_history', JSON.stringify(hist.slice(0, 20)));
    navigate('/driver');
    addToast({ type: 'success', title: 'Arrived Safely', message: 'Session ended. Great job!' });
  };

  const mapCenter = location || { lat: 17.425, lng: 78.48 };

  // ── STEP: Hospital selection ──
  if (step === 'hospital') {
    return (
      <div style={{ minHeight: 'calc(100dvh - 60px)', background: '#060b14', padding: '1.5rem', maxWidth: 700, margin: '0 auto' }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => navigate('/driver')} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', marginBottom: '1.5rem', padding: 0 }}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '999px', padding: '0.375rem 1rem', marginBottom: '1.5rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', animation: 'ping-emergency 1s infinite' }} />
            <span style={{ color: '#ef4444', fontSize: '0.8rem', fontWeight: 600 }}>EMERGENCY ACTIVE</span>
          </div>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.5rem' }}>Select Hospital Destination</h2>
          <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.875rem' }}>Choose nearest hospital. Route will be calculated with live traffic data.</p>
        </motion.div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {DEFAULT_HOSPITALS.map((h, i) => (
            <motion.div key={h.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
              onClick={() => handleHospitalSelect(h)}
              style={{ cursor: 'pointer', background: 'rgba(15,25,35,0.9)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', transition: 'all 0.2s' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(239,68,68,0.08)'; e.currentTarget.style.borderColor = 'rgba(239,68,68,0.3)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(15,25,35,0.9)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
            >
              <div style={{ width: 48, height: 48, borderRadius: '14px', background: i === 0 ? 'rgba(239,68,68,0.15)' : 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', flexShrink: 0 }}>🏥</div>
              <div style={{ flex: 1 }}>
                <p style={{ color: '#f1f5f9', fontWeight: 700, margin: 0, fontFamily: 'Outfit, sans-serif' }}>{h.name}</p>
                <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>{h.address}</p>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                {h.available_beds && <span style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px' }}>{h.available_beds} beds</span>}
                {i === 0 && <span style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px', borderRadius: '6px' }}>NEAREST</span>}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // ── STEP: Route selection ──
  if (step === 'route') {
    return (
      <div style={{ minHeight: 'calc(100dvh - 60px)', background: '#060b14', padding: '1.5rem', maxWidth: 700, margin: '0 auto' }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <button onClick={() => setStep('hospital')} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem', marginBottom: '1.5rem', padding: 0 }}>
            <ArrowLeft size={16} /> Change Hospital
          </button>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.25rem' }}>Select Route</h2>
          <p style={{ color: '#6b7280', marginBottom: '1.5rem', fontSize: '0.875rem' }}>Destination: <span style={{ color: '#e2e8f0', fontWeight: 600 }}>🏥 {selectedHospital?.name}</span></p>
        </motion.div>

        {isLoadingRoutes ? (
          <div style={{ textAlign: 'center', padding: '3rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <div style={{ width: 56, height: 56, border: '3px solid rgba(239,68,68,0.2)', borderTopColor: '#ef4444', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Calculating routes with live traffic…</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {routeOptions.map((route, i) => (
              <motion.div key={route.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }}
                onClick={() => handleRouteSelect(route)}
                style={{ cursor: 'pointer', background: i === 0 ? 'rgba(239,68,68,0.08)' : 'rgba(15,25,35,0.9)', border: `1px solid ${i === 0 ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.07)'}`, borderRadius: '16px', padding: '1.25rem', transition: 'all 0.2s', position: 'relative', overflow: 'hidden' }}>
                {i === 0 && <div style={{ position: 'absolute', top: '0.75rem', right: '0.875rem', background: 'rgba(239,68,68,0.15)', color: '#ef4444', fontSize: '0.65rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px' }}>RECOMMENDED</div>}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem' }}>
                  <div style={{ width: 42, height: 42, borderRadius: '12px', background: i === 0 ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Navigation size={20} color={i === 0 ? '#ef4444' : '#3b82f6'} />
                  </div>
                  <div>
                    <p style={{ color: '#f1f5f9', fontWeight: 700, margin: 0, fontFamily: 'Outfit, sans-serif', fontSize: '0.95rem' }}>{route.label}</p>
                    <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: '0.1rem 0 0' }}>via {route.summary || 'Main Road'}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: '#e2e8f0' }}>
                    <Clock size={14} color={route.trafficDuration && route.trafficDuration > route.duration ? '#ef4444' : '#22c55e'} />
                    <span style={{ fontWeight: 700, fontFamily: 'Outfit, sans-serif', fontSize: '1rem' }}>{formatTime(route.trafficDuration || route.duration)}</span>
                    {route.trafficDuration && route.trafficDuration > route.duration && <span style={{ fontSize: '0.7rem', color: '#f97316' }}>+{formatTime(route.trafficDuration - route.duration)} traffic</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', color: '#94a3b8' }}>
                    <Navigation size={14} />
                    <span style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 600 }}>{formatDistance(route.distance)}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── STEP: Navigate ──
  return (
    <div style={{ height: 'calc(100dvh - 60px)', position: 'relative', overflow: 'hidden' }}>
      {/* Google Map */}
      {isLoaded ? (
        <GoogleMap
          mapContainerStyle={{ width: '100%', height: '100%' }}
          center={mapCenter}
          zoom={15}
          options={{ styles: MAP_STYLES_DARK, disableDefaultUI: true, zoomControl: true, fullscreenControl: false }}
          onLoad={(map) => setMapRef(map)}
        >
          {/* Route polyline */}
          {selectedRoute && (
            <>
              {/* Glow effect */}
              <Polyline path={selectedRoute.polyline} options={{ strokeColor: 'rgba(239,68,68,0.3)', strokeWeight: 16, strokeOpacity: 1 }} />
              {/* Main route */}
              <Polyline path={selectedRoute.polyline} options={{ strokeColor: '#ef4444', strokeWeight: 5, strokeOpacity: 1 }} />
            </>
          )}
          {/* Ambulance position */}
          {location && (
            <Marker
              position={location}
              icon={{
                path: 'M -1,-1 1,-1 1,1 -1,1 z',
                scale: 0,
                labelOrigin: new google.maps.Point(0, 0),
              }}
              label={{ text: '🚑', fontSize: '28px' }}
            />
          )}
          {/* Hospital marker */}
          {selectedHospital && (
            <Marker
              position={selectedHospital.location}
              label={{ text: '🏥', fontSize: '24px' }}
            />
          )}
        </GoogleMap>
      ) : (
        <div style={{ width: '100%', height: '100%', background: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ color: '#6b7280' }}>Loading map…</p>
        </div>
      )}

      {/* Offline banner */}
      <AnimatePresence>
        {isOffline && (
          <motion.div initial={{ y: -50 }} animate={{ y: 0 }} exit={{ y: -50 }}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, background: 'rgba(239,68,68,0.9)', padding: '0.5rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', backdropFilter: 'blur(8px)' }}>
            <WifiOff size={14} color="#fff" />
            <span style={{ color: '#fff', fontSize: '0.8rem', fontWeight: 600 }}>OFFLINE MODE – Using cached route</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Police clearance notification */}
      <AnimatePresence>
        {clearanceStatus && (
          <motion.div initial={{ y: -60, opacity: 0 }} animate={{ y: isOffline ? 36 : 0, opacity: 1 }} exit={{ y: -60, opacity: 0 }}
            style={{ position: 'absolute', top: isOffline ? 40 : 8, left: '50%', transform: 'translateX(-50%)', background: 'rgba(34,197,94,0.9)', borderRadius: '12px', padding: '0.625rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', backdropFilter: 'blur(8px)', zIndex: 10 }}>
            <CheckCircle size={16} color="#fff" />
            <span style={{ color: '#fff', fontSize: '0.8rem', fontWeight: 600 }}>{clearanceStatus}</span>
            <button onClick={() => setClearanceStatus(null)} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: 0, display: 'flex', marginLeft: '0.375rem' }}><X size={14} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top HUD */}
      <div style={{ position: 'absolute', top: 16, left: 16, right: 16, display: 'flex', gap: '0.75rem', flexWrap: 'wrap', pointerEvents: 'none' }}>
        {[
          { icon: <Clock size={16} />, label: 'ETA', value: eta !== null ? formatTime(eta) : '--', color: '#ef4444' },
          { icon: <Navigation size={16} />, label: 'Distance', value: selectedRoute ? formatDistance(selectedRoute.distance) : '--', color: '#3b82f6' },
          { icon: <Gauge size={16} />, label: 'Speed', value: location?.speed ? `${Math.round((location.speed || 0) * 3.6)} km/h` : '0 km/h', color: '#22c55e' },
        ].map((item, i) => (
          <div key={i} style={{ pointerEvents: 'auto', background: 'rgba(6,11,20,0.85)', backdropFilter: 'blur(12px)', border: `1px solid ${item.color}40`, borderRadius: '12px', padding: '0.625rem 0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: item.color }}>{item.icon}</span>
            <div>
              <div style={{ fontSize: '0.65rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{item.label}</div>
              <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, color: '#f1f5f9', fontSize: '1.1rem', lineHeight: 1 }}>{item.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom action bar */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(6,11,20,0.92)', backdropFilter: 'blur(16px)', borderTop: '1px solid rgba(255,255,255,0.08)', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', marginBottom: chatOpen ? '0.75rem' : 0 }}>
          <Button variant="secondary" size="md" leftIcon={<Radio size={15} />} onClick={handleRequestClearance} style={{ flex: 1 }}>
            Request Clearance
          </Button>
          <Button variant="secondary" size="md" onClick={() => { setChatOpen(!chatOpen); setUnreadCount(0); }}
            leftIcon={<MessageSquare size={15} />}
            style={{ position: 'relative', flex: 1 }}>
            Chat {unreadCount > 0 && <span style={{ background: '#ef4444', color: '#fff', borderRadius: '999px', fontSize: '0.65rem', fontWeight: 700, padding: '1px 5px', position: 'absolute', top: 4, right: 4 }}>{unreadCount}</span>}
          </Button>
          <Button variant="danger" size="md" leftIcon={<CheckCircle size={15} />} onClick={() => setShowEndModal(true)}>
            Arrived
          </Button>
        </div>

        {/* Chat panel */}
        <AnimatePresence>
          {chatOpen && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 200, opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
              <div style={{ height: 130, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.25rem 0', marginBottom: '0.5rem' }} className="no-scrollbar">
                {chatMessages.length === 0 && <p style={{ color: '#475569', fontSize: '0.8rem', textAlign: 'center', marginTop: '1rem' }}>No messages yet. Chat with traffic police.</p>}
                {chatMessages.map((msg) => (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: msg.senderRole === 'driver' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '70%', background: msg.senderRole === 'driver' ? 'rgba(239,68,68,0.15)' : 'rgba(59,130,246,0.15)', border: `1px solid ${msg.senderRole === 'driver' ? 'rgba(239,68,68,0.25)' : 'rgba(59,130,246,0.25)'}`, borderRadius: '10px', padding: '0.375rem 0.625rem' }}>
                      <p style={{ fontSize: '0.75rem', color: msg.senderRole === 'driver' ? '#fca5a5' : '#93c5fd', fontWeight: 600, margin: 0 }}>{msg.senderName}</p>
                      <p style={{ fontSize: '0.8rem', color: '#e2e8f0', margin: 0 }}>{msg.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input className="input-base" style={{ flex: 1, padding: '0.5rem 0.75rem', fontSize: '0.8rem' }} placeholder="Type message to police…" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} />
                <Button variant="danger" size="sm" onClick={handleSendMessage} leftIcon={<Send size={13} />}>Send</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Arrived confirmation modal */}
      <Modal isOpen={showEndModal} onClose={() => setShowEndModal(false)} title="Confirm Arrival">
        <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem' }}>Confirm that the ambulance has reached <strong style={{ color: '#f1f5f9' }}>{selectedHospital?.name}</strong>? This will end the session and stop GPS tracking.</p>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Button variant="secondary" size="md" onClick={() => setShowEndModal(false)} fullWidth>Cancel</Button>
            <Button variant="danger" size="md" onClick={handleArrived} fullWidth leftIcon={<CheckCircle size={16} />}>Confirm Arrived</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
