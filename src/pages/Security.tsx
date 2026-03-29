import { useState } from 'react';
import { Shield, ShieldAlert, ShieldCheck, Server, RefreshCw, Activity, ArrowRight, AlertCircle, Clock, Download, Monitor, Code, Globe, Mail, Link as LinkIcon } from 'lucide-react';
import { useGateway } from '../store/gateway';

export default function SecurityPage() {
  const { proxyStatus, securityUpdate, wafEvents, toggleAutoUpdate, triggerSecurityUpdate, proxyDeployment, deployNginxProxy } = useGateway();
  const [activeTab, setActiveTab] = useState<'overview' | 'waf' | 'setup'>('setup');
  
  const [domain, setDomain] = useState('openclaw.company.com');
  const [email, setEmail] = useState('admin@company.com');
  const [internalPort, setInternalPort] = useState('8080');

  const getWafColor = (action: string) => {
    switch (action) {
      case 'blocked': return '#ff003c';
      case 'challenged': return '#ffaa00';
      case 'allowed': return '#00ff66';
      default: return 'var(--text-muted)';
    }
  };

  const getWafIcon = (action: string) => {
    switch (action) {
      case 'blocked': return <ShieldAlert size={16} color="#ff003c" />;
      case 'challenged': return <Shield size={16} color="#ffaa00" />;
      case 'allowed': return <ShieldCheck size={16} color="#00ff66" />;
      default: return <Shield size={16} color="var(--text-muted)" />;
    }
  };

  const generateNginxConf = () => `events {
    worker_connections 1024;
}
http {
    server {
        listen 80;
        server_name ${domain || 'your-domain.com'};

        location /.well-known/acme-challenge/ {
            root /var/www/certbot;
        }

        location / {
            return 301 https://$host$request_uri;
        }
    }

    server {
        listen 443 ssl;
        server_name ${domain || 'your-domain.com'};

        ssl_certificate /etc/letsencrypt/live/${domain || 'your-domain.com'}/fullchain.pem;
        ssl_certificate_key /etc/letsencrypt/live/${domain || 'your-domain.com'}/privkey.pem;

        location / {
            proxy_pass http://openclaw-backend:${internalPort || '8080'};
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "upgrade";
            proxy_set_header Host $host;
        }
    }
}`;

  const generateDockerCompose = () => `version: '3'
services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./certbot/conf:/etc/letsencrypt
      - ./certbot/www:/var/www/certbot
    depends_on:
      - openclaw-backend

  certbot:
    image: certbot/certbot
    volumes:
      - ./certbot/conf:/etc/letsencrypt
      - ./certbot/www:/var/www/certbot
    command: certonly --webroot -w /var/www/certbot -d ${domain || 'your-domain.com'} --email ${email || 'admin@example.com'} --agree-tos --no-eff-email`;

  return (
    <div className="content-area" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
            <Shield color="var(--accent-primary)" /> Security & Edge Proxy
          </h1>
          <p className="text-muted">Manage your Nginx reverse proxy, WAF events, and automated security updates.</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border-light)', paddingBottom: '0.5rem' }}>
        <button
          onClick={() => setActiveTab('setup')}
          style={{
            padding: '0.5rem 1rem', fontSize: '0.85rem', fontWeight: 600,
            borderBottom: activeTab === 'setup' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'setup' ? 'var(--accent-primary)' : 'var(--text-muted)'
          }}
        >
          Deploy Proxy Wizard
        </button>
        <button
          onClick={() => setActiveTab('overview')}
          style={{
            padding: '0.5rem 1rem', fontSize: '0.85rem', fontWeight: 600,
            borderBottom: activeTab === 'overview' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'overview' ? 'var(--accent-primary)' : 'var(--text-muted)'
          }}
        >
          Overview & Updates
        </button>
        <button
          onClick={() => setActiveTab('waf')}
          style={{
            padding: '0.5rem 1rem', fontSize: '0.85rem', fontWeight: 600,
            borderBottom: activeTab === 'waf' ? '2px solid var(--accent-primary)' : '2px solid transparent',
            color: activeTab === 'waf' ? 'var(--accent-primary)' : 'var(--text-muted)'
          }}
        >
          WAF Event Log
        </button>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>
        
        {activeTab === 'setup' && (
          <div style={{ display: 'flex', gap: '1.5rem', height: '100%' }}>
            {/* Form Section */}
            <div className="glass-panel" style={{ flex: '1', padding: '2rem', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Server size={20} color="#00f0ff" /> Setup Edge Node
              </h3>
              <p className="text-muted" style={{ fontSize: '0.85rem', marginBottom: '2rem' }}>
                Secure your OpenClaw studio instantly. Enter your domain details to containerize and spin up an auto-renewing SSL Nginx proxy.
              </p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', flex: 1 }}>
                <div className="form-group">
                  <label><Globe size={14} /> Domain Name</label>
                  <input type="text" className="input-field" value={domain} onChange={e => setDomain(e.target.value)} placeholder="openclaw.example.com" />
                </div>
                
                <div className="form-group">
                  <label><Mail size={14} /> SSL Notice Email (Let's Encrypt)</label>
                  <input type="email" className="input-field" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@example.com" />
                </div>
                
                <div className="form-group">
                  <label><LinkIcon size={14} /> Internal Gateway Port</label>
                  <input type="number" className="input-field" value={internalPort} onChange={e => setInternalPort(e.target.value)} placeholder="8080" />
                </div>
              </div>

              {proxyDeployment.isDeploying ? (
                <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--accent-primary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
                    <span style={{ color: 'var(--accent-primary)' }}>{proxyDeployment.statusText}</span>
                    <span style={{ color: 'var(--accent-primary)' }}>{proxyDeployment.progress}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-elevated)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${proxyDeployment.progress}%`, height: '100%', background: 'linear-gradient(90deg, #00f0ff, #00ff66)', transition: 'width 0.4s ease' }} />
                  </div>
                </div>
              ) : (
                <button 
                  className="btn-primary" 
                  style={{ marginTop: '2rem', background: 'var(--accent-primary)', width: '100%', padding: '1rem', fontSize: '1rem' }}
                  onClick={() => deployNginxProxy({ domain, email, internalPort: parseInt(internalPort) || 8080 })}
                >
                  <RefreshCw size={18} /> Deploy to Edge
                </button>
              )}
            </div>

            {/* Generated Configs Viewer Section */}
            <div className="glass-panel" style={{ flex: '1.5', padding: '1.5rem', display: 'flex', flexDirection: 'column', background: '#0a0a0f' }}>
              <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Code size={16} /> auto-generated provisioning scope
              </h4>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
                <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '45%' }}>
                  <div style={{ padding: '0.25rem 0.75rem', background: 'var(--bg-elevated)', borderTopLeftRadius: '8px', borderTopRightRadius: '8px', border: '1px solid var(--border-light)', borderBottom: 'none', fontSize: '0.75rem', fontFamily: 'monospace', color: '#ffaa00' }}>
                    docker-compose.yml
                  </div>
                  <pre style={{ margin: 0, padding: '1rem', background: '#000', border: '1px solid var(--border-light)', borderBottomLeftRadius: '8px', borderBottomRightRadius: '8px', fontSize: '0.75rem', overflowY: 'auto', flex: 1, color: '#a0aec0' }}>
                    <code>{generateDockerCompose()}</code>
                  </pre>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', maxHeight: '50%' }}>
                  <div style={{ padding: '0.25rem 0.75rem', background: 'var(--bg-elevated)', borderTopLeftRadius: '8px', borderTopRightRadius: '8px', border: '1px solid var(--border-light)', borderBottom: 'none', fontSize: '0.75rem', fontFamily: 'monospace', color: '#00f0ff' }}>
                    nginx.conf
                  </div>
                  <pre style={{ margin: 0, padding: '1rem', background: '#000', border: '1px solid var(--border-light)', borderBottomLeftRadius: '8px', borderBottomRightRadius: '8px', fontSize: '0.75rem', overflowY: 'auto', flex: 1, color: '#a0aec0' }}>
                    <code>{generateNginxConf()}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'overview' && (
          <>
            {/* Edge Architecture Vis */}
            <div className="glass-panel" style={{ padding: '2rem' }}>
              <h3 style={{ fontSize: '1.1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Server size={18} color="#00f0ff" /> Current Edge Architecture
              </h3>
              
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'var(--bg-base)', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                {/* Internet */}
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(255, 255, 255, 0.05)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
                    <Activity size={24} color="var(--text-secondary)" />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>Public Internet</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Incoming traffic</div>
                </div>

                <ArrowRight size={24} color="var(--border-light)" />

                {/* Nginx Proxy */}
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '12px', background: proxyStatus.online ? 'rgba(0, 255, 102, 0.05)' : 'rgba(255, 0, 60, 0.05)', border: proxyStatus.online ? '1px solid rgba(0, 255, 102, 0.3)' : '1px solid rgba(255, 0, 60, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem', position: 'relative' }}>
                    <Server size={28} color={proxyStatus.online ? '#00ff66' : '#ff003c'} />
                    <div style={{ position: 'absolute', top: '-4px', right: '-4px', width: '12px', height: '12px', borderRadius: '50%', background: proxyStatus.online ? '#00ff66' : '#ff003c', boxShadow: `0 0 10px ${proxyStatus.online ? '#00ff66' : '#ff003c'}` }} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: proxyStatus.online ? '#00ff66' : '#ff003c' }}>{proxyStatus.provider}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>SSL: {proxyStatus.sslValid ? 'Active' : 'Invalid'}</div>
                </div>

                <ArrowRight size={24} color="var(--border-light)" />

                {/* OpenClaw Studio */}
                <div style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(0, 240, 255, 0.05)', border: '1px solid rgba(0, 240, 255, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
                    <Monitor size={24} color="#00f0ff" />
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>OpenClaw Core</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Internal Network</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginTop: '1.5rem' }}>
                <div style={{ padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Uptime</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, fontFamily: 'monospace' }}>{proxyStatus.uptime}</div>
                </div>
                <div style={{ padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Active Connections</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, fontFamily: 'monospace' }}>{proxyStatus.activeConnections}</div>
                </div>
                <div style={{ padding: '1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>SSL Expiry</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, fontFamily: 'monospace', color: proxyStatus.sslValid ? '#00ff66' : '#ff003c' }}>{proxyStatus.sslExpiry}</div>
                </div>
              </div>
            </div>

            {/* Updates Panel */}
            <div className="glass-panel" style={{ padding: '2rem', borderLeft: securityUpdate.available ? '3px solid #ffaa00' : '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <Download size={18} color={securityUpdate.available ? '#ffaa00' : '#00ff66'} /> 
                    System Updates
                  </h3>
                  <p className="text-muted" style={{ fontSize: '0.85rem' }}>
                    {securityUpdate.available ? 'A payload update is available for OpenClaw Core.' : 'Your system is fully up to date.'}
                  </p>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem 1rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Auto-Updates</span>
                  <label className="toggle-switch">
                    <input type="checkbox" checked={securityUpdate.autoUpdate} onChange={toggleAutoUpdate} />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '2rem', padding: '1.5rem', background: 'var(--bg-base)', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.25rem' }}>Current Version</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, fontFamily: 'monospace' }}>{securityUpdate.currentVersion}</div>
                </div>
                
                {securityUpdate.available && (
                  <>
                    <ArrowRight size={24} color="var(--border-light)" style={{ alignSelf: 'center' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '0.7rem', color: '#ffaa00', textTransform: 'uppercase', marginBottom: '0.25rem', fontWeight: 700 }}>Available Update</div>
                      <div style={{ fontSize: '1.25rem', fontWeight: 600, fontFamily: 'monospace', color: '#ffaa00' }}>{securityUpdate.latestVersion}</div>
                    </div>
                  </>
                )}
              </div>

              {securityUpdate.available && !securityUpdate.isUpdating && (
                <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255, 170, 0, 0.05)', borderRadius: '8px', border: '1px solid rgba(255, 170, 0, 0.2)' }}>
                  <h4 style={{ fontSize: '0.9rem', color: '#ffaa00', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <AlertCircle size={14} /> Release Note
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{securityUpdate.releaseNotes}</p>
                  
                  <button onClick={triggerSecurityUpdate} className="btn-primary" style={{ marginTop: '1rem', background: '#ffaa00', color: '#000', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <RefreshCw size={16} /> Apply Update Now
                  </button>
                </div>
              )}

              {securityUpdate.isUpdating && (
                <div style={{ marginTop: '1.5rem', padding: '1.5rem', background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
                    <span>Installing {securityUpdate.latestVersion}...</span>
                    <span>{securityUpdate.updateProgress}%</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-elevated)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${securityUpdate.updateProgress}%`, height: '100%', background: 'linear-gradient(90deg, #ffaa00, #00ff66)', transition: 'width 0.3s ease' }} />
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'waf' && (
          <div className="glass-panel" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="#00f0ff" /> Live Event Log
              </h3>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Showing last 100 events</div>
            </div>

            <div style={{ background: 'var(--bg-base)', borderRadius: '8px', border: '1px solid var(--border-light)', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-light)', background: 'rgba(255, 255, 255, 0.02)' }}>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Time</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Action</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>IP Source</th>
                    <th style={{ padding: '0.75rem 1rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase' }}>Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {wafEvents.map(event => (
                    <tr key={event.id} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.2s' }} className="activity-row">
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <Clock size={12} /> {new Date(event.timestamp).toLocaleTimeString()}
                        </div>
                      </td>
                      <td style={{ padding: '0.75rem 1rem' }}>
                        <span style={{ 
                          display: 'inline-flex', alignItems: 'center', gap: '0.35rem', 
                          padding: '0.15rem 0.5rem', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600,
                          background: `${getWafColor(event.action)}15`, color: getWafColor(event.action) 
                        }}>
                          {getWafIcon(event.action)} {event.action.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: '0.75rem 1rem', fontFamily: 'monospace', fontSize: '0.85rem' }}>{event.ip}</td>
                      <td style={{ padding: '0.75rem 1rem', fontSize: '0.85rem' }}>{event.reason}</td>
                    </tr>
                  ))}
                  {wafEvents.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        No recent WAF events recorded.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
