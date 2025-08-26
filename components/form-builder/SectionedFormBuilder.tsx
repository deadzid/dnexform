import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { GripVertical, Edit2, Trash2, Plus, Layers } from "lucide-react";

export interface FieldType {
  id: string;
  label: string;
  name: string;
  type: string;
  placeholder: string;
  required: boolean;
  default: string;
  helpText: string;
  validation: any;
  options: string[];
  order: number;
  colSpan?: number;
}

export interface SectionType {
  id: string;
  title: string;
  description: string;
  order: number;
  fields: FieldType[];
}

interface SectionedFormBuilderProps {
  value?: { sections: SectionType[] } | null;
  onChange?: (schema: { sections: SectionType[] }) => void;
  autoSaveKey?: string;
  title?: string;
  description?: string;
  readOnly?: boolean;
  mode?: 'edit' | 'preview';
}

const fieldTypes = [
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'number', label: 'Number' },
  { value: 'textarea', label: 'Textarea' },
  { value: 'select', label: 'Select' },
  { value: 'radio', label: 'Radio' },
  { value: 'date', label: 'Date' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'instruction', label: 'Instruction/Statement' },
];

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

// Utility to parse options string supporting quoted options with commas, returns array of {label, value}
function parseOptions(input: string): { label: string; value: string }[] {
  const regex = /"([^"]*)"|([^,]+)/g;
  const result: { label: string; value: string }[] = [];
  let match;
  while ((match = regex.exec(input)) !== null) {
    const val = match[1] !== undefined ? match[1] : match[2];
    if (val !== undefined) {
      const trimmed = val.trim();
      if (trimmed) result.push({ label: trimmed, value: trimmed });
    }
  }
  return result;
}

