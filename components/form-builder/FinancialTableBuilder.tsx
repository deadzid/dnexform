import React, { useState, useEffect } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { v4 as uuidv4 } from 'uuid';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FinancialSectionTable } from './FinancialSectionTable';
import { FinancialRowEditor } from './FinancialRowEditor';

// Types
export type Operator = 'add' | 'subtract' | 'multiply' | 'divide';

export interface TableRow {
  id: string;
  item: string;
  description: string;
  uom: string;
  costPerUnit: number;
  quantity: number;
  operator: Operator;
}

export interface TableSection {
  id: string;
  label: string;
  rows: TableRow[];
  operator: Operator;
}

export interface TableState {
  sections: TableSection[];
  taxPercent: number;
}

// Helper functions
const calculateRowTotal = (row: TableRow) => {
  switch (row.operator) {
    case 'add':
    default:
      return row.costPerUnit * row.quantity;
    case 'subtract':
      return -(row.costPerUnit * row.quantity);
    case 'multiply':
      return row.costPerUnit * row.quantity; // For now, treat as add
    case 'divide':
      return row.quantity !== 0 ? row.costPerUnit / row.quantity : 0;
  }
};

const calculateSectionSubtotal = (section: TableSection) => {
  let subtotal = 0;
  for (const row of section.rows) {
    subtotal += calculateRowTotal(row);
  }
  switch (section.operator) {
    case 'add':
    default:
      return subtotal;
    case 'subtract':
      return -subtotal;
    case 'multiply':
      return subtotal; // For now, treat as add
    case 'divide':
      return subtotal; // For now, treat as add
  }
};

const calculateGrandTotal = (sections: TableSection[]) => {
  let total = 0;
  for (const section of sections) {
    total += calculateSectionSubtotal(section);
  }
  return total;
};

// Main Component
const defaultSection = (label: string): TableSection => ({
  id: uuidv4(),
  label,
  rows: [],
  operator: 'add',
});

const defaultRow = (): TableRow => ({
  id: uuidv4(),
  item: '',
  description: '',
  uom: '',
  costPerUnit: 0,
  quantity: 1,
  operator: 'add',
});

const operatorOptions: { value: Operator; label: string }[] = [
  { value: 'add', label: '+' },
  { value: 'subtract', label: '-' },
  { value: 'multiply', label: '×' },
  { value: 'divide', label: '÷' },
];

interface FinancialTableBuilderProps {
  value?: TableState;
  onChange?: (state: TableState) => void;
  readOnly?: boolean;
  schema?: any; // Accepts a schema prop for dynamic rendering
}

