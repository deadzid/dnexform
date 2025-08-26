import { NextRequest, NextResponse } from 'next/server';
import * as FormCrud from '@/lib/formCrud';
import { executeDirectQuery } from '@/lib/database';
import { v4 as uuidv4 } from 'uuid';

/**
 * API endpoint for testing CRUD operations on database tables
 * Allows executing create, read, update, and delete operations
 * for debugging purposes across multiple tables
 */
export async function POST(request: NextRequest) {
  let reqOperation = '';
  
  try {
    const body = await request.json();
    const { operation, table = 'forms', data } = body;
    reqOperation = operation;
    
    if (!operation) {
      return NextResponse.json({
        success: false,
        message: 'Operation is required'
      }, { status: 400 });
    }
    
    // For operations that require an ID
    if (['read', 'update', 'delete', 'check-status'].includes(operation) && (!data || !data.id)) {
      return NextResponse.json({
        success: false,
        message: 'ID is required for this operation'
      }, { status: 400 });
    }
    
    // For create operations
    if (operation === 'create' && !data) {
      return NextResponse.json({
        success: false,
        message: 'Data is required for create operation'
      }, { status: 400 });
    }
    
    let result;
    
    // Handle forms table with the existing FormCrud module
    if (table === 'forms') {
      switch (operation) {
        case 'create':
          result = await FormCrud.createForm(data);
          break;
          
        case 'read':
          if (data.id) {
            result = await FormCrud.getFormById(data.id);
          } else if (data.category) {
            result = await FormCrud.getAllForms(data.category);
          } else {
            result = await FormCrud.getAllForms();
          }
          break;
          
        case 'update':
          result = await FormCrud.updateForm(data.id, data);
          break;
          
        case 'delete':
          if (data.hard === true) {
            result = await FormCrud.hardDeleteForm(data.id);
          } else {
            result = await FormCrud.deleteForm(data.id);
          }
          break;
          
        case 'check-status':
          result = await FormCrud.getFormStatus(data.id);
          break;
          
        default:
          return NextResponse.json({
            success: false,
            message: `Unknown operation: ${operation}`
          }, { status: 400 });
      }
    } 
    // For other tables, use direct SQL queries
    else {
      result = await executeTableOperation(table, operation, data);
    }
    
    return NextResponse.json({
      success: result.success,
      data: result.data,
      operation,
      table,
      message: result.success ? `${operation} operation successful on ${table}` : result.error
    });
  } catch (err) {
    console.error('Error in CRUD test:', err);
    return NextResponse.json({
      success: false,
      message: err instanceof Error ? err.message : 'Unknown error',
      operation: reqOperation
    }, { status: 500 });
  }
}

/**
 * Execute a CRUD operation on any table using direct SQL queries
 */
async function executeTableOperation(table: string, operation: string, data: any) {
  try {
    // Sanitize table name to prevent SQL injection
    const sanitizedTable = table.replace(/[^a-zA-Z0-9_]/g, '');
    
    switch (operation) {
      case 'create': {
        // Extract fields and values
        const fields = Object.keys(data).filter(key => data[key] !== undefined);
        
        if (fields.length === 0) {
          return { success: false, error: 'No valid fields provided' };
        }
        
        // Generate an ID if not provided
        if (!data.id) {
          data.id = uuidv4();
        }
        
        // Prepare values for SQL
        const values = fields.map(field => {
          const value = data[field];
          
          if (value === null) {
            return 'NULL';
          } else if (typeof value === 'object') {
            return `'${JSON.stringify(value).replace(/'/g, "''")}'`;
          } else if (typeof value === 'string') {
            return `'${value.replace(/'/g, "''")}'`;
          } else {
            return value;
          }
        });
        
        const query = `
          INSERT INTO dnexforms.${sanitizedTable} (
            ${fields.join(', ')}
          ) VALUES (
            ${values.join(', ')}
          )
          RETURNING id
        `;
        
        const result = await executeDirectQuery(query);
        return {
          success: result.success,
          data: result.data?.[0] || { id: data.id },
          error: result.error
        };
      }
      
      case 'read': {
        let query;
        
        // If specific ID is provided, get that record
        if (data.id) {
          query = `
            SELECT *
            FROM dnexforms.${sanitizedTable}
            WHERE id = '${data.id.replace(/'/g, "''")}'
          `;
        } 
        // Otherwise, get all records (with a limit)
        else {
          query = `
            SELECT *
            FROM dnexforms.${sanitizedTable}
            LIMIT 100
          `;
        }
        
        const result = await executeDirectQuery(query);
        return {
          success: result.success,
          data: result.data,
          error: result.error
        };
      }
      
      case 'update': {
        // Extract fields to update
        const updateFields = Object.keys(data)
          .filter(key => key !== 'id' && data[key] !== undefined)
          .map(field => {
            const value = data[field];
            
            if (value === null) {
              return `${field} = NULL`;
            } else if (typeof value === 'object') {
              return `${field} = '${JSON.stringify(value).replace(/'/g, "''")}'`;
            } else if (typeof value === 'string') {
              return `${field} = '${value.replace(/'/g, "''")}'`;
            } else {
              return `${field} = ${value}`;
            }
          });
        
        if (updateFields.length === 0) {
          return { success: false, error: 'No fields to update' };
        }
        
        const query = `
          UPDATE dnexforms.${sanitizedTable}
          SET ${updateFields.join(', ')}
          WHERE id = '${data.id.replace(/'/g, "''")}'
          RETURNING id
        `;
        
        const result = await executeDirectQuery(query);
        return {
          success: result.success,
          data: result.data?.[0],
          error: result.error
        };
      }
      
      case 'delete': {
        // Check if this is a hard delete or soft delete
        if (data.hard === true) {
          const query = `
            DELETE FROM dnexforms.${sanitizedTable}
            WHERE id = '${data.id.replace(/'/g, "''")}'
            RETURNING id
          `;
          
          const result = await executeDirectQuery(query);
          return {
            success: result.success,
            data: result.data?.[0] || { id: data.id },
            error: result.error
          };
        } 
        // For soft delete, try to update the status field
        else {
          const query = `
            UPDATE dnexforms.${sanitizedTable}
            SET status = 'deleted', updated_at = NOW()
            WHERE id = '${data.id.replace(/'/g, "''")}'
            RETURNING id
          `;
          
          const result = await executeDirectQuery(query);
          return {
            success: result.success,
            data: result.data?.[0] || { id: data.id },
            error: result.error
          };
        }
      }
      
      case 'check-status': {
        const query = `
          SELECT id, status
          FROM dnexforms.${sanitizedTable}
          WHERE id = '${data.id.replace(/'/g, "''")}'
        `;
        
        const result = await executeDirectQuery(query);
        
        if (!result.success) {
          return { success: false, error: result.error };
        }
        
        if (!result.data || result.data.length === 0) {
          return { success: false, error: 'Record not found' };
        }
        
        return {
          success: true,
          data: {
            id: result.data[0].id,
            status: result.data[0].status || 'active'
          }
        };
      }
      
      default:
        return { success: false, error: `Unknown operation: ${operation}` };
    }
  } catch (error) {
    console.error(`Error in executeTableOperation (${table}, ${operation}):`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
} 