'use client';

import React from 'react';
import { FormField } from '@/lib/form-builder/types';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import { Plus, Trash } from 'lucide-react';

interface FieldProps {
  field: FormField;
  value?: any;
  onChange?: (value: any) => void;
  disabled?: boolean;
  preview?: boolean;
}

export function TextField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <Input
        id={field.id}
        type="text"
        placeholder={field.placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        className={preview ? 'border-dashed' : ''}
        required={field.required}
      />
    </div>
  );
}

export function NumberField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <Input
        id={field.id}
        type="number"
        placeholder={field.placeholder}
        value={value ?? ''}
        onChange={(e) => onChange?.(parseFloat(e.target.value))}
        min={field.validation?.min}
        max={field.validation?.max}
        disabled={disabled}
        className={preview ? 'border-dashed' : ''}
        required={field.required}
      />
    </div>
  );
}

export function DateField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <Input
        id={field.id}
        type="date"
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        className={preview ? 'border-dashed' : ''}
        required={field.required}
      />
    </div>
  );
}

export function CheckboxField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4 flex items-start space-x-2">
      <Checkbox
        id={field.id}
        checked={value || false}
        onCheckedChange={onChange}
        disabled={disabled}
        className={preview ? 'border-dashed' : ''}
      />
      <div className="grid gap-1.5 leading-none">
        <Label 
          htmlFor={field.id}
          className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}
        >
          {field.label}
        </Label>
        {field.description && (
          <p className="text-sm text-gray-500">{field.description}</p>
        )}
      </div>
    </div>
  );
}

