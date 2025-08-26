import React, { useCallback, useEffect } from 'react';
import ReactFlow, {
  MiniMap, Controls, Background, addEdge, useNodesState, useEdgesState, Node, Edge, Connection, MarkerType, NodeProps, Handle, Position
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Plus } from 'lucide-react';

const MOCK_USERS = [
  { id: '1', name: 'Alice Tan', designation: 'Manager' },
  { id: '2', name: 'Bob Lee', designation: 'Finance Lead' },
  { id: '3', name: 'Carol Lim', designation: 'HR Officer' },
  { id: '4', name: 'David Wong', designation: 'CEO' },
  { id: '5', name: 'Eve Chan', designation: 'IT Head' },
];

const APPROVER_ROLES = [
  { value: 'reviewed', label: 'Reviewed by' },
  { value: 'concured', label: 'Concured by' },
  { value: 'approved', label: 'Approved by' },
  { value: 'other', label: 'Other' },
];

export interface ApproverNodeData {
  userId: string | null;
  name: string;
  designation: string;
  role: string;
  notes: string;
}

interface ApproverFlowBuilderProps {
  value?: { nodes: Node[]; edges: Edge[] };
  onChange?: (flow: { nodes: Node[]; edges: Edge[] }) => void;
  mode?: 'admin' | 'user';
}

type ApproverNodeDataWithFns = ApproverNodeData & {
  removeNode: (id: string) => void;
  updateNodeData: (id: string, updates: Partial<ApproverNodeData>) => void;
};

function ApproverNode({ id, data, mode = 'admin' }: NodeProps<ApproverNodeDataWithFns> & { mode?: 'admin' | 'user' }) {
  const { removeNode, updateNodeData } = data;
  return (
    <div className="p-3 rounded bg-white border shadow flex flex-col gap-2 min-w-[220px] relative">
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />
      <div className="flex items-center justify-between mb-1">
        <span className="font-semibold text-sm">{data.name || 'Approver Node'}</span>
        {mode === 'admin' && (
          <span className="flex gap-1">
            <button className="opacity-60 hover:opacity-100" onClick={e => { e.stopPropagation(); removeNode(id); }}><Trash2 className="h-4 w-4 text-red-500" /></button>
          </span>
        )}
      </div>
      {mode === 'admin' && (
        <div>
          <label className="block text-xs font-medium mb-1">Role</label>
          <Select value={data.role} onValueChange={role => updateNodeData(id, { role })}>
            <SelectTrigger className="w-full h-8 text-xs bg-white">
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {APPROVER_ROLES.map(r => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div>
        <label className="block text-xs font-medium mb-1">User</label>
        <Select value={data.userId || ''} onValueChange={userId => updateNodeData(id, { userId })}>
          <SelectTrigger className="w-full h-8 text-xs bg-white">
            <SelectValue placeholder="Select user" />
          </SelectTrigger>
          <SelectContent>
            {MOCK_USERS.map(u => (
              <SelectItem key={u.id} value={u.id}>{u.name} ({u.designation})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="block text-xs font-medium mb-1">Designation</label>
        <Input value={data.designation} readOnly className="w-full h-8 text-xs bg-gray-100" />
      </div>
      {mode === 'admin' && (
        <div>
          <label className="block text-xs font-medium mb-1">Notes</label>
          <Input value={data.notes} onChange={e => updateNodeData(id, { notes: e.target.value })} className="w-full h-8 text-xs" placeholder="Add notes (optional)" />
        </div>
      )}
    </div>
  );
}

export default function ApproverFlowBuilder({ value, onChange, mode = 'admin' }: ApproverFlowBuilderProps) {
  // These are stable, so we can use them in node data
  const removeNode = (id: string) => {
    setNodes(nds => nds.filter(n => n.id !== id));
    setEdges(eds => eds.filter(e => e.source !== id && e.target !== id));
  };

  const updateNodeData = (id: string, updates: Partial<ApproverNodeData>) => {
    setNodes(nds => nds.map(n =>
      n.id === id
        ? {
            ...n,
            data: {
              ...n.data,
              ...updates,
              ...(updates.userId
                ? (() => {
                    const user = MOCK_USERS.find(u => u.id === updates.userId);
                    return user ? { name: user.name, designation: user.designation } : {};
                  })()
                : {}),
              removeNode,
              updateNodeData,
            },
          }
        : n
    ));
  };

  const [nodes, setNodes, onNodesChange] = useNodesState<ApproverNodeDataWithFns>(
    (value?.nodes || []).map(n => ({
      ...n,
      data: {
        ...n.data,
        removeNode,
        updateNodeData,
      },
    }))
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState(value?.edges || []);

  useEffect(() => {
    if (onChange) onChange({ nodes, edges });
  }, [nodes, edges, onChange]);

  // Add node
  const addNode = () => {
    const id = `node-${Date.now()}`;
    setNodes(nds => [
      ...nds,
      {
        id,
        type: 'approver',
        position: { x: 100 + nds.length * 80, y: 100 + nds.length * 40 },
        data: {
          userId: null,
          name: '',
          designation: '',
          role: 'reviewed',
          notes: '',
          removeNode,
          updateNodeData,
        },
      } as Node<ApproverNodeDataWithFns>,
    ]);
  };

  // Connect nodes
  const onConnect = useCallback((params: Edge | Connection) => setEdges(eds => addEdge({ ...params, markerEnd: { type: MarkerType.ArrowClosed } }, eds)), [setEdges]);

  const nodeTypes = {
    approver: (props: NodeProps<ApproverNodeDataWithFns>) => <ApproverNode {...props} mode={mode} />,
  };

  return (
    <div className="w-full h-[500px] flex flex-col gap-4">
      {mode === 'admin' && (
        <div className="flex gap-2 items-end mb-2">
          <Button onClick={addNode} variant="default"><Plus className="h-4 w-4 mr-1" />Add Node</Button>
        </div>
      )}
      <div className="flex-1 w-full h-full rounded">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
        >
          <MiniMap />
          <Controls />
          <Background gap={16} />
        </ReactFlow>
      </div>
    </div>
  );
} 