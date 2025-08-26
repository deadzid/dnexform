import React, { useState, useEffect, useImperativeHandle, forwardRef } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import DocumentRequirementsBuilder, { DocumentRequirement } from './DocumentRequirementsBuilder';

interface SectionedFormRendererProps {
  schemaNonFinancial?: any;
  schemaFinancial?: any;
  schemaDocument?: DocumentRequirement[];
  initialValue?: any; // Only for initial value
  onSubmit?: (schema: any) => void;
  readOnly?: boolean;
}

// Helper: Deep clone and inject values into schema fields
function injectValuesIntoSchema(schema: any, values: Record<string, any>) {
  if (!schema?.sections) return schema;
  const newSchema = JSON.parse(JSON.stringify(schema));
  newSchema.sections.forEach((section: any) => {
    section.fields.forEach((field: any) => {
      if (field.id && values.hasOwnProperty(field.id)) {
        field.value = values[field.id];
      } else {
        delete field.value;
      }
    });
  });
  return newSchema;
}

// Helper: Extract values from schema fields
function extractValuesFromSchema(schema: any) {
  const values: Record<string, any> = {};
  if (!schema?.sections) return values;
  schema.sections.forEach((section: any) => {
    section.fields.forEach((field: any) => {
      if (field.id && field.hasOwnProperty('value')) {
        values[field.id] = field.value;
      }
    });
  });
  return values;
}

