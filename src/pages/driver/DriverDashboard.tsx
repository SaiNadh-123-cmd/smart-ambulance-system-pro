import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Clock, Wifi, WifiOff, Download, CheckCircle,
  AlertCircle, TrendingUp, Navigation, History, ChevronRight, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useGeolocation } from '../../hooks/useGeolocation';
import { downloadOfflineRoutes, hasValidOfflineRoutes } from '../../utils/offlineStorage';
import { EmergencyButton } from '../../components/ui/Button';
import { useToast } from '../../context/ToastContext';
import type { Driver } from '../../types';
import { DEFAULT_HOSPITALS } from '../../config/constants';

interface TripRecord {
  id: string;
  date: string;
  hospital: string;
  duration: string;
  status: 'completed' | 'cancelled';
  timeSaved: string;
}

const MOCK_TRIPS: TripRecord[] = [
  { id: 'T001', date: '14 Mar 2026, 09:42AM', hospital: 'Apollo Hospitals', duration: '12 min', status: 'completed', timeSaved: '8 min' },
  { id: 'T002', date: '13 Mar 2026, 03:15PM', hospital: 'KIMS Hospital', duration: '18 min', status: 'completed', timeSaved: '11 min' },
  { id: 'T003', date: '12 Mar 2026, 11:30AM', hospital: 'Yashoda Hospital', duration: '9 min', status: 'cancelled', timeSaved: '-' },
];

