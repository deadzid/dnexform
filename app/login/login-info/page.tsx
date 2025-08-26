"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Debug page to show all login/session/cookie info after login.
 * No authentication required.
 */
const LoginInfo = () => {
  const [allCookies, setCookies] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [session, setSession] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [error, setError] = useState("");
  const [sessionStatus, setSessionStatus] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState<any>(null);
  const [dbCheckResults, setDbCheckResults] = useState<any>(null);
  const [isDbCheckLoading, setIsDbCheckLoading] = useState(false);

  const fetchSessionInfo = async () => {
    setIsLoading(true);
    setError("");
    
    try {
      // Get all cookies for debugging
      const cookieStr = document.cookie;
      setCookies(cookieStr);
      console.log("All cookies:", cookieStr);
      
      // Try different cookie parsing approaches
      let token = "";
      
      // Approach 1: Regex match
      const regexMatch = cookieStr.match(/session_token=([^;]+)/);
      if (regexMatch && regexMatch[1]) {
        token = regexMatch[1];
        console.log("Found token via regex:", token);
      }
      
      // Approach 2: Split by ; and =
      if (!token) {
        const cookies = cookieStr.split(';').map(c => c.trim());
        for (const cookie of cookies) {
          const [name, value] = cookie.split('=');
          if (name === 'session_token') {
            token = value;
            console.log("Found token via split:", token);
            break;
          }
        }
      }
      
      // Manual check for URL-encoded values
      if (!token) {
        const urlEncodedMatch = cookieStr.match(/session_token%3D([^%;&]+)/);
        if (urlEncodedMatch && urlEncodedMatch[1]) {
          token = decodeURIComponent(urlEncodedMatch[1]);
          console.log("Found URL-encoded token:", token);
        }
      }
      
      setSessionToken(token);
      
      if (token) {
        // Call API to get session and user info
        const response = await fetch("/api/debug/session-info", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        
        const data = await response.json();
        console.log("API response:", data);
        
        setSession(data.session || null);
        setUser(data.user || null);
        setSessionStatus(data.sessionStatus || "unknown");
        setDebugInfo(data.debug || null);
        setError(data.error || "");
      } else {
        // If not found in cookie, try to get directly from URL
        const urlParams = new URLSearchParams(window.location.search);
        const urlToken = urlParams.get('token');
        
        if (urlToken) {
          console.log("Found token in URL parameter:", urlToken);
          setSessionToken(urlToken);
          
          // Set the token as a cookie manually
          document.cookie = `session_token=${urlToken}; path=/`;
          console.log("Manually set cookie with token from URL");
          
          // Reload the page to use the new cookie
          window.location.reload();
        } else {
          setSessionStatus("no_token");
          setSession(null);
          setUser(null);
        }
      }
    } catch (err) {
      console.error("Session info error:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const checkDatabase = async () => {
    setIsDbCheckLoading(true);
    try {
      const response = await fetch("/api/debug/db-check");
      const data = await response.json();
      console.log("Database check response:", data);
      setDbCheckResults(data);
    } catch (err) {
      console.error("Database check error:", err);
      setError(prev => `${prev} Database check error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsDbCheckLoading(false);
    }
  };

  useEffect(() => {
    fetchSessionInfo();
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login";
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRefresh = () => {
    fetchSessionInfo();
    setDbCheckResults(null);
  };

  const getSessionStatusDisplay = () => {
    switch (sessionStatus) {
      case "valid":
        return <span className="text-green-500 font-medium">Valid</span>;
      case "expired":
        return <span className="text-red-500 font-medium">Expired</span>;
      case "not_found":
        return <span className="text-red-500 font-medium">Not Found in Database</span>;
      case "no_token":
        return <span className="text-red-500 font-medium">No Token in Cookie</span>;
      default:
        return <span className="text-yellow-500 font-medium">Unknown</span>;
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Login Debug Info</h1>
      
      <div className="mb-4 flex justify-end space-x-2">
        <button 
          onClick={handleRefresh}
          className="bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded flex items-center"
        >
          Refresh Data
        </button>
        <button 
          onClick={checkDatabase}
          disabled={isDbCheckLoading}
          className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded flex items-center disabled:opacity-50"
        >
          {isDbCheckLoading ? "Checking DB..." : "Check Database"}
        </button>
      </div>
      
      {isLoading ? (
        <div>Loading session information...</div>
      ) : (
        <>
          <div className="mb-4 p-4 bg-gray-100 rounded-lg">
            <div className="mb-2"><b>Session Status:</b> {getSessionStatusDisplay()}</div>
            <div className="mb-2">
              <b>Cookies Present:</b> {allCookies ? "Yes" : "No"}
              {allCookies && (
                <div className="mt-1 text-xs bg-gray-200 p-2 rounded overflow-x-auto">
                  <code>{allCookies}</code>
                </div>
              )}
            </div>
            <div className="mb-2"><b>Token Value:</b> <code className="bg-gray-200 px-1 rounded">{sessionToken || "None"}</code></div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 text-red-800 rounded-lg">
              <b>Error:</b> {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <details className="bg-white shadow rounded-lg p-4" open>
              <summary className="font-semibold cursor-pointer">Session Info</summary>
              {session ? (
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">{JSON.stringify(session, null, 2)}</pre>
              ) : (
                <p className="text-gray-500 mt-2">No session data available</p>
              )}
            </details>

            <details className="bg-white shadow rounded-lg p-4" open>
              <summary className="font-semibold cursor-pointer">User Info</summary>
              {user ? (
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">{JSON.stringify(user, null, 2)}</pre>
              ) : (
                <p className="text-gray-500 mt-2">No user data available</p>
              )}
            </details>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-white shadow rounded-lg p-4">
              <h2 className="font-semibold mb-2">Actions</h2>
              <div className="flex flex-col space-y-2">
                <button 
                  onClick={handleLogout}
                  className="bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded"
                >
                  Logout
                </button>
                
                <Link 
                  href={user?.role === 'admin' ? '/admin' : (user?.role === 'approver' ? '/approver' : '/user')}
                  className="bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded text-center"
                >
                  Go to Dashboard
                </Link>
                
                <Link 
                  href="/login"
                  className="bg-gray-500 hover:bg-gray-600 text-white py-2 px-4 rounded text-center"
                >
                  Login Page
                </Link>
              </div>
            </div>

            <details className="bg-white shadow rounded-lg p-4">
              <summary className="font-semibold cursor-pointer">Advanced Debug Info</summary>
              {debugInfo ? (
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">{JSON.stringify(debugInfo, null, 2)}</pre>
              ) : (
                <p className="text-gray-500 mt-2">No debug information available</p>
              )}
            </details>
          </div>

          {dbCheckResults && (
            <div className="mt-6">
              <h2 className="text-xl font-bold mb-3">Database Check Results</h2>
              <details className="bg-white shadow rounded-lg p-4" open>
                <summary className="font-semibold cursor-pointer">Table Existence</summary>
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">
                  {JSON.stringify(dbCheckResults.results?.tableExists || {}, null, 2)}
                </pre>
              </details>
              
              <details className="bg-white shadow rounded-lg p-4 mt-3">
                <summary className="font-semibold cursor-pointer">Session Data (from Database)</summary>
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">
                  {JSON.stringify(dbCheckResults.results?.sessionData || {}, null, 2)}
                </pre>
              </details>
              
              <details className="bg-white shadow rounded-lg p-4 mt-3">
                <summary className="font-semibold cursor-pointer">All Database Check Results</summary>
                <pre className="bg-gray-100 p-2 rounded overflow-x-auto text-xs mt-2">
                  {JSON.stringify(dbCheckResults, null, 2)}
                </pre>
              </details>
            </div>
          )}
        </>
      )}
      
      <div className="text-sm text-gray-500 mt-4">
        This page is for debugging only. No authentication is required.
      </div>
    </div>
  );
};

export default LoginInfo; 