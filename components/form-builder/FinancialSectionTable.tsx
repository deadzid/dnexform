import React from 'react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Operator, TableSection, TableRow } from './FinancialTableBuilder';

interface FinancialSectionTableProps {
  section: TableSection;
  sectionIndex: number;
  onSectionLabelChange?: (label: string) => void;
  onSectionOperatorChange?: (operator: Operator) => void;
  onAddRow?: () => void;
  onRemoveSection?: () => void;
  children: React.ReactNode;
  dragHandleProps?: any;
  readOnly?: boolean;
}

export const FinancialSectionTable: React.FC<FinancialSectionTableProps> = ({
  section,
  sectionIndex,
  onSectionLabelChange,
  onSectionOperatorChange,
  onAddRow,
  onRemoveSection,
  children,
  dragHandleProps,
  readOnly
}) => {
  return (
    <div className="border rounded-lg p-4 bg-gray-50 dark:bg-card text-gray-900 dark:text-card-foreground mb-4">
      <div className="flex items-center gap-2 mb-2">
        {!readOnly && <span {...dragHandleProps} className="cursor-move text-gray-400">⋮⋮</span>}
        <Input
          value={section.label}
          onChange={onSectionLabelChange ? e => onSectionLabelChange(e.target.value) : undefined}
          className="font-bold w-56"
          disabled={readOnly}
        />
        <select
          value={section.operator}
          onChange={onSectionOperatorChange ? e => onSectionOperatorChange(e.target.value as Operator) : undefined}
          className="border rounded px-2 py-1"
          disabled={readOnly}
        >
          <option value="add">+</option>
          <option value="subtract">-</option>
          <option value="multiply">×</option>
          <option value="divide">÷</option>
        </select>
        {!readOnly && <Button size="sm" variant="destructive" onClick={onRemoveSection}>Remove Section</Button>}
      </div>
      {children}
      {!readOnly && (
        <div className="mt-2">
          <Button size="sm" onClick={onAddRow}>+ Add Row</Button>
        </div>
      )}
    </div>
  );
}; 