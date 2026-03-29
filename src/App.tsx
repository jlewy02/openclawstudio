import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { Search, Activity, Users, Box, Settings, Home, Bot, GitFork, Network, FileText, DollarSign, Shield, Zap, BarChart2, Wrench, BookOpen, CircuitBoard, Workflow, PenTool, Database, Key, Clock, Plug, ChevronRight } from 'lucide-react';
import SystemMonitor from './components/SystemMonitor';
import TerminalSandbox from './components/TerminalSandbox';
import './index.css';

import HomePage from './pages/Home';
import TankPage from './pages/Tank';
import AgentsPage from './pages/Agents';
import ModelsPage from './pages/Models';
import SetupPage from './pages/Setup';
import ManagerPage from './pages/Manager';
import SubagentsPage from './pages/Subagents';
import SessionsPage from './pages/Sessions';
import CostsPage from './pages/Costs';
import OptimizerPage from './pages/Optimizer';
import SecurityPage from './pages/Security';
import EvalsPage from './pages/Evals';
import SkillsPage from './pages/Skills';
import KnowledgePage from './pages/Knowledge';
import TriggersPage from './pages/Triggers';
import WorkflowsPage from './pages/Workflows';
import PromptsPage from './pages/Prompts';
import MemoryPage from './pages/Memory';
import SecretsPage from './pages/Secrets';
import SchedulePage from './pages/Schedule';
import PluginsPage from './pages/Plugins';

const Sidebar = () => {
  const [search, setSearch] = useState('');

  const navGroups = [
    {
      title: 'Monitoring',
      links: [
        { to: '/', icon: Home, label: 'Overview' },
        { to: '/tank', icon: Activity, label: 'The Tank' },
        { to: '/sessions', icon: FileText, label: 'Sessions' },
        { to: '/costs', icon: DollarSign, label: 'Costs' },
        { to: '/evals', icon: BarChart2, label: 'Evals' },
      ]
    },
    {
      title: 'Intelligence',
      links: [
        { to: '/agents', icon: Users, label: 'Agents' },
        { to: '/models', icon: Box, label: 'Models' },
        { to: '/subagents', icon: GitFork, label: 'Subagents' },
        { to: '/knowledge', icon: BookOpen, label: 'Knowledge Base' },
        { to: '/memory', icon: Database, label: 'Memory' },
      ]
    },
    {
      title: 'Development',
      links: [
        { to: '/optimizer', icon: Zap, label: 'Optimizer' },
        { to: '/skills', icon: Wrench, label: 'Skill Builder' },
        { to: '/workflows', icon: Workflow, label: 'Workflows' },
        { to: '/prompts', icon: PenTool, label: 'Prompts' },
      ]
    },
    {
      title: 'Infrastructure',
      links: [
        { to: '/manager', icon: Network, label: 'Manager Mode' },
        { to: '/triggers', icon: CircuitBoard, label: 'HITL Triggers' },
        { to: '/schedule', icon: Clock, label: 'Schedule' },
        { to: '/plugins', icon: Plug, label: 'Plugins' },
        { to: '/secrets', icon: Key, label: 'Secrets' },
        { to: '/security', icon: Shield, label: 'Security' },
        { to: '/setup', icon: Settings, label: 'Setup' },
      ]
    }
  ];

  const filteredGroups = navGroups.map(group => ({
    ...group,
    links: group.links.filter(link => 
      link.label.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(group => group.links.length > 0);

  return (
    <aside className="sidebar">
      <div className="logo-section">
        <Bot className="logo-icon" size={32} />
        <span className="logo-text text-gradient">OpenClaw</span>
      </div>

      <div style={{ padding: '0 1rem 1.5rem', position: 'relative' }}>
        <Search size={14} style={{ position: 'absolute', left: '1.75rem', top: '0.65rem', color: 'var(--text-muted)' }} />
        <input 
          placeholder="Search tools..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ 
            width: '100%', 
            padding: '0.5rem 0.75rem 0.5rem 2.25rem', 
            borderRadius: 'var(--radius-sm)', 
            background: 'rgba(255,255,255,0.03)', 
            border: '1px solid var(--border-light)',
            color: 'var(--text-primary)',
            fontSize: '0.85rem',
            outline: 'none'
          }}
        />
      </div>

      <nav className="nav-links">
        {filteredGroups.map(group => (
          <div key={group.title}>
            <div className="nav-group-title">{group.title}</div>
            {group.links.map(link => (
              <NavLink 
                key={link.to} 
                to={link.to} 
                end={link.to === '/'}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <link.icon size={18} /> {link.label}
              </NavLink>
            ))}
          </div>
        ))}
        {filteredGroups.length === 0 && (
          <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No tools found matching "{search}"
          </div>
        )}
      </nav>

      <div style={{ marginTop: 'auto', padding: '1.5rem 1rem 0.5rem', borderTop: '1px solid var(--border-light)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.5rem' }}>
          <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'linear-gradient(45deg, var(--accent-primary), var(--accent-tertiary))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem', color: 'var(--bg-base)' }}>
            JD
          </div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Justin Lewis</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Admin · v1.4.2</div>
          </div>
          <ChevronRight size={14} className="text-muted" />
        </div>
      </div>
    </aside>
  );
};

import { useGateway } from './store/gateway';
import ModelSwitcher from './components/ModelSwitcher';

const Topbar = () => {
  const { connected, gatewayUrl } = useGateway();
  const location = useLocation();
  
  // Simple breadcrumb logic
  const path = location.pathname.split('/').filter(x => x);
  const pageTitle = path.length > 0 ? path[0].charAt(0).toUpperCase() + path[0].slice(1) : 'Overview';

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ fontSize: '0.9rem', fontWeight: 700, fontFamily: 'var(--font-heading)', color: 'var(--text-secondary)' }}>{pageTitle}</div>
        <div style={{ width: '1px', height: '14px', background: 'var(--border-light)' }} />
        <div className="status-indicator">
          <div className="status-dot" style={connected ? {} : { background: 'var(--accent-secondary)', boxShadow: '0 0 10px var(--accent-secondary)' }} />
          {connected ? `Connected: ${gatewayUrl}` : 'System Offline'}
        </div>
      </div>
      
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
        <SystemMonitor />
        <div style={{ width: '1px', height: '20px', background: 'var(--border-light)' }} />
        <ModelSwitcher />
      </div>
    </header>
  );
};

function App() {
  return (
    <Router>
      <div className="app-container">
        <Sidebar />
        <main className="main-content">
          <Topbar />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/tank" element={<TankPage />} />
            <Route path="/manager" element={<ManagerPage />} />
            <Route path="/agents" element={<AgentsPage />} />
            <Route path="/models" element={<ModelsPage />} />
            <Route path="/subagents" element={<SubagentsPage />} />
            <Route path="/sessions" element={<SessionsPage />} />
            <Route path="/optimizer" element={<OptimizerPage />} />
            <Route path="/evals" element={<EvalsPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/knowledge" element={<KnowledgePage />} />
            <Route path="/triggers" element={<TriggersPage />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/prompts" element={<PromptsPage />} />
            <Route path="/memory" element={<MemoryPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/plugins" element={<PluginsPage />} />
            <Route path="/secrets" element={<SecretsPage />} />
            <Route path="/costs" element={<CostsPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route path="/security" element={<SecurityPage />} />
          </Routes>
          <TerminalSandbox />
        </main>
      </div>
    </Router>
  );
}

export default App;
