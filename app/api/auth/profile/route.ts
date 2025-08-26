import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromSession } from '@/lib/auth';
import { DB_TABLES } from '@/lib/database';

/**
 * GET /api/auth/profile
 * Returns the user profile information for the authenticated user
 */
export async function GET(req: NextRequest) {
  const debug: Record<string, any> = {
    timestamp: new Date().toISOString(),
    env: {
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Missing",
      service_key: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Set" : "Missing",
    }
  };

  try {
    // Get the session token from the cookie
    const token = req.cookies.get('session_token')?.value;
    debug.token = token ? `${token.substring(0, 5)}...` : null; // Log first 5 chars for debugging
    
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        message: 'Authentication required',
        debug
      }, { status: 401 });
    }
    
    // Get the user from the session
    const user = await getUserFromSession(token);
    debug.user_found = !!user;
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid or expired session',
        debug
      }, { status: 401 });
    }

    // Add minimal user info to debug data
    debug.user_info = {
      id: user.id,
      role: user.role,
      email_domain: user.email ? user.email.split('@')[1] : null
    };
    
    // Now try to fetch user profile data
    let profileData = null;
    let profileError = null;
    
    try {
      // First try to get the profile using the schema-qualified table name
      const result = await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      profileData = result.data;
      profileError = result.error;
      
      debug.profile_query = {
        method: 'direct_query',
        success: !result.error,
        error_code: result.error?.code
      };
    } catch (e) {
      debug.profile_query_error = e instanceof Error ? e.message : String(e);
    }
    
    // Handle case where profile doesn't exist
    if (profileError && (profileError.code === 'PGRST116' || profileError.code === 'PGRST204')) {
      debug.profile_status = 'not_found';
      
      // Create an empty profile
      let newProfile = null;
      let createError = null;
      
      try {
        // Try to create a profile
        const result = await supabaseAdmin
          .schema('dnexforms')
          .from('users_profiles')
          .insert({
            user_id: user.id,
            first_name: '',
            last_name: '',
            company: '',
            department: '',
            unit: '',
            designation: '',
            phone: '',
            email_alt: '',
            address: '',
            photo_image: ''
          })
          .select()
          .single();
          
        newProfile = result.data;
        createError = result.error;
        
        debug.profile_creation = {
          method: 'direct_insert',
          success: !result.error,
          error_code: result.error?.code
        };
      } catch (e) {
        debug.profile_creation_error = e instanceof Error ? e.message : String(e);
        
        // Check if the user_profiles table exists
        try {
          const { error: tableError } = await supabaseAdmin
            .schema('dnexforms')
            .from('users_profiles')
            .select('id')
            .limit(1);
            
          if (tableError) {
            debug.table_check = {
              exists: false,
              error: tableError.message
            };
            
            // Return a dummy profile with setup_required flag
            return NextResponse.json({
              success: true,
              user: {
                id: user.id,
                email: user.email,
                role: user.role
              },
              profile: {
                first_name: '',
                last_name: '',
                company: '',
                department: '',
                unit: '',
                designation: '',
                phone: '',
                email_alt: '',
                address: '',
                photo_image: ''
              },
              message: 'Database setup required. Please run the database setup scripts.',
              setup_required: true,
              debug
            });
          }
        } catch (tableErr) {
          debug.table_check_error = tableErr instanceof Error ? tableErr.message : String(tableErr);
        }
      }
          
      if (createError) {
        debug.profile_creation_failed = true;
        
        // Create a dummy profile for the response if all attempts failed
        return NextResponse.json({
          success: true,
          message: 'Profile creation failed, using fallback data',
          user: {
            id: user.id,
            email: user.email,
            role: user.role
          },
          profile: {
            first_name: '',
            last_name: '',
            company: '',
            department: '',
            unit: '',
            designation: '',
            phone: '',
            email_alt: '',
            address: '',
            photo_image: ''
          },
          debug
        });
      }
        
      return NextResponse.json({
        success: true,
        message: 'New profile created',
        user: {
          id: user.id,
          email: user.email,
          role: user.role
        },
        profile: newProfile,
        debug
      });
    } else if (profileError) {
      debug.profile_error = profileError;
      
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to fetch user profile',
        error: profileError.message,
        debug
      }, { status: 500 });
    }
    
    // Get session info
    let sessionData = null;
    let sessionError = null;
    
    try {
      const result = await supabaseAdmin
        .from('sessions')
        .select('created_at, expires_at')
        .eq('token', token)
        .single();
        
      sessionData = result.data;
      sessionError = result.error;
      
      debug.session_query = {
        method: 'direct_query',
        success: !result.error,
        error_code: result.error?.code
      };
    } catch (e) {
      debug.session_query_error = e instanceof Error ? e.message : String(e);
    }
    
    // Return the combined data
    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
        updated_at: user.updated_at
      },
      profile: profileData,
      session: sessionError ? null : sessionData,
      debug
    });
    
  } catch (err) {
    console.error('Profile fetch error:', err);
    debug.unhandled_error = err instanceof Error ? {
      message: err.message,
      stack: err.stack
    } : String(err);
    
    return NextResponse.json({ 
      success: false, 
      message: 'Server error',
      error: err instanceof Error ? err.message : String(err),
      debug
    }, { status: 500 });
  }
}

