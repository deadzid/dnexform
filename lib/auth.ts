import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { supabaseAdmin } from './supabaseAdmin';
import { v4 as uuidv4 } from 'uuid';

/**
 * Hashes a password using Node.js crypto.scrypt with a random salt.
 * @param password - The plaintext password
 * @returns An object with the salt and hashed password (hex encoded)
 */
export async function hashPassword(password: string): Promise<{ salt: string; hash: string }> {
  try {
    console.log('hashPassword called');
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
    console.log('Generated salt:', salt, 'hash:', hash);
  return { salt, hash };
  } catch (err) {
    console.error('Error in hashPassword:', err);
    return { salt: '', hash: '' };
  }
}

/**
 * Verifies a password against a hash and salt using Node.js crypto.scrypt.
 * @param password - The plaintext password
 * @param hash - The hashed password (hex encoded)
 * @param salt - The salt used for hashing
 * @returns True if the password matches, false otherwise
 */
export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  const hashBuffer = Buffer.from(hash, 'hex');
  const verifyBuffer = scryptSync(password, salt, 64);
  return timingSafeEqual(hashBuffer, verifyBuffer);
}

/**
 * Creates a new session for a user and returns the session token.
 * @param userId - The user's UUID
 * @param expiresInDays - Number of days until session expires (default: 7)
 * @returns The session token
 */
export async function createSession(userId: string, expiresInDays = 7): Promise<string> {
  try {
    const token = uuidv4();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);
    
    console.log(`Creating session for user ${userId} with token ${token}`);
    
    // Use the RPC function to create session atomically
    const { error } = await supabaseAdmin.schema('dnexforms').rpc('create_user_session', {
      p_token: token,
      p_user_id: userId,
      p_expires_at: expiresAt.toISOString()
    });

    if (error) {
      console.error('Session creation error:', error);
      throw new Error(`Failed to create session: ${error.message}`);
    }
    
    console.log(`Successfully created session for user ${userId}`);
    return token;
  } catch (err) {
    console.error('Session creation exception:', err);
    throw new Error(`Failed to create session: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * Gets a user from a session token.
 * @param token - The session token
 * @returns The user object or null if session is invalid or expired
 */
export async function getUserFromSession(token: string) {
  try {
    console.log(`Looking for session with token: ${token.substring(0, 8)}...`);
    
    // Get session from dnexforms.users_sessions table
    const { data: session, error: sessionError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
          .select('user_id, expires_at')
          .eq('token', token)
          .single();
          
    if (sessionError || !session) {
      console.error('Session lookup error:', sessionError);
      return null;
    }
    
    // Check if session is expired
    const now = new Date();
    const expiresAt = new Date(session.expires_at);
    if (expiresAt < now) {
      console.log('Session expired for token:', token.substring(0, 8));
      
      // Delete expired session
          await supabaseAdmin
        .schema('dnexforms')
        .from('users_sessions')
            .delete()
            .eq('token', token);
      
      return null;
    }
    
    // Get user from dnexforms.users table
    const { data: user, error: userError } = await supabaseAdmin
      .schema('dnexforms')
      .from('users')
          .select('*')
          .eq('id', session.user_id)
          .single();
          
    if (userError || !user) {
      console.error('User lookup error:', userError);
      return null;
    }
    
    console.log(`User found: ${user.email} with role: ${user.role}`);
    return user;
  } catch (err) {
    console.error('getUserFromSession error:', err);
    return null;
  }
}

/**
 * Validates a session token and extends expiry if valid.
 * @param token - The session token
 * @returns Object with isValid flag and user data if valid
 */
export async function validateSession(token: string) {
  try {
    const user = await getUserFromSession(token);
    
    if (!user) {
      return { isValid: false, user: null };
    }
    
    // Extend session expiry (optional - only if you want to implement sliding sessions)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Extend for another 7 days
    
    // Update session expiry in dnexforms.users_sessions table
        const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
          .update({ expires_at: expiresAt.toISOString() })
          .eq('token', token);
          
    if (error) {
      console.warn('Could not update session expiry:', error);
    } else {
      console.log('Updated session expiry successfully');
    }
    
    return { isValid: true, user };
  } catch (err) {
    console.error('Session validation error:', err);
    return { isValid: false, user: null };
  }
}

/**
 * Invalidates a session (logs out).
 * @param token - The session token to invalidate
 * @returns True if successful, false otherwise
 */
export async function invalidateSession(token: string): Promise<boolean> {
  try {
    // Delete the session from dnexforms.users_sessions table
        const { error } = await supabaseAdmin
      .schema('dnexforms')
      .from('users_sessions')
          .delete()
          .eq('token', token);
          
    if (error) {
      console.error('Error deleting session:', error);
      return false;
    }
    
    console.log('Session deleted successfully');
    return true;
  } catch (err) {
    console.error('Session invalidation error:', err);
    return false;
  }
}

/**
 * Checks if a user has the required role.
 * @param user - The user object
 * @param role - The required role
 * @returns True if the user has the role, false otherwise
 */
export function requireRole(user: { role: string }, role: string): boolean {
  return user.role === role;
} 