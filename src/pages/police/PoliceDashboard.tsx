import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleMap, Marker, Polyline, useJsApiLoader } from '@react-google-maps/api';
import {
  Shield, MapPin, Clock, AlertCircle, CheckCircle,
  Navigation, Users, Activity, Bell, ChevronRight
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeToSessions } from '../../config/firebase';
import { GOOGLE_MAPS_API_KEY, MAP_STYLES_DARK } from '../../config/constants';
import type { EmergencySession, PoliceOfficer } from '../../types';

const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry'];

function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60 > 0 ? seconds % 60 + 's' : ''}`;
}

function StatusBadge({ status }: { status: EmergencySession['status'] }) {
  const cfg = {
    initiated: { color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)', label: 'Initiated' },
    route_selected: { color: '#eab308', bg: 'rgba(234,179,8,0.12)', border: 'rgba(234,179,8,0.3)', label: 'Route Set' },
    en_route: { color: '#ef4444', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)', label: '🚨 En Route' },
    clearance_requested: { color: '#f97316', bg: 'rgba(249,115,22,0.15)', border: 'rgba(249,115,22,0.4)', label: '⚡ Clearance!' },
    arrived: { color: '#22c55e', bg: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.3)', label: 'Arrived' },
    completed: { color: '#6b7280', bg: 'rgba(107,114,128,0.12)', border: 'rgba(107,114,128,0.2)', label: 'Completed' },
  }[status];

  return (
    <span style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`, borderRadius: '999px', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px' }}>
      {cfg.label}
    </span>
  );
}

