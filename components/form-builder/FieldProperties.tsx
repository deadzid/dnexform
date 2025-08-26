'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { X, Plus, EyeOff, Eye, Check, AlertCircle } from 'lucide-react';
import { useFormBuilder } from '@/lib/form-builder/FormBuilderContext';
import { FormField, FieldOption } from '@/lib/form-builder/types';
import { generateFieldKey } from '@/lib/form-builder/utils';
import { findFieldById } from '@/lib/form-builder/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FieldProperties() {
  const { form, selectedFieldId, updateField, removeField } = useFormBuilder();
  
  if (!selectedFieldId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Field Properties</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Select a field to edit its properties.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  const field = findFieldById(form.fields, selectedFieldId);
  
  if (!field) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Field Properties</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-500">
            Selected field not found.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex justify-between items-center">
          <span>Field Properties</span>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 text-muted-foreground"
            onClick={() => removeField(field.id)}
          >
            <X className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" defaultValue={["basic"]}>
          <AccordionItem value="basic">
            <AccordionTrigger>Basic Properties</AccordionTrigger>
            <AccordionContent>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="field-label">Label</Label>
                  <Input
                    id="field-label"
                    value={field.label}
                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                  />
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="field-key">Field Key</Label>
                  <div className="flex gap-2">
                    <Input
                      id="field-key"
                      value={field.key}
                      onChange={(e) => updateField(field.id, { key: e.target.value })}
                    />
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => updateField(field.id, { key: generateFieldKey(field.label) })}
                      className="whitespace-nowrap"
                    >
                      Generate
                    </Button>
                  </div>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="field-description">Description</Label>
                  <Textarea
                    id="field-description"
                    value={field.description || ''}
                    onChange={(e) => updateField(field.id, { description: e.target.value })}
                    placeholder="Help text for this field"
                    rows={2}
                  />
                </div>
                
                {(field.type === 'text' || field.type === 'number') && (
                  <div className="grid gap-2">
                    <Label htmlFor="field-placeholder">Placeholder</Label>
                    <Input
                      id="field-placeholder"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                    />
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  <Switch
                    id="field-required"
                    checked={field.required}
                    onCheckedChange={(checked) => updateField(field.id, { required: checked })}
                  />
                  <Label htmlFor="field-required">Required</Label>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
          
          {field.type === 'radio' && (
            <AccordionItem value="options">
              <AccordionTrigger>Options</AccordionTrigger>
              <AccordionContent>
                <RadioOptionsEditor field={field} updateField={updateField} />
              </AccordionContent>
            </AccordionItem>
          )}
          
          {field.type === 'number' && (
            <AccordionItem value="validation">
              <AccordionTrigger>Validation</AccordionTrigger>
              <AccordionContent>
                <NumberValidationEditor field={field} updateField={updateField} />
              </AccordionContent>
            </AccordionItem>
          )}
          
          {field.type === 'text' && (
            <AccordionItem value="validation">
              <AccordionTrigger>Validation</AccordionTrigger>
              <AccordionContent>
                <TextValidationEditor field={field} updateField={updateField} />
              </AccordionContent>
            </AccordionItem>
          )}
          
          <AccordionItem value="appearance">
            <AccordionTrigger>Appearance</AccordionTrigger>
            <AccordionContent>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="field-size">Field Size</Label>
                  <Select 
                    value={field.size || 'default'} 
                    onValueChange={(value) => updateField(field.id, { size: value })}
                  >
                    <SelectTrigger id="field-size">
                      <SelectValue placeholder="Select field size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid gap-2">
                  <Label htmlFor="field-width">Field Width</Label>
                  <Select 
                    value={field.width || 'full'} 
                    onValueChange={(value) => updateField(field.id, { width: value })}
                  >
                    <SelectTrigger id="field-width">
                      <SelectValue placeholder="Select field width" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Auto</SelectItem>
                      <SelectItem value="half">Half</SelectItem>
                      <SelectItem value="full">Full</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="visibility">
            <AccordionTrigger>Visibility Rules</AccordionTrigger>
            <AccordionContent>
              <div className="grid gap-4 py-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="field-conditional"
                      checked={field.conditional || false}
                      onCheckedChange={(checked) => 
                        updateField(field.id, { 
                          conditional: checked,
                          conditionalConfig: field.conditionalConfig || { 
                            when: '', 
                            eq: '', 
                            show: true 
                          }
                        })
                      }
                    />
                    <Label htmlFor="field-conditional">Conditional Display</Label>
                  </div>
                  {field.conditional ? <Eye className="h-4 w-4 text-muted-foreground" /> : <EyeOff className="h-4 w-4 text-muted-foreground" />}
                </div>
                
                {field.conditional && (
                  <div className="border rounded-md p-3 bg-muted/30 space-y-3">
                    <div className="grid gap-2">
                      <Label htmlFor="condition-when">When field</Label>
                      <Select 
                        value={field.conditionalConfig?.when || ''} 
                        onValueChange={(value) => 
                          updateField(field.id, { 
                            conditionalConfig: {
                              ...field.conditionalConfig,
                              when: value
                            } 
                          })
                        }
                      >
                        <SelectTrigger id="condition-when">
                          <SelectValue placeholder="Select a field" />
                        </SelectTrigger>
                        <SelectContent>
                          {form.fields
                            .filter(f => f.id !== field.id)
                            .map(f => (
                              <SelectItem key={f.id} value={f.key}>
                                {f.label}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                      <Label htmlFor="condition-eq">Equals value</Label>
                      <Input 
                        id="condition-eq"
                        value={field.conditionalConfig?.eq || ''}
                        onChange={(e) => 
                          updateField(field.id, { 
                            conditionalConfig: {
                              ...field.conditionalConfig,
                              eq: e.target.value
                            } 
                          })
                        }
                        placeholder="Value to match"
                      />
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Switch
                        id="condition-show"
                        checked={field.conditionalConfig?.show ?? true}
                        onCheckedChange={(checked) => 
                          updateField(field.id, { 
                            conditionalConfig: {
                              ...field.conditionalConfig,
                              show: checked
                            } 
                          })
                        }
                      />
                      <Label htmlFor="condition-show">
                        {field.conditionalConfig?.show ? 'Show field when condition is met' : 'Hide field when condition is met'}
                      </Label>
                    </div>
                    
                    <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                      <AlertCircle className="h-3 w-3" />
                      <span>
                        {field.conditionalConfig?.show 
                          ? 'This field will only be shown when the condition is met' 
                          : 'This field will be hidden when the condition is met'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
          
          <AccordionItem value="advanced">
            <AccordionTrigger>Advanced</AccordionTrigger>
            <AccordionContent>
              <div className="grid gap-4 py-2">
                <div className="grid gap-2">
                  <Label htmlFor="field-custom-class">Custom CSS Class</Label>
                  <Input
                    id="field-custom-class"
                    value={field.customClass || ''}
                    onChange={(e) => updateField(field.id, { customClass: e.target.value })}
                    placeholder="E.g., my-special-field"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    id="field-clearable"
                    checked={field.clearable || false}
                    onCheckedChange={(checked) => updateField(field.id, { clearable: checked })}
                  />
                  <Label htmlFor="field-clearable">Allow field to be cleared</Label>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    id="field-disabled"
                    checked={field.disabled || false}
                    onCheckedChange={(checked) => updateField(field.id, { disabled: checked })}
                  />
                  <Label htmlFor="field-disabled">Disabled</Label>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

function RadioOptionsEditor({ field, updateField }: { field: FormField, updateField: (id: string, changes: Partial<FormField>) => void }) {
  const [newOptionLabel, setNewOptionLabel] = useState('');
  
  const options = field.options || [];
  
  const addOption = () => {
    if (!newOptionLabel.trim()) return;
    
    const newValue = generateFieldKey(newOptionLabel);
    const newOption: FieldOption = {
      label: newOptionLabel,
      value: newValue,
    };
    
    updateField(field.id, {
      options: [...options, newOption],
    });
    
    setNewOptionLabel('');
  };
  
  const removeOption = (index: number) => {
    const newOptions = [...options];
    newOptions.splice(index, 1);
    updateField(field.id, { options: newOptions });
  };
  
  const updateOption = (index: number, label: string) => {
    const newOptions = [...options];
    newOptions[index] = {
      ...newOptions[index],
      label,
      value: generateFieldKey(label),
    };
    updateField(field.id, { options: newOptions });
  };
  
  return (
    <div className="grid gap-2">
      <Label>Options</Label>
      
      <div className="border rounded-md p-3">
        {options.length === 0 && (
          <div className="text-sm text-muted-foreground py-2 text-center">
            No options added yet. Add some below.
          </div>
        )}
        
        {options.map((option, index) => (
          <div key={index} className="flex mb-2 items-center gap-2">
            <Input
              value={option.label}
              onChange={(e) => updateOption(index, e.target.value)}
              placeholder="Option label"
              className="flex-1"
            />
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-8 w-8 p-0 text-muted-foreground"
              onClick={() => removeOption(index)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ))}
        
        <div className="flex gap-2 items-center">
          <Input
            value={newOptionLabel}
            onChange={(e) => setNewOptionLabel(e.target.value)}
            placeholder="Add new option"
            className="flex-1"
            onKeyDown={(e) => e.key === 'Enter' && addOption()}
          />
          <Button 
            size="sm" 
            variant="outline" 
            onClick={addOption}
            className="whitespace-nowrap"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}

function NumberValidationEditor({ field, updateField }: { field: FormField, updateField: (id: string, changes: Partial<FormField>) => void }) {
  const validation = field.validation || {};
  
  const updateValidation = (key: keyof typeof validation, value: any) => {
    updateField(field.id, {
      validation: {
        ...validation,
        [key]: value,
      },
    });
  };
  
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="min-value">Min Value</Label>
          <Input
            id="min-value"
            type="number"
            value={validation.min ?? ''}
            onChange={(e) => updateValidation('min', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </div>
        
        <div className="grid gap-2">
          <Label htmlFor="max-value">Max Value</Label>
          <Input
            id="max-value"
            type="number"
            value={validation.max ?? ''}
            onChange={(e) => updateValidation('max', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </div>
      </div>
      
      <div className="grid gap-2">
        <Label htmlFor="step-value">Step</Label>
        <Input
          id="step-value"
          type="number"
          value={validation.step ?? ''}
          onChange={(e) => updateValidation('step', e.target.value === '' ? undefined : Number(e.target.value))}
          placeholder="1"
        />
        <p className="text-xs text-muted-foreground">
          Specifies the increment/decrement step for the field (e.g., 0.01 for currency)
        </p>
      </div>
      
      <div className="grid gap-2">
        <Label htmlFor="validation-message">Custom Validation Message</Label>
        <Input
          id="validation-message"
          value={validation.customMessage ?? ''}
          onChange={(e) => updateValidation('customMessage', e.target.value)}
          placeholder="Please enter a valid number"
        />
      </div>
    </div>
  );
}

function TextValidationEditor({ field, updateField }: { field: FormField, updateField: (id: string, changes: Partial<FormField>) => void }) {
  const validation = field.validation || {};
  
  const updateValidation = (key: keyof typeof validation, value: any) => {
    updateField(field.id, {
      validation: {
        ...validation,
        [key]: value,
      },
    });
  };
  
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="min-length">Min Length</Label>
          <Input
            id="min-length"
            type="number"
            value={validation.minLength ?? ''}
            onChange={(e) => updateValidation('minLength', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </div>
        
        <div className="grid gap-2">
          <Label htmlFor="max-length">Max Length</Label>
          <Input
            id="max-length"
            type="number"
            value={validation.maxLength ?? ''}
            onChange={(e) => updateValidation('maxLength', e.target.value === '' ? undefined : Number(e.target.value))}
          />
        </div>
      </div>
      
      <div className="grid gap-2">
        <Label htmlFor="pattern">Pattern (Regex)</Label>
        <Input
          id="pattern"
          value={validation.pattern ?? ''}
          onChange={(e) => updateValidation('pattern', e.target.value)}
          placeholder="e.g., ^[A-Za-z0-9]+$"
        />
        <p className="text-xs text-muted-foreground">
          Enter a regular expression pattern for validation
        </p>
      </div>
      
      <div className="grid gap-2">
        <Label>Validation Type</Label>
        <Select 
          value={validation.type || ''} 
          onValueChange={(value) => updateValidation('type', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select validation type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">None</SelectItem>
            <SelectItem value="email">Email</SelectItem>
            <SelectItem value="url">URL</SelectItem>
            <SelectItem value="phone">Phone Number</SelectItem>
            <SelectItem value="zipcode">Zip Code</SelectItem>
            <SelectItem value="date">Date</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="grid gap-2">
        <Label htmlFor="validation-message">Custom Validation Message</Label>
        <Input
          id="validation-message"
          value={validation.customMessage ?? ''}
          onChange={(e) => updateValidation('customMessage', e.target.value)}
          placeholder="Please enter valid text"
        />
      </div>
    </div>
  );
} 