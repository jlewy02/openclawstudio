import React from 'react';
import { Clock, Calendar, Plus } from 'lucide-react';
import EmptyState from '../components/EmptyState';

const Schedule: React.FC = () => {
  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <Clock size={28} className="title-icon" />
            Task Scheduler
          </h1>
          <p className="page-subtitle">Manage cron jobs and recurring autonomous agent workflows.</p>
        </div>
        <button className="btn btn-primary">
          <Plus size={16} /> New Cron Job
        </button>
      </header>

      <div className="page-content">
        <EmptyState
          icon={Calendar}
          title="No Scheduled Tasks"
          description="Automate your agents' workflows by scheduling recurring routines."
          connected={true}
        />
      </div>
    </div>
  );
};

export default Schedule;
