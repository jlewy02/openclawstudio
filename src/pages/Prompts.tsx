import React from 'react';
import { PenTool, GitBranch, Save } from 'lucide-react';

const Prompts: React.FC = () => {
  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <PenTool size={28} className="title-icon" />
            Prompt Playground
          </h1>
          <p className="page-subtitle">A/B test system prompts, manage versions, and preview outputs.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-secondary">
            <GitBranch size={16} /> Version History
          </button>
          <button className="btn btn-primary">
            <Save size={16} /> Save Active
          </button>
        </div>
      </header>

      <div className="page-content" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', height: 'calc(100vh - 200px)' }}>
        {/* Editor Pane */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
             <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#a0aec0' }}>System Instructions</h3>
          </div>
          <textarea 
            className="input-field" 
            style={{ flex: 1, resize: 'none', border: 'none', borderRadius: 0, padding: '1rem', background: 'transparent', height: '100%' }}
            defaultValue="You are a senior codebase architect specializing in typescript and rust. Analyze the following..."
          />
        </div>

        {/* Preview Pane */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
           <div style={{ padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
             <h3 style={{ margin: 0, fontSize: '0.9rem', color: '#a0aec0' }}>Preview Evaluation</h3>
             <span className="badge badge-info">Qwen 3.5 Local</span>
          </div>
          <div style={{ padding: '1rem', flex: 1, backgroundColor: 'rgba(0,0,0,0.2)', overflowY: 'auto' }}>
            <p style={{ color: '#718096', fontStyle: 'italic', textAlign: 'center', marginTop: '20%' }}>Run an evaluation to see prompt output here.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Prompts;
