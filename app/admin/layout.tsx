"use client";
import React, { useState, useEffect } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { 
  LayoutDashboard, 
  FileText, 
  BarChart, 
  Users, 
  Settings, 
  LogOut, 
  Sun, 
  Moon,
  Plus,
  Database,
  Bug,
  Sliders,
  FileClock,
  Inbox,
  Send,
  Check
} from 'lucide-react';
import { themes, applyTheme } from '@/lib/themes';

/**
 * Layout for the admin section.
 * Includes sidebar navigation and admin information.
 */
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [adminName, setAdminName] = useState("Admin"); // In a real app, fetch from session
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const idleTimeoutMs = 30 * 60 * 1000; // 30 minutes
  const warningTimeoutMs = 25 * 60 * 1000; // 25 minutes
  const idleTimer = React.useRef<NodeJS.Timeout | null>(null);
  const warningTimer = React.useRef<NodeJS.Timeout | null>(null);
  const [theme, setTheme] = useState('blue');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  
  // Check system preference for theme on component mount
  useEffect(() => {
    const dark = localStorage.getItem('theme-mode') === 'dark';
    setIsDarkMode(dark);
    const savedTheme = localStorage.getItem('theme-color') || 'blue';
    setTheme(savedTheme);
    applyTheme(savedTheme, dark);
    document.documentElement.classList.toggle('dark', dark);
  }, []);

  // On mount, fetch user profile and set/apply theme from DB if present
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/auth/profile');
        const data = await res.json();
        if (data?.profile?.theme) {
          setTheme(data.profile.theme);
          applyTheme(data.profile.theme, isDarkMode);
          localStorage.setItem('theme-color', data.profile.theme);
        }
      } catch {}
    })();
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    applyTheme(theme, newTheme);
    document.documentElement.classList.toggle('dark', newTheme);
    localStorage.setItem('theme-mode', newTheme ? 'dark' : 'light');
  };
  
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  // Auto-logout logic
  const resetIdleTimer = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (warningTimer.current) clearTimeout(warningTimer.current);
    setShowIdleWarning(false);
    warningTimer.current = setTimeout(() => setShowIdleWarning(true), warningTimeoutMs);
    idleTimer.current = setTimeout(() => {
      setShowIdleWarning(false);
      document.cookie = 'session_token=; Max-Age=0; path=/;';
      router.push('/login');
    }, idleTimeoutMs);
  };

  React.useEffect(() => {
    resetIdleTimer();
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    events.forEach(event => window.addEventListener(event, resetIdleTimer));
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (warningTimer.current) clearTimeout(warningTimer.current);
      events.forEach(event => window.removeEventListener(event, resetIdleTimer));
    };
  }, []);

  const handleThemeChange = (t: string) => {
    setTheme(t);
    applyTheme(t, isDarkMode);
    localStorage.setItem('theme-color', t);
  };

  useEffect(() => {
    const onStorage = () => {
      const newTheme = localStorage.getItem('theme-color') || 'blue';
      const newDark = localStorage.getItem('theme-mode') === 'dark';
      setTheme(newTheme);
      setIsDarkMode(newDark);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const saveThemeToDB = async () => {
    setSaving(true);
    setToast(null);
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme }),
      });
      const data = await res.json();
      if (data.success) {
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

  // Regular navigation items
  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
    { href: '/admin/analytics', label: 'Analytics', icon: <BarChart className="h-5 w-5" /> },
    { href: '/admin/dashboardbuilder', label: 'Dashboard Builder', icon: <Sliders className="h-5 w-5" /> },
    { href: '/admin/users', label: 'User Management', icon: <Users className="h-5 w-5" /> },
    { href: '/admin/settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
  ];
  
  // Add Forms section items
  const formsNavItems = [
    { href: '/admin/forms/published', label: 'Published', icon: <FileText className="h-5 w-5" /> },
    { href: '/admin/forms/draft', label: 'Draft', icon: <FileClock className="h-5 w-5" /> },
    { href: '/admin/forms/submissions', label: 'Submissions', icon: <Inbox className="h-5 w-5" /> },
  ];

  const themeList = [
    { name: 'default', color: '#e5e7eb' }, // Tailwind gray-200
    { name: 'blue', color: 'oklch(0.623 0.214 259.815)' },
    { name: 'green', color: 'oklch(0.723 0.219 149.579)' },
    { name: 'orange', color: 'oklch(0.75 0.22 50)' },
    { name: 'purple', color: 'oklch(0.6 0.22 300)' },
    { name: 'pink', color: 'oklch(0.75 0.22 340)' },
  ];

  return (
    <div className="flex h-screen bg-background">
      {/* Idle warning dialog */}
      {showIdleWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className="bg-white rounded shadow-lg p-8 max-w-sm w-full text-center">
            <h2 className="text-xl font-bold mb-4 text-red-600">You will be logged out soon</h2>
            <p className="mb-4">You have been inactive for a while. You will be logged out in 5 minutes unless you interact with the page.</p>
            <button
              className="bg-primary text-white px-4 py-2 rounded"
              onClick={() => { setShowIdleWarning(false); resetIdleTimer(); }}
            >
              Stay Logged In
            </button>
          </div>
        </div>
      )}
      {/* Sidebar */}
      <aside className="w-64 bg-sidebar text-sidebar-foreground dark:bg-sidebar dark:text-sidebar-foreground border-r border-sidebar-border flex flex-col">
        <div className="p-6 border-b border-sidebar-border">
          <div className="flex justify-center">
            <Image 
              src={isDarkMode ? "/logo-white.png" : "/logo-red.png"}
              alt="DNEX Forms Logo"
              width={150}
              height={50}
              className="h-auto"
              priority
            />
          </div>
          <p className="text-sm text-sidebar-foreground/70 text-center mt-2">Admin Portal</p>
        </div>
        
        <div className="flex-1 p-4">
          <nav className="space-y-1">
            {/* Regular menu items */}
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-colors ${
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Separator and FORMS section label */}
            <div className="flex items-center py-2 mt-4">
              <div className="flex-grow h-px bg-sidebar-border"></div>
              <span className="px-2 text-xs text-sidebar-foreground/50">FORMS</span>
              <div className="flex-grow h-px bg-sidebar-border"></div>
            </div>
            {/* Forms section items */}
            {formsNavItems.map((item) => {
              let isActive = pathname === item.href;
              if (pathname.startsWith('/admin/forms/view/')) {
                const from = searchParams?.get('from');
                if (from === 'draft' && item.href === '/admin/forms/draft') {
                  isActive = true;
                } else if ((!from || from === 'published') && item.href === '/admin/forms/published') {
                  isActive = true;
                } else {
                  isActive = false;
                }
              }
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md transition-colors ${
                    isActive
                      ? 'bg-sidebar-primary text-sidebar-primary-foreground'
                      : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
            {/* Green Create New Form button at bottom of FORMS section */}
            <Link
              href="/admin/forms/create"
              className="flex items-center space-x-2 px-3 py-2 rounded-md bg-green-600 text-white hover:bg-green-700 transition-colors mt-2"
            >
              <Plus className="h-5 w-5" />
              <span>Create New Form</span>
            </Link>
          </nav>
        </div>
        
        {/* Bottom section with theme toggle, user info and logout */}
        <div className="p-4 border-t border-sidebar-border mt-auto">
          {/* User info */}
          <div className="mb-3">
            <Link href="/admin/profile">
              <div className="flex items-center space-x-2 p-2 rounded-md border border-sidebar-border hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors cursor-pointer">
                <div className="h-10 w-10 rounded-full bg-sidebar-primary text-sidebar-primary-foreground flex items-center justify-center">
                  {adminName.charAt(0)}
                </div>
                <div>
                  <p className="font-medium">{adminName}</p>
                  <p className="text-xs text-sidebar-foreground/70">Administrator</p>
                </div>
              </div>
            </Link>
          </div>
          {/* Theme toggle */}
          <button 
            onClick={toggleTheme}
            className="flex w-full items-center space-x-2 px-3 py-2 rounded-md hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors mb-3"
          >
            {isDarkMode ? (
              <>
                <Sun className="h-5 w-5" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="h-5 w-5" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
          {/* Logout button */}
          <button 
            onClick={handleLogout}
            className="flex w-full items-center space-x-2 px-3 py-2 rounded-md text-red-500 hover:bg-red-100 hover:text-red-700 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
} 