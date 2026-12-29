import React, { useEffect, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { Network, ZoomIn, ZoomOut, RotateCcw, Info } from 'lucide-react';
import { useFraudGraph } from '../../api/hooks';
import { PillBadge, PillVariant } from '../common/PillBadge';

interface SelectedNodeInfo {
  id: string;
  label: string;
  type: string;
  cluster: number;
  severity: string;
  riskDetails?: string;
  degree?: number;
}

const SEVERITY_LABELS: Record<string, { label: string; variant: PillVariant }> = {
  CRITICAL: { label: 'Urgent', variant: 'critical' },
  HIGH: { label: 'Important', variant: 'warning' },
  MEDIUM: { label: 'Check', variant: 'blue' },
  LOW: { label: 'Verified', variant: 'verified' },
};

const TYPE_LABELS: Record<string, string> = {
  INSTITUTION: 'College',
  FACULTY: 'Teacher',
  CERTIFICATE: 'Certificate',
  DOCUMENT: 'Document',
};

export const IntegrityNetwork: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<cytoscape.Core | null>(null);
  const { data: fraudGraphData, isLoading } = useFraudGraph();

  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [selectedNode, setSelectedNode] = useState<SelectedNodeInfo | null>(null);

  // Default rich graph data for cross-application fraud detection
  const graphElements = React.useMemo(() => {
    if (fraudGraphData?.elements) {
      const nodes = (fraudGraphData.elements as any).nodes || [];
      const edges = (fraudGraphData.elements as any).edges || [];
      if (nodes.length > 0) {
        return [...nodes, ...edges];
      }
    }
    // Simple fallback graph showing shared teachers and documents
    return [
      // Cluster 1 (Shared Teachers)
      { data: { id: 'inst-1', label: 'Delhi Tech Institute', type: 'INSTITUTION', cluster: 1, severity: 'CRITICAL', desc: 'Engineering College (Delhi)' } },
      { data: { id: 'inst-2', label: 'Haryana Engg Academy', type: 'INSTITUTION', cluster: 1, severity: 'CRITICAL', desc: 'Technical Campus (Gurugram)' } },
      { data: { id: 'fac-101', label: 'Dr. R. Sharma', type: 'FACULTY', cluster: 1, severity: 'CRITICAL', desc: 'Listed as full-time at 2 colleges at the same time' } },
      { data: { id: 'fac-102', label: 'Dr. V. Gupta', type: 'FACULTY', cluster: 1, severity: 'HIGH', desc: 'Listed at 2 colleges at the same time' } },

      // Edges for Cluster 1
      { data: { id: 'e1', source: 'inst-1', target: 'fac-101', label: 'Teaches here', severity: 'CRITICAL' } },
      { data: { id: 'e2', source: 'inst-2', target: 'fac-101', label: 'Listed twice', severity: 'CRITICAL' } },
      { data: { id: 'e3', source: 'inst-1', target: 'fac-102', label: 'Teaches here', severity: 'HIGH' } },
      { data: { id: 'e4', source: 'inst-2', target: 'fac-102', label: 'Listed twice', severity: 'HIGH' } },

      // Cluster 2 (Shared Documents)
      { data: { id: 'inst-3', label: 'Rajasthan Institute of Science', type: 'INSTITUTION', cluster: 2, severity: 'HIGH', desc: 'Polytechnic applicant' } },
      { data: { id: 'doc-fire-01', label: 'Fire NOC #FS-8812', type: 'CERTIFICATE', cluster: 2, severity: 'HIGH', desc: 'Same certificate number used by two colleges' } },
      { data: { id: 'doc-land-02', label: 'Land Deed Plot 12-B', type: 'DOCUMENT', cluster: 2, severity: 'MEDIUM', desc: 'Same land plot claimed' } },
      { data: { id: 'inst-4', label: 'Jaipur Polytechnic', type: 'INSTITUTION', cluster: 2, severity: 'HIGH', desc: 'Diploma institution' } },

      // Edges for Cluster 2
      { data: { id: 'e5', source: 'inst-3', target: 'doc-fire-01', label: 'Submitted', severity: 'HIGH' } },
      { data: { id: 'e6', source: 'inst-4', target: 'doc-fire-01', label: 'Shared NOC', severity: 'CRITICAL' } },
      { data: { id: 'e7', source: 'inst-3', target: 'doc-land-02', label: 'Submitted', severity: 'MEDIUM' } },

      // Cluster 3 (Verified)
      { data: { id: 'inst-5', label: 'IIT Delhi Campus', type: 'INSTITUTION', cluster: 3, severity: 'LOW', desc: 'Verified institution' } },
      { data: { id: 'doc-crypto-01', label: 'Verified Land Deed', type: 'DOCUMENT', cluster: 3, severity: 'LOW', desc: 'Verified and complete' } },
      { data: { id: 'e8', source: 'inst-5', target: 'doc-crypto-01', label: 'Verified', severity: 'LOW' } },
    ];
  }, [fraudGraphData]);

  // Cluster colors
  const clusterColors: Record<number, string> = {
    1: '#f43f5e', // Rose / Red for Ghost Faculty ring
    2: '#f59e0b', // Amber for Certificate Sharing
    3: '#10b981', // Emerald for Compliant
    4: '#8b5cf6', // Purple
  };

  useEffect(() => {
    if (!containerRef.current) return;

    // Filter elements according to severity
    const elementsArray = Array.isArray(graphElements) ? graphElements : [];
    const filteredElements = elementsArray.filter((el: any) => {
      if (severityFilter === 'ALL') return true;
      return el.data?.severity === severityFilter;
    });

    // Also include incident edges if both source and target exist
    const nodeIds = new Set(
      filteredElements
        .filter((el: any) => !('source' in (el.data || {})))
        .map((el: any) => el.data?.id)
    );
    const validElements = filteredElements.filter((el: any) => {
      if ('source' in (el.data || {}) && 'target' in (el.data || {})) {
        return nodeIds.has(el.data.source) && nodeIds.has(el.data.target);
      }
      return true;
    });

    const cy = cytoscape({
      container: containerRef.current,
      elements: validElements as any,
      style: [
        {
          selector: 'node',
          style: {
            'label': 'data(label)',
            'font-size': '11px',
            'font-family': 'Plus Jakarta Sans, sans-serif',
            'color': '#f8fafc',
            'text-valign': 'bottom',
            'text-margin-y': 6,
            'background-color': (ele: any) => {
              const cl = ele.data('cluster') || 1;
              return clusterColors[cl] || '#64748b';
            },
            'border-width': 2,
            'border-color': '#ffffff',
            'border-opacity': 0.8,
            'width': (ele: any) => (ele.data('type') === 'INSTITUTION' ? 44 : 32),
            'height': (ele: any) => (ele.data('type') === 'INSTITUTION' ? 44 : 32),
            'text-outline-color': '#0b0f19',
            'text-outline-width': 2,
          } as any,
        },
        {
          selector: 'node:selected',
          style: {
            'border-width': 4,
            'border-color': '#38bdf8',
          } as any,
        },
        {
          selector: 'edge',
          style: {
            'width': 2,
            'line-color': (ele: any) => {
              const sev = ele.data('severity');
              if (sev === 'CRITICAL') return '#f43f5e';
              if (sev === 'HIGH') return '#f59e0b';
              return '#475569';
            },
            'target-arrow-color': (ele: any) => {
              const sev = ele.data('severity');
              if (sev === 'CRITICAL') return '#f43f5e';
              if (sev === 'HIGH') return '#f59e0b';
              return '#475569';
            },
            'target-arrow-shape': 'triangle',
            'curve-style': 'bezier',
            'label': 'data(label)',
            'font-size': '8px',
            'color': '#94a3b8',
            'text-rotation': 'autorotate',
            'text-margin-y': -6,
          },
        },
      ],
      layout: {
        name: 'cose',
        animate: false,
        padding: 30,
        componentSpacing: 60,
      } as any,
    });

    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      setSelectedNode({
        id: node.id(),
        label: node.data('label'),
        type: node.data('type') || 'NODE',
        cluster: node.data('cluster') || 1,
        severity: node.data('severity') || 'MEDIUM',
        riskDetails: node.data('desc') || 'Cross-application graph entity',
        degree: node.degree(),
      });
    });

    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        setSelectedNode(null);
      }
    });

    cyRef.current = cy;

    return () => {
      cy.destroy();
    };
  }, [graphElements, severityFilter]);

  const handleZoomIn = () => cyRef.current?.zoom(cyRef.current.zoom() * 1.25);
  const handleZoomOut = () => cyRef.current?.zoom(cyRef.current.zoom() * 0.8);
  const handleFit = () => cyRef.current?.fit();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Graph Area */}
      <div className="lg:col-span-8 surface-card bg-white dark:bg-slate-900 rounded-2xl p-5 border border-stone-200 dark:border-slate-800 shadow-soft space-y-4">
        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400">
              <Network className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-white">
                Shared Records Graph
              </h3>
              <p className="text-xs text-stone-500 dark:text-slate-400">
                See teachers and documents shared across multiple colleges.
              </p>
            </div>
          </div>

          {/* Filtering */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-lg p-0.5 text-xs">
              {([
                { key: 'ALL', label: 'All' },
                { key: 'CRITICAL', label: 'Urgent' },
                { key: 'HIGH', label: 'Important' },
                { key: 'LOW', label: 'Verified' },
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSeverityFilter(key)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    severityFilter === key
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Zoom / Reset */}
            <div className="flex items-center bg-stone-100 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 rounded-lg p-0.5">
              <button
                type="button"
                onClick={handleZoomIn}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleZoomOut}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFit}
                className="p-1.5 text-stone-600 dark:text-slate-300 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                title="Reset View"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Graph Canvas Container */}
        <div
          ref={containerRef}
          className="w-full h-[460px] bg-stone-900 dark:bg-slate-950 rounded-xl border border-stone-200 dark:border-slate-800 relative overflow-hidden"
        />

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-5 text-xs text-stone-500 dark:text-slate-400 pt-1">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            Shared Teachers
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Shared Documents
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Verified
          </span>
        </div>
      </div>

      {/* Simple Details Panel */}
      <div className="lg:col-span-4 surface-card bg-white dark:bg-slate-900 rounded-2xl p-5 border border-stone-200 dark:border-slate-800 shadow-soft space-y-4">
        <h4 className="text-xs font-semibold text-stone-500 dark:text-slate-400 flex items-center gap-1.5">
          <Info className="w-4 h-4 text-purple-600" />
          <span>Details</span>
        </h4>

        {selectedNode ? (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200/80 dark:border-slate-700 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-bold text-stone-900 dark:text-white">
                  {selectedNode.label}
                </span>
                <PillBadge
                  variant={(SEVERITY_LABELS[selectedNode.severity] || SEVERITY_LABELS.MEDIUM).variant}
                  size="sm"
                >
                  {(SEVERITY_LABELS[selectedNode.severity] || SEVERITY_LABELS.MEDIUM).label}
                </PillBadge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div>
                  <span className="text-stone-400">Type</span>
                  <p className="text-stone-800 dark:text-slate-200 font-medium">
                    {TYPE_LABELS[selectedNode.type] || selectedNode.type}
                  </p>
                </div>
                <div>
                  <span className="text-stone-400">Connections</span>
                  <p className="text-stone-800 dark:text-slate-200 font-medium">
                    {selectedNode.degree || 2} linked
                  </p>
                </div>
              </div>

              {selectedNode.riskDetails && (
                <div className="pt-2 border-t border-stone-200/70 dark:border-slate-700 text-xs">
                  <p className="text-stone-600 dark:text-slate-300 leading-relaxed">
                    {selectedNode.riskDetails}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center border border-dashed border-stone-200 dark:border-slate-700 rounded-xl space-y-2">
            <Network className="w-7 h-7 text-stone-300 dark:text-slate-600 mx-auto" />
            <p className="text-xs text-stone-500 dark:text-slate-400">
              Click any circle on the graph to see details.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
