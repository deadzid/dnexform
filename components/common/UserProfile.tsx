"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save, Edit, User, Phone, Mail, Building, Briefcase, MapPin, RefreshCcw, Check } from 'lucide-react';
import { themes, applyTheme } from '@/lib/themes';

interface UserProfileData {
  id?: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  company: string;
  department: string;
  unit: string;
  designation: string;
  phone: string;
  email_alt: string;
  address: string;
  photo_image?: string;
  theme?: string;
}

interface UserInfo {
  id: string;
  email: string;
  role: string;
  created_at?: string;
  updated_at?: string;
}

interface SessionInfo {
  created_at: string;
  expires_at: string;
}

/**
 * User Profile component that fetches and displays user profile information
 * Allows editing and saving of profile details
 */
const UserProfile = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupRequired, setSetupRequired] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [profile, setProfile] = useState<UserProfileData>({
    first_name: '',
    last_name: '',
    company: '',
    department: '',
    unit: '',
    designation: '',
    phone: '',
    email_alt: '',
    address: ''
  });
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [theme, setTheme] = useState('blue');
  const [pendingTheme, setPendingTheme] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const themeList = [
    { name: 'default', color: '#e5e7eb' },
    { name: 'blue', color: 'oklch(0.623 0.214 259.815)' },
    { name: 'green', color: 'oklch(0.723 0.219 149.579)' },
    { name: 'orange', color: 'oklch(0.75 0.22 50)' },
    { name: 'purple', color: 'oklch(0.6 0.22 300)' },
    { name: 'pink', color: 'oklch(0.75 0.22 340)' },
  ];

  // Function to fetch profile data
  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/auth/profile');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch profile');
      }
      
      if (data.success) {
        if (data.setup_required) {
          setSetupRequired(true);
        }
        
        setUser(data.user);
        setProfile(data.profile || {
          first_name: '',
          last_name: '',
          company: '',
          department: '',
          unit: '',
          designation: '',
          phone: '',
          email_alt: '',
          address: ''
        });
        setSession(data.session);
      } else {
        throw new Error(data.message || 'Failed to fetch profile data');
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while fetching your profile');
    } finally {
      setLoading(false);
    }
  };

  // Function to set up the database
  const setupDatabase = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/debug/setup-db');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to set up database');
      }
      
      if (data.success) {
        // Database setup was successful, now fetch the profile again
        setSetupRequired(false);
        await fetchProfile();
      } else {
        throw new Error(data.message || 'Database setup failed');
      }
    } catch (err) {
      console.error('Error setting up database:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while setting up the database');
    } finally {
      setLoading(false);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchProfile();
  }, []);

  // When profile is loaded, set theme from DB
  useEffect(() => {
    if (profile && profile.theme) {
      setTheme(profile.theme);
      setPendingTheme(null);
      applyTheme(profile.theme, document.documentElement.classList.contains('dark'));
    }
  }, [profile]);

  // Handle form input changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile(prev => ({ ...prev, [name]: value }));
  };

  // Save updated profile
  const handleSave = async () => {
    setSaving(true);
    
    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profile),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }
      
      if (data.success) {
        setProfile(data.profile);
        setEditMode(false);
      } else {
        throw new Error(data.message || 'Failed to update profile data');
      }
    } catch (err) {
      console.error('Error saving profile:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while saving your profile');
    } finally {
      setSaving(false);
    }
  };

  const handleThemeSelect = (t: string) => {
    setPendingTheme(t);
  };

  const saveThemeToDB = async () => {
    if (!pendingTheme) return;
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: pendingTheme }),
      });
      const data = await res.json();
      if (data.success) {
        setTheme(pendingTheme);
        setPendingTheme(null);
        applyTheme(pendingTheme, document.documentElement.classList.contains('dark'));
        setToast({ type: 'success', message: 'Theme saved!' });
      } else {
        setToast({ type: 'error', message: data.message || 'Failed to save theme.' });
      }
    } catch (e) {
      setToast({ type: 'error', message: 'Network error.' });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 2000);
    }
  };

  // Display loading state
  if (loading) {
    return (
      <div className="text-center p-12">
        <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
        <p className="text-lg">Loading your profile...</p>
      </div>
    );
  }

  // Database setup required
  if (setupRequired) {
    return (
      <div className="border border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-lg max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Database Setup Required</h1>
        <p className="mb-4">The database tables required for user profiles have not been set up yet.</p>
        <button
          onClick={setupDatabase}
          className="flex items-center space-x-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors"
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCcw className="h-4 w-4 mr-2" />
          )}
          <span>Set Up Database</span>
        </button>
      </div>
    );
  }

  // Display error state with retry button
  if (error) {
    return (
      <div className="border border-red-300 bg-red-50 dark:bg-red-900/20 p-6 rounded-lg max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Failed to fetch user profile</h1>
        <p className="mb-4">{error}</p>
        <button
          onClick={fetchProfile}
          className="flex items-center space-x-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90 transition-colors"
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <RefreshCcw className="h-4 w-4 mr-2" />
          )}
          <span>Retry</span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Your Profile</h1>
        <button
          onClick={() => setEditMode(prev => !prev)}
          className={`px-4 py-2 flex items-center space-x-2 rounded-md ${
            editMode
              ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200 dark:bg-yellow-800/20 dark:text-yellow-200 dark:hover:bg-yellow-800/30'
              : 'bg-primary text-primary-foreground hover:bg-primary/90'
          }`}
        >
          {editMode ? (
            <>
              <Edit className="h-4 w-4 mr-2" />
              <span>Editing</span>
            </>
          ) : (
            <>
              <Edit className="h-4 w-4 mr-2" />
              <span>Edit Profile</span>
            </>
          )}
        </button>
      </div>

      {user && !profile && (
        <div className="p-4 mb-6 border border-red-300 bg-red-50 dark:bg-red-900/20 rounded-md">
          <p className="text-red-600 dark:text-red-400">
            Failed to fetch user profile
          </p>
        </div>
      )}

      {user && (
        <div className="bg-card rounded-lg shadow-sm border border-border mb-8 flex flex-col md:flex-row items-center md:items-start p-6">
          <div className="h-24 w-24 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-4xl font-bold mb-4 md:mb-0 md:mr-6">
            {profile?.first_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 flex flex-col md:flex-row md:items-center w-full">
            <div>
              <h2 className="text-xl font-semibold flex items-center">
                {profile?.first_name || profile?.last_name 
                  ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() 
                  : 'Not provided'}
                <span className="ml-2 text-sm px-2 py-1 bg-primary/10 text-primary rounded-full">
                  {user.role}
                </span>
              </h2>
              <p className="text-muted-foreground">{user.email}</p>
              
              {session && (
                <div className="mt-2 text-sm text-muted-foreground">
                  <p>Session expires: {new Date(session.expires_at).toLocaleString()}</p>
                </div>
              )}
            </div>
            <div className="ml-auto flex flex-col items-end">
              <div className="flex gap-2 mb-2" role="radiogroup" aria-label="Theme color selector">
                {themeList.map((themeObj) => (
                  <button
                    key={themeObj.name}
                    type="button"
                    role="radio"
                    aria-checked={(pendingTheme ?? theme) === themeObj.name}
                    tabIndex={0}
                    onClick={() => handleThemeSelect(themeObj.name)}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-primary transition-all duration-150
                      ${(pendingTheme ?? theme) === themeObj.name ? 'ring-2 ring-primary border-primary scale-110' : 'border-border'}
                    `}
                    style={{ background: themeObj.color }}
                    aria-label={themeObj.name.charAt(0).toUpperCase() + themeObj.name.slice(1) + ' theme'}
                  >
                    {(pendingTheme ?? theme) === themeObj.name && (
                      <Check className="w-4 h-4 text-white drop-shadow" />
                    )}
                  </button>
                ))}
              </div>
              <button
                onClick={saveThemeToDB}
                disabled={saving || !pendingTheme || pendingTheme === theme}
                className="px-3 py-1 rounded bg-primary text-primary-foreground hover:bg-primary/80 transition disabled:opacity-50 text-xs mt-1"
                aria-label="Save theme preference"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
              {toast && (
                <div className={`fixed top-4 right-4 px-4 py-2 rounded shadow-lg z-50 ${toast.type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
                  {toast.message}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-card rounded-lg shadow-sm border border-border p-6 mb-6">
        <div className="flex items-center mb-4">
          <User className="h-5 w-5 mr-2 text-primary" />
          <h2 className="text-lg font-semibold">Personal Information</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              First Name
            </label>
            {editMode ? (
              <input
                type="text"
                name="first_name"
                value={profile.first_name || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.first_name || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              Last Name
            </label>
            {editMode ? (
              <input
                type="text"
                name="last_name"
                value={profile.last_name || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.last_name || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              <div className="flex items-center">
                <Phone className="h-4 w-4 mr-1" />
                <span>Phone Number</span>
              </div>
            </label>
            {editMode ? (
              <input
                type="text"
                name="phone"
                value={profile.phone || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.phone || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              <div className="flex items-center">
                <Mail className="h-4 w-4 mr-1" />
                <span>Alternative Email</span>
              </div>
            </label>
            {editMode ? (
              <input
                type="email"
                name="email_alt"
                value={profile.email_alt || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.email_alt || 'Not provided'}
              </p>
            )}
          </div>
        </div>
      </div>
      
      <div className="bg-card rounded-lg shadow-sm border border-border p-6 mb-6">
        <div className="flex items-center mb-4">
          <Building className="h-5 w-5 mr-2 text-primary" />
          <h2 className="text-lg font-semibold">Work Information</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              Company
            </label>
            {editMode ? (
              <input
                type="text"
                name="company"
                value={profile.company || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.company || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              Department
            </label>
            {editMode ? (
              <input
                type="text"
                name="department"
                value={profile.department || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.department || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              Unit
            </label>
            {editMode ? (
              <input
                type="text"
                name="unit"
                value={profile.unit || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.unit || 'Not provided'}
              </p>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">
              <div className="flex items-center">
                <Briefcase className="h-4 w-4 mr-1" />
                <span>Designation</span>
              </div>
            </label>
            {editMode ? (
              <input
                type="text"
                name="designation"
                value={profile.designation || ''}
                onChange={handleChange}
                className="w-full p-2 border border-input rounded-md bg-background"
              />
            ) : (
              <p className="p-2 border border-border rounded-md bg-muted/50">
                {profile.designation || 'Not provided'}
              </p>
            )}
          </div>
        </div>
      </div>
      
      <div className="bg-card rounded-lg shadow-sm border border-border p-6 mb-6">
        <div className="flex items-center mb-4">
          <MapPin className="h-5 w-5 mr-2 text-primary" />
          <h2 className="text-lg font-semibold">Address</h2>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-muted-foreground mb-1">
            Address
          </label>
          {editMode ? (
            <input
              type="text"
              name="address"
              value={profile.address || ''}
              onChange={handleChange}
              className="w-full p-2 border border-input rounded-md bg-background"
            />
          ) : (
            <p className="p-2 border border-border rounded-md bg-muted/50">
              {profile.address || 'Not provided'}
            </p>
          )}
        </div>
      </div>
      
      {editMode && (
        <div className="flex justify-end">
          <button
            onClick={() => setEditMode(false)}
            className="px-4 py-2 rounded-md border border-border hover:bg-muted/50 mr-2"
            disabled={saving}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 flex items-center space-x-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            disabled={saving}
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            <span>Save Changes</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default UserProfile; 