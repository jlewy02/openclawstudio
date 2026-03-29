import React from 'react';
import { Key, Lock, Plus, EyeOff } from 'lucide-react';

const Secrets: React.FC = () => {
  const mockSecrets = [
    { id: 1, name: 'OpenAI Core', provider: 'OpenAI', key: 'sk-proj-...c4x', lastUsed: '2 mins ago' },
    { id: 2, name: 'Anthropic Root', provider: 'Anthropic', key: 'sk-ant-...a1b', lastUsed: '1 hr ago' },
    { id: 3, name: 'Tavily Search', provider: 'Tavily', key: 'tvly-...z9p', lastUsed: '3 days ago' },
    { id: 4, name: 'Pinecone Prod', provider: 'Pinecone', key: 'pc-...q8w', lastUsed: 'Never' },
  ];

  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <Lock size={28} className="title-icon" />
            Secrets Vault
          </h1>
          <p className="page-subtitle">Securely manage API keys for models, tools, and integrations. Stored locally.</p>
        </div>
        <button className="btn btn-primary">
          <Plus size={16} /> Add Secret
        </button>
      </header>

      <div className="page-content">
        <div className="table-container panel">
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Provider</th>
                <th>API Key</th>
                <th>Last Used</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mockSecrets.map(s => (
                <tr key={s.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Key size={14} style={{ color: '#00f2fe' }} />
                      <span style={{ fontWeight: 500 }}>{s.name}</span>
                    </div>
                  </td>
                  <td><span className="badge badge-outline">{s.provider}</span></td>
                  <td style={{ fontFamily: 'monospace', color: '#a0aec0' }}>{s.key}</td>
                  <td style={{ color: '#718096', fontSize: '0.85rem' }}>{s.lastUsed}</td>
                  <td>
                     <button className="icon-btn" title="Reveal Key"><EyeOff size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Secrets;
