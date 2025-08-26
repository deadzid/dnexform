import React from 'react';

interface Approver {
  userId: string;
  role: string;
  notes: string;
}

interface ApprovalStep {
  step: number;
  concurrentWith: number | null;
  approvers: Approver[];
}

interface ApprovalStepsVisualizerProps {
  steps: ApprovalStep[];
  users?: { id: string; name: string; designation: string }[];
}

const CARD_WIDTH = 180;
const CARD_HEIGHT = 80;
const CARD_GAP_Y = 40;
const CARD_GAP_X = 40;

function getStepPositions(steps: ApprovalStep[]) {
  // Returns { [step]: { x, y } }
  // Sequential steps are stacked vertically; concurrent steps are side by side at the same y
  const positions: Record<number, { x: number; y: number }> = {};
  let y = 0;
  let x = 0;
  let lastStep = 0;
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (
      typeof step.concurrentWith === 'number' &&
      positions[step.concurrentWith]
    ) {
      // Place concurrent step at same y, next x
      const concurrentPos = positions[step.concurrentWith];
      x = Object.values(positions).filter(pos => pos.y === concurrentPos.y).length * (CARD_WIDTH + CARD_GAP_X);
      positions[step.step] = { x, y: concurrentPos.y };
    } else {
      // New row
      x = 0;
      y = (Object.values(positions).length === 0 ? 0 : Math.max(...Object.values(positions).map(pos => pos.y)) + CARD_HEIGHT + CARD_GAP_Y);
      positions[step.step] = { x, y };
    }
    lastStep = step.step;
  }
  return positions;
}

export default function ApprovalStepsVisualizer({ steps, users = [] }: ApprovalStepsVisualizerProps) {
  if (!steps || steps.length === 0) return null;
  const positions = getStepPositions(steps);
  const width = Math.max(...Object.values(positions).map(pos => pos.x)) + CARD_WIDTH + 40;
  const height = Math.max(...Object.values(positions).map(pos => pos.y)) + CARD_HEIGHT + 40;

  // Helper to get user name
  const getUser = (id: string) => users.find(u => u.id === id)?.name || id;

  return (
    <div className="w-full overflow-x-auto">
      <svg width={width} height={height} style={{ minWidth: 400, minHeight: 200 }}>
        {/* Draw arrows */}
        {steps.map((step, idx) => {
          if (Number.isFinite(step.concurrentWith) && positions[Number(step.concurrentWith)]) {
            // Arrow from concurrentWith to this step
            const from = positions[Number(step.concurrentWith)];
            const to = positions[step.step];
            if (from && to) {
              return (
                <Arrow key={`arrow-concurrent-${step.step}`} from={from} to={to} color="#aaa" />
              );
            }
          } else if (idx > 0) {
            // Arrow from previous step (if not concurrent)
            const prevStep = steps[idx - 1];
            if (step.concurrentWith === null) {
              const from = positions[prevStep.step];
              const to = positions[step.step];
              if (from && to) {
                return (
                  <Arrow key={`arrow-seq-${step.step}`} from={from} to={to} color="#e11d48" />
                );
              }
            }
          }
          return null;
        })}
        {/* Draw cards */}
        {steps.map((step, idx) => {
          const pos = positions[step.step];
          return (
            <g key={step.step}>
              <rect
                x={pos.x}
                y={pos.y}
                width={CARD_WIDTH}
                height={CARD_HEIGHT}
                rx={12}
                fill="#fff"
                stroke="#e11d48"
                strokeWidth={2}
                filter="url(#shadow)"
              />
              <text x={pos.x + 16} y={pos.y + 28} fontSize={16} fontWeight="bold" fill="#e11d48">Step {step.step}</text>
              {step.approvers.map((a, i) => (
                <text
                  key={i}
                  x={pos.x + 16}
                  y={pos.y + 48 + i * 16}
                  fontSize={12}
                  fill="#333"
                >
                  {getUser(a.userId)} ({a.role.replace(/by$/, '').trim()})
                </text>
              ))}
            </g>
          );
        })}
        {/* SVG filter for shadow */}
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#e11d48" floodOpacity="0.08" />
          </filter>
        </defs>
      </svg>
    </div>
  );
}

function Arrow({ from, to, color = '#aaa' }: { from: { x: number; y: number }; to: { x: number; y: number }; color?: string }) {
  // Draw a simple cubic bezier arrow from bottom of from to top of to
  const startX = from.x + CARD_WIDTH / 2;
  const startY = from.y + CARD_HEIGHT;
  const endX = to.x + CARD_WIDTH / 2;
  const endY = to.y;
  const midY = (startY + endY) / 2;
  return (
    <g>
      <path
        d={`M${startX},${startY} C${startX},${midY} ${endX},${midY} ${endX},${endY}`}
        stroke={color}
        strokeWidth={2}
        fill="none"
        markerEnd="url(#arrowhead)"
      />
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 L2,4 Z" fill={color} />
        </marker>
      </defs>
    </g>
  );
} 