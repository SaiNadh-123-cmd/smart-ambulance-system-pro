import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GoogleMap, Marker, Polyline, useJsApiLoader } from '@react-google-maps/api';
import {
  ArrowLeft, MapPin, Clock, CheckCircle, Shield, Send, Navigation,
  User
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { subscribeToSessions, subscribeToMessages, sendChatMessage, addClearanceAction } from '../../config/firebase';
import { GOOGLE_MAPS_API_KEY, MAP_STYLES_DARK } from '../../config/constants';
import { Button } from '../../components/ui/Button';
import type { EmergencySession, ChatMessage, ClearanceAction, PoliceOfficer } from '../../types';

const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry'];

function formatTime(sec: number) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}m${s > 0 ? ` ${s}s` : ''}`;
}
function formatDistance(m: number) { return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`; }

export default function EmergencyDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { user } = useAuth();
  const officer = user as PoliceOfficer;
  const navigate = useNavigate();

  const [session, setSession] = useState<EmergencySession | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [mapRef, setMapRef] = useState<google.maps.Map | null>(null);
  const [panelTab, setPanelTab] = useState<'info' | 'chat' | 'clearance'>('info');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const { isLoaded } = useJsApiLoader({ id: 'google-map-script', googleMapsApiKey: GOOGLE_MAPS_API_KEY, libraries: LIBRARIES });

  useEffect(() => {
    if (!sessionId) return;
    const unsub = subscribeToSessions((sessions) => {
      if (sessions[sessionId]) setSession(sessions[sessionId]);
    });
    return unsub;
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;
    const unsub = subscribeToMessages(sessionId, setChatMessages);
    return unsub;
  }, [sessionId]);

  // Follow ambulance on map
  useEffect(() => {
    if (mapRef && session?.currentLocation) {
      mapRef.panTo({ lat: session.currentLocation.lat, lng: session.currentLocation.lng });
    }
  }, [session?.currentLocation, mapRef]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !sessionId) return;
    const msg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sessionId,
      senderId: officer.id,
      senderRole: 'police',
      senderName: officer.name,
      text: newMessage.trim(),
      timestamp: Date.now(),
      read: false,
    };
    await sendChatMessage(sessionId, msg);
    setNewMessage('');
    setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  const handleClearPath = async (intersectionName: string) => {
    if (!sessionId || !session) return;
    const action: ClearanceAction = {
      id: `clr_${Date.now()}`,
      officerId: officer.id,
      officerName: officer.name,
      intersection: session.currentLocation,
      intersectionName,
      timestamp: Date.now(),
      status: 'cleared',
    };
    await addClearanceAction(sessionId, action);
    // Also send a chat message
    const msg: ChatMessage = {
      id: `msg_${Date.now() + 1}`,
      sessionId,
      senderId: officer.id,
      senderRole: 'police',
      senderName: officer.name,
      text: `✅ Route cleared at ${intersectionName}. Proceed with priority!`,
      timestamp: Date.now(),
      read: false,
    };
    await sendChatMessage(sessionId, msg);
  };

  const mapCenter = session?.currentLocation || { lat: 17.425, lng: 78.48 };
  const isActive = session && session.status !== 'arrived' && session.status !== 'completed';

  if (!session) {
    return (
      <div style={{ minHeight: 'calc(100dvh - 60px)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#060b14' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, border: '3px solid rgba(59,130,246,0.2)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1rem' }} />
          <p style={{ color: '#6b7280' }}>Loading emergency session…</p>
        </div>
      </div>
    );
  }

  const intersections = ['Jubilee Hills Rd', 'Banjara Hills Jn', 'Panjagutta Circle', 'Khairatabad Fly', 'Tank Bund Rd'];

  return (
    <div style={{ height: 'calc(100dvh - 60px)', background: '#060b14', display: 'grid', gridTemplateColumns: '420px 1fr' }}>
      {/* Left panel */}
      <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(0,0,0,0.2)' }}>
          <button onClick={() => navigate('/police')} style={{ background: 'none', border: 'none', color: '#6b7280', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', margin: '0 0 0.75rem', padding: 0 }}>
            <ArrowLeft size={14} /> Back to Dashboard
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: 44, height: 44, borderRadius: '12px', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem' }}>🚑</div>
            <div>
              <h3 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', margin: 0, fontSize: '1.1rem' }}>{session.vehicleNumber}</h3>
              <p style={{ color: '#6b7280', fontSize: '0.75rem', margin: 0 }}>{session.driverName}</p>
            </div>
            <div style={{ marginLeft: 'auto' }}>
              {isActive && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '999px', padding: '3px 10px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', animation: 'ping-emergency 1s infinite' }} />
                <span style={{ color: '#ef4444', fontSize: '0.7rem', fontWeight: 700 }}>LIVE</span>
              </div>}
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {(['info', 'chat', 'clearance'] as const).map((tab) => (
            <button key={tab} onClick={() => setPanelTab(tab)}
              style={{ flex: 1, padding: '0.75rem', background: 'none', border: 'none', borderBottom: `2px solid ${panelTab === tab ? '#3b82f6' : 'transparent'}`, color: panelTab === tab ? '#3b82f6' : '#6b7280', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, textTransform: 'capitalize', transition: 'all 0.2s' }}>
              {tab === 'info' ? '📋 Info' : tab === 'chat' ? '💬 Chat' : '🛡️ Clearance'}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1rem' }} className="no-scrollbar">
          {panelTab === 'info' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              {/* Info cards */}
              {[
                { icon: <MapPin size={14} />, label: 'Hospital', value: session.hospital.name, sub: session.hospital.address },
                { icon: <Clock size={14} />, label: 'ETA', value: session.eta ? formatTime(session.eta) : 'Arrived', sub: session.selectedRoute ? `Distance: ${formatDistance(session.selectedRoute.distance)}` : '' },
                { icon: <Navigation size={14} />, label: 'Route', value: session.selectedRoute?.label || 'N/A', sub: `via ${session.selectedRoute?.summary || 'Main Road'}` },
                { icon: <User size={14} />, label: 'Driver', value: session.driverName, sub: session.vehicleNumber },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', gap: '0.75rem', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', alignItems: 'flex-start' }}>
                  <div style={{ color: '#3b82f6', marginTop: '1px', flexShrink: 0 }}>{item.icon}</div>
                  <div>
                    <p style={{ color: '#6b7280', fontSize: '0.7rem', margin: 0, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.label}</p>
                    <p style={{ color: '#f1f5f9', fontWeight: 600, fontSize: '0.875rem', margin: '0.15rem 0 0', fontFamily: 'Outfit, sans-serif' }}>{item.value}</p>
                    {item.sub && <p style={{ color: '#475569', fontSize: '0.72rem', margin: '0.1rem 0 0' }}>{item.sub}</p>}
                  </div>
                </div>
              ))}

              {/* Clearance actions log */}
              {session.clearanceActions?.length > 0 && (
                <div>
                  <p style={{ color: '#6b7280', fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Clearance Log</p>
                  {session.clearanceActions.map((a) => (
                    <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: '8px', marginBottom: '0.375rem' }}>
                      <CheckCircle size={12} color="#22c55e" />
                      <span style={{ color: '#86efac', fontSize: '0.75rem' }}>{a.intersectionName} — {a.officerName}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {panelTab === 'chat' && (
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '0.75rem' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto', minHeight: 0 }} className="no-scrollbar">
                {chatMessages.length === 0 && <p style={{ color: '#475569', fontSize: '0.8rem', textAlign: 'center', marginTop: '2rem' }}>No messages yet. Chat with the driver.</p>}
                {chatMessages.map((msg) => (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: msg.senderRole === 'police' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '80%', background: msg.senderRole === 'police' ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.1)', border: `1px solid ${msg.senderRole === 'police' ? 'rgba(59,130,246,0.25)' : 'rgba(239,68,68,0.2)'}`, borderRadius: '10px', padding: '0.5rem 0.75rem' }}>
                      <p style={{ fontSize: '0.7rem', color: msg.senderRole === 'police' ? '#93c5fd' : '#fca5a5', fontWeight: 600, margin: 0 }}>{msg.senderName}</p>
                      <p style={{ fontSize: '0.8rem', color: '#e2e8f0', margin: '2px 0 0' }}>{msg.text}</p>
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
              {isActive && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <input className="input-base" style={{ flex: 1, fontSize: '0.8rem', padding: '0.5rem 0.75rem' }} placeholder="Message driver…" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()} />
                  <Button variant="primary" size="sm" onClick={handleSendMessage} leftIcon={<Send size={13} />}>Send</Button>
                </div>
              )}
            </div>
          )}

          {panelTab === 'clearance' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <p style={{ color: '#6b7280', fontSize: '0.8rem', lineHeight: 1.6 }}>Click "Clear Path" at any intersection along the ambulance route to dispatch personnel and notify the driver.</p>
              {intersections.map((intersection, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                  style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ color: '#6b7280', fontSize: '0.9rem' }}>🔴</span>
                    <span style={{ color: '#e2e8f0', fontSize: '0.85rem', fontWeight: 500 }}>{intersection}</span>
                  </div>
                  {isActive && (
                    <Button variant="primary" size="sm" onClick={() => handleClearPath(intersection)} leftIcon={<Shield size={12} />}>
                      Clear Path
                    </Button>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right – Fullscreen map */}
      <div style={{ position: 'relative', height: '100%' }}>
        {isLoaded ? (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={mapCenter}
            zoom={15}
            options={{ styles: MAP_STYLES_DARK, disableDefaultUI: true, zoomControl: true }}
            onLoad={(map) => setMapRef(map)}
          >
            {session.selectedRoute?.polyline && (
              <>
                <Polyline path={session.selectedRoute.polyline} options={{ strokeColor: 'rgba(59,130,246,0.3)', strokeWeight: 16, strokeOpacity: 1 }} />
                <Polyline path={session.selectedRoute.polyline} options={{ strokeColor: '#3b82f6', strokeWeight: 5, strokeOpacity: 1 }} />
              </>
            )}
            {session.currentLocation && (
              <Marker position={session.currentLocation} label={{ text: '🚑', fontSize: '30px' }} />
            )}
            {session.hospital?.location && (
              <Marker position={session.hospital.location} label={{ text: '🏥', fontSize: '24px' }} />
            )}
          </GoogleMap>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', background: '#0d1117' }}>
            <p style={{ color: '#6b7280' }}>Loading map…</p>
          </div>
        )}
      </div>
    </div>
  );
}
