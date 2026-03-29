import React from 'react';
import { Database, Search, Eraser, BrainCircuit } from 'lucide-react';
import EmptyState from '../components/EmptyState';

const Memory: React.FC = () => {
  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <Database size={28} className="title-icon" />
            Agent Episodic Memory
          </h1>
          <p className="page-subtitle">Inspect the short-term context window and deep long-term storage of your agents.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <div className="search-bar">
            <Search size={16} />
            <input type="text" placeholder="Search memories..." className="input-field" />
          </div>
          <button className="btn btn-secondary text-danger">
            <Eraser size={16} /> Prune
          </button>
        </div>
      </header>

      <div className="page-content">
        <EmptyState
          icon={BrainCircuit}
          title="No Active Memory Streams"
          description="Select a running agent session to monitor its episodic memory updates in real-time."
          connected={true}
        />
      </div>
    </div>
  );
};

export default Memory;
