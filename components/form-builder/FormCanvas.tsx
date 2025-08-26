'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Pencil, Copy, Trash, GripVertical, ArrowLeft } from 'lucide-react';
import { useFormBuilder } from '@/lib/form-builder/FormBuilderContext';
import { FormField } from '@/lib/form-builder/types';
import { FieldComponents } from '../form-builder/FieldComponents';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

export function FormCanvas() {
  const { form, selectedFieldId, selectField, removeField, duplicateField } = useFormBuilder();

  if (form.fields.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Form Canvas</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-md min-h-[300px] bg-muted/10">
            <div className="flex flex-col items-center text-center max-w-md">
              <div className="p-3 rounded-full bg-muted mb-4">
                <GripVertical className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-2">Your form is empty</h3>
              <p className="text-muted-foreground mb-4">
                Drag and drop components from the toolbox on the left to start building your form.
                You can add text fields, checkboxes, date pickers, and more.
              </p>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <ArrowLeft className="h-4 w-4" />
                <span>Select components from the sidebar</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Form Canvas</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border-2 border-dashed rounded-md p-4">
          <h2 className="text-xl font-semibold mb-4">{form.title}</h2>
          {form.description && (
            <p className="text-muted-foreground mb-6">{form.description}</p>
          )}
          
          <div className="space-y-4">
            {form.fields.map((field) => (
              <FieldItem
                key={field.id}
                field={field}
                isSelected={field.id === selectedFieldId}
                onSelect={selectField}
                onRemove={removeField}
                onDuplicate={duplicateField}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface FieldItemProps {
  field: FormField;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onDuplicate: (id: string) => void;
}

function FieldItem({ field, isSelected, onSelect, onRemove, onDuplicate }: FieldItemProps) {
  const FieldComponent = FieldComponents[field.type as keyof typeof FieldComponents] || FieldComponents.text;
  
  return (
    <div
      className={`relative rounded-md ${
        isSelected ? 'ring-2 ring-primary' : 'hover:ring-1 hover:ring-muted'
      }`}
      onClick={() => onSelect(field.id)}
    >
      <div className="absolute right-2 top-2 flex space-x-1 opacity-0 group-hover:opacity-100 hover:opacity-100 bg-background/70 rounded-md p-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(field.id);
          }}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(field.id);
          }}
        >
          <Copy className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-red-500"
          onClick={(e) => {
            e.stopPropagation();
            onRemove(field.id);
          }}
        >
          <Trash className="h-4 w-4" />
        </Button>
      </div>
      
      <div
        className="absolute left-0 top-0 bottom-0 flex items-center justify-center px-1 opacity-0 hover:opacity-100 cursor-move"
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      
      <div className="pl-6 pr-12 py-2 group">
        <FieldComponent field={field} preview={true} />
      </div>
    </div>
  );
}

export function FormSettings() {
  const { form, dispatch } = useFormBuilder();
  
  // Ensure settings object exists
  const settings = form.settings || { 
    submitButtonText: 'Submit', 
    showResetButton: false,
    showStepIndicator: false 
  };
  
  const updateTitle = (title: string) => {
    dispatch({ type: 'UPDATE_FORM_TITLE', payload: title });
  };
  
  const updateDescription = (description: string) => {
    dispatch({ type: 'UPDATE_FORM_DESCRIPTION', payload: description });
  };
  
  const updateSettings = (settings: Partial<typeof form.settings>) => {
    dispatch({ type: 'UPDATE_FORM_SETTINGS', payload: settings });
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Form Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <label htmlFor="form-title" className="text-sm font-medium">
              Title
            </label>
            <input
              id="form-title"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              value={form.title}
              onChange={(e) => updateTitle(e.target.value)}
            />
          </div>
          
          <div className="grid gap-2">
            <label htmlFor="form-description" className="text-sm font-medium">
              Description
            </label>
            <textarea
              id="form-description"
              className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              value={form.description || ''}
              onChange={(e) => updateDescription(e.target.value)}
              placeholder="Optional form description"
            />
          </div>
          
          <div className="grid gap-2">
            <label htmlFor="submit-text" className="text-sm font-medium">
              Submit Button Text
            </label>
            <input
              id="submit-text"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              value={settings.submitButtonText || 'Submit'}
              onChange={(e) => updateSettings({ submitButtonText: e.target.value })}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="show-reset"
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              checked={settings.showResetButton || false}
              onChange={(e) => updateSettings({ showResetButton: e.target.checked })}
            />
            <label htmlFor="show-reset" className="text-sm font-medium">
              Show Reset Button
            </label>
          </div>
          
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="show-step-indicator"
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              checked={settings.showStepIndicator || false}
              onChange={(e) => updateSettings({ showStepIndicator: e.target.checked })}
            />
            <label htmlFor="show-step-indicator" className="text-sm font-medium">
              Show Step Indicator
            </label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Helper function to find a field by ID in the form structure
 */
function findFieldInForm(fields: FormField[], id: string): FormField | undefined {
  for (const field of fields) {
    if (field.id === id) {
      return field;
    }
    
    if (field.fields) {
      const nestedField = findFieldInForm(field.fields, id);
      if (nestedField) {
        return nestedField;
      }
    }
  }
  
  return undefined;
} 