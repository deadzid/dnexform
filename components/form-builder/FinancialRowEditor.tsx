import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Operator, TableRow } from './FinancialTableBuilder';

interface FinancialRowEditorProps {
  row: TableRow;
  rowIndex: number;
  onRowChange?: (updates: Partial<TableRow>) => void;
  onRemoveRow?: () => void;
  dragHandleProps?: any;
  readOnly?: boolean;
}

export const FinancialRowEditor: React.FC<FinancialRowEditorProps> = ({
  row,
  rowIndex,
  onRowChange,
  onRemoveRow,
  dragHandleProps,
  readOnly
}) => {
  return (
    <tr>
      <td className="p-2 text-center text-gray-900 dark:text-card-foreground">
        {!readOnly && <span {...dragHandleProps} className="cursor-move text-gray-400">⋮⋮</span>}
        {rowIndex + 1}
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        <Input
          value={row.item}
          onChange={onRowChange ? e => onRowChange({ item: e.target.value }) : undefined}
          className="w-32"
          disabled={readOnly}
        />
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        <Input
          value={row.description}
          onChange={onRowChange ? e => onRowChange({ description: e.target.value }) : undefined}
          className="w-40"
          disabled={readOnly}
        />
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        <Input
          value={row.uom}
          onChange={onRowChange ? e => onRowChange({ uom: e.target.value }) : undefined}
          className="w-20"
          disabled={readOnly}
        />
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        {readOnly ? (
          <span>{Number(row.costPerUnit).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        ) : (
          <Input
            type="number"
            value={row.costPerUnit}
            onChange={onRowChange ? e => onRowChange({ costPerUnit: Number(e.target.value) }) : undefined}
            className="w-20"
            disabled={readOnly}
          />
        )}
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        <Input
          type="number"
          value={row.quantity}
          onChange={onRowChange ? e => onRowChange({ quantity: Number(e.target.value) }) : undefined}
          className="w-16"
          disabled={readOnly}
        />
      </td>
      <td className="p-2 text-gray-900 dark:text-card-foreground">
        <select
          value={row.operator}
          onChange={onRowChange ? e => onRowChange({ operator: e.target.value as Operator }) : undefined}
          className="border rounded px-2 py-1"
          disabled={readOnly}
        >
          <option value="add">+</option>
          <option value="subtract">-</option>
          <option value="multiply">×</option>
          <option value="divide">÷</option>
        </select>
      </td>
      <td className="p-2 flex gap-1 text-gray-900 dark:text-card-foreground">
        {!readOnly && <Button size="sm" variant="destructive" onClick={onRemoveRow}>Remove</Button>}
      </td>
    </tr>
  );
}; 