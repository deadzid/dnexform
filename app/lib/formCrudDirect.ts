import { supabaseAdmin } from './database';
import { v4 as uuidv4 } from 'uuid';

/**
 * FormCRUDDirect: A utility module for form CRUD operations using direct Supabase calls
 * This is a fallback implementation that doesn't rely on SQL queries or RPC functions
 */

export interface FormData {
  id?: string;
  title: string;
  description?: string;
  category: string;
  schema_user?: any;
  schema_non_financial?: any;
  schema_financial?: any;
  schema_document?: any;
  schema_approver?: any;
  status?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  version?: number;
}

/**
 * Retrieve all forms from the database
 * @param category Optional category filter
 * @returns List of forms
 */
export async function getAllForms(category?: string) {
  try {
    let query = supabaseAdmin
      .from('dnexforms.forms')
      .select('id, title, description, category, status, created_at, updated_at')
      .order('title');
    
    if (category) {
      query = query.eq('category', category);
    }
    
    const { data, error } = await query;
    
    if (error) {
      console.error('Error retrieving forms:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('Error in getAllForms:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Get a single form by ID
 * @param id Form ID to retrieve
 * @returns Form data
 */
export async function getFormById(id: string) {
  try {
    if (!id) {
      return { success: false, error: 'Form ID is required' };
    }
    
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('Error retrieving form by ID:', error);
      return { success: false, error: error.message };
    }
    
    if (!data) {
      return { success: false, error: 'Form not found' };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('Error in getFormById:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Get just the status of a form by ID
 * @param id Form ID to check status for
 * @returns Status of the form
 */
export async function getFormStatus(id: string) {
  try {
    if (!id) {
      return { success: false, error: 'Form ID is required' };
    }
    
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .select('id, status')
      .eq('id', id)
      .single();
    
    if (error) {
      console.error('Error retrieving form status:', error);
      return { success: false, error: error.message };
    }
    
    if (!data) {
      return { success: false, error: 'Form not found' };
    }
    
    return { 
      success: true, 
      data: { 
        id: data.id,
        status: data.status || 'active' 
      }
    };
  } catch (error) {
    console.error('Error in getFormStatus:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Create a new form
 * @param formData Form data to create
 * @returns Created form data
 */
export async function createForm(formData: FormData) {
  try {
    if (!formData.title || !formData.category) {
      return { success: false, error: 'Title and category are required' };
    }

    const formId = formData.id || uuidv4();
    const currentTimestamp = new Date().toISOString();
    const version = formData.version !== undefined ? formData.version : 0.1;
    
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .insert({
        id: formId,
        title: formData.title,
        description: formData.description || '',
        category: formData.category,
        schema_user: formData.schema_user || {},
        schema_non_financial: formData.schema_non_financial || {},
        schema_financial: formData.schema_financial || {},
        schema_document: formData.schema_document || {},
        schema_approver: formData.schema_approver || {},
        status: formData.status || 'draft',
        created_by: formData.created_by || 'system',
        created_at: formData.created_at || currentTimestamp,
        updated_at: formData.updated_at || currentTimestamp,
        version
      })
      .select('id, title, category, created_at, version')
      .single();
    
    if (error) {
      console.error('Error creating form:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true, data: data || { id: formId } };
  } catch (error) {
    console.error('Error in createForm:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Update an existing form
 * @param id Form ID to update
 * @param formData Updated form data
 * @returns Updated form data
 */
export async function updateForm(id: string, formData: Partial<FormData>) {
  try {
    if (!id) {
      return { success: false, error: 'Form ID is required' };
    }
    
    // Check if form exists
    const existingForm = await getFormById(id);
    if (!existingForm.success) {
      return existingForm;
    }
    
    const updateData: any = {
      updated_at: new Date().toISOString()
    };
    
    // Add fields to update
    if (formData.title !== undefined) updateData.title = formData.title;
    if (formData.description !== undefined) updateData.description = formData.description;
    if (formData.category !== undefined) updateData.category = formData.category;
    if (formData.schema_user !== undefined) updateData.schema_user = formData.schema_user;
    if (formData.schema_non_financial !== undefined) updateData.schema_non_financial = formData.schema_non_financial;
    if (formData.schema_financial !== undefined) updateData.schema_financial = formData.schema_financial;
    if (formData.schema_document !== undefined) updateData.schema_document = formData.schema_document;
    if (formData.schema_approver !== undefined) updateData.schema_approver = formData.schema_approver;
    if (formData.status !== undefined) updateData.status = formData.status;
    if (formData.version !== undefined) updateData.version = formData.version;
    
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .update(updateData)
      .eq('id', id)
      .select('id, title, category, updated_at, version')
      .single();
    
    if (error) {
      console.error('Error updating form:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('Error in updateForm:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Delete a form (soft delete by setting status to 'deleted')
 * @param id Form ID to delete
 * @returns Success status
 */
export async function deleteForm(id: string) {
  try {
    if (!id) {
      return { success: false, error: 'Form ID is required' };
    }
    
    // Check if form exists
    const existingForm = await getFormById(id);
    if (!existingForm.success) {
      return existingForm;
    }
    
    // Soft delete by setting status to 'deleted'
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .update({
        status: 'deleted',
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select('id')
      .single();
    
    if (error) {
      console.error('Error deleting form:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true, data: { id } };
  } catch (error) {
    console.error('Error in deleteForm:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
}

/**
 * Hard delete a form (permanently remove from database)
 * Use with caution
 * @param id Form ID to permanently delete
 * @returns Success status
 */
export async function hardDeleteForm(id: string) {
  try {
    if (!id) {
      return { success: false, error: 'Form ID is required' };
    }
    
    const { data, error } = await supabaseAdmin
      .from('dnexforms.forms')
      .delete()
      .eq('id', id)
      .select('id')
      .single();
    
    if (error) {
      console.error('Error hard deleting form:', error);
      return { success: false, error: error.message };
    }
    
    return { success: true, data: { id } };
  } catch (error) {
    console.error('Error in hardDeleteForm:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    };
  }
} 