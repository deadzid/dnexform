"use client";
import React, { useEffect, useState } from "react";
import { Eye, Camera, Phone, Key, CalendarCheck, CalendarClock } from "lucide-react";
import debounce from "lodash.debounce";
// Fix for missing type declaration for lodash.debounce
// @ts-ignore

// Add type declaration for debounce to suppress linter error
// @ts-ignore
// eslint-disable-next-line
declare module 'lodash.debounce';

function DebugBlock({ label, value }: { label: string; value: any }) {
  return (
    <div className="bg-gray-100 rounded p-2 mb-2 text-xs">
      <strong>{label}:</strong>
      <pre className="whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}

function TableSection({ title, data, loading, error }: { title: string; data: any[]; loading: boolean; error: any }) {
  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold mb-2">{title}</h2>
      {loading ? (
        <div className="py-8 text-muted-foreground">Loading...</div>
      ) : error ? (
        <div className="py-8 text-destructive">{typeof error === 'string' ? error : JSON.stringify(error)}</div>
      ) : data.length === 0 ? (
        <div className="py-8 text-muted-foreground">No records found.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border rounded bg-card text-card-foreground shadow-sm">
            <thead>
              <tr>
                {Object.keys(data[0]).map((key) => (
                  <th key={key} className="px-2 py-1 text-left bg-muted">{key}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <tr key={i} className="border-b last:border-0">
                  {Object.values(row).map((val, j) => (
                    <td key={j} className="px-2 py-1">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function UserProfileDialog({ user, open, onClose }: { user: any; open: boolean; onClose: () => void; }) {
  if (!open || !user) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/40 dark:bg-black/30 backdrop-blur-md">
      <div className="bg-white dark:bg-card rounded-xl shadow-xl border p-5 flex flex-col items-center relative max-w-md w-full">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl">&times;</button>
        {user.photo_image ? (
          <img src={user.photo_image} alt={user.first_name || user.email} className="h-20 w-20 rounded-full object-cover border-4 border-primary mb-2" />
        ) : (
          <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center text-3xl font-bold border-4 border-primary mb-2">
            {user.first_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="text-xl font-bold mb-1">{user.first_name} {user.last_name}</div>
        <div className="text-sm text-muted-foreground mb-1">{user.email}</div>
        {user.company && <div className="text-xs text-muted-foreground mb-2">{user.company}</div>}
        <div className="flex flex-wrap gap-2 mb-2">
          <span className={`px-2 py-1 rounded text-xs font-semibold ${
            user.role === "admin"
              ? "bg-red-500 text-white"
              : user.role === "approver"
              ? "bg-blue-100 text-blue-800"
              : "bg-green-100 text-green-800"
          }`}>{user.role}</span>
          {user.department && <span className="bg-gray-100 text-xs px-2 py-1 rounded dark:bg-gray-800 dark:text-gray-100">{user.department}</span>}
          {user.designation && <span className="bg-gray-100 text-xs px-2 py-1 rounded dark:bg-gray-800 dark:text-gray-100">{user.designation}</span>}
        </div>
        <div className="w-full border-t border-border pt-4 mt-4 text-sm text-left space-y-2">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-primary" />
            <span className="font-semibold">Phone:</span>
            <span className="ml-1">{user.phone || '-'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Key className="h-4 w-4 text-primary" />
            <span className="font-semibold">Session:</span>
            <span className="ml-1 font-mono">{user.session_token ? `${user.session_token.substring(0, 8)}...` : '-'}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-4 w-4 text-primary" />
            <span className="font-semibold">Created:</span>
            <span className="ml-1 font-mono">{user.session_created_at ? new Date(user.session_created_at).toLocaleString() : '-'}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-primary" />
            <span className="font-semibold">Expiry:</span>
            <span className="ml-1 font-mono">{user.session_expires_at ? new Date(user.session_expires_at).toLocaleString() : '-'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function EditProfilePopup({ profile, open, onClose, onSave }: { profile: any; open: boolean; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = React.useState(profile || {});
  React.useEffect(() => {
    // Ensure the form is initialized with the correct role
    setForm(profile ? { ...profile, role: profile.role || 'user' } : {});
  }, [profile]);
  if (!open || !profile) return null;
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/40 dark:bg-black/30 backdrop-blur-md">
      <div className="bg-white dark:bg-card rounded-xl shadow-xl border p-6 w-full max-w-md relative">
        <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 text-xl">&times;</button>
        <h3 className="text-lg font-bold mb-4">Edit User Profile</h3>
        <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
          <div className="flex flex-col items-center mb-4">
            <label className="block text-xs font-semibold mb-1">Profile Photo</label>
            <div className="relative group">
              {form.photo_image ? (
                <img src={form.photo_image} alt="Profile" className="h-20 w-20 rounded-full object-cover mb-2 border-2 border-primary" />
              ) : (
                <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center text-3xl font-bold border-2 border-primary mb-2">
                  {form.first_name?.charAt(0) || form.email?.charAt(0)?.toUpperCase()}
                </div>
              )}
              <button
                type="button"
                className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                title="Edit Photo"
                onClick={() => document.getElementById('profile-photo-input')?.click()}
                style={{ pointerEvents: 'auto' }}
              >
                <Camera className="h-7 w-7 text-white" />
              </button>
              <input
                id="profile-photo-input"
                type="file"
                accept="image/*"
                capture="user"
                style={{ display: 'none' }}
                onChange={async e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = ev => setForm({ ...form, photo_image: ev.target?.result });
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">First Name</label>
              <input name="first_name" value={form.first_name || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Last Name</label>
              <input name="last_name" value={form.last_name || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Company</label>
              <input name="company" value={form.company || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input name="department" value={form.department || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Unit</label>
              <input name="unit" value={form.unit || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Designation</label>
              <input name="designation" value={form.designation || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input name="phone" value={form.phone || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-semibold mb-1">Alt Email</label>
              <input name="email_alt" value={form.email_alt || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col col-span-2">
              <label className="block text-xs font-semibold mb-1">Address</label>
              <input name="address" value={form.address || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
            <div className="flex flex-col col-span-2">
              <label className="block text-xs font-semibold mb-1">Telegram</label>
              <input name="telegram" value={form.telegram || ''} onChange={handleChange} className="border rounded px-2 py-1" />
            </div>
          </div>
          <button type="submit" className="mt-4 px-4 py-2 rounded bg-primary text-white hover:bg-primary/80">Save</button>
        </form>
      </div>
    </div>
  );
}

function JoinedUserTable({ users, profiles, sessions, loading, error, onEditProfile, onRoleChange }: { users: any[]; profiles: any[]; sessions: any[]; loading: boolean; error: any; onEditProfile?: (profile: any) => void; onRoleChange?: (userId: string, newRole: string) => void }) {
  const [modalUser, setModalUser] = React.useState<any | null>(null);
  const [modalOpen, setModalOpen] = React.useState(false);
  const anchorRef = React.useRef<HTMLButtonElement>(null);
  // For edit/delete actions (not implemented, just show alert for now)
  const handleEdit = (user: any) => alert(`Edit user: ${user.email}`);
  const handleDelete = (user: any) => alert(`Delete user: ${user.email}`);

  // Merge users, profiles, sessions by user id
  const joined = users.map((user) => {
    const profile = profiles.find((p) => p.user_id === user.id) || {};
    const session = sessions.find((s) => s.user_id === user.id) || {};
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      first_name: profile.first_name || '',
      last_name: profile.last_name || '',
      department: profile.department || '',
      designation: profile.designation || '',
      company: profile.company || '',
      phone: profile.phone || '',
      photo_image: profile.photo_image || '',
      session_token: session.token || '',
      session_expires_at: session.expires_at || '',
      session_created_at: session.created_at || '',
    };
  });

  return (
    <div className="mb-12">
      {loading ? (
        <div className="py-8 text-muted-foreground">Loading users...</div>
      ) : error ? (
        <div className="py-8 text-destructive">{typeof error === 'string' ? error : JSON.stringify(error)}</div>
      ) : joined.length === 0 ? (
        <div className="py-8 text-muted-foreground">No users found.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full border rounded bg-card text-card-foreground shadow-sm">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left bg-muted">Photo</th>
                <th className="px-2 py-1 text-left bg-muted">User</th>
                <th className="px-2 py-1 text-left bg-muted">Role</th>
                <th className="px-2 py-1 text-left bg-muted">Department</th>
                <th className="px-2 py-1 text-left bg-muted">Designation</th>
                <th className="px-2 py-1 text-left bg-muted">Sessions</th>
                <th className="px-2 py-1 text-left bg-muted">Actions</th>
              </tr>
            </thead>
            <tbody>
              {joined.map((user) => (
                <tr key={user.id} className="border-b last:border-0">
                  <td className="px-2 py-1">
                    {user.photo_image ? (
                      <img src={user.photo_image} alt={user.first_name || user.email} className="h-10 w-10 rounded-full object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-lg font-bold">
                        {user.first_name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1">
                    <div className="font-bold text-base leading-tight">{user.first_name} {user.last_name}</div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                    {user.company && <div className="text-xs text-muted-foreground">{user.company}</div>}
                  </td>
                  <td className="px-2 py-1">
                    <select
                      value={user.role}
                      onChange={e => onRoleChange && onRoleChange(user.id, e.target.value)}
                      className={`px-2 py-1 rounded text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-primary`}
                    >
                      <option value="user">User</option>
                      <option value="approver">Approver</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-2 py-1">{user.department}</td>
                  <td className="px-2 py-1">{user.designation}</td>
                  <td className="px-2 py-1">
                    {user.session_token ? (
                      <div className="text-xs">
                        <div className="font-mono text-[10px] text-muted-foreground mb-1">{user.session_token.substring(0, 8)}...</div>
                        <div className="flex flex-col text-xs">
                          <span>Created: {user.session_created_at ? new Date(user.session_created_at).toLocaleString() : "-"}</span>
                          <span>Expiry: {user.session_expires_at ? new Date(user.session_expires_at).toLocaleString() : "-"}</span>
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="px-2 py-1">
                    <div className="flex items-center gap-2">
                      <button
                        ref={anchorRef}
                        className="p-1 rounded hover:bg-muted"
                        title="View Details"
                        onClick={() => { setModalUser(user); setModalOpen(true); }}
                      >
                        <Eye className="h-5 w-5 text-primary" />
                      </button>
                      <button
                        className="p-1 rounded hover:bg-blue-100 text-blue-700 text-xs font-semibold"
                        title="Edit Profile"
                        onClick={() => onEditProfile && onEditProfile(user)}
                      >
                        Edit
                      </button>
                      <button
                        className="p-1 rounded hover:bg-red-100 text-red-700 text-xs font-semibold"
                        title="Delete"
                        onClick={() => handleDelete(user)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <UserProfileDialog
            user={modalUser}
            open={modalOpen}
            onClose={() => setModalOpen(false)}
          />
        </div>
      )}
    </div>
  );
}

async function fetchCrud(table: string) {
  const body = { table, operation: "read", data: {} };
  const res = await fetch("/api/forms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { ...json, debug: { table, schema: "dnexforms", request: body, response: json } };
}

export default function AdminUsersDebugPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState({ users: true, profiles: true, sessions: true });
  const [error, setError] = useState<{ users?: any; profiles?: any; sessions?: any }>({});
  const [debug, setDebug] = useState<{ users?: any; profiles?: any; sessions?: any }>({});

  // Add filter/search state
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("all");
  const [deptFilter, setDeptFilter] = React.useState("");
  const [companyFilter, setCompanyFilter] = React.useState("");
  // Edit popup state
  const [editProfile, setEditProfile] = React.useState<any>(null);
  const [editOpen, setEditOpen] = React.useState(false);
  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  React.useEffect(() => { const d = debounce((v: string) => setDebouncedSearch(v), 200); d(search); return () => d.cancel(); }, [search]);

  // Filter and search logic for all tables
  const filterFn = (u: any, p: any) => {
    const name = (p.first_name || "") + " " + (p.last_name || "");
    const company = p.company || "";
    const email = u.email || "";
    const matchesSearch =
      name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      email.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      company.toLowerCase().includes(debouncedSearch.toLowerCase());
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    const matchesDept = !deptFilter || (p.department || "").toLowerCase().includes(deptFilter.toLowerCase());
    const matchesCompany = !companyFilter || (company.toLowerCase().includes(companyFilter.toLowerCase()));
    return matchesSearch && matchesRole && matchesDept && matchesCompany;
  };
  const filteredUsers = users.filter(u => {
    const p = profiles.find(p => p.user_id === u.id) || {};
    return filterFn(u, p);
  });
  const filteredProfiles = profiles.filter(p => {
    const u = users.find(u => u.id === p.user_id) || {};
    return filterFn(u, p);
  });
  const filteredSessions = sessions.filter(s => {
    const u = users.find(u => u.id === s.user_id) || {};
    const p = profiles.find(p => p.user_id === s.user_id) || {};
    return filterFn(u, p);
  });

  // Edit save handler
  const [profileDebug, setProfileDebug] = React.useState<any>(null);
  // Add state for success modal and countdown
  const [showSuccessModal, setShowSuccessModal] = React.useState(false);
  const [countdown, setCountdown] = React.useState(3);

  async function handleProfileSave(data: any) {
    // Explicitly type debug as any to avoid linter errors
    let debug: any = { request: null, response: null };
    // Whitelist of users_profiles fields
    const allowedProfileFields = [
      'first_name', 'last_name', 'full_name', 'company', 'department', 'unit', 'designation',
      'phone', 'email_alt', 'address', 'photo_image', 'telegram', 'theme', 'embedded_vector', 'created_at', 'updated_at'
    ];
    const { user_id } = data;
    // Only include allowed fields
    const profileFields: Record<string, any> = {};
    for (const key of allowedProfileFields) {
      if (data[key] !== undefined) profileFields[key] = data[key];
    }
    // Debug log for what is being sent to profile update
    console.log('Profile PATCH payload:', { user_id, ...profileFields });
    const res = await fetch("/api/admin/users/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, ...profileFields }),
    });
    let debugRes: any;
    try {
      debugRes = await res.json();
    } catch (e) {
      debugRes = { error: 'Invalid JSON', raw: await res.text() } as any;
    }
    debug.request = { user_id, ...profileFields };
    debug.response = debugRes;
    setProfileDebug(debug);
    if (res.ok) {
      setProfiles(profiles => {
        // If profile exists, update; else, add new
        const idx = profiles.findIndex(p => p.user_id === user_id);
        if (idx !== -1) {
          const updated = [...profiles];
          updated[idx] = { ...updated[idx], ...profileFields };
          return updated;
        } else {
          return [...profiles, { ...profileFields, id: (debug.response as any)?.id || undefined }];
        }
      });
      setEditOpen(false);
      // Update the user's role to 'user' before showing success modal
      try {
        await fetch('/api/forms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table: 'users',
            operation: 'update',
            data: { id: user_id, role: 'user' },
          }),
        });
      } catch (err) {
        // Optionally handle error, but continue to success modal
      }
      // Show success modal and start countdown
      setShowSuccessModal(true);
      setCountdown(3);
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            // Redirect after countdown
            window.location.href = '/user';
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      alert("Failed to update profile");
    }
  }

  async function handleRoleChange(userId: string, newRole: string) {
    try {
      const res = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'users',
          operation: 'update',
          data: { id: userId, role: newRole },
        }),
      });
      const result = await res.json();
      if (!result.success) alert(result.error || 'Failed to update role');
      else {
        // Refetch users list to update UI
        const usersResult = await fetchCrud('users');
        setUsers(Array.isArray(usersResult.data) ? usersResult.data : usersResult.data ? [usersResult.data] : []);
        alert('Role updated successfully');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update role');
    }
  }

  useEffect(() => {
    (async () => {
      setLoading((l) => ({ ...l, users: true }));
      try {
        const result = await fetchCrud("users");
        setUsers(Array.isArray(result.data) ? result.data : result.data ? [result.data] : []);
        setDebug((d) => ({ ...d, users: result.debug }));
        setError((e) => ({ ...e, users: null }));
      } catch (err) {
        setError((e) => ({ ...e, users: err }));
      } finally {
        setLoading((l) => ({ ...l, users: false }));
      }
    })();
    (async () => {
      setLoading((l) => ({ ...l, profiles: true }));
      try {
        const result = await fetchCrud("users_profiles");
        setProfiles(Array.isArray(result.data) ? result.data : result.data ? [result.data] : []);
        setDebug((d) => ({ ...d, profiles: result.debug }));
        setError((e) => ({ ...e, profiles: null }));
      } catch (err) {
        setError((e) => ({ ...e, profiles: err }));
      } finally {
        setLoading((l) => ({ ...l, profiles: false }));
      }
    })();
    (async () => {
      setLoading((l) => ({ ...l, sessions: true }));
      try {
        const result = await fetchCrud("users_sessions");
        setSessions(Array.isArray(result.data) ? result.data : result.data ? [result.data] : []);
        setDebug((d) => ({ ...d, sessions: result.debug }));
        setError((e) => ({ ...e, sessions: null }));
      } catch (err) {
        setError((e) => ({ ...e, sessions: err }));
      } finally {
        setLoading((l) => ({ ...l, sessions: false }));
      }
    })();
  }, []);

  // Add a loading/error state for the joined table (true if any are loading, error if any error)
  const joinedLoading = loading.users || loading.profiles || loading.sessions;
  const joinedError = error.users || error.profiles || error.sessions;

  // When opening the edit dialog, merge user and profile, prioritizing user.role
  const handleEditProfile = (user: any) => {
    const userObj = users.find((u: any) => u.id === user.id) || {};
    const profileObj = profiles.find((p: any) => p.user_id === user.id) || {};
    setEditProfile({
      ...profileObj,
      ...userObj,
      role: userObj.role || profileObj.role || 'user',
      user_id: userObj.id,
      email: userObj.email,
    });
    setEditOpen(true);
  };

  return (
    <div className="w-full px-0 py-8">
      <div className="max-w-none w-full mx-auto">
        <h2 className="text-2xl font-bold mb-4">User Management</h2>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div className="flex gap-2 items-center w-full md:w-auto">
            <input
              type="text"
              placeholder="Search by name, email, or company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="border rounded px-3 py-2 w-full md:w-72"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="border rounded px-3 py-2 text-sm"
            >
              <option value="all">All Roles</option>
              <option value="user">User</option>
              <option value="approver">Approver</option>
              <option value="admin">Admin</option>
            </select>
            <input
              type="text"
              placeholder="Department"
              value={deptFilter}
              onChange={e => setDeptFilter(e.target.value)}
              className="border rounded px-3 py-2 w-32"
            />
            <input
              type="text"
              placeholder="Company"
              value={companyFilter}
              onChange={e => setCompanyFilter(e.target.value)}
              className="border rounded px-3 py-2 w-32"
            />
          </div>
        </div>
        <JoinedUserTable
          users={filteredUsers}
          profiles={filteredProfiles}
          sessions={filteredSessions}
          loading={joinedLoading}
          error={joinedError}
          onEditProfile={handleEditProfile}
          onRoleChange={handleRoleChange}
        />
        <EditProfilePopup
          profile={editProfile}
          open={editOpen}
          onClose={() => setEditOpen(false)}
          onSave={handleProfileSave}
        />
        {profileDebug && (
          <div className="mt-8 bg-gray-100 rounded p-4 text-xs">
            <strong>Profile Update Debug:</strong>
            <pre>{JSON.stringify(profileDebug, null, 2)}</pre>
          </div>
        )}
        {showSuccessModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
            <div className="bg-white rounded-xl shadow-xl p-8 flex flex-col items-center">
              <div className="text-2xl font-bold mb-2">Profile Updated!</div>
              <div className="mb-4">You will be redirected in {countdown} second{countdown !== 1 ? 's' : ''}...</div>
              <button className="mt-2 px-4 py-2 rounded bg-primary text-white" onClick={() => { setShowSuccessModal(false); window.location.href = '/user'; }}>Go Now</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 