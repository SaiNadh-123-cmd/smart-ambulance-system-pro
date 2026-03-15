import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ambulance, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';

export default function DriverLogin() {
  const { loginDriver } = useAuth();
  const navigate = useNavigate();
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    await new Promise((r) => setTimeout(r, 800)); // simulate delay
    const ok = loginDriver(vehicleNumber.trim().toUpperCase(), password);
    if (ok) {
      navigate('/driver');
    } else {
      setError('Invalid vehicle number or password. Try AMB-001 / driver123');
    }
    setIsLoading(false);
  };

  return (
    <div style={{ minHeight: '100dvh', background: '#060b14', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', position: 'relative', overflow: 'hidden' }}>
      {/* Background glow */}
      <div style={{ position: 'absolute', top: '-20%', left: '50%', transform: 'translateX(-50%)', width: 500, height: 500, background: 'radial-gradient(ellipse, rgba(239,68,68,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{ width: '100%', maxWidth: 440, background: 'linear-gradient(145deg, #0f1923, #0d1117)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '24px', padding: '2.5rem', boxShadow: '0 20px 60px rgba(0,0,0,0.6), 0 0 40px rgba(239,68,68,0.08)' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <motion.div animate={{ rotate: [0, -5, 5, 0] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ display: 'inline-flex', width: 70, height: 70, borderRadius: '18px', background: 'linear-gradient(135deg, #ef4444, #dc2626)', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 0 30px rgba(239,68,68,0.4)' }}>
            <Ambulance size={32} color="#fff" />
          </motion.div>
          <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', marginBottom: '0.375rem' }}>Driver Portal</h2>
          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>Enter your ambulance credentials to continue</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.125rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Vehicle Number
            </label>
            <input className="input-base" type="text" placeholder="AMB-001" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} required autoFocus
              style={{ borderColor: vehicleNumber ? 'rgba(239,68,68,0.4)' : undefined }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#94a3b8', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input className="input-base" type={showPw ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ paddingRight: '2.75rem' }} />
              <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#475569', cursor: 'pointer', padding: '2px', display: 'flex' }}>
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
              style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', padding: '0.75rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: '#f87171', fontSize: '0.8rem' }}>
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
              {error}
            </motion.div>
          )}

          <Button variant="danger" size="lg" type="submit" isLoading={isLoading} fullWidth style={{ marginTop: '0.5rem' }}>
            {isLoading ? 'Authenticating…' : 'Login to Driver Portal'}
          </Button>
        </form>

        <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '12px' }}>
          <p style={{ fontSize: '0.75rem', color: '#374151', marginBottom: '0.375rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Demo Credentials</p>
          <p style={{ fontSize: '0.8rem', color: '#6b7280' }}><span style={{ color: '#ef4444' }}>AMB-001</span> / <span style={{ color: '#ef4444' }}>driver123</span></p>
        </div>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.8rem', color: '#374151' }}>
          Traffic police?{' '}
          <Link to="/police/login" style={{ color: '#3b82f6', fontWeight: 600 }}>Police Dashboard →</Link>
        </p>
        <p style={{ textAlign: 'center', marginTop: '0.5rem', fontSize: '0.8rem', color: '#374151' }}>
          <Link to="/" style={{ color: '#475569' }}>← Back to Home</Link>
        </p>
      </motion.div>
    </div>
  );
}