export default function PoliceDashboard() {
  const { user } = useAuth();
  const officer = user as PoliceOfficer;
  const navigate = useNavigate();

  const [sessions, setSessions] = useState<Record<string, EmergencySession>>({});
  const [hasNewAlert, setHasNewAlert] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const prevCountRef = useRef(0);

  const { isLoaded } = useJsApiLoader({ id: 'google-map-script', googleMapsApiKey: GOOGLE_MAPS_API_KEY, libraries: LIBRARIES });

  // Subscribe to all sessions
  useEffect(() => {
    const unsub = subscribeToSessions((s) => {
      setSessions(s);
      const activeCount = Object.values(s).filter(
        (sess) => sess.status !== 'arrived' && sess.status !== 'completed'
      ).length;
      if (activeCount > prevCountRef.current) {
        setHasNewAlert(true);
        // Play alert sound (silent fallback if audio fails)
        try {
          const ctx = new AudioContext();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain); gain.connect(ctx.destination);
          osc.type = 'sine'; osc.frequency.value = 880;
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
          osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.8);
        } catch {}
        setTimeout(() => setHasNewAlert(false), 3000);
      }
      prevCountRef.current = activeCount;
    });
    return unsub;
  }, []);

  const activeSessions = Object.values(sessions).filter(
    (s) => s.status !== 'arrived' && s.status !== 'completed'
  );
  const completedToday = Object.values(sessions).filter((s) => s.status === 'completed' || s.status === 'arrived').length;

  // City-wide map center (Hyderabad)
  const cityCenter = { lat: 17.4, lng: 78.47 };

  const stats = [
    { icon: <Activity size={20} />, label: 'Active', value: activeSessions.length, color: '#ef4444', glow: 'rgba(239,68,68,0.2)' },
    { icon: <CheckCircle size={20} />, label: 'Completed', value: completedToday, color: '#22c55e', glow: 'rgba(34,197,94,0.1)' },
    { icon: <Users size={20} />, label: 'Officers Live', value: 12, color: '#3b82f6', glow: 'rgba(59,130,246,0.1)' },
    { icon: <Navigation size={20} />, label: 'Routes Cleared', value: 8, color: '#a855f7', glow: 'rgba(168,85,247,0.1)' },
  ];

  return (
    <div style={{ minHeight: 'calc(100dvh - 60px)', background: '#060b14', display: 'grid', gridTemplateColumns: '380px 1fr', height: 'calc(100dvh - 60px)' }}>
      {/* Left sidebar */}
      <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', fontSize: '1.1rem', margin: 0 }}>Police Command Center</h2>
              <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: '0.2rem 0 0' }}>{officer?.name} · {officer?.department}</p>
            </div>
            <AnimatePresence>
              {hasNewAlert && (
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                  style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: '999px', padding: '0.375rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Bell size={14} color="#ef4444" />
                  <span style={{ color: '#ef4444', fontSize: '0.7rem', fontWeight: 700 }}>NEW ALERT</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.5rem' }}>
            {stats.map((s, i) => (
              <div key={i} style={{ background: s.glow, border: `1px solid ${s.color}30`, borderRadius: '10px', padding: '0.5rem', textAlign: 'center' }}>
                <div style={{ color: s.color, display: 'flex', justifyContent: 'center', marginBottom: '0.25rem' }}>{s.icon}</div>
                <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: '1.25rem', color: '#f1f5f9', lineHeight: 1 }}>{s.value}</div>
                <div style={{ fontSize: '0.6rem', color: '#6b7280', marginTop: '0.2rem' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Session list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem' }} className="no-scrollbar">
          {activeSessions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: 60, height: 60, borderRadius: '16px', background: 'rgba(34,197,94,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Shield size={28} color="#22c55e" />
              </div>
              <div>
                <p style={{ color: '#e2e8f0', fontWeight: 600, margin: 0 }}>All Clear</p>
                <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: '0.25rem 0 0' }}>No active emergency calls</p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {activeSessions.map((session, i) => (
                <motion.div key={session.id}
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                  onClick={() => navigate(`/police/emergency/${session.id}`)}
                  style={{ cursor: 'pointer', background: session.status === 'clearance_requested' ? 'rgba(249,115,22,0.08)' : 'rgba(15,25,35,0.9)', border: `1px solid ${session.status === 'clearance_requested' ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.07)'}`, borderRadius: '14px', padding: '0.875rem', transition: 'all 0.2s' }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(59,130,246,0.07)'; e.currentTarget.style.borderColor = 'rgba(59,130,246,0.25)'; }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = session.status === 'clearance_requested' ? 'rgba(249,115,22,0.08)' : 'rgba(15,25,35,0.9)';
                    e.currentTarget.style.borderColor = session.status === 'clearance_requested' ? 'rgba(249,115,22,0.4)' : 'rgba(255,255,255,0.07)';
                  }}
                >
                  {session.status === 'clearance_requested' && (
                    <motion.div animate={{ opacity: [1, 0, 1] }} transition={{ duration: 0.8, repeat: Infinity }}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem', color: '#f97316', fontSize: '0.72rem', fontWeight: 700 }}>
                      <AlertCircle size={12} /> CLEARANCE REQUESTED
                    </motion.div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '1.1rem' }}>🚑</span>
                      <div>
                        <p style={{ color: '#f1f5f9', fontWeight: 700, fontSize: '0.875rem', margin: 0 }}>{session.vehicleNumber}</p>
                        <p style={{ color: '#6b7280', fontSize: '0.7rem', margin: 0 }}>{session.driverName}</p>
                      </div>
                    </div>
                    <StatusBadge status={session.status} />
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><MapPin size={11} /> {session.hospital.name}</span>
                    {session.eta && <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Clock size={11} /> {formatTime(session.eta)} ETA</span>}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                    <span style={{ color: '#3b82f6', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>View Details <ChevronRight size={12} /></span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Reports link */}
        <div style={{ padding: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <button onClick={() => navigate('/police/reports')}
            style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px', color: '#94a3b8', cursor: 'pointer', padding: '0.625rem', fontSize: '0.8rem', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
            📊 View Historical Reports
          </button>
        </div>
      </div>

      {/* Right – city-wide map */}
      <div style={{ position: 'relative', height: '100%' }}>
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={cityCenter}
            zoom={12}
            options={{ styles: MAP_STYLES_DARK, disableDefaultUI: true, zoomControl: true }}
          >
            {activeSessions.map((session) => (
              <React.Fragment key={session.id}>
                {session.currentLocation && (
                  <Marker
                    position={session.currentLocation}
                    label={{ text: '🚑', fontSize: '24px' }}
                    onClick={() => navigate(`/police/emergency/${session.id}`)}
                  />
                )}
                {session.selectedRoute?.polyline && (
                  <Polyline
                    path={session.selectedRoute.polyline}
                    options={{ strokeColor: '#ef4444', strokeWeight: 3, strokeOpacity: 0.7 }}
                  />
                )}
                {session.hospital?.location && (
                  <Marker
                    position={session.hospital.location}
                    label={{ text: '🏥', fontSize: '20px' }}
                  />
                )}
              </React.Fragment>
            ))}
          </GoogleMap>
        ) : (
          <div style={{ width: '100%', height: '100%', background: '#0d1117', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ width: 48, height: 48, border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Loading city map…</p>
          </div>
        )}

        {/* Map overlay — active count */}
        {activeSessions.length > 0 && (
          <div style={{ position: 'absolute', top: 16, right: 16, background: 'rgba(239,68,68,0.9)', backdropFilter: 'blur(8px)', borderRadius: '12px', padding: '0.625rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', animation: 'ping-emergency 1s infinite' }} />
            <span style={{ color: '#fff', fontWeight: 700, fontSize: '0.875rem' }}>{activeSessions.length} Active Emergency{activeSessions.length > 1 ? 's' : ''}</span>
          </div>
        )}
      </div>
    </div>
  );
}
