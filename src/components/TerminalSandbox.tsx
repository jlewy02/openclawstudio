import { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, X, Maximize2, Minimize2, ChevronRight } from 'lucide-react';

export default function TerminalSandbox() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [history, setHistory] = useState<{type: 'cmd'|'out', text: string}[]>([
    { type: 'out', text: 'OpenClaw Local Management Interactive Shell v1.0.0' },
    { type: 'out', text: 'Type "help" for a list of available local commands.' }
  ]);
  
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [history, isOpen]);

  const handleCommand = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && inputVal.trim()) {
      const cmd = inputVal.trim();
      setHistory(prev => [...prev, { type: 'cmd', text: cmd }]);
      setInputVal('');
      
      setTimeout(() => {
        let response = '';
        if (cmd === 'help') {
          response = 'Available commands: pull <model>, models, status, flush, clear';
        } else if (cmd.startsWith('pull')) {
          response = `Pulling layers for ${cmd.split(' ')[1] || 'unknown'}...\nSuccess!`;
        } else if (cmd === 'clear') {
          setHistory([]);
          return;
        } else {
          response = `openclaw: command not found: ${cmd}`;
        }
        setHistory(prev => [...prev, { type: 'out', text: response }]);
      }, 400);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        style={{
          position: 'fixed',
          bottom: '1rem',
          right: '1rem',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-primary)',
          padding: '0.75rem',
          borderRadius: '50%',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}
      >
        <TerminalIcon size={20} color="var(--primary-color)" />
      </button>
    );
  }

  return (
    <div style={{
      position: 'fixed',
      bottom: isMaximized ? '0' : '1rem',
      right: isMaximized ? '0' : '1rem',
      width: isMaximized ? '100vw' : '600px',
      height: isMaximized ? '100vh' : '400px',
      background: '#0d1117', // Github dark dim
      border: isMaximized ? 'none' : '1px solid var(--border-light)',
      borderRadius: isMaximized ? '0' : '8px',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
      boxShadow: '0 8px 32px rgba(0,0,0,0.8)',
      fontFamily: 'monospace'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '0.5rem 1rem',
        background: '#161b22',
        borderBottom: '1px solid var(--border-light)',
        borderTopLeftRadius: isMaximized ? '0' : '8px',
        borderTopRightRadius: isMaximized ? '0' : '8px',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
          <TerminalIcon size={16} />
          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>openclaw@local ~</span>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button onClick={() => setIsMaximized(!isMaximized)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
          <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={16} />
          </button>
        </div>
      </div>
      
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', color: '#c9d1d9', fontSize: '0.85rem' }}>
        {history.map((h, i) => (
          <div key={i} style={{ marginBottom: '0.2rem', whiteSpace: 'pre-wrap' }}>
            {h.type === 'cmd' ? (
              <div><span style={{ color: '#00f0ff' }}>➜</span> <span style={{ color: '#3fb950' }}>~</span> {h.text}</div>
            ) : (
              <div style={{ color: '#8b949e' }}>{h.text}</div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', padding: '0.5rem 1rem', borderTop: '1px solid #30363d' }}>
        <ChevronRight size={16} color="#00f0ff" style={{ marginRight: '0.5rem' }} />
        <input 
          type="text"
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={handleCommand}
          placeholder="Type a command..."
          autoFocus
          style={{
            background: 'transparent',
            border: 'none',
            color: '#c9d1d9',
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            width: '100%',
            outline: 'none'
          }}
        />
      </div>
    </div>
  );
}