const SectionedFormBuilder: React.FC<SectionedFormBuilderProps> = ({ value, onChange, autoSaveKey, title, description, readOnly, mode = 'edit' }) => {
  const [sections, setSections] = useState<SectionType[]>(value?.sections || []);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [currentSectionId, setCurrentSectionId] = useState<string | null>(sections[0]?.id || null);
  const [editingField, setEditingField] = useState<{ sectionId: string, fieldId: string } | null>(null);
  const dragSectionIndex = useRef<number | null>(null);
  const didInit = useRef(false);
  const [optionsInput, setOptionsInput] = useState<{ [fieldId: string]: string }>({});

  // Load from localStorage if autoSaveKey is provided
  useEffect(() => {
    if (didInit.current) return;
    let loadedSections: SectionType[] | undefined;
    if (autoSaveKey && typeof window !== 'undefined') {
      const draft = window.localStorage.getItem(autoSaveKey);
      if (draft) {
        try {
          const parsed = JSON.parse(draft);
          if (Array.isArray(parsed)) {
            loadedSections = parsed;
          }
        } catch {}
      }
    }
    if (!loadedSections && value?.sections) {
      loadedSections = value.sections;
    }
    if (loadedSections) {
      setSections(loadedSections);
      setCurrentSectionId(loadedSections[0]?.id || null);
    }
    didInit.current = true;
    // eslint-disable-next-line
  }, [autoSaveKey, value]);

  // Save to localStorage and call onChange on every change
  useEffect(() => {
    if (autoSaveKey && typeof window !== 'undefined') {
      window.localStorage.setItem(autoSaveKey, JSON.stringify(sections));
    }
    if (onChange) {
      onChange({ sections });
    }
  }, [sections, autoSaveKey, onChange]);

  // When editingField changes, initialize optionsInput for that field
  useEffect(() => {
    if (editingField) {
      const { sectionId, fieldId } = editingField;
      const section = sections.find(s => s.id === sectionId);
      const field = section?.fields.find(f => f.id === fieldId);
      if (field && (field.type === 'select' || field.type === 'radio')) {
        setOptionsInput(prev => ({ ...prev, [fieldId]: (field.options || []).join(', ') }));
      }
    }
  }, [editingField, sections]);

  // Section management
  const addSection = () => {
    const newSection: SectionType = {
      id: generateId(),
      title: `Section ${sections.length + 1}`,
      description: '',
      order: sections.length + 1,
      fields: []
    };
    setSections([...sections, newSection]);
    setCurrentSectionId(newSection.id);
  };
  const updateSection = (id: string, updates: Partial<SectionType>) => {
    setSections(prevSections => prevSections.map(section => section.id === id ? { ...section, ...updates } : section));
  };
  const removeSection = (id: string) => {
    setSections(prevSections => {
      const filtered = prevSections.filter(section => section.id !== id).map((section, idx) => ({ ...section, order: idx + 1 }));
      if (currentSectionId === id) {
        setCurrentSectionId(filtered[0]?.id || null);
      }
      if (editingField && editingField.sectionId === id) {
        setEditingField(null);
      }
      return filtered;
    });
  };
  const handleSectionDragStart = (idx: number) => { dragSectionIndex.current = idx; };
  const handleSectionDragOver = (idx: number, e: React.DragEvent) => { e.preventDefault(); };
  const handleSectionDrop = (idx: number) => {
    if (dragSectionIndex.current === null || dragSectionIndex.current === idx) return;
    const updated = [...sections];
    const [removed] = updated.splice(dragSectionIndex.current, 1);
    updated.splice(idx, 0, removed);
    setSections(updated.map((s, i) => ({ ...s, order: i + 1 })));
    dragSectionIndex.current = null;
  };

  // Field management
  const addFieldToSection = () => {
    if (!currentSectionId) return;
    const currentSection = sections.find(s => s.id === currentSectionId);
    if (!currentSection) return;
    const newField: FieldType = {
      id: generateId(),
      label: '',
      name: '',
      type: 'text',
      placeholder: '',
      required: false,
      default: '',
      helpText: '',
      validation: {},
      options: [],
      order: currentSection.fields.length + 1,
      colSpan: 4,
    };
    updateSection(currentSectionId, {
      fields: [...currentSection.fields, newField]
    });
    setEditingField({ sectionId: currentSectionId, fieldId: newField.id });
  };
  const updateFieldInSection = (fieldId: string, updates: any) => {
    if (!currentSectionId) return;
    const currentSection = sections.find(s => s.id === currentSectionId);
    if (!currentSection) return;
    const updatedFields = currentSection.fields.map(field =>
      field.id === fieldId ? { ...field, ...updates } : field
    );
    updateSection(currentSectionId, { fields: updatedFields });
    setCurrentSectionId(currentSectionId);
    if (editingField && editingField.sectionId === currentSectionId && editingField.fieldId === fieldId) {
      setEditingField({ sectionId: currentSectionId, fieldId });
    }
  };
  const removeFieldFromSection = (fieldId: string) => {
    if (!currentSectionId) return;
    const currentSection = sections.find(s => s.id === currentSectionId);
    if (!currentSection) return;
    const updatedFields = currentSection.fields
      .filter(field => field.id !== fieldId)
      .map((field, idx) => ({ ...field, order: idx + 1 }));
    updateSection(currentSectionId, { fields: updatedFields });
    if (editingField && editingField.sectionId === currentSectionId && editingField.fieldId === fieldId) {
      setEditingField(null);
    }
  };

  if (mode === 'preview' || readOnly) {
    // Render as user-facing form, not admin builder
    return (
      <div className="space-y-8">
        {title && <h3 className="text-lg font-semibold mb-2">{title}</h3>}
        {description && <p className="text-muted-foreground mb-4">{description}</p>}
        {sections.map((section, idx) => (
          <div
            key={section.id}
            className="rounded-xl border bg-muted shadow-sm p-6 mb-8 border"
          >
            <div className="flex items-center mb-4">
              <div className="w-1.5 h-6 bg-primary rounded-r mr-3" />
              <h4 className="text-lg font-bold text-primary">{section.title}</h4>
            </div>
            {section.description && (
              <p className="text-sm text-muted-foreground mb-4">{section.description}</p>
            )}
            <div className="grid grid-cols-4 gap-4">
              {section.fields.map(field => (
                <div
                  key={field.id}
                  className={`col-span-${field.colSpan || 4} w-full`}
                  style={{ gridColumn: `span ${field.colSpan || 4} / span ${field.colSpan || 4}` }}
                >
                  {/* Only show label above for non-checkbox fields */}
                  {field.type !== 'checkbox' && (
                    <label className="block font-medium mb-1">{field.label}{field.required && <span className="text-red-500 ml-1">*</span>}</label>
                  )}
                  {/* Render input based on field type */}
                  {field.type === 'textarea' ? (
                    <textarea className="w-full border rounded p-2" placeholder={field.placeholder} />
                  ) : field.type === 'select' ? (
                    <select className="w-full border rounded p-2">
                      <option value="">{field.placeholder || 'Select...'}</option>
                      {field.options?.map((opt, i) => (
                        <option key={i} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : field.type === 'radio' ? (
                    <div className="flex gap-4">
                      {field.options?.map((opt, i) => (
                        <label key={i} className="flex items-center gap-1">
                          <input type="radio" name={field.name} /> {opt}
                        </label>
                      ))}
                    </div>
                  ) : field.type === 'checkbox' ? (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" /> {field.placeholder || field.label}
                    </label>
                  ) : field.type === 'date' ? (
                    <input type="date" className="w-full border rounded p-2" placeholder={field.placeholder} />
                  ) : field.type === 'instruction' ? (
                    <div className="w-full col-span-full p-3 bg-muted rounded text-sm text-muted-foreground border border-dashed border-primary/30 mb-2">
                      {field.helpText}
                    </div>
                  ) : (
                    <input className="w-full border rounded p-2" placeholder={field.placeholder} />
                  )}
                  {field.helpText && <div className="text-xs text-muted-foreground mt-1">{field.helpText}</div>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {title && <h3 className="text-lg font-semibold">{title}</h3>}
      {description && <p className="text-muted-foreground mb-2">{description}</p>}
      {!readOnly && (
        <div className="flex justify-between items-center mb-4">
          <span className="font-medium">Sections</span>
          <Button type="button" onClick={addSection} size="sm" variant="outline">
            <Layers className="h-4 w-4 mr-1" />Add Section
          </Button>
        </div>
      )}
      <div className="space-y-4">
        {sections.length === 0 && (
          <div className="text-center text-muted-foreground py-8">
            No sections yet. {readOnly ? null : 'Click "Add Section" to start building your form.'}
          </div>
        )}
        {sections.map((section, idx) => (
          <div
            key={section.id}
            draggable={!readOnly}
            onDragStart={!readOnly ? () => handleSectionDragStart(idx) : undefined}
            onDragOver={!readOnly ? e => handleSectionDragOver(idx, e) : undefined}
            onDrop={!readOnly ? () => handleSectionDrop(idx) : undefined}
            className={`border rounded-lg p-4 ${currentSectionId === section.id ? 'border-primary' : 'border'} bg-muted`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                {!readOnly && <GripVertical className="h-5 w-5 text-gray-400 cursor-move" />}
                {editingSectionId === section.id && !readOnly ? (
                  <div className="flex gap-2">
                    <Input
                      value={section.title}
                      onChange={e => updateSection(section.id, { title: e.target.value })}
                      className="w-48"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingSectionId(null)}
                    >
                      Done
                    </Button>
                  </div>
                ) : (
                  <h4 className="font-medium">{section.title}</h4>
                )}
              </div>
              {!readOnly && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingSectionId(section.id)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setCurrentSectionId(section.id)}
                  >
                    {currentSectionId === section.id ? 'Editing' : 'Edit Fields'}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => removeSection(section.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
            {currentSectionId === section.id && (
              <div className="mt-4 space-y-4">
                <div className="flex justify-between items-center">
                  <h5 className="text-sm font-medium">Fields</h5>
                  {!readOnly && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={addFieldToSection}
                    >
                      <Plus className="h-4 w-4 mr-1" />Add Field
                    </Button>
                  )}
                </div>
                {section.fields.length === 0 ? (
                  <div className="text-center text-muted-foreground py-4">
                    No fields in this section. {readOnly ? null : 'Click "Add Field" to create one.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {section.fields.map((field) => (
                      <div key={field.id} className="border rounded p-2">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 border rounded shadow-sm bg-background">
                          {!readOnly && (
                            <div className="flex items-center gap-2 cursor-move text-gray-400">
                              <GripVertical className="h-5 w-5" />
                            </div>
                          )}
                          <div className="flex-1 w-full">
                            {editingField && editingField.sectionId === section.id && editingField.fieldId === field.id && !readOnly ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full mb-2">
                                <div>
                                  <Label>Label</Label>
                                  <Input 
                                    value={field.label} 
                                    onChange={e => updateFieldInSection(field.id, { label: e.target.value })} 
                                    className="w-full" 
                                  />
                                </div>
                                <div>
                                  <Label>Name/Key</Label>
                                  <Input 
                                    value={field.name} 
                                    onChange={e => updateFieldInSection(field.id, { name: e.target.value })} 
                                    className="w-full" 
                                  />
                                </div>
                                <div>
                                  <Label>Type</Label>
                                  <select 
                                    value={field.type} 
                                    onChange={e => updateFieldInSection(field.id, { type: e.target.value })} 
                                    className="w-full border rounded p-2"
                                  >
                                    {fieldTypes.map(ft => (
                                      <option key={ft.value} value={ft.value}>{ft.label}</option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <Label>Placeholder</Label>
                                  <Input 
                                    value={field.placeholder} 
                                    onChange={e => updateFieldInSection(field.id, { placeholder: e.target.value })} 
                                    className="w-full" 
                                  />
                                </div>
                                <div>
                                  <Label>Default Value</Label>
                                  <Input 
                                    value={field.default} 
                                    onChange={e => updateFieldInSection(field.id, { default: e.target.value })} 
                                    className="w-full" 
                                  />
                                </div>
                                <div>
                                  <Label>Help Text</Label>
                                  <Input 
                                    value={field.helpText} 
                                    onChange={e => updateFieldInSection(field.id, { helpText: e.target.value })} 
                                    className="w-full" 
                                  />
                                </div>
                                <div>
                                  <Label>Required</Label>
                                  <input 
                                    type="checkbox" 
                                    checked={field.required} 
                                    onChange={e => updateFieldInSection(field.id, { required: e.target.checked })} 
                                    className="ml-2" 
                                  />
                                </div>
                                <div>
                                  <Label>Validation</Label>
                                  <div className="flex gap-2">
                                    <Input 
                                      placeholder="Min" 
                                      type="number" 
                                      value={field.validation?.min || ''} 
                                      onChange={e => updateFieldInSection(field.id, { 
                                        validation: { 
                                          ...field.validation, 
                                          min: e.target.value ? Number(e.target.value) : undefined 
                                        } 
                                      })} 
                                      className="w-16" 
                                    />
                                    <Input 
                                      placeholder="Max" 
                                      type="number" 
                                      value={field.validation?.max || ''} 
                                      onChange={e => updateFieldInSection(field.id, { 
                                        validation: { 
                                          ...field.validation, 
                                          max: e.target.value ? Number(e.target.value) : undefined 
                                        } 
                                      })} 
                                      className="w-16" 
                                    />
                                    <Input 
                                      placeholder="Regex" 
                                      value={field.validation?.regex || ''} 
                                      onChange={e => updateFieldInSection(field.id, { 
                                        validation: { 
                                          ...field.validation, 
                                          regex: e.target.value 
                                        } 
                                      })} 
                                      className="w-24" 
                                    />
                                  </div>
                                </div>
                                {(field.type === 'select' || field.type === 'radio') && (
                                  <div className="col-span-2">
                                    <Label>Options (comma separated)</Label>
                                    <Input
                                      value={optionsInput[field.id] ?? (Array.isArray(field.options) ? field.options.map((opt: any) => (typeof opt === 'string' ? opt : (typeof opt === 'object' && 'label' in opt ? opt.label : '') )).join(', ') : '')}
                                      onChange={e => setOptionsInput(prev => ({ ...prev, [field.id]: e.target.value }))}
                                      onBlur={e => {
                                        updateFieldInSection(field.id, { options: parseOptions(e.target.value) });
                                      }}
                                      onKeyDown={e => {
                                        if (e.key === 'Enter') {
                                          updateFieldInSection(field.id, { options: parseOptions(optionsInput[field.id] ?? '') });
                                        }
                                      }}
                                      className="w-full"
                                    />
                                  </div>
                                )}
                                {field.type === 'instruction' ? (
                                  <div className="col-span-2">
                                    <Label>Instruction/Statement</Label>
                                    <Textarea
                                      value={field.helpText}
                                      onChange={e => updateFieldInSection(field.id, { helpText: e.target.value })}
                                      className="w-full"
                                      placeholder="Enter instruction or statement text here..."
                                    />
                                  </div>
                                ) : null}
                                <div>
                                  <Label>Column Span</Label>
                                  <select
                                    value={field.colSpan || 4}
                                    onChange={e => updateFieldInSection(field.id, { colSpan: Number(e.target.value) })}
                                    className="w-full border rounded p-2"
                                  >
                                    {[1, 2, 3, 4].map(n => (
                                      <option key={n} value={n}>{n} {n === 1 ? 'column' : 'columns'}</option>
                                    ))}
                                  </select>
                                </div>
                                <div className="col-span-2 flex gap-2 mt-2">
                                  <Button 
                                    type="button" 
                                    size="sm" 
                                    variant="secondary" 
                                    onClick={() => setEditingField(null)}
                                  >
                                    Done
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col gap-2 w-full mb-2">
                                <Label className="font-semibold mb-1">{field.label || 'Field Label'}</Label>
                                {/* Field preview based on type */}
                                {field.type === 'textarea' ? (
                                  <Textarea className="w-full" placeholder={field.placeholder} disabled />
                                ) : field.type === 'select' ? (
                                  <select className="w-full border rounded p-2" disabled>
                                    <option value="">{field.placeholder || 'Select...'}</option>
                                    {field.options?.map((opt: string, i: number) => (
                                      <option key={i} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                ) : field.type === 'radio' ? (
                                  <div className="flex gap-4">
                                    {field.options?.map((opt: string, i: number) => (
                                      <label key={i} className="flex items-center gap-1">
                                        <input type="radio" disabled /> {opt}
                                      </label>
                                    ))}
                                  </div>
                                ) : field.type === 'checkbox' ? (
                                  <label className="flex items-center gap-2">
                                    <input type="checkbox" disabled /> {field.placeholder || field.label}
                                  </label>
                                ) : field.type === 'date' ? (
                                  <Input type="date" className="w-full" placeholder={field.placeholder} disabled />
                                ) : field.type === 'instruction' ? (
                                  <div className="w-full col-span-full p-3 bg-muted rounded text-sm text-muted-foreground border border-dashed border-primary/30 mb-2">
                                    {field.helpText}
                                  </div>
                                ) : (
                                  <Input className="w-full" placeholder={field.placeholder} disabled />
                                )}
                                {field.helpText && (
                                  <div className="text-xs text-muted-foreground mt-1">{field.helpText}</div>
                                )}
                                {field.required && (
                                  <div className="text-xs text-red-500">* Required</div>
                                )}
                              </div>
                            )}
                          </div>
                          {!readOnly && (
                            <div className="flex flex-col gap-2 items-end">
                              <Button 
                                type="button" 
                                variant="outline" 
                                size="icon" 
                                onClick={() => setEditingField({ sectionId: section.id, fieldId: field.id })} 
                                title="Edit field"
                              >
                                <Edit2 className="h-4 w-4" />
                              </Button>
                              <Button 
                                type="button" 
                                variant="destructive" 
                                size="icon" 
                                onClick={() => removeFieldFromSection(field.id)} 
                                title="Remove field"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default SectionedFormBuilder; 