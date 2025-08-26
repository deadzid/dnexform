import './globals.css';
import { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { Metadata } from 'next';

/**
 * Root layout for the app.
 * Each section (user, admin, approver) has its own layout with a sidebar,
 * so we don't include navigation here to avoid duplicate sidebars.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  // Get session token from cookies
  const cookieStore = await cookies();
  const token = cookieStore.get('session_token')?.value;
  
  // We'll track session state for potential future use
  const hasSession = !!token;

  return (
    <html lang="en">
      <head>
        {/* Load Font Awesome directly from CDN for Form.io */}
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="flex">
        {/* No sidebar in root layout - each section manages its own navigation */}
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'),
  title: "DNeX Smart Digital Form",
  description: "DNeX Smart Digital Form is a modern, secure, and efficient platform for managing, submitting, and approving digital forms and workflows. Streamline your organization's processes with role-based dashboards, approval flows, and real-time status tracking.",
  openGraph: {
    title: "DNeX Smart Digital Form",
    description: "DNeX Smart Digital Form is a modern, secure, and efficient platform for managing, submitting, and approving digital forms and workflows. Streamline your organization's processes with role-based dashboards, approval flows, and real-time status tracking.",
    images: [
      {
        url: "/socialshare.jpg",
        width: 1200,
        height: 630,
        alt: "DNeX Smart Digital Form",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "DNeX Smart Digital Form",
    description: "DNeX Smart Digital Form is a modern, secure, and efficient platform for managing, submitting, and approving digital forms and workflows.",
    images: ["/socialshare.jpg"],
  },
  icons: {
    icon: "/favicon.ico",
  },
};
