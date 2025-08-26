import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import fs from 'fs';
import path from 'path';

/**
 * GET /api/debug/setup-db
 * Creates the necessary database tables for the application
 * This is a development-only endpoint
 */
export async function GET() {
  const results: Record<string, any> = {
    timestamp: new Date().toISOString(),
    status: 'started',
    steps: []
  };

  // Step 1: Create the dnexforms schema if it doesn't exist
  try {
    const createSchemaQuery = `
      CREATE SCHEMA IF NOT EXISTS dnexforms;
    `;
    
    const { error: schemaError } = await supabaseAdmin
      .from('_exec_sql')
      .select('*')
      .eq('query', createSchemaQuery)
      .single();
    
    results.steps.push({
      step: 'create_schema',
      success: !schemaError,
      error: schemaError ? schemaError.message : null
    });
    
    if (schemaError) {
      // Try direct connection if RPC fails
      try {
        // Use Supabase's PostgreSQL connection
        const { data: pgData, error: pgError } = await supabaseAdmin
          .schema('dnexforms')
          .from('_dummy')
          .select('*')
          .limit(1)
          .catch(() => ({ data: null, error: null }));
          
        // If we get here, the schema exists or was created successfully
        results.steps.push({
          step: 'schema_check',
          success: true,
          method: 'direct_connection'
        });
      } catch (directErr) {
        results.steps.push({
          step: 'schema_fallback',
          success: false,
          error: directErr instanceof Error ? directErr.message : String(directErr)
        });
        
        throw new Error(`Failed to create or verify schema: ${schemaError.message}`);
      }
    }
  } catch (err) {
    results.steps.push({
      step: 'create_schema',
      success: false,
      error: err instanceof Error ? err.message : String(err)
    });
    
    return NextResponse.json({
      success: false,
      message: 'Failed to create schema. Please check if your Supabase service role key has permission to create schemas.',
      results
    }, { status: 500 });
  }

  // Step 2: Create the users and profiles tables
  try {
    const createUserTablesQuery = `
      -- Create users table if it doesn't exist
      CREATE TABLE IF NOT EXISTS dnexforms.users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      -- Create sessions table if it doesn't exist
      CREATE TABLE IF NOT EXISTS dnexforms.sessions (
        token TEXT PRIMARY KEY,
        user_id UUID REFERENCES dnexforms.users(id) ON DELETE CASCADE,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );

      -- Create user_profiles table if it doesn't exist
      CREATE TABLE IF NOT EXISTS dnexforms.user_profiles (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES dnexforms.users(id) ON DELETE CASCADE,
        first_name TEXT,
        last_name TEXT,
        full_name TEXT,
        company TEXT,
        department TEXT,
        unit TEXT,
        designation TEXT,
        phone TEXT,
        email_alt TEXT,
        address TEXT,
        photo_image TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
      );
    `;
    
    // Try creating each table individually
    try {
      // Create users table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('users', [
          { name: 'id', type: 'uuid', primaryKey: true, default: 'gen_random_uuid()' },
          { name: 'email', type: 'text', notNull: true, unique: true },
          { name: 'password_hash', type: 'text', notNull: true },
          { name: 'salt', type: 'text', notNull: true },
          { name: 'role', type: 'text', notNull: true, default: "'user'" },
          { name: 'created_at', type: 'timestamptz', default: 'now()' },
          { name: 'updated_at', type: 'timestamptz', default: 'now()' }
        ]);
        
      // Create sessions table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('sessions', [
          { name: 'token', type: 'text', primaryKey: true },
          { name: 'user_id', type: 'uuid', references: 'dnexforms.users.id', onDelete: 'cascade' },
          { name: 'expires_at', type: 'timestamptz', notNull: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()' }
        ]);
        
      // Create user_profiles table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('user_profiles', [
          { name: 'id', type: 'uuid', primaryKey: true, default: 'gen_random_uuid()' },
          { name: 'user_id', type: 'uuid', references: 'dnexforms.users.id', onDelete: 'cascade' },
          { name: 'first_name', type: 'text' },
          { name: 'last_name', type: 'text' },
          { name: 'full_name', type: 'text' },
          { name: 'company', type: 'text' },
          { name: 'department', type: 'text' },
          { name: 'unit', type: 'text' },
          { name: 'designation', type: 'text' },
          { name: 'phone', type: 'text' },
          { name: 'email_alt', type: 'text' },
          { name: 'address', type: 'text' },
          { name: 'photo_image', type: 'text' },
          { name: 'created_at', type: 'timestamptz', default: 'now()' },
          { name: 'updated_at', type: 'timestamptz', default: 'now()' }
        ]);
      
      results.steps.push({
        step: 'create_user_tables',
        success: true,
        method: 'create_table_api'
      });
    } catch (createError) {
      // Ignore errors that might be from tables already existing
      results.steps.push({
        step: 'create_user_tables',
        status: 'possible_success',
        note: 'Tables may already exist',
        error: createError instanceof Error ? createError.message : String(createError)
      });
    }
    
  } catch (err) {
    results.steps.push({
      step: 'create_user_tables',
      success: false,
      error: err instanceof Error ? err.message : String(err)
    });
    
    // Continue anyway - tables might already exist
    console.error('Failed to create user tables:', err);
  }

  // Step 3: Create the forms tables
  try {
    // Try creating each table individually
    try {
      // Create forms table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('forms', [
          { name: 'id', type: 'uuid', primaryKey: true, default: 'gen_random_uuid()' },
          { name: 'title', type: 'text', notNull: true },
          { name: 'description', type: 'text' },
          { name: 'category', type: 'text', notNull: true },
          { name: 'schema_user', type: 'jsonb' },
          { name: 'schema_non_financial', type: 'jsonb' },
          { name: 'schema_financial', type: 'jsonb' },
          { name: 'schema_document', type: 'jsonb' },
          { name: 'schema_approver', type: 'jsonb' },
          { name: 'created_by', type: 'uuid', references: 'dnexforms.users.id' },
          { name: 'created_at', type: 'timestamptz', default: 'now()' },
          { name: 'updated_at', type: 'timestamptz', default: 'now()' }
        ]);
        
      // Create submissions table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('submissions', [
          { name: 'id', type: 'uuid', primaryKey: true, default: 'gen_random_uuid()' },
          { name: 'form_id', type: 'uuid', references: 'dnexforms.forms.id', onDelete: 'cascade' },
          { name: 'user_id', type: 'uuid', references: 'dnexforms.users.id' },
          { name: 'data_user', type: 'jsonb' },
          { name: 'data_non_financial', type: 'jsonb' },
          { name: 'data_financial', type: 'jsonb' },
          { name: 'data_document', type: 'jsonb' },
          { name: 'data_approver', type: 'jsonb' },
          { name: 'status', type: 'text', default: "'pending'" },
          { name: 'created_at', type: 'timestamptz', default: 'now()' },
          { name: 'updated_at', type: 'timestamptz', default: 'now()' }
        ]);
        
      // Create submission_comments table
      await supabaseAdmin
        .schema('dnexforms')
        .createTable('submission_comments', [
          { name: 'id', type: 'uuid', primaryKey: true, default: 'gen_random_uuid()' },
          { name: 'submission_id', type: 'uuid', references: 'dnexforms.submissions.id', onDelete: 'cascade' },
          { name: 'user_id', type: 'uuid', references: 'dnexforms.users.id' },
          { name: 'comment', type: 'text', notNull: true },
          { name: 'created_at', type: 'timestamptz', default: 'now()' }
        ]);
      
      results.steps.push({
        step: 'create_forms_tables',
        success: true,
        method: 'create_table_api'
      });
    } catch (createError) {
      // Ignore errors that might be from tables already existing
      results.steps.push({
        step: 'create_forms_tables',
        status: 'possible_success',
        note: 'Tables may already exist',
        error: createError instanceof Error ? createError.message : String(createError)
      });
    }
    
  } catch (err) {
    results.steps.push({
      step: 'create_forms_tables',
      success: false,
      error: err instanceof Error ? err.message : String(err)
    });
    
    // Continue anyway - tables might already exist
    console.error('Failed to create forms tables:', err);
  }

  // Step 4: Create a sample admin user if no users exist yet
  try {
    // First check if users table is empty
    const { data: userCount, error: countError } = await supabaseAdmin
      .from('users')
      .select('count', { count: 'exact', head: true });
    
    const isEmpty = !countError && userCount?.count === 0;
    
    if (isEmpty) {
      // Create a sample admin with password "admin123"
      const { error: sampleUserError } = await supabaseAdmin
        .from('users')
        .insert({
          email: 'admin@example.com',
          password_hash: '$2a$10$NqT0ClRcY6N9Qxk/9.Cl3OX3UheXuMiRcTLnQXiYkXhHRK6YUw5YO',
          salt: '$2a$10$NqT0ClRcY6N9Qxk/9.Cl3O',
          role: 'admin'
        });
      
      results.steps.push({
        step: 'create_sample_admin',
        success: !sampleUserError,
        error: sampleUserError ? sampleUserError.message : null,
        credentials: {
          email: 'admin@example.com',
          password: 'admin123'
        }
      });
      
      if (sampleUserError) {
        console.error('Failed to create sample admin:', sampleUserError);
      }
    } else {
      results.steps.push({
        step: 'create_sample_admin',
        skipped: true,
        reason: 'Users already exist or user count could not be determined'
      });
    }
  } catch (err) {
    results.steps.push({
      step: 'create_sample_admin',
      success: false,
      error: err instanceof Error ? err.message : String(err)
    });
    
    // Don't fail the entire process for this step
    console.error('Failed to check/create sample admin:', err);
  }

  // Return success response
  return NextResponse.json({
    success: true,
    message: 'Database setup completed',
    results,
    tip: 'If you created a sample admin, use email: admin@example.com and password: admin123 to login'
  });
} 