const SectionedFormRenderer = forwardRef<{ getSchema: () => any }, SectionedFormRendererProps>(({
  schemaNonFinancial,
  schemaFinancial,
  schemaDocument,
  initialValue,
  onSubmit,
  readOnly = false,
}, ref) => {
  // Use the full schema as the only state, initialize from initialValue or schemaNonFinancial
  const [schema, setSchema] = useState<any>(initialValue || schemaNonFinancial);

  // Expose getSchema to parent via ref
  useImperativeHandle(ref, () => ({
    getSchema: () => schema
  }), [schema]);

  // When a field changes, update schema (do not emit to parent)
  const handleFieldChange = (fieldId: string, newValue: any) => {
    setSchema((prev: any) => {
      const updated = JSON.parse(JSON.stringify(prev));
      updated.sections.forEach((section: any) => {
        section.fields.forEach((field: any) => {
          if (field.id === fieldId) field.value = newValue;
        });
      });
      return updated;
    });
  };

  // Render non-financial sections
  const renderNonFinancial = () => {
    if (!schema?.sections) return null;
    return schema.sections.map((section: any, sIdx: number) => (
      <Card key={section.title || sIdx} className="mb-6 border-l-4 border-primary bg-white dark:bg-card">
        <div className="px-4 py-2 border-b bg-muted dark:bg-muted font-semibold text-primary">{section.title}</div>
        <div className="p-4 grid gap-4 grid-cols-4">
          {section.fields.map((field: any, idx: number) => {
            const colSpan = Math.min(Math.max(field.colSpan || 1, 1), 4); // Ensure colSpan is 1-4
            const colSpanClass = {
              1: "col-span-1",
              2: "col-span-2",
              3: "col-span-3",
              4: "col-span-4"
            }[colSpan] || "col-span-1";
            const value = field.value ?? '';
            // Dynamic field rendering
            switch (field.type) {
              case 'checkbox':
                return (
                  <div key={field.id || idx} className={`${colSpanClass} flex items-center`}>
                    <input
                      type="checkbox"
                      checked={!!value}
                      onChange={e => handleFieldChange(field.id, e.target.checked)}
                      disabled={readOnly}
                      className="mr-2"
                    />
                    <label className="text-sm font-medium">{field.label}</label>
                  </div>
                );
              case 'textarea':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <textarea
                      value={value}
                      onChange={e => handleFieldChange(field.id, e.target.value)}
                      disabled={readOnly}
                      className="w-full min-h-[80px] border rounded px-3 py-2 text-sm"
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'date':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="date"
                      value={value}
                      onChange={e => handleFieldChange(field.id, e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'text':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="text"
                      value={value}
                      onChange={e => handleFieldChange(field.id, e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'email':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="email"
                      value={value}
                      onChange={e => handleFieldChange(field.id, e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'select':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <select
                      value={value}
                      onChange={e => handleFieldChange(field.id, e.target.value)}
                      disabled={readOnly}
                      className="w-full border rounded px-3 py-2 text-sm"
                    >
                      <option value="">{field.placeholder || 'Select an option'}</option>
                      {(field.options || []).map((opt: any, oIdx: number) => {
                        if (typeof opt === 'string') {
                          return <option key={opt} value={opt}>{opt}</option>;
                        } else if (typeof opt === 'object' && opt !== null) {
                          return <option key={opt.value || oIdx} value={opt.value}>{opt.label}</option>;
                        } else {
                          return null;
                        }
                      })}
                    </select>
                  </div>
                );
              case 'radio':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <div className="flex flex-col gap-2">
                      {(field.options || []).map((opt: any, oIdx: number) => {
                        if (typeof opt === 'string') {
                          return (
                            <label key={opt} className="inline-flex items-center">
                              <input
                                type="radio"
                                name={field.id}
                                value={opt}
                                checked={value === opt}
                                onChange={e => handleFieldChange(field.id, opt)}
                                disabled={readOnly}
                                className="mr-2"
                              />
                              {opt}
                            </label>
                          );
                        } else if (typeof opt === 'object' && opt !== null) {
                          return (
                            <label key={opt.value || oIdx} className="inline-flex items-center">
                              <input
                                type="radio"
                                name={field.id}
                                value={opt.value}
                                checked={value === opt.value}
                                onChange={e => handleFieldChange(field.id, opt.value)}
                                disabled={readOnly}
                                className="mr-2"
                              />
                              {opt.label}
                            </label>
                          );
                        } else {
                          return null;
                        }
                      })}
                    </div>
                  </div>
                );
              case 'instruction':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <div className="w-full p-3 bg-muted rounded text-sm text-muted-foreground border border-dashed border-primary/30 mb-2">
                      {field.helpText}
                    </div>
                  </div>
                );
              // Add more types as needed
              default:
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label} <span className="text-xs text-gray-400">(Unsupported type: {field.type})</span></label>
                  </div>
                );
            }
          })}
        </div>
      </Card>
    ));
  };

  // Render financial section (dynamic, like non-financial)
  const renderFinancial = () => {
    if (!schemaFinancial?.fields) return null;
    return (
      <Card className="mb-6 border-l-4 border-primary bg-white dark:bg-card">
        <div className="px-4 py-2 border-b bg-muted dark:bg-muted font-semibold text-primary">Financial Information</div>
        <div className="p-4 grid gap-4 grid-cols-4">
          {schemaFinancial.fields.map((field: any, idx: number) => {
            const colSpan = Math.min(Math.max(field.colSpan || 1, 1), 4);
            const colSpanClass = {
              1: "col-span-1",
              2: "col-span-2",
              3: "col-span-3",
              4: "col-span-4"
            }[colSpan] || "col-span-1";
            const value = field.value ?? '';
            const setValue = (val: any) => {
              setSchema((prev: any) => {
                const updated = JSON.parse(JSON.stringify(prev));
                updated.sections.forEach((section: any) => {
                  section.fields.forEach((f: any) => {
                    if (f.id === field.id) f.value = val;
                  });
                });
                return updated;
              });
            };
            switch (field.type) {
              case 'checkbox':
                return (
                  <div key={field.id || idx} className={`${colSpanClass} flex items-center`}>
                    <input
                      type="checkbox"
                      checked={!!value}
                      onChange={e => setValue(e.target.checked)}
                      disabled={readOnly}
                      className="mr-2"
                    />
                    <label className="text-sm font-medium">{field.label}</label>
                  </div>
                );
              case 'textarea':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <textarea
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly}
                      className="w-full min-h-[80px] border rounded px-3 py-2 text-sm"
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'date':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="date"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'text':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="text"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'email':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <Input
                      type="email"
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly}
                      placeholder={field.placeholder || ''}
                    />
                  </div>
                );
              case 'select':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <select
                      value={value}
                      onChange={e => setValue(e.target.value)}
                      disabled={readOnly}
                      className="w-full border rounded px-3 py-2 text-sm"
                    >
                      <option value="">{field.placeholder || 'Select an option'}</option>
                      {(field.options || []).map((opt: any, oIdx: number) => {
                        if (typeof opt === 'string') {
                          return <option key={opt} value={opt}>{opt}</option>;
                        } else if (typeof opt === 'object' && opt !== null) {
                          return <option key={opt.value || oIdx} value={opt.value}>{opt.label}</option>;
                        } else {
                          return null;
                        }
                      })}
                    </select>
                  </div>
                );
              case 'radio':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label}</label>
                    <div className="flex flex-col gap-2">
                      {(field.options || []).map((opt: any, oIdx: number) => {
                        if (typeof opt === 'string') {
                          return (
                            <label key={opt} className="inline-flex items-center">
                              <input
                                type="radio"
                                name={field.id}
                                value={opt}
                                checked={value === opt}
                                onChange={e => setValue(opt)}
                                disabled={readOnly}
                                className="mr-2"
                              />
                              {opt}
                            </label>
                          );
                        } else if (typeof opt === 'object' && opt !== null) {
                          return (
                            <label key={opt.value || oIdx} className="inline-flex items-center">
                              <input
                                type="radio"
                                name={field.id}
                                value={opt.value}
                                checked={value === opt.value}
                                onChange={e => setValue(opt.value)}
                                disabled={readOnly}
                                className="mr-2"
                              />
                              {opt.label}
                            </label>
                          );
                        } else {
                          return null;
                        }
                      })}
                    </div>
                  </div>
                );
              case 'instruction':
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <div className="w-full p-3 bg-muted rounded text-sm text-muted-foreground border border-dashed border-primary/30 mb-2">
                      {field.helpText}
                    </div>
                  </div>
                );
              // Add more types as needed
              default:
                return (
                  <div key={field.id || idx} className={colSpanClass}>
                    <label className="block text-sm font-medium mb-1">{field.label} <span className="text-xs text-gray-400">(Unsupported type: {field.type})</span></label>
                  </div>
                );
            }
          })}
        </div>
      </Card>
    );
  };

  return (
    <div className="w-full">
      {renderNonFinancial()}
      {renderFinancial()}
    </div>
  );
});

export default SectionedFormRenderer; 