export function RadioField({ field, value, onChange, disabled, preview }: FieldProps) {
  if (!field.options || field.options.length === 0) {
    return <div className="text-red-500">Error: Radio options missing</div>;
  }

  return (
    <div className="mb-4">
      <Label className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <RadioGroup 
        value={value || ''} 
        onValueChange={onChange}
        className={preview ? 'border border-dashed rounded-md p-2' : ''}
        disabled={disabled}
      >
        {field.options.map((option) => (
          <div key={option.value} className="flex items-center space-x-2">
            <RadioGroupItem value={option.value} id={`${field.id}-${option.value}`} />
            <Label htmlFor={`${field.id}-${option.value}`}>{option.label}</Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}

export function ListField({ field, value = [], onChange, disabled, preview }: FieldProps) {
  // If no inner fields defined, create a simple text field
  const innerFields = field.fields && field.fields.length > 0 
    ? field.fields 
    : [{ id: `${field.id}_item`, type: 'text', label: 'Item', key: 'item', required: false }];

  const handleAddItem = () => {
    const newValue = [...value, {}];
    onChange?.(newValue);
  };

  const handleRemoveItem = (index: number) => {
    const newValue = [...value];
    newValue.splice(index, 1);
    onChange?.(newValue);
  };

  const handleItemChange = (index: number, fieldKey: string, fieldValue: any) => {
    const newValue = [...value];
    newValue[index] = { ...newValue[index], [fieldKey]: fieldValue };
    onChange?.(newValue);
  };

  return (
    <div className="mb-4">
      <Label className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      
      <div className={`space-y-2 ${preview ? 'border border-dashed rounded-md p-3' : ''}`}>
        {value.map((item: any, index: number) => (
          <div key={index} className="border rounded-md p-3 relative">
            <button
              type="button"
              className="absolute top-2 right-2 text-red-500 hover:text-red-700"
              onClick={() => handleRemoveItem(index)}
              disabled={disabled}
            >
              <Trash size={16} />
            </button>
            
            <div className="grid gap-3">
              {innerFields.map((innerField) => (
                <div key={innerField.key}>
                  <Label htmlFor={`${field.id}_${index}_${innerField.key}`} className="text-sm">
                    {innerField.label}
                  </Label>
                  <Input
                    id={`${field.id}_${index}_${innerField.key}`}
                    value={item[innerField.key] || ''}
                    onChange={(e) => handleItemChange(index, innerField.key, e.target.value)}
                    disabled={disabled}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
        
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleAddItem}
          disabled={disabled}
          className="mt-2 w-full"
        >
          <Plus size={16} className="mr-1" />
          Add Item
        </Button>
      </div>
    </div>
  );
}

export function SectionField({ field, value, onChange, disabled, preview }: FieldProps) {
  if (!field.fields || field.fields.length === 0) {
    return (
      <div className="mb-4 border border-dashed rounded-md p-4">
        <h3 className="text-md font-medium">{field.label}</h3>
        {field.description && <p className="text-sm text-gray-500">{field.description}</p>}
        <p className="text-sm text-gray-400 mt-2">This section has no fields.</p>
      </div>
    );
  }

  const handleFieldChange = (fieldKey: string, fieldValue: any) => {
    const newValue = { ...(value || {}), [fieldKey]: fieldValue };
    onChange?.(newValue);
  };

  return (
    <div className={`mb-4 ${preview ? 'border border-dashed' : 'border'} rounded-md p-4`}>
      <h3 className="text-md font-medium mb-2">{field.label}</h3>
      {field.description && <p className="text-sm text-gray-500 mb-3">{field.description}</p>}
      
      <div className="space-y-3">
        {field.fields.map((innerField) => {
          // This is a simplified version - in a real app you'd use a registry
          const FieldComponent = getFieldComponent(innerField.type);
          return (
            <FieldComponent
              key={innerField.id}
              field={innerField}
              value={value?.[innerField.key]}
              onChange={(val) => handleFieldChange(innerField.key, val)}
              disabled={disabled}
              preview={preview}
            />
          );
        })}
      </div>
    </div>
  );
}

export function EmailField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <Input
        id={field.id}
        type="email"
        placeholder={field.placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        className={preview ? 'border-dashed' : ''}
        required={field.required}
      />
    </div>
  );
}

export function TextareaField({ field, value, onChange, disabled, preview }: FieldProps) {
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <textarea
        id={field.id}
        placeholder={field.placeholder}
        value={value || ''}
        onChange={(e) => onChange?.(e.target.value)}
        disabled={disabled}
        className={`w-full rounded border px-3 py-2 ${preview ? 'border-dashed' : ''}`}
        required={field.required}
        rows={field.size === 'large' ? 6 : 3}
      />
    </div>
  );
}

export function SelectField({ field, value, onChange, disabled, preview }: FieldProps) {
  if (!field.options || field.options.length === 0) {
    return <div className="text-red-500">Error: Select options missing</div>;
  }
  return (
    <div className="mb-4">
      <Label htmlFor={field.id} className={field.required ? 'after:content-["*"] after:ml-0.5 after:text-red-500' : ''}>
        {field.label}
      </Label>
      {field.description && (
        <p className="text-sm text-gray-500 mb-1">{field.description}</p>
      )}
      <select
        id={field.id}
        value={value || ''}
        onChange={e => onChange?.(e.target.value)}
        disabled={disabled}
        className={`w-full rounded border px-3 py-2 ${preview ? 'border-dashed' : ''}`}
        required={field.required}
      >
        <option value="" disabled>{field.placeholder || 'Select an option'}</option>
        {field.options.map(option => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </div>
  );
}

// Helper function to get the appropriate component based on field type
export function getFieldComponent(type: FormField['type']): React.ComponentType<FieldProps> {
  switch (type) {
    case 'text':
      return TextField;
    case 'email':
      return EmailField;
    case 'number':
      return NumberField;
    case 'textarea':
      return TextareaField;
    case 'select':
      return SelectField;
    case 'date':
      return DateField;
    case 'checkbox':
      return CheckboxField;
    case 'radio':
      return RadioField;
    case 'list':
      return ListField;
    case 'section':
      return SectionField;
    default:
      return TextField;
  }
}

// Field registry for easy lookup
export const FieldComponents: Record<FieldType, React.ComponentType<FieldProps>> = {
  text: TextField,
  email: EmailField,
  number: NumberField,
  textarea: TextareaField,
  select: SelectField,
  date: DateField,
  checkbox: CheckboxField,
  radio: RadioField,
  list: ListField,
  section: SectionField,
}; 