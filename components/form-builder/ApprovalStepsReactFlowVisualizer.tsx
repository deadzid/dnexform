import React, { useMemo } from 'react';
import ReactFlow, { Background, Controls, MiniMap, Node, Edge, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';

interface Approver {
  userId: string;
  role: string;
  notes: string;
}

interface ApprovalStep {
  step: number;
  approvers: Approver[];
}

interface ApprovalStepsReactFlowVisualizerProps {
  steps: ApprovalStep[];
  users?: { user_id: string; full_name?: string; email?: string; designation?: string }[];
}

const NODE_WIDTH = 220;
const NODE_HEIGHT = 80;
const VERTICAL_GAP = 60;
const HORIZONTAL_GAP = 40;

function getUserName(users: ApprovalStepsReactFlowVisualizerProps['users'], id: string) {
  const user = users?.find(u => u.user_id === id);
  return user?.full_name || user?.email || id;
}

export default function ApprovalStepsReactFlowVisualizer({ steps, users = [] }: ApprovalStepsReactFlowVisualizerProps) {
  // Layout: vertical, sequential only
  const { nodes, edges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    let y = 0;
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      nodes.push({
        id: String(step.step),
        position: { x: 0, y },
        data: {
          label: (
            <div className="p-2 rounded bg-white border border-primary shadow min-w-[180px]">
              <div className="font-bold text-primary mb-1">Step {step.step}</div>
              {step.approvers.map((a, i) => (
                <div key={i} className="text-xs text-gray-700">
                  {getUserName(users, a.userId)} <span className="text-gray-400">({typeof a.role === 'string' ? a.role.replace(/by$/, '').trim() : '-'})</span>
                </div>
              ))}
            </div>
          ),
        },
        type: 'default',
        draggable: false,
        selectable: false,
        style: { pointerEvents: 'none' },
      });
      if (i > 0) {
        const prevStep = steps[i - 1];
        edges.push({
          id: `e-seq-${prevStep.step}-${step.step}`,
          source: String(prevStep.step),
          target: String(step.step),
          animated: false,
          markerEnd: { type: MarkerType.ArrowClosed },
          style: { stroke: '#e11d48' },
        });
      }
      y += NODE_HEIGHT + VERTICAL_GAP;
    }
    return { nodes, edges };
  }, [steps, users]);

  if (!steps || steps.length === 0) return null;

  return (
    <div className="w-full h-full min-h-[400px] bg-white rounded shadow border">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        fitView
        panOnDrag={true}
        zoomOnScroll={false}
        zoomOnPinch={false}
        zoomOnDoubleClick={false}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        selectionOnDrag={false}
        proOptions={{ hideAttribution: true }}
      >
        <Controls showInteractive={false} />
        <Background gap={16} />
      </ReactFlow>
    </div>
  );
} 