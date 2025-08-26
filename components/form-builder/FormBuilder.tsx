'use client';

import React, { useState } from 'react';
import { FormBuilderProvider, useFormBuilder } from '@/lib/form-builder/FormBuilderContext';
import { FormSchema } from '@/lib/form-builder/types';
import { FieldToolbox } from './FieldToolbox';
import { FormCanvas, FormSettings } from './FormCanvas';
import { FieldProperties } from './FieldProperties';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Code, PencilRuler } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

interface FormBuilderProps {
  initialForm?: FormSchema;
  onSave?: (form: FormSchema) => void;
  onPreview?: (form: FormSchema) => void;
}

export function FormBuilder({ initialForm, onSave, onPreview }: FormBuilderProps) {
  const [viewMode, setViewMode] = useState<'visual' | 'json'>('visual');
  
  return (
    <FormBuilderProvider initialForm={initialForm}>
      <FormBuilderInner
        viewMode={viewMode}
        setViewMode={setViewMode}
        onSave={onSave}
        onPreview={onPreview}
      />
    </FormBuilderProvider>
  );
}

interface FormBuilderInnerProps {
  viewMode: 'visual' | 'json';
  setViewMode: (mode: 'visual' | 'json') => void;
  onSave?: (form: FormSchema) => void;
  onPreview?: (form: FormSchema) => void;
}

function FormBuilderInner({ 
  viewMode, 
  setViewMode, 
  onSave, 
  onPreview
}: FormBuilderInnerProps) {
  const { form, dispatch } = useFormBuilder();
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonValue, setJsonValue] = useState(() => JSON.stringify(form, null, 2));
  
  // Update JSON text when form changes in visual mode
  React.useEffect(() => {
    if (viewMode === 'visual') {
      // Create a simplified version of the form with only version and fields
      const simplifiedForm = {
        version: form.version || 1,
        fields: form.fields
      };
      setJsonValue(JSON.stringify(simplifiedForm, null, 2));
    }
  }, [form, viewMode]);
  
  const handleJsonChange = (value: string) => {
    setJsonValue(value);
    setJsonError(null);
    
    try {
      const parsedJson = JSON.parse(value);
      // Only update form if valid schema
      if (parsedJson && typeof parsedJson === 'object' && 'id' in parsedJson && 'fields' in parsedJson) {
        // We'll update the form when switching back to visual mode
      } else {
        setJsonError("Invalid form schema format");
      }
    } catch (e) {
      setJsonError("Invalid JSON");
    }
  };
  
  const handleViewModeChange = (mode: 'visual' | 'json') => {
    if (viewMode === 'json' && mode === 'visual') {
      // Try to apply JSON changes when switching back to visual
      try {
        const parsedJson = JSON.parse(jsonValue);
        if (parsedJson && typeof parsedJson === 'object' && 'id' in parsedJson && 'fields' in parsedJson) {
          // Replace the entire form
          Object.keys(parsedJson).forEach(key => {
            if (key === 'fields') {
              dispatch({
                type: 'UPDATE_FIELD',
                payload: { id: 'dummy', field: {} }
              });
              
              // This is a hack to trigger a form update
              setTimeout(() => {
                // A real implementation would need a proper action to replace the entire form
                window.location.reload();
              }, 100);
            } else if (key === 'settings') {
              dispatch({
                type: 'UPDATE_FORM_SETTINGS',
                payload: parsedJson.settings
              });
            } else if (key === 'title') {
              dispatch({
                type: 'UPDATE_FORM_TITLE',
                payload: parsedJson.title
              });
            } else if (key === 'description') {
              dispatch({
                type: 'UPDATE_FORM_DESCRIPTION',
                payload: parsedJson.description
              });
            }
          });
        }
      } catch (e) {
        setJsonError("Cannot switch to visual mode: Invalid JSON");
        return; // Prevent switching if JSON is invalid
      }
    }
    
    setViewMode(mode);
  };
  
  return (
    <div className="flex flex-col space-y-4">
      <div className="flex justify-between">
        <div className="flex border rounded-md overflow-hidden">
          <button
            className={`px-4 py-2 text-sm font-medium ${
              viewMode === 'visual'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground hover:bg-muted'
            }`}
            onClick={() => handleViewModeChange('visual')}
          >
            <div className="flex items-center">
              <PencilRuler className="h-4 w-4 mr-2" />
              Visual Builder
            </div>
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium ${
              viewMode === 'json'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-foreground hover:bg-muted'
            }`}
            onClick={() => handleViewModeChange('json')}
          >
            <div className="flex items-center">
              <Code className="h-4 w-4 mr-2" />
              JSON Editor
            </div>
          </button>
        </div>
      </div>
      
      {viewMode === 'visual' ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-1">
            <FieldToolbox />
            <div className="mt-4">
              <FieldProperties />
            </div>
          </div>
          <div className="md:col-span-3">
            <FormCanvas />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex justify-between items-center">
                <span>JSON Editor</span>
                {jsonError && (
                  <span className="text-sm text-red-500">{jsonError}</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea 
                className="font-mono text-sm h-[600px] w-full p-4"
                value={jsonValue}
                onChange={(e) => handleJsonChange(e.target.value)}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
} 