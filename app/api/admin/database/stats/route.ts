import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function GET() {
  try {
    console.log('Fetching tables from information schema...');
    // Get list of tables in the dnexforms schema
    const { data: tables, error: tablesError } = await supabaseAdmin
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'dnexforms')
      .neq('table_name', 'spatial_ref_sys'); // Exclude system tables

    if (tablesError) {
      console.error('Error fetching tables:', tablesError);
      throw new Error(`Failed to get tables: ${tablesError.message}`);
    }

    console.log('Found tables:', tables);

    if (!tables || tables.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        message: 'No tables found in schema'
      });
    }

    // Get stats for each table using our helper function
    console.log('Fetching stats for tables...');
    const tableStats = await Promise.all(
      tables.map(async ({ table_name }) => {
        console.log(`Getting stats for table: ${table_name}`);
        const { data: stats, error: statsError } = await supabaseAdmin
          .rpc('get_table_stats', {
            schema_name: 'dnexforms',
            table_name: table_name
          });

        if (statsError) {
          console.error(`Failed to get stats for table ${table_name}:`, statsError);
          return null;
        }

        console.log(`Stats for ${table_name}:`, stats);
        return stats;
      })
    );

    // Filter out any failed stats and format response
    const validStats = tableStats.filter(Boolean);

    return NextResponse.json({
      success: true,
      data: validStats,
      message: 'Successfully retrieved table statistics'
    });

  } catch (error) {
    console.error('Error getting database stats:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get database statistics',
      details: error instanceof Error ? error.stack : undefined,
      message: 'Failed to get database statistics'
    }, { status: 500 });
  }
} 