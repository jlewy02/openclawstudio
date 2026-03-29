import { useState, useEffect } from 'react';
import { Cpu, HardDrive, Activity } from 'lucide-react';

export default function SystemMonitor() {
  const [cpu, setCpu] = useState(12);
  const [ram, setRam] = useState(45);
  const [gpu, setGpu] = useState(78);

  useEffect(() => {
    const interval = setInterval(() => {
      setCpu(prev => Math.min(100, Math.max(0, prev + (Math.random() * 10 - 5))));
      setRam(prev => Math.min(100, Math.max(0, prev + (Math.random() * 4 - 2))));
      setGpu(prev => Math.min(100, Math.max(0, prev + (Math.random() * 15 - 7))));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const getMetricColor = (val: number) => {
    if (val > 85) return 'var(--danger-color, #ff003c)';
    if (val > 60) return 'var(--warning-color, #ffb000)';
    return 'var(--primary-color, #00f0ff)';
  };

  return (
    <div style={{ display: 'flex', gap: '1.5rem', background: 'rgba(0,0,0,0.3)', padding: '0.4rem 1rem', borderRadius: '8px', border: '1px solid var(--border-light)', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
        <Cpu size={14} color={getMetricColor(cpu)} />
        <span style={{ color: 'var(--text-secondary)' }}>CPU</span>
        <span style={{ fontWeight: 600, color: getMetricColor(cpu), width: '2rem' }}>{cpu.toFixed(0)}%</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
        <HardDrive size={14} color={getMetricColor(ram)} />
        <span style={{ color: 'var(--text-secondary)' }}>RAM</span>
        <span style={{ fontWeight: 600, color: getMetricColor(ram), width: '2rem' }}>{ram.toFixed(0)}%</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem' }}>
        <Activity size={14} color={getMetricColor(gpu)} />
        <span style={{ color: 'var(--text-secondary)' }}>VRAM</span>
        <span style={{ fontWeight: 600, color: getMetricColor(gpu), width: '2rem' }}>{gpu.toFixed(0)}%</span>
      </div>
    </div>
  );
}
