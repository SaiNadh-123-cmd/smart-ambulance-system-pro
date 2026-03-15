import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Ambulance, LogOut, Radio, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar() {
  const { isAuthenticated, role, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!isAuthenticated || location.pathname === '/') return null;

  const isDriver = role === 'driver';
  const accentColor = isDriver ? '#ef4444' : '#3b82f6';
  const accentGlow = isDriver ? 'rgba(239,68,68,0.25)' : 'rgba(59,130,246,0.25)';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <motion.nav
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(6, 11, 20, 0.9)',
        backdropFilter: 'blur(20px)',
        borderBottom: `1px solid rgba(255,255,255,0.06)`,
        padding: '0.75rem 1.5rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: '1rem',
      }}
    >
      {/* Logo */}
      <div onClick={() => navigate(isDriver ? '/driver' : '/police')} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', cursor: 'pointer' }}>
        <div style={{
          width: 36, height: 36, borderRadius: '10px',
          background: `linear-gradient(135deg, ${accentColor}, ${isDriver ? '#dc2626' : '#2563eb'})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 0 16px ${accentGlow}`,
        }}>
          {isDriver ? <Ambulance size={18} color="#fff" /> : <Shield size={18} color="#fff" />}
        </div>
        <div>
          <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: '0.9rem', color: '#f1f5f9', lineHeight: 1.2 }}>
            SmartAMS
          </div>
          <div style={{ fontSize: '0.65rem', color: accentColor, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            {isDriver ? 'Driver Mode' : 'Police Command'}
          </div>
        </div>
      </div>

      {/* Center – Live indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '0.375rem 0.875rem' }}>
        <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#22c55e', animation: 'ping-emergency 1.5s infinite', boxShadow: '0 0 8px #22c55e' }} />
        <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 500 }}>System Live</span>
      </div>

      {/* Right – User + actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        {!isDriver && (
          <button style={{ background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', padding: '7px', display: 'flex' }}>
            <Bell size={16} />
          </button>
        )}
        {isDriver && (
          <button style={{ background: 'rgba(255,255,255,0.05)', border: 'none', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', padding: '7px', display: 'flex' }}>
            <Radio size={16} />
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.375rem 0.75rem', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }}>
          <div style={{ width: 28, height: 28, borderRadius: '50%', background: `linear-gradient(135deg, ${accentColor}, ${isDriver ? '#dc2626' : '#2563eb'})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, color: '#fff' }}>
            {user?.name?.charAt(0)}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#e2e8f0', lineHeight: 1.2 }}>
              {'vehicleNumber' in (user || {}) ? (user as any).vehicleNumber : (user as any)?.badgeNumber}
            </span>
            <span style={{ fontSize: '0.65rem', color: '#475569' }}>
              {user?.name}
            </span>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLogout}
          style={{ background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', color: '#ef4444', cursor: 'pointer', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 500 }}
        >
          <LogOut size={14} />
          Logout
        </motion.button>
      </div>
    </motion.nav>
  );
}
