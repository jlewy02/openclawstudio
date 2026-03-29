import React from 'react';
import { Workflow, Plus, MousePointerSquareDashed } from 'lucide-react';
import EmptyState from '../components/EmptyState';

const Workflows: React.FC = () => {
  return (
    <div className="page-container glass-panel">
      <header className="page-header">
        <div>
          <h1 className="page-title text-gradient">
            <Workflow size={28} className="title-icon" />
            Workflow Builder
          </h1>
          <p className="page-subtitle">Design multi-agent logic gates, conditionals, and tool pipelines.</p>
        </div>
        <button className="btn btn-primary">
          <Plus size={16} /> New Workflow
        </button>
      </header>

      <div className="page-content">
        <EmptyState
          icon={MousePointerSquareDashed}
          title="No Workflows Defined"
          description="Drag and drop agents onto the canvas to create your first autonomous pipeline."
          connected={true}
        />
      </div>
    </div>
  );
};

export default Workflows;
