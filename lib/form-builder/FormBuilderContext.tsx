'use client';

import React, { createContext, useContext, useReducer, ReactNode } from 'react';
import { FormSchema, FormField, FormBuilderAction } from './types';
import { createEmptyForm, generateId, findFieldById } from './utils';

// Context type
interface FormBuilderContextType {
  form: FormSchema;
  selectedFieldId: string | null;
  dispatch: React.Dispatch<FormBuilderAction>;
  selectField: (id: string | null) => void;
  addField: (type: FormField['type'], parentId?: string) => void;
  removeField: (id: string) => void;
  updateField: (id: string, changes: Partial<FormField>) => void;
  moveField: (id: string, index: number) => void;
  duplicateField: (id: string) => void;
}

// Initial state
interface FormBuilderState {
  form: FormSchema;
  selectedFieldId: string | null;
}

const initialState: FormBuilderState = {
  form: createEmptyForm(),
  selectedFieldId: null,
};

// Create context
const FormBuilderContext = createContext<FormBuilderContextType | undefined>(undefined);

// Reducer function
function formBuilderReducer(state: FormBuilderState, action: FormBuilderAction): FormBuilderState {
  switch (action.type) {
    case 'ADD_FIELD': {
      const { field, parentId } = action.payload;
      
      // If no parent is specified, add to root fields
      if (!parentId) {
        return {
          ...state,
          form: {
            ...state.form,
            fields: [...state.form.fields, field],
          },
        };
      }
      
      // Add to parent field
      const updateNestedField = (fields: FormField[]): FormField[] => {
        return fields.map(f => {
          if (f.id === parentId) {
            return {
              ...f,
              fields: [...(f.fields || []), field],
            };
          }
          
          if (f.fields) {
            return {
              ...f,
              fields: updateNestedField(f.fields),
            };
          }
          
          return f;
        });
      };
      
      return {
        ...state,
        form: {
          ...state.form,
          fields: updateNestedField(state.form.fields),
        },
      };
    }
    
    case 'REMOVE_FIELD': {
      const { id } = action.payload;
      
      const removeFieldById = (fields: FormField[]): FormField[] => {
        return fields
          .filter(f => f.id !== id)
          .map(f => {
            if (f.fields) {
              return {
                ...f,
                fields: removeFieldById(f.fields),
              };
            }
            return f;
          });
      };
      
      return {
        ...state,
        selectedFieldId: state.selectedFieldId === id ? null : state.selectedFieldId,
        form: {
          ...state.form,
          fields: removeFieldById(state.form.fields),
        },
      };
    }
    
    case 'UPDATE_FIELD': {
      const { id, field } = action.payload;
      
      const updateFieldById = (fields: FormField[]): FormField[] => {
        return fields.map(f => {
          if (f.id === id) {
            return { ...f, ...field };
          }
          
          if (f.fields) {
            return {
              ...f,
              fields: updateFieldById(f.fields),
            };
          }
          
          return f;
        });
      };
      
      return {
        ...state,
        form: {
          ...state.form,
          fields: updateFieldById(state.form.fields),
        },
      };
    }
    
    case 'MOVE_FIELD': {
      // Simplified move - this would need more logic for a drag and drop interface
      return state;
    }
    
    case 'UPDATE_FORM_SETTINGS': {
      return {
        ...state,
        form: {
          ...state.form,
          settings: {
            ...state.form.settings,
            ...action.payload,
          },
        },
      };
    }
    
    case 'UPDATE_FORM_TITLE': {
      return {
        ...state,
        form: {
          ...state.form,
          title: action.payload,
        },
      };
    }
    
    case 'UPDATE_FORM_DESCRIPTION': {
      return {
        ...state,
        form: {
          ...state.form,
          description: action.payload,
        },
      };
    }
    
    case 'CLEAR_FORM': {
      return {
        ...state,
        selectedFieldId: null,
        form: createEmptyForm(),
      };
    }
    
    default:
      return state;
  }
}

// Provider component
export function FormBuilderProvider({ children, initialForm }: { children: ReactNode, initialForm?: FormSchema }) {
  const [state, dispatch] = useReducer(
    formBuilderReducer, 
    initialForm ? { ...initialState, form: initialForm } : initialState
  );
  
  // Helper functions
  const selectField = (id: string | null) => {
    // Not a reducer action, just local state
    if (state.selectedFieldId === id) {
      return; // Already selected
    }
    
    if (id !== null && !findFieldById(state.form.fields, id)) {
      console.warn('Attempted to select non-existent field:', id);
      return;
    }
    
    // Just update the selectedFieldId directly
    dispatch({ type: 'UPDATE_FIELD', payload: { id: 'dummy', field: {} } });
  };
  
  const addField = (type: FormField['type'], parentId?: string) => {
    import('./utils').then(({ createEmptyField }) => {
      const newField = createEmptyField(type);
      dispatch({
        type: 'ADD_FIELD',
        payload: { field: newField, parentId },
      });
      selectField(newField.id);
    });
  };
  
  const removeField = (id: string) => {
    dispatch({ type: 'REMOVE_FIELD', payload: { id } });
  };
  
  const updateField = (id: string, changes: Partial<FormField>) => {
    dispatch({ type: 'UPDATE_FIELD', payload: { id, field: changes } });
  };
  
  const moveField = (id: string, index: number) => {
    dispatch({ type: 'MOVE_FIELD', payload: { id, index } });
  };
  
  const duplicateField = (id: string) => {
    const field = findFieldById(state.form.fields, id);
    if (!field) return;
    
    // Create a deep copy with new IDs
    const duplicateWithNewIds = (field: FormField): FormField => {
      const newId = generateId();
      const result: FormField = {
        ...field,
        id: newId,
        key: `${field.key}_copy`,
      };
      
      if (field.fields) {
        result.fields = field.fields.map(duplicateWithNewIds);
      }
      
      return result;
    };
    
    const duplicatedField = duplicateWithNewIds(field);
    
    dispatch({
      type: 'ADD_FIELD',
      payload: { field: duplicatedField },
    });
    
    selectField(duplicatedField.id);
  };
  
  const value = {
    form: state.form,
    selectedFieldId: state.selectedFieldId,
    dispatch,
    selectField,
    addField,
    removeField,
    updateField,
    moveField,
    duplicateField,
  };
  
  return (
    <FormBuilderContext.Provider value={value}>
      {children}
    </FormBuilderContext.Provider>
  );
}

// Hook for using the context
export function useFormBuilder() {
  const context = useContext(FormBuilderContext);
  if (context === undefined) {
    throw new Error('useFormBuilder must be used within a FormBuilderProvider');
  }
  return context;
} 