import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Initializing System…' }: LoadingScreenProps) {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const i = setInterval(() => setDots((d) => (d.length >= 3 ? '' : d + '.')), 400);
    return () => clearInterval(i);
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#060b14', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 9999, gap: '2rem' }}>
      {/* Animated ambulance icon */}
      <div style={{ position: 'relative', width: 120, height: 120 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{
            position: 'absolute', inset: 0, borderRadius: '50%',
            border: '2px solid rgba(239,68,68,0.4)',
            animation: `pulse-ring 2s ease-out ${i * 0.6}s infinite`,
          }} />
        ))}
        <div style={{
          width: 120, height: 120, borderRadius: '50%',
          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '3rem',
          boxShadow: '0 0 40px rgba(239,68,68,0.4)',
          animation: 'siren-glow 1.5s ease-in-out infinite',
        }}>
          🚑
        </div>
      </div>

      {/* Animated bars */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'flex-end', height: 40 }}>
        {[0.4, 0.7, 1, 0.85, 0.6, 0.9, 0.5].map((scale, i) => (
          <motion.div
            key={i}
            animate={{ scaleY: [0.3, scale, 0.3] }}
            transition={{ duration: 1.2, delay: i * 0.1, repeat: Infinity, ease: 'easeInOut' }}
            style={{ width: 6, height: 40, background: 'linear-gradient(to top, #ef4444, #f97316)', borderRadius: 3, transformOrigin: 'bottom' }}
          />
        ))}
      </div>

      <div style={{ textAlign: 'center' }}>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.5rem', color: '#f1f5f9', marginBottom: '0.5rem' }}
        >
          Smart Ambulance System
        </motion.h2>
        <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>
          {message}{dots}
        </p>
      </div>

      {/* Progress bar */}
      <div style={{ width: 200, height: 3, background: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden' }}>
        <motion.div
          animate={{ x: ['-100%', '100%'] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          style={{ width: '60%', height: '100%', background: 'linear-gradient(90deg, transparent, #ef4444, transparent)', borderRadius: 3 }}
        />
      </div>
    </div>
  );
}