export default function DriverDashboard() {
  const { user } = useAuth();
  const driver = user as Driver;
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { location, getCurrentPosition, error: gpsError } = useGeolocation(false);

  const [offlineStatus, setOfflineStatus] = useState<'idle' | 'downloading' | 'ready' | 'error'>('idle');
  const [offlineProgress, setOfflineProgress] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history'>('dashboard');

  // Monitor online status
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
  }, []);

  // Get initial GPS position
  useEffect(() => { getCurrentPosition(); }, []);

  // Auto-download offline routes when we have a location
  useEffect(() => {
    if (!location) return;
    (async () => {
      const valid = await hasValidOfflineRoutes();
      if (valid) { setOfflineStatus('ready'); return; }
      handleDownloadOfflineRoutes();
    })();
  }, [location]);

  const handleDownloadOfflineRoutes = useCallback(async () => {
    if (!location || offlineStatus === 'downloading') return;
    setOfflineStatus('downloading');
    setOfflineProgress(0);

    // Animate progress
    const progressInterval = setInterval(() => {
      setOfflineProgress((p) => Math.min(p + Math.random() * 25, 90));
    }, 500);

    try {
      await downloadOfflineRoutes(location);
      clearInterval(progressInterval);
      setOfflineProgress(100);
      setOfflineStatus('ready');
      addToast({ type: 'success', title: 'Offline Maps Ready', message: 'Routes to 3 nearest hospitals cached for offline use' });
    } catch (e) {
      clearInterval(progressInterval);
      setOfflineStatus('error');
      addToast({ type: 'error', title: 'Offline Download Failed', message: 'Will use live maps. Reconnect to retry.' });
    }
  }, [location, offlineStatus]);

  const handleStartEmergency = () => {
    if (!location) {
      addToast({ type: 'warning', title: 'GPS Required', message: 'Please enable location services to start an emergency' });
      return;
    }
    navigate('/driver/emergency');
  };

  const offlineIcon = {
    idle: <Download size={14} />,
    downloading: <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} />,
    ready: <CheckCircle size={14} color="#22c55e" />,
    error: <AlertCircle size={14} color="#ef4444" />,
  }[offlineStatus];

  const offlineLabel = { idle: 'Download Offline Maps', downloading: `Caching routes… ${Math.round(offlineProgress)}%`, ready: 'Offline Maps Ready', error: 'Download Failed – Retry' }[offlineStatus];
  const offlineColor = { idle: '#3b82f6', downloading: '#f97316', ready: '#22c55e', error: '#ef4444' }[offlineStatus];

  const stats = [
    { label: 'Total Trips', value: '47', icon: <Navigation size={20} />, color: '#3b82f6' },
    { label: 'Avg Time', value: '14m', icon: <Clock size={20} />, color: '#f97316' },
    { label: 'Time Saved', value: '6.2h', icon: <TrendingUp size={20} />, color: '#22c55e' },
    { label: 'Success Rate', value: '94%', icon: <CheckCircle size={20} />, color: '#a855f7' },
  ];

  return (
    <div style={{ minHeight: 'calc(100dvh - 60px)', background: '#060b14', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: 1000, margin: '0 auto', width: '100%' }}>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.25rem' }}>
            Good morning, <span style={{ color: '#ef4444' }}>{driver?.name?.split(' ')[0]}</span> 👋
          </h2>
          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Vehicle: <span style={{ color: '#94a3b8', fontWeight: 600 }}>{driver?.vehicleNumber}</span></p>
        </div>

        {/* Status pills */}
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.375rem 0.75rem', background: isOnline ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${isOnline ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`, borderRadius: '999px', fontSize: '0.75rem', color: isOnline ? '#22c55e' : '#ef4444' }}>
            {isOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
            {isOnline ? 'Online' : 'Offline'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.375rem 0.75rem', background: location ? 'rgba(59,130,246,0.1)' : 'rgba(255,255,255,0.05)', border: `1px solid ${location ? 'rgba(59,130,246,0.3)' : 'rgba(255,255,255,0.1)'}`, borderRadius: '999px', fontSize: '0.75rem', color: location ? '#3b82f6' : '#6b7280' }}>
            <MapPin size={12} />
            {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : 'GPS Acquiring…'}
          </div>
        </div>
      </motion.div>

      {/* Offline Map Status Bar */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
        onClick={offlineStatus === 'error' || offlineStatus === 'idle' ? handleDownloadOfflineRoutes : undefined}
        style={{ background: 'rgba(15,25,35,0.8)', border: `1px solid ${offlineColor}40`, borderRadius: '14px', padding: '1rem 1.25rem', cursor: offlineStatus === 'error' || offlineStatus === 'idle' ? 'pointer' : 'default', transition: 'all 0.2s' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: offlineStatus === 'downloading' ? '0.75rem' : 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{ width: 32, height: 32, borderRadius: '8px', background: `${offlineColor}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: offlineColor }}>
              {offlineIcon}
            </div>
            <div>
              <p style={{ color: offlineColor, fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>{offlineLabel}</p>
              {offlineStatus === 'ready' && <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: 0 }}>Routes to 3 nearest hospitals cached — works without internet</p>}
              {offlineStatus === 'idle' && location && <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: 0 }}>Click to download nearest hospital routes for offline use</p>}
              {!location && <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: 0 }}>Waiting for GPS to start offline download…</p>}
            </div>
          </div>
          {(offlineStatus === 'error' || offlineStatus === 'idle') && <ChevronRight size={16} color="#6b7280" />}
        </div>
        {offlineStatus === 'downloading' && (
          <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: '2px', overflow: 'hidden' }}>
            <motion.div style={{ height: '100%', background: `linear-gradient(90deg, ${offlineColor}, #f97316)`, borderRadius: '2px', width: `${offlineProgress}%` }} animate={{ width: `${offlineProgress}%` }} transition={{ duration: 0.3 }} />
          </div>
        )}
      </motion.div>

      {/* Main emergency button + nearby hospitals */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', alignItems: 'stretch' }}>
        {/* Emergency button */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }}
          style={{ background: 'linear-gradient(145deg, rgba(239,68,68,0.12), rgba(220,38,38,0.05))', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '20px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1.25rem', minHeight: 280 }}>
          <EmergencyButton onClick={handleStartEmergency} disabled={!location} />
          <p style={{ color: !location ? '#475569' : '#6b7280', fontSize: '0.8rem', textAlign: 'center' }}>
            {!location ? 'Acquiring GPS — please wait' : 'Tap to initiate emergency response'}
          </p>
        </motion.div>

        {/* Nearby hospitals */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}
          style={{ background: 'rgba(15,25,35,0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h3 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', fontSize: '1rem', margin: 0 }}>Nearby Hospitals</h3>
          {DEFAULT_HOSPITALS.slice(0, 3).map((h, i) => (
            <motion.div key={h.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.1 }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px' }}>
              <div style={{ width: 36, height: 36, borderRadius: '10px', background: i === 0 ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: '1.1rem' }}>🏥</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.8rem', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</p>
                <p style={{ color: '#475569', fontSize: '0.7rem', margin: 0 }}>{h.address}</p>
              </div>
              {h.available_beds && (
                <span style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px', borderRadius: '6px', flexShrink: 0 }}>
                  {h.available_beds} beds
                </span>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem' }}>
        {stats.map((s, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.1 }}
            style={{ background: 'rgba(15,25,35,0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ color: s.color }}>{s.icon}</div>
            <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.5rem', fontWeight: 800, color: '#f1f5f9' }}>{s.value}</div>
            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{s.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Trip history */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}
        style={{ background: 'rgba(15,25,35,0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '20px', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <History size={16} color="#6b7280" />
          <h3 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', fontSize: '1rem', margin: 0 }}>Recent Trips</h3>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
          {MOCK_TRIPS.map((trip, i) => (
            <motion.div key={trip.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.9 + i * 0.1 }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: '12px' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: trip.status === 'completed' ? '#22c55e' : '#6b7280', boxShadow: trip.status === 'completed' ? '0 0 6px #22c55e' : 'none', flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <p style={{ color: '#e2e8f0', fontWeight: 600, fontSize: '0.8rem', margin: 0 }}>{trip.hospital}</p>
                <p style={{ color: '#475569', fontSize: '0.7rem', margin: 0 }}>{trip.date}</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{trip.duration}</span>
                {trip.timeSaved !== '-' && (
                  <span style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px', borderRadius: '6px' }}>
                    -{trip.timeSaved}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
