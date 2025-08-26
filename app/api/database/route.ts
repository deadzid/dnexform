import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    // Get tables directly from dnexforms schema
    const { data: tables, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('tables')
      .select(`
        table_name,
        column_count:columns(count),
        has_primary_key:table_constraints(count)
      `)
      .eq('table_schema', 'dnexforms')
      .order('table_name');

    if (error) {
      throw new Error(error.message || 'Failed to fetch tables');
    }

    if (!Array.isArray(tables)) {
      throw new Error('Invalid response format from database');
    }

    // Get row counts for each table
    const tableStats = await Promise.all(tables.map(async (table: any) => {
      try {
        const { count, error: countError } = await supabaseAdmin
          .schema('dnexforms')
          .from(table.table_name)
          .select('*', { count: 'exact', head: true });

        // Get constraint info
        const { data: constraints, error: constraintError } = await supabaseAdmin
          .schema('dnexforms')
          .from('table_constraints')
          .select('constraint_type')
          .eq('table_name', table.table_name);

        const primaryKeys = constraints?.filter(c => c.constraint_type === 'PRIMARY KEY').length || 0;
        const foreignKeys = constraints?.filter(c => c.constraint_type === 'FOREIGN KEY').length || 0;

        return {
          table_name: table.table_name,
          row_count: countError ? 0 : (count || 0),
          column_count: parseInt(table.column_count || '0'),
          has_primary_key: primaryKeys > 0,
          foreign_keys: foreignKeys
        };
      } catch (error) {
        console.error(`Error getting stats for table ${table.table_name}:`, error);
        return {
          table_name: table.table_name,
          row_count: 0,
          column_count: 0,
          has_primary_key: false,
          foreign_keys: 0,
          error: 'Failed to get table stats'
        };
      }
    }));

    // Get database info
    const { data: dbInfo, error: dbError } = await supabaseAdmin
      .schema('dnexforms')
      .from('database_info')
      .select('database_name, version')
      .single();

    const status = {
      database_name: dbInfo?.database_name || 'Unknown',
      version: dbInfo?.version || 'PostgreSQL',
      table_count: tableStats.length
    };

    return NextResponse.json({
      stats: tableStats,
      status
    });
  } catch (error) {
    console.error('Error fetching database info:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch database information' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { tableName } = await request.json();

    // Get column info directly from dnexforms schema
    const { data: columns, error: columnError } = await supabaseAdmin
      .schema('dnexforms')
      .from('columns')
      .select('column_name, data_type, is_nullable, column_default')
      .eq('table_name', tableName)
      .order('ordinal_position');

    if (columnError) {
      throw new Error(columnError.message || 'Failed to fetch column information');
    }

    if (!Array.isArray(columns)) {
      throw new Error('Invalid response format from database');
    }

    return NextResponse.json({ columns });
  } catch (error) {
    console.error('Error fetching column info:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch column information' },
      { status: 500 }
    );
  }
} 