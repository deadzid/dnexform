"use client";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function UserOnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState({
    first_name: "",
    last_name: "",
    company: "",
    department: "",
    unit: "",
    designation: "",
    phone: "",
    email_alt: "",
    address: "",
    photo_image: ""
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [success, setSuccess] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Fetch user info to check role and if profile exists
  useEffect(() => {
    async function fetchUserAndProfile() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch("/api/auth/session-info");
        let data = {};
        try {
          data = await res.json();
        } catch { data = {}; }
        let user: any = null;
        let errorMsg = "Not authenticated";
        if (res.ok && typeof data === 'object' && data && 'user' in data && data['user']) {
          user = (data as any)['user'];
        }
        if (res.ok && typeof data === 'object' && data && 'error' in data && data['error']) {
          errorMsg = String((data as any)['error']);
        }
        if (!user) throw new Error(errorMsg);
        if (user.role !== "new") {
          if (user.role === "user") router.replace("/user");
          else if (user.role === "admin") router.replace("/admin");
          else if (user.role === "approver") router.replace("/approver");
          else router.replace("/login");
          return;
        }
        setUser(user);
      } catch (e: any) {
        setError(e.message || "Failed to load user info");
      } finally {
        setLoading(false);
      }
    }
    fetchUserAndProfile();
  }, [router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = ev => setProfile({ ...profile, photo_image: ev.target?.result as string });
      reader.readAsDataURL(file);
    }
  };

  const validateProfile = () => {
    const errors: string[] = [];
    if (!profile.first_name) errors.push("First name is required");
    if (!profile.last_name) errors.push("Last name is required");
    if (!profile.company) errors.push("Company is required");
    if (!profile.department) errors.push("Department is required");
    if (!profile.phone) errors.push("Phone is required");
    setValidationErrors(errors);
    return errors.length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfile()) return;
    setSaving(true);
    setError("");
    try {
      // Save profile
      const res = await fetch("/api/admin/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: user.id, ...profile })
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to save profile");
      // Update user role to 'user'
      await fetch('/api/forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: 'users',
          operation: 'update',
          data: { id: user.id, role: 'user' },
        }),
      });
      setSuccess(true);
      setCountdown(3);
      const interval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            window.location.replace("/user");
          }
          return prev - 1;
        });
      }, 1000);
    } catch (e: any) {
      setError(e.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;
  if (error) return <div className="flex items-center justify-center h-screen text-red-600">{error}</div>;

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Complete Your Profile</CardTitle>
        </CardHeader>
        <CardContent>
          {success ? (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="text-green-600 text-3xl mb-2">Profile Updated!</div>
              <div className="mb-4">You will be redirected in {countdown} second{countdown !== 1 ? 's' : ''}...</div>
              <Button onClick={() => window.location.replace("/user")}>Go Now</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {validationErrors.length > 0 && (
                <div className="bg-red-100 text-red-700 p-2 rounded">
                  {validationErrors.map((err, i) => <div key={i}>{err}</div>)}
                </div>
              )}
              {/* Profile Photo Section */}
              <div className="flex flex-col items-center mb-4">
                <label className="block text-xs font-semibold mb-1">Profile Photo</label>
                <div className="relative group">
                  {profile.photo_image ? (
                    <img src={profile.photo_image} alt="Profile" className="h-20 w-20 rounded-full object-cover mb-2 border-2 border-primary" />
                  ) : (
                    <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center text-3xl font-bold border-2 border-primary mb-2">
                      {profile.first_name?.charAt(0) || "?"}
                    </div>
                  )}
                  <button
                    type="button"
                    className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Edit Photo"
                    onClick={() => document.getElementById('profile-photo-input')?.click()}
                    style={{ pointerEvents: 'auto' }}
                  >
                    <svg className="h-7 w-7 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6-6m2 2a2.828 2.828 0 11-4-4 2.828 2.828 0 014 4z" /></svg>
                  </button>
                  <input
                    id="profile-photo-input"
                    type="file"
                    accept="image/*"
                    capture="user"
                    style={{ display: 'none' }}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = ev => setProfile({ ...profile, photo_image: ev.target?.result as string });
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </div>
              </div>
              {/* Profile Fields Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">First Name</label>
                  <Input name="first_name" value={profile.first_name} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Last Name</label>
                  <Input name="last_name" value={profile.last_name} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Company</label>
                  <Input name="company" value={profile.company} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Department</label>
                  <Input name="department" value={profile.department} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Unit</label>
                  <Input name="unit" value={profile.unit} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Designation</label>
                  <Input name="designation" value={profile.designation} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Phone</label>
                  <Input name="phone" value={profile.phone} onChange={handleChange} />
                </div>
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold mb-1">Alt Email</label>
                  <Input name="email_alt" value={profile.email_alt} onChange={handleChange} />
                </div>
                <div className="flex flex-col col-span-2">
                  <label className="block text-xs font-semibold mb-1">Address</label>
                  <Input name="address" value={profile.address} onChange={handleChange} />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 