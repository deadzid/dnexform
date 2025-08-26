/**
 * Type definitions for the form builder
 */

export type FieldType = 
  | 'text'
  | 'email'
  | 'number'
  | 'textarea'
  | 'select'
  | 'radio'
  | 'date'
  | 'checkbox'
  | 'list'
  | 'section';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  key: string;
  required: boolean;
  placeholder?: string;
  description?: string;
  defaultValue?: any;
  options?: FieldOption[];
  fields?: FormField[]; // For nested fields (sections, lists)
  validation?: FieldValidation;
  
  // Appearance properties
  size?: 'small' | 'default' | 'large';
  width?: 'auto' | 'half' | 'full';
  
  // Conditional display
  conditional?: boolean;
  conditionalConfig?: {
    when: string;
    eq: string;
    show: boolean;
  };
  
  // Advanced properties
  customClass?: string;
  clearable?: boolean;
  disabled?: boolean;
}

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldValidation {
  required?: boolean;
  min?: number;
  max?: number;
  pattern?: string;
  customMessage?: string;
  step?: number;
  minLength?: number;
  maxLength?: number;
  type?: string;
}

export interface FormSchema {
  id?: string;
  title?: string;
  description?: string;
  version?: number;
  fields: FormField[];
  settings?: {
    submitButtonText: string;
    showResetButton: boolean;
    showStepIndicator: boolean;
  }
}

// Type for form builder actions
export type FormBuilderAction = 
  | { type: 'ADD_FIELD'; payload: { field: FormField; parentId?: string } }
  | { type: 'REMOVE_FIELD'; payload: { id: string } }
  | { type: 'UPDATE_FIELD'; payload: { id: string; field: Partial<FormField> } }
  | { type: 'MOVE_FIELD'; payload: { id: string; index: number } }
  | { type: 'UPDATE_FORM_SETTINGS'; payload: Partial<FormSchema['settings']> }
  | { type: 'UPDATE_FORM_TITLE'; payload: string }
  | { type: 'UPDATE_FORM_DESCRIPTION'; payload: string }
  | { type: 'CLEAR_FORM' };

// For form submission 
export interface FormData {
  [key: string]: any;
}

// Utility type for component props
export interface DraggableFieldProps {
  field: FormField;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  onDuplicate: (id: string) => void;
} 