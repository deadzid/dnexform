'use client';

import React, { useState } from 'react';

/**
 * Webhook Test Page
 * Allows sending a POST request to any webhook URL with a custom JSON payload.
 * Uses a proxy endpoint for cross-origin requests to avoid CORS issues.
 */
const WebhookTestPage: React.FC = () => {
  const [webhookUrl, setWebhookUrl] = useState<string>('/api/webhook');
  const [jsonInput, setJsonInput] = useState<string>(
    JSON.stringify({ test: 'value', timestamp: new Date().toISOString() }, null, 2)
  );
  const [response, setResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSendWebhook = async () => {
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const payload = JSON.parse(jsonInput);
      let res, data;
      if (webhookUrl.startsWith('/')) {
        // Same-origin: send directly
        res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        try {
          data = await res.json();
        } catch {
          data = await res.text();
        }
      } else {
        // Cross-origin: use proxy
        res = await fetch('/api/proxy-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: webhookUrl, payload }),
        });
        try {
          data = await res.json();
        } catch {
          data = await res.text();
        }
      }
      setResponse(data);
    } catch (err: any) {
      setError(err.message || 'Invalid JSON or network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-white rounded shadow mt-10">
      <h1 className="text-2xl font-bold mb-4">Webhook Test Page</h1>
      <label className="block mb-2 font-semibold">Webhook URL:</label>
      <input
        className="w-full p-2 border rounded mb-4"
        type="text"
        value={webhookUrl}
        onChange={e => setWebhookUrl(e.target.value)}
        placeholder="https://webhook.site/xxxx-xxxx-xxxx or /api/webhook"
      />
      <label className="block mb-2 font-semibold">JSON Payload:</label>
      <textarea
        className="w-full h-40 p-2 border rounded mb-4 font-mono"
        value={jsonInput}
        onChange={e => setJsonInput(e.target.value)}
      />
      <button
        className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        onClick={handleSendWebhook}
        disabled={loading}
      >
        {loading ? 'Sending...' : 'Send Webhook'}
      </button>
      {error && <div className="mt-4 text-red-600">Error: {error}</div>}
      {response && (
        <div className="mt-4">
          <div className="font-semibold mb-1">Response:</div>
          <pre className="bg-gray-100 p-2 rounded text-sm overflow-x-auto">{typeof response === 'string' ? response : JSON.stringify(response, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

export default WebhookTestPage; 