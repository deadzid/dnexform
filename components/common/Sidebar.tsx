"use client";
import React from 'react';
import PropTypes from 'prop-types';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';

/**
 * Global sidebar component with logo, user avatar, name, sign out, and role-based navigation.
 * @component
 * @param {{ name: string; role: string; token: string }} user - User info
 */
const Sidebar = ({ user }: { user: { name: string; role: string; token: string } }) => {
  const router = useRouter();
  const pathname = usePathname();
  // Use 'user' as default role if empty
  const userRole = user.role || 'user';
  
  // Placeholder navigation by role
  const nav = {
    user: [
      { label: 'Dashboard', href: '/user' },
      { label: 'Forms', href: '/user/forms' },
    ],
    approver: [
      { label: 'Dashboard', href: '/approver' },
      { label: 'Approvals', href: '/approver/approvals' },
    ],
    admin: [
      { label: 'Dashboard', href: '/admin' },
      { label: 'Forms', href: '/admin/forms' },
      { label: 'Create Form', href: '/admin/forms/create' },
    ],
  };
  
  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: user.token }),
      });
      document.cookie = 'session_token=; Max-Age=0; path=/;';
      router.push('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };
  
  // Get profile path based on user role
  const getProfilePath = () => {
    return `/${userRole}/profile`;
  };

  return (
    <aside className="w-64 h-full bg-sidebar text-sidebar-foreground flex flex-col p-4 border-r border-sidebar-border">
      <div className="flex items-center mb-8">
        <div className="font-bold text-lg">DnexForm</div>
      </div>
      <Link href={getProfilePath()}>
        <div className="flex items-center mb-6 cursor-pointer hover:bg-sidebar-accent hover:text-sidebar-accent-foreground p-2 rounded-md">
          <div className="h-10 w-10 rounded-full mr-3 bg-primary flex items-center justify-center text-primary-foreground">
            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
          </div>
          <div>
            <div className="font-semibold">{user.name || 'User'}</div>
            <div className="text-xs text-muted-foreground capitalize">{userRole}</div>
          </div>
        </div>
      </Link>
      <nav className="flex-1">
        <ul>
          {nav[userRole as keyof typeof nav].map(item => {
            // Determine if this tab should be active
            let isActive = false;
            if (userRole === 'admin' && item.label === 'Forms' && pathname.startsWith('/admin/forms')) {
              isActive = true;
            } else if (pathname === item.href) {
              isActive = true;
            }
            return (
              <li key={item.href} className="mb-2">
                <Link href={item.href} legacyBehavior>
                  <a
                    className={`block px-3 py-2 rounded hover:bg-sidebar-accent hover:text-sidebar-accent-foreground ${
                      isActive ? 'bg-sidebar-primary text-sidebar-primary-foreground font-bold' : ''
                    }`}
                  >
                    {item.label}
                  </a>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <button onClick={handleLogout} className="mt-8 bg-destructive text-white px-4 py-2 rounded">Sign Out</button>
    </aside>
  );
};

Sidebar.propTypes = {
  user: PropTypes.shape({
    name: PropTypes.string.isRequired,
    role: PropTypes.string.isRequired,
    token: PropTypes.string.isRequired,
  }).isRequired,
};

export default Sidebar; 