export default function FinancialTableBuilder({ value, onChange, readOnly, schema }: FinancialTableBuilderProps) {
  // If schema is provided and value is empty, initialize from schema
  const initialSections = React.useMemo(() => {
    if (schema && schema.sections) {
      return schema.sections.map((section: any) => ({
        id: section.id || uuidv4(),
        label: section.label || '',
        operator: section.operator || 'add',
        rows: (section.rows || []).map((row: any) => ({
          id: row.id || uuidv4(),
          item: row.item || '',
          description: row.description || '',
          uom: row.uom || '',
          costPerUnit: row.costPerUnit || 0,
          quantity: row.quantity || 1,
          operator: row.operator || 'add',
        })),
      }));
    }
    return value?.sections || [defaultSection('Revenue/Income'), defaultSection('Cost/Expenses')];
  }, [schema, value?.sections]);

  const initialTaxPercent = React.useMemo(() => {
    if (schema && typeof schema.taxPercent === 'number') return schema.taxPercent;
    if (value && typeof value.taxPercent === 'number') return value.taxPercent;
    return 8;
  }, [schema, value]);

  const [sections, setSections] = useState<TableSection[]>(initialSections);
  const [taxPercent, setTaxPercent] = useState<number>(initialTaxPercent);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // Section DnD
  const handleSectionDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oldIndex = sections.findIndex(s => s.id === active.id);
      const newIndex = sections.findIndex(s => s.id === over?.id);
      setSections(arrayMove(sections, oldIndex, newIndex));
    }
  };

  // Row DnD
  const handleRowDragEnd = (sectionId: string, event: any) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      setSections(sections => sections.map(section => {
        if (section.id !== sectionId) return section;
        const oldIndex = section.rows.findIndex(r => r.id === active.id);
        const newIndex = section.rows.findIndex(r => r.id === over?.id);
        return {
          ...section,
          rows: arrayMove(section.rows, oldIndex, newIndex)
        };
      }));
    }
  };

  // Section actions
  const addSection = () => {
    const updated = [...sections, defaultSection('New Section')];
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };
  const removeSection = (sectionId: string) => {
    const updated = sections.filter(s => s.id !== sectionId);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };
  const setSectionOperator = (sectionId: string, operator: Operator) => {
    const updated = sections.map(s => s.id === sectionId ? { ...s, operator } : s);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };
  const setSectionLabel = (sectionId: string, label: string) => {
    const updated = sections.map(s => s.id === sectionId ? { ...s, label } : s);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };

  // Row actions
  const addRow = (sectionId: string) => {
    const updated = sections.map(s => s.id === sectionId ? { ...s, rows: [...s.rows, defaultRow()] } : s);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };
  const removeRow = (sectionId: string, rowId: string) => {
    const updated = sections.map(s => s.id === sectionId ? { ...s, rows: s.rows.filter(r => r.id !== rowId) } : s);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };
  const setRow = (sectionId: string, rowId: string, newRow: Partial<TableRow>) => {
    const updated = sections.map(s => s.id === sectionId ? { ...s, rows: s.rows.map(r => r.id === rowId ? { ...r, ...newRow } : r) } : s);
    setSections(updated);
    if (onChange) onChange({ sections: updated, taxPercent });
  };

  // Tax percent change
  const handleTaxPercentChange = (newTax: number) => {
    setTaxPercent(newTax);
    if (onChange) onChange({ sections, taxPercent: newTax });
  };

  // Calculation
  const grandTotal = calculateGrandTotal(sections);
  const taxAmount = (grandTotal * taxPercent) / 100;
  const finalTotal = grandTotal + taxAmount;

  // Sync state with value prop when it changes (rehydrate from saved data)
  useEffect(() => {
    if (value && Array.isArray(value.sections)) {
      setSections(value.sections);
    }
    if (value && typeof value.taxPercent === 'number') {
      setTaxPercent(value.taxPercent);
    }
    // Add more fields here if TableState expands in the future
  }, [value]);

  return (
    <div className="space-y-8 w-full bg-white dark:bg-card text-gray-900 dark:text-card-foreground">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={readOnly ? undefined : handleSectionDragEnd}>
        <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
          {sections.map((section, sIdx) => (
            <FinancialSectionTable
              key={section.id}
              section={section}
              sectionIndex={sIdx}
              onSectionLabelChange={readOnly ? undefined : label => setSectionLabel(section.id, label)}
              onSectionOperatorChange={readOnly ? undefined : op => setSectionOperator(section.id, op)}
              onAddRow={readOnly ? undefined : () => addRow(section.id)}
              onRemoveSection={readOnly ? undefined : () => removeSection(section.id)}
              dragHandleProps={readOnly ? {} : {
                id: section.id,
                tabIndex: 0,
                role: 'button',
                'aria-label': 'Drag section',
              }}
              readOnly={readOnly}
            >
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={readOnly ? undefined : e => handleRowDragEnd(section.id, e)}>
                <SortableContext items={section.rows.map(r => r.id)} strategy={verticalListSortingStrategy}>
                  <table className="w-full border mb-2">
                    <thead className="bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground">
                      <tr>
                        <th className="p-2 font-semibold">Bil</th>
                        <th className="p-2 font-semibold">Item</th>
                        <th className="p-2 font-semibold">Description</th>
                        <th className="p-2 font-semibold">UOM</th>
                        <th className="p-2 font-semibold">Cost per unit</th>
                        <th className="p-2 font-semibold">Qty</th>
                        <th className="p-2 font-semibold">Operator</th>
                        <th className="p-2 font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {section.rows.map((row, rIdx) => (
                        <FinancialRowEditor
                          key={row.id}
                          row={row}
                          rowIndex={rIdx}
                          onRowChange={readOnly ? undefined : updates => setRow(section.id, row.id, updates)}
                          onRemoveRow={readOnly ? undefined : () => removeRow(section.id, row.id)}
                          dragHandleProps={readOnly ? {} : {
                            id: row.id,
                            tabIndex: 0,
                            role: 'button',
                            'aria-label': 'Drag row',
                          }}
                          readOnly={readOnly}
                        />
                      ))}
                    </tbody>
                  </table>
                </SortableContext>
              </DndContext>
              <div className="flex justify-end font-bold">
                Subtotal: {calculateSectionSubtotal(section).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </FinancialSectionTable>
          ))}
        </SortableContext>
      </DndContext>
      {!readOnly && (
        <div className="flex items-center gap-2 mb-2">
          <Button onClick={addSection}>+ Add Section</Button>
        </div>
      )}
      <div className="flex items-center gap-2 mb-2">
        <span>Tax/SST (%)</span>
        <Input
          type="number"
          value={taxPercent}
          onChange={readOnly ? undefined : e => handleTaxPercentChange(Number(e.target.value))}
          className="w-20"
          disabled={readOnly}
        />
      </div>
      <div className="w-full max-w-2xl ml-auto">
        <div className="flex justify-between font-semibold">
          <span>Total</span>
          <span>{grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className="flex justify-between">
          <span>SST ({taxPercent}%)</span>
          <span>{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div className="flex justify-between bg-red-700 text-white dark:bg-red-800 dark:text-white font-bold text-lg p-2 mt-2 rounded">
          <span>Grand Total</span>
          <span>{finalTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>
    </div>
  );
} 