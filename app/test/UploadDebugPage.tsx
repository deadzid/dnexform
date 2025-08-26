'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

export default function UploadDebugPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Fetch user info from your custom session endpoint
  useEffect(() => {
    fetch('/api/auth/session-info')
      .then(res => res.json())
      .then(data => setUser(data.user || null));
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setResult(null);
    try {
      const filePath = `${user?.id || 'anon'}/${Date.now()}_${file.name}`;
      const { data, error } = await supabase.storage.from('documents').upload(filePath, file);
      setResult({ data, error });
    } catch (err) {
      setResult({ error: err instanceof Error ? err.message : String(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-8">
      <h1 className="text-xl font-bold mb-4">Supabase Storage Upload Debug</h1>
      <div className="mb-4">
        <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
        <button
          className="ml-2 px-4 py-2 bg-blue-600 text-white rounded"
          onClick={handleUpload}
          disabled={!file || loading}
        >
          {loading ? 'Uploading...' : 'Upload'}
        </button>
      </div>
      <div className="mb-4">
        <b>Current User:</b>
        <pre className="bg-gray-100 p-2 text-xs rounded overflow-x-auto">{JSON.stringify(user, null, 2)}</pre>
      </div>
      <div>
        <b>Upload Result:</b>
        <pre className="bg-gray-100 p-2 text-xs rounded overflow-x-auto">{JSON.stringify(result, null, 2)}</pre>
      </div>
    </div>
  );
} 