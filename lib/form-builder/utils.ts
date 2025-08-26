/**
 * Utility functions for the form builder
 */
import { FormField, FormSchema, FieldType } from './types';

/**
 * Generate a random ID for form elements
 */
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9);
}

/**
 * Generate a sanitized key from a label
 */
export function generateFieldKey(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Create a new empty field based on type
 */
export function createEmptyField(type: FieldType): FormField {
  const id = generateId();
  const baseField: FormField = {
    id,
    type,
    label: getDefaultLabelForType(type),
    key: `field_${id}`,
    required: false,
  };

  switch (type) {
    case 'text':
      return {
        ...baseField,
        placeholder: 'Enter text here',
      };
    case 'number':
      return {
        ...baseField,
        placeholder: 'Enter a number',
        validation: {
          min: 0,
        },
      };
    case 'date':
      return {
        ...baseField,
      };
    case 'checkbox':
      return {
        ...baseField,
        defaultValue: false,
      };
    case 'radio':
      return {
        ...baseField,
        options: [
          { label: 'Option 1', value: 'option_1' },
          { label: 'Option 2', value: 'option_2' },
        ],
      };
    case 'list':
      return {
        ...baseField,
        fields: [],
      };
    case 'section':
      return {
        ...baseField,
        fields: [],
      };
    default:
      return baseField;
  }
}

/**
 * Get default label for a field type
 */
function getDefaultLabelForType(type: FieldType): string {
  switch (type) {
    case 'text':
      return 'Text Field';
    case 'number':
      return 'Number Field';
    case 'date':
      return 'Date Field';
    case 'checkbox':
      return 'Checkbox Field';
    case 'radio':
      return 'Radio Options';
    case 'list':
      return 'List Field';
    case 'section':
      return 'Section';
    default:
      return 'New Field';
  }
}

/**
 * Create a new empty form schema
 */
export function createEmptyForm(): FormSchema {
  return {
    id: generateId(),
    title: 'New Form',
    description: 'Form description',
    version: 1,
    fields: []
  };
}

/**
 * Find a field by ID in the form schema (including nested fields)
 */
export function findFieldById(fields: FormField[], id: string): FormField | null {
  for (const field of fields) {
    if (field.id === id) {
      return field;
    }
    
    if (field.fields) {
      const nestedField = findFieldById(field.fields, id);
      if (nestedField) {
        return nestedField;
      }
    }
  }
  
  return null;
}

/**
 * Get field icon based on type
 */
export function getFieldIcon(type: FieldType): string {
  switch (type) {
    case 'text':
      return 'text-icon';
    case 'number':
      return 'number-icon';
    case 'date':
      return 'calendar-icon';
    case 'checkbox':
      return 'checkbox-icon';
    case 'radio':
      return 'radio-icon';
    case 'list':
      return 'list-icon';
    case 'section':
      return 'section-icon';
    default:
      return 'default-icon';
  }
} 