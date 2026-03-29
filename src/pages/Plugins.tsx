import React from 'react';
import { Plug, Download, Blocks } from 'lucide-react';

const Plugins: React.FC = () => {
  const integrations = [
    { id: 1, name: 'GitHub Sync', desc: 'Pull requests, issues, and code review hooks.', status: 'installed', icon: <Blocks /> },
    { id: 2, name: 'Slack Bot', desc: 'Alert channels and message threading interceptors.', status: 'available', icon: <Plug /> },
    { id: 3, name: 'Jira Automator', desc: 'Two-way sync for tickets and agent task logging.', status: 'available', icon: <Blocks /> },
    { id: 4, name: 'Notion RAG', desc: 'Connects knowledge base to notion workspaces.', status: 'update', icon: <Plug /> },
  ];

  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <Plug size={28} className="title-icon" />
            Integrations Hub
          </h1>
          <p className="page-subtitle">1-click install external services and custom skill packages for your agents.</p>
        </div>
      </header>

      <div className="page-content">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {integrations.map(plugin => (
            <div key={plugin.id} className="panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', transition: 'all 0.2s', cursor: 'pointer' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', color: '#00f2fe' }}>
                       {plugin.icon}
                    </div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{plugin.name}</h3>
                 </div>
                 {plugin.status === 'installed' && <span className="badge badge-success">Installed</span>}
                 {plugin.status === 'update' && <span className="badge badge-warning">Update Available</span>}
               </div>
               <p style={{ margin: 0, color: '#a0aec0', fontSize: '0.9rem', lineHeight: '1.5' }}>
                 {plugin.desc}
               </p>
               <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                  {plugin.status === 'available' ? (
                     <button className="btn btn-secondary" style={{ width: '100%' }}>
                        <Download size={14} /> Install Plugin
                     </button>
                  ) : (
                     <button className="btn btn-secondary" style={{ width: '100%', borderColor: 'rgba(255,255,255,0.1)', color: '#718096' }}>
                        Configure
                     </button>
                  )}
               </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Plugins;
