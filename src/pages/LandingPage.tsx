import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ambulance, Shield, Wifi, MapPin, Radio, Zap } from 'lucide-react';

// Animated particle
function Particle({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <motion.div
      style={{ position: 'absolute', width: 2, height: 2, borderRadius: '50%', background: 'rgba(239,68,68,0.5)', left: `${x}%`, top: `${y}%` }}
      animate={{ opacity: [0, 1, 0], scale: [0, 1.5, 0], y: [0, -40, -80] }}
      transition={{ duration: 4, delay, repeat: Infinity, ease: 'easeOut' }}
    />
  );
}

const particles = Array.from({ length: 30 }, (_, i) => ({
  id: i, x: Math.random() * 100, y: Math.random() * 100, delay: Math.random() * 3,
}));

const featureItems = [
  { icon: <MapPin size={16} />, label: 'Live GPS Tracking' },
  { icon: <Radio size={16} />, label: 'Real-time Sync' },
  { icon: <Wifi size={16} />, label: 'Offline Maps' },
  { icon: <Zap size={16} />, label: 'Instant Alerts' },
];

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100dvh', background: '#060b14', position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem 1rem' }}>
      {/* Animated background grid */}
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px)', backgroundSize: '60px 60px', maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 80%)' }} />

      {/* Radial glow */}
      <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 600, height: 400, background: 'radial-gradient(ellipse, rgba(239,68,68,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '10%', left: '20%', width: 400, height: 300, background: 'radial-gradient(ellipse, rgba(59,130,246,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Particles */}
      {particles.map((p) => <Particle key={p.id} x={p.x} y={p.y} delay={p.delay} />)}

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 800, width: '100%' }}>
        {/* Logo */}
        <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 20, delay: 0.1 }}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '2rem' }}>
          <div style={{ width: 90, height: 90, borderRadius: '24px', background: 'linear-gradient(135deg, #ef4444, #dc2626)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', boxShadow: '0 0 60px rgba(239,68,68,0.5)', animation: 'siren-glow 2s ease-in-out infinite' }}>
            🚑
          </div>
        </motion.div>

        {/* Headline */}
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <h1 style={{ marginBottom: '1rem', color: '#f1f5f9' }}>
            Smart{' '}
            <span style={{ background: 'linear-gradient(135deg, #ef4444, #f97316)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              Ambulance
            </span>{' '}
            Route System
          </h1>
          <p style={{ fontSize: '1.1rem', color: '#6b7280', maxWidth: 500, margin: '0 auto 2rem', lineHeight: 1.7 }}>
            Real-time coordination between ambulance drivers and traffic police — saving critical minutes and lives in urban congestion.
          </p>
        </motion.div>

        {/* Feature chips */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
          style={{ display: 'flex', gap: '0.625rem', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '3rem' }}>
          {featureItems.map((f, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.4rem 0.875rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '999px', fontSize: '0.8rem', color: '#94a3b8' }}>
              <span style={{ color: '#ef4444' }}>{f.icon}</span>
              {f.label}
            </div>
          ))}
        </motion.div>

        {/* Role selection cards */}
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', maxWidth: 640, margin: '0 auto' }}>

          {/* Ambulance Driver Card */}
          <motion.div whileHover={{ scale: 1.03, y: -6 }} whileTap={{ scale: 0.97 }} onClick={() => navigate('/driver/login')}
            style={{ cursor: 'pointer', background: 'linear-gradient(145deg, rgba(239,68,68,0.12), rgba(220,38,38,0.06))', border: '1px solid rgba(239,68,68,0.25)', borderRadius: '20px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', transition: 'box-shadow 0.3s', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}
            onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 8px 40px rgba(239,68,68,0.25)')}
            onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)')}
          >
            <div style={{ width: 72, height: 72, borderRadius: '18px', background: 'linear-gradient(135deg, #ef4444, #dc2626)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(239,68,68,0.4)' }}>
              <Ambulance size={34} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.375rem' }}>Ambulance Driver</h3>
              <p style={{ fontSize: '0.85rem', color: '#6b7280', lineHeight: 1.5 }}>Start emergencies, get live routing with traffic and navigate with offline maps</p>
            </div>
            <div style={{ width: '100%', padding: '0.625rem', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#ef4444', fontWeight: 600, fontSize: '0.875rem', textAlign: 'center' }}>
              Enter Driver Portal →
            </div>
          </motion.div>

          {/* Police Officer Card */}
          <motion.div whileHover={{ scale: 1.03, y: -6 }} whileTap={{ scale: 0.97 }} onClick={() => navigate('/police/login')}
            style={{ cursor: 'pointer', background: 'linear-gradient(145deg, rgba(59,130,246,0.12), rgba(37,99,235,0.06))', border: '1px solid rgba(59,130,246,0.25)', borderRadius: '20px', padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', boxShadow: '0 4px 24px rgba(0,0,0,0.3)' }}
            onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 8px 40px rgba(59,130,246,0.25)')}
            onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)')}
          >
            <div style={{ width: 72, height: 72, borderRadius: '18px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 24px rgba(59,130,246,0.4)' }}>
              <Shield size={34} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.375rem' }}>Traffic Police</h3>
              <p style={{ fontSize: '0.85rem', color: '#6b7280', lineHeight: 1.5 }}>Monitor active ambulances city-wide, clear routes and coordinate in real time</p>
            </div>
            <div style={{ width: '100%', padding: '0.625rem', background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '10px', color: '#3b82f6', fontWeight: 600, fontSize: '0.875rem', textAlign: 'center' }}>
              Enter Command Center →
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom line */}
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}
          style={{ marginTop: '2.5rem', fontSize: '0.75rem', color: '#374151' }}>
          Demo credentials — Driver: <span style={{ color: '#ef4444' }}>AMB-001 / driver123</span> &nbsp;|&nbsp; Police: <span style={{ color: '#3b82f6' }}>officer001 / police123</span>
        </motion.p>
      </div>
    </div>
  );
}
