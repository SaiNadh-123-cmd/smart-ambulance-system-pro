import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Search } from 'lucide-react';
import { Button } from '../../components/ui/Button';

interface TripRecord {
  id: string; vehicleNumber: string; driver: string;
  hospital: string; startTime: string; duration: string;
  timeSaved: string; status: 'completed' | 'arrived' | 'cancelled';
  clearanceCount: number;
}

const SAMPLE_RECORDS: TripRecord[] = [
  { id: 'SES_001', vehicleNumber: 'AMB-001', driver: 'Rajesh Kumar', hospital: 'Apollo Hospitals', startTime: '14 Mar 2026, 09:42 AM', duration: '12 min', timeSaved: '8 min', status: 'arrived', clearanceCount: 3 },
  { id: 'SES_002', vehicleNumber: 'AMB-002', driver: 'Suresh Patel', hospital: 'KIMS Hospital', startTime: '13 Mar 2026, 03:15 PM', duration: '18 min', timeSaved: '11 min', status: 'completed', clearanceCount: 5 },
  { id: 'SES_003', vehicleNumber: 'AMB-003', driver: 'Priya Singh', hospital: 'Yashoda Hospital', startTime: '12 Mar 2026, 11:30 AM', duration: '9 min', timeSaved: '7 min', status: 'arrived', clearanceCount: 2 },
  { id: 'SES_004', vehicleNumber: 'AMB-001', driver: 'Rajesh Kumar', hospital: 'Care Hospital', startTime: '12 Mar 2026, 08:05 AM', duration: '15 min', timeSaved: '10 min', status: 'completed', clearanceCount: 4 },
  { id: 'SES_005', vehicleNumber: 'AMB-002', driver: 'Suresh Patel', hospital: 'Apollo Hospitals', startTime: '11 Mar 2026, 06:20 PM', duration: '11 min', timeSaved: '9 min', status: 'arrived', clearanceCount: 3 },
];

export default function Reports() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'completed' | 'arrived'>('all');

  const filtered = SAMPLE_RECORDS.filter((r) => {
    const matchSearch = r.vehicleNumber.toLowerCase().includes(search.toLowerCase()) || r.driver.toLowerCase().includes(search.toLowerCase()) || r.hospital.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || r.status === filter;
    return matchSearch && matchFilter;
  });

  const handlePrintPDF = () => {
    const win = window.open('', '_blank');
    if (!win) return;
    const html = `
      <html><head><title>SmartAMS – Emergency Report</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{color:#ef4444}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{padding:8px 12px;border:1px solid #ddd;text-align:left}th{background:#f3f4f6;font-weight:600}tr:nth-child(even){background:#f9fafb}.badge{padding:2px 8px;border-radius:4px;font-size:0.75rem;font-weight:700}</style>
      </head><body>
      <h1>🚑 SmartAMS – Emergency Response Report</h1>
      <p>Generated: ${new Date().toLocaleString()} | Total Sessions: ${filtered.length}</p>
      <table><tr><th>Session ID</th><th>Vehicle</th><th>Driver</th><th>Hospital</th><th>Date/Time</th><th>Duration</th><th>Time Saved</th><th>Clearances</th><th>Status</th></tr>
      ${filtered.map((r) => `<tr><td>${r.id}</td><td>${r.vehicleNumber}</td><td>${r.driver}</td><td>${r.hospital}</td><td>${r.startTime}</td><td>${r.duration}</td><td>${r.timeSaved}</td><td>${r.clearanceCount}</td><td>${r.status}</td></tr>`).join('')}
      </table>
      <p style="margin-top:24px;font-size:0.75rem;color:#6b7280">Smart Ambulance Route Coordination System — Confidential</p>
      </body></html>`;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div style={{ minHeight: 'calc(100dvh - 60px)', background: '#060b14', padding: '1.5rem', maxWidth: 1000, margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button onClick={() => navigate('/police')} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#94a3b8', cursor: 'pointer', padding: '7px', display: 'flex' }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 style={{ fontFamily: 'Outfit, sans-serif', color: '#f1f5f9', margin: 0 }}>Emergency Reports</h2>
            <p style={{ color: '#6b7280', fontSize: '0.8rem', margin: '0.2rem 0 0' }}>Historical logs for audit and review</p>
          </div>
        </div>
        <Button variant="primary" size="md" leftIcon={<Download size={15} />} onClick={handlePrintPDF}>
          Export PDF
        </Button>
      </motion.div>

      {/* Summary cards */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
        style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Sessions', value: SAMPLE_RECORDS.length, icon: '📊', color: '#3b82f6' },
          { label: 'Avg Time Saved', value: '9 min', icon: '⏱️', color: '#22c55e' },
          { label: 'Clearances Issued', value: SAMPLE_RECORDS.reduce((a, r) => a + r.clearanceCount, 0), icon: '🛡️', color: '#a855f7' },
        ].map((s, i) => (
          <div key={i} style={{ background: 'rgba(15,25,35,0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '14px', padding: '1.25rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <span style={{ fontSize: '1.75rem' }}>{s.icon}</span>
            <div>
              <div style={{ fontFamily: 'Outfit, sans-serif', fontSize: '1.75rem', fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Search & filter */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
        style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
          <input className="input-base" style={{ paddingLeft: '2.25rem' }} placeholder="Search by vehicle, driver or hospital…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: '0.375rem' }}>
          {(['all', 'completed', 'arrived'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} style={{ padding: '0.5rem 0.875rem', background: filter === f ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${filter === f ? 'rgba(59,130,246,0.4)' : 'rgba(255,255,255,0.08)'}`, borderRadius: '8px', color: filter === f ? '#3b82f6' : '#6b7280', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, textTransform: 'capitalize', transition: 'all 0.2s' }}>
              {f}
            </button>
          ))}
        </div>
      </motion.div>

      {/* Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
        style={{ background: 'rgba(15,25,35,0.8)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {['Session', 'Vehicle', 'Driver', 'Hospital', 'Date & Time', 'Duration', 'Time Saved', 'Clearances', 'Status'].map((h) => (
                  <th key={h} style={{ padding: '0.875rem 1rem', textAlign: 'left', color: '#6b7280', fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r, i) => (
                <motion.tr key={r.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.05 }}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.025)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '0.875rem 1rem', color: '#475569', fontFamily: 'monospace' }}>{r.id}</td>
                  <td style={{ padding: '0.875rem 1rem', color: '#ef4444', fontWeight: 700 }}>{r.vehicleNumber}</td>
                  <td style={{ padding: '0.875rem 1rem', color: '#e2e8f0' }}>{r.driver}</td>
                  <td style={{ padding: '0.875rem 1rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>{r.hospital}</td>
                  <td style={{ padding: '0.875rem 1rem', color: '#6b7280', whiteSpace: 'nowrap' }}>{r.startTime}</td>
                  <td style={{ padding: '0.875rem 1rem', color: '#e2e8f0', fontWeight: 600 }}>{r.duration}</td>
                  <td style={{ padding: '0.875rem 1rem' }}>
                    <span style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontWeight: 700, padding: '2px 8px', borderRadius: '6px' }}>−{r.timeSaved}</span>
                  </td>
                  <td style={{ padding: '0.875rem 1rem', textAlign: 'center', color: '#a855f7', fontWeight: 700 }}>{r.clearanceCount}</td>
                  <td style={{ padding: '0.875rem 1rem' }}>
                    <span style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px' }}>{r.status}</span>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
