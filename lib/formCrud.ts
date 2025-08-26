import { executeDirectQuery } from './database';
import { v4 as uuidv4 } from 'uuid';

/**
 * FormCRUD: A utility module for form CRUD operations using SQL queries
 * Since SQL queries work even when the Supabase clients fail, this ensures reliable
 * database operations for forms.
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
}

/**
 * Retrieve all forms from the database
 * @param category Optional category filter
 * @returns List of forms
 */
export async function getAllForms(category?: string) {
  try {
    let query = `
      SELECT 
        id, 
        title, 
        description, 
        category, 
        status,
        created_at,
        updated_at
      FROM 
        dnexforms.forms
    `;
    
    if (category) {
      query += ` WHERE category = '${category}' AND (status = 'active' OR status IS NULL)`;
    } else {
      query += ` WHERE status = 'active' OR status IS NULL`;
    }
    
    query += ` ORDER BY title`;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error retrieving forms:', result.error || result.message);
      return { success: false, error: result.error || result.message };
    }
    
    return { success: true, data: result.data };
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
    
    const query = `
      SELECT 
        id, 
        title, 
        description, 
        category,
        schema_user,
        schema_non_financial,
        schema_financial,
        schema_document,
        schema_approver, 
        status,
        created_by,
        created_at,
        updated_at
      FROM 
        dnexforms.forms
      WHERE 
        id = '${id}'
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error retrieving form by ID:', result.error || result.message);
      return { success: false, error: result.error || result.message };
    }
    
    if (!result.data || result.data.length === 0) {
      return { success: false, error: 'Form not found' };
    }
    
    return { success: true, data: result.data[0] };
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
    
    const query = `
      SELECT 
        id, 
        status
      FROM 
        dnexforms.forms
      WHERE 
        id = '${id}'
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error retrieving form status:', result.error || result.message);
      return { success: false, error: result.error || result.message };
    }
    
    if (!result.data || result.data.length === 0) {
      return { success: false, error: 'Form not found' };
    }
    
    return { 
      success: true, 
      data: { 
        id: result.data[0].id,
        status: result.data[0].status || 'active' 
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
    
    // Sanitize JSON fields to ensure they're valid JSON strings
    const schemaUser = formData.schema_user ? 
      JSON.stringify(formData.schema_user) : JSON.stringify({});
    
    const schemaNonFinancial = formData.schema_non_financial ? 
      JSON.stringify(formData.schema_non_financial) : JSON.stringify({});
    
    const schemaFinancial = formData.schema_financial ? 
      JSON.stringify(formData.schema_financial) : JSON.stringify({});
    
    const schemaDocument = formData.schema_document ? 
      JSON.stringify(formData.schema_document) : JSON.stringify({});
    
    const schemaApprover = formData.schema_approver ? 
      JSON.stringify(formData.schema_approver) : JSON.stringify({});

    const query = `
      INSERT INTO dnexforms.forms (
        id, 
        title, 
        description, 
        category,
        schema_user,
        schema_non_financial,
        schema_financial,
        schema_document,
        schema_approver,
        status,
        created_by,
        created_at,
        updated_at
      ) VALUES (
        '${formId}',
        '${formData.title.replace(/'/g, "''")}',
        '${formData.description ? formData.description.replace(/'/g, "''") : ''}',
        '${formData.category}',
        '${schemaUser}',
        '${schemaNonFinancial}',
        '${schemaFinancial}',
        '${schemaDocument}',
        '${schemaApprover}',
        '${formData.status || 'active'}',
        '${formData.created_by || 'system'}',
        '${formData.created_at || currentTimestamp}',
        '${formData.updated_at || currentTimestamp}'
      )
      RETURNING id, title, category, created_at
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error creating form:', result.error || result.message);
      return { success: false, error: result.error || result.message };
    }
    
    return { success: true, data: result.data?.[0] || { id: formId } };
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
    
    // Build SET clause for SQL query
    const updateFields: string[] = [];
    const currentTimestamp = new Date().toISOString();
    
    if (formData.title !== undefined) {
      updateFields.push(`title = '${formData.title.replace(/'/g, "''")}'`);
    }
    
    if (formData.description !== undefined) {
      updateFields.push(`description = '${formData.description.replace(/'/g, "''")}'`);
    }
    
    if (formData.category !== undefined) {
      updateFields.push(`category = '${formData.category}'`);
    }
    
    if (formData.schema_user !== undefined) {
      updateFields.push(`schema_user = '${JSON.stringify(formData.schema_user)}'`);
    }
    
    if (formData.schema_non_financial !== undefined) {
      updateFields.push(`schema_non_financial = '${JSON.stringify(formData.schema_non_financial)}'`);
    }
    
    if (formData.schema_financial !== undefined) {
      updateFields.push(`schema_financial = '${JSON.stringify(formData.schema_financial)}'`);
    }
    
    if (formData.schema_document !== undefined) {
      updateFields.push(`schema_document = '${JSON.stringify(formData.schema_document)}'`);
    }
    
    if (formData.schema_approver !== undefined) {
      updateFields.push(`schema_approver = '${JSON.stringify(formData.schema_approver)}'`);
    }
    
    if (formData.status !== undefined) {
      updateFields.push(`status = '${formData.status}'`);
    }
    
    // Always update the updated_at timestamp
    updateFields.push(`updated_at = '${currentTimestamp}'`);
    
    if (updateFields.length === 0) {
      return { success: false, error: 'No fields to update' };
    }
    
    const query = `
      UPDATE dnexforms.forms
      SET ${updateFields.join(', ')}
      WHERE id = '${id}'
      RETURNING id, title, category, updated_at
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error updating form:', result.error || result.message);
      return { success: false, error: result.error || result.message };
    }
    
    return { success: true, data: result.data?.[0] };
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
    const query = `
      UPDATE dnexforms.forms
      SET 
        status = 'deleted',
        updated_at = '${new Date().toISOString()}'
      WHERE id = '${id}'
      RETURNING id
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error deleting form:', result.error || result.message);
      return { success: false, error: result.error || result.message };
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
    
    const query = `
      DELETE FROM dnexforms.forms
      WHERE id = '${id}'
      RETURNING id
    `;
    
    const result = await executeDirectQuery(query);
    
    if (result.error || !result.success) {
      console.error('Error hard deleting form:', result.error || result.message);
      return { success: false, error: result.error || result.message };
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