/**
 * PUT /api/auth/profile
 * Updates the user profile information
 */
export async function PUT(req: NextRequest) {
  const debug: Record<string, any> = {
    timestamp: new Date().toISOString(),
    env: {
      supabase_url: process.env.NEXT_PUBLIC_SUPABASE_URL ? "Set" : "Missing",
      service_key: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Set" : "Missing",
    }
  };

  try {
    // Get the session token from the cookie
    const token = req.cookies.get('session_token')?.value;
    debug.token = token ? `${token.substring(0, 5)}...` : null;
    
    if (!token) {
      return NextResponse.json({ 
        success: false, 
        message: 'Authentication required',
        debug
      }, { status: 401 });
    }
    
    // Get the user from the session
    const user = await getUserFromSession(token);
    debug.user_found = !!user;
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid or expired session',
        debug
      }, { status: 401 });
    }
    
    // Add minimal user info to debug data
    debug.user_info = {
      id: user.id,
      role: user.role,
      email_domain: user.email ? user.email.split('@')[1] : null
    };
    
    // Get the updated profile data from the request
    const profileUpdate = await req.json();
    debug.update_data = { 
      fields_provided: Object.keys(profileUpdate),
      has_required_fields: 'first_name' in profileUpdate || 'last_name' in profileUpdate
    };
    
    // Ensure we don't overwrite the user_id or update protected fields
    delete profileUpdate.id;
    delete profileUpdate.user_id;
    delete profileUpdate.created_at;
    delete profileUpdate.updated_at;
    delete profileUpdate.embedded_vector;
    
    // Add/update the full_name field if first_name or last_name is provided
    if (profileUpdate.first_name || profileUpdate.last_name) {
      const firstName = profileUpdate.first_name || '';
      const lastName = profileUpdate.last_name || '';
      profileUpdate.full_name = `${firstName} ${lastName}`.trim();
    }
    
    // First check if a profile exists
    let profileExists = false;
    
    try {
      const { data: existingProfile, error: checkError } = await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
        
      profileExists = !!existingProfile;
      debug.profile_check = {
        exists: profileExists,
        error: checkError ? checkError.message : null
      };
    } catch (e) {
      debug.profile_check_error = e instanceof Error ? e.message : String(e);
    }
    
    let updatedProfile = null;
    let error = null;
    
    if (profileExists) {
      // Update the existing profile
      try {
        const { data, error: updateError } = await supabaseAdmin
          .schema('dnexforms')
          .from('users_profiles')
          .update(profileUpdate)
          .eq('user_id', user.id)
          .select()
          .single();
          
        updatedProfile = data;
        error = updateError;
        
        debug.profile_update = {
          success: !updateError,
          error: updateError ? updateError.message : null
        };
      } catch (e) {
        debug.profile_update_error = e instanceof Error ? e.message : String(e);
        error = e instanceof Error ? e : new Error(String(e));
      }
    } else {
      // Create a new profile
      try {
        const { data, error: createError } = await supabaseAdmin
          .schema('dnexforms')
          .from('users_profiles')
          .insert({
            user_id: user.id,
            ...profileUpdate
          })
          .select()
          .single();
          
        updatedProfile = data;
        error = createError;
        
        debug.profile_creation = {
          success: !createError,
          error: createError ? createError.message : null
        };
      } catch (e) {
        debug.profile_creation_error = e instanceof Error ? e.message : String(e);
        error = e instanceof Error ? e : new Error(String(e));
      }
    }
    
    if (error) {
      return NextResponse.json({ 
        success: false, 
        message: 'Failed to update user profile',
        error: error.message,
        debug
      }, { status: 500 });
    }
    
    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
      profile: updatedProfile,
      debug
    });
    
  } catch (err) {
    console.error('Profile update error:', err);
    debug.unhandled_error = err instanceof Error ? {
      message: err.message,
      stack: err.stack
    } : String(err);
    
    return NextResponse.json({ 
      success: false, 
      message: 'Server error',
      error: err instanceof Error ? err.message : String(err),
      debug
    }, { status: 500 });
  }
} 