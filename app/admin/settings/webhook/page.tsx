'use client';

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Save, Loader2, RefreshCcw, Send } from "lucide-react";
import triggerList from './trigger.json';

const defaultConfig = {
  enabled: false,
  webhook_url: '',
  payload_template: '',
  headers: '',
};

const theme = {
  primary: 'bg-[oklch(0.637_0.237_25.331)]',
  primaryText: 'text-[oklch(0.971_0.013_17.38)]',
  card: 'bg-[oklch(1_0_0)]',
  cardText: 'text-[oklch(0.141_0.005_285.823)]',
  border: 'border-[oklch(0.92_0.004_286.32)]',
};

const sampleSubmission = {
  id: "sample-uuid",
  form_id: "form-uuid",
  user_id: "user-uuid",
  data_user: { name: "John Doe", email: "john@example.com" },
  data_non_financial: { department: "IT" },
  data_financial: { amount: 1000 },
  data_document: { doc: "file.pdf" },
  data_approver: { approved: false },
  status: "pending",
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z"
};

function applyTemplate(template: string, data: any) {
  if (!template) return data;
  try {
    // Replace {{var}} in template with data[var]
    return JSON.parse(
      template.replace(/{{(.*?)}}/g, (_, key: string) => {
        const value = key.trim().split('.').reduce((o: any, k: string) => (o ? o[k] : ''), data);
        return typeof value === 'string' ? value : JSON.stringify(value);
      })
    );
  } catch {
    return data;
  }
}

const WebhookTestBlock: React.FC = () => {
  const [url, setUrl] = useState('');
  const [payload, setPayload] = useState(
    JSON.stringify({ test: 'webhook', timestamp: new Date().toISOString() }, null, 2)
  );
  const [response, setResponse] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTest = async () => {
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const parsedPayload = JSON.parse(payload);
      let res, data;
      if (url.startsWith('/')) {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsedPayload),
        });
        try {
          data = await res.json();
        } catch {
          data = await res.text();
        }
      } else {
        res = await fetch('/api/proxy-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, payload: parsedPayload }),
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
    <div className="rounded-lg p-6 shadow bg-card dark:bg-card text-card-foreground border border-border mb-8">
      <h2 className="text-xl font-bold mb-4">Webhook Test</h2>
      <div className="mb-2">
        <label className="block font-medium mb-1">Webhook URL</label>
        <input
          type="text"
          className="w-full border rounded p-2 mb-2"
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="https://example.com/webhook or /api/webhook"
        />
      </div>
      <div className="mb-2">
        <label className="block font-medium mb-1">Payload (JSON)</label>
        <textarea
          className="w-full border rounded p-2 font-mono mb-2"
          rows={3}
          value={payload}
          onChange={e => setPayload(e.target.value)}
        />
      </div>
      <Button
        className={`mt-2 ${theme.primary} ${theme.primaryText}`}
        onClick={handleTest}
        disabled={loading}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCcw className="h-4 w-4 mr-2" />}
        Send Test Webhook
      </Button>
      {error && <div className="mt-4 text-red-600">Error: {error}</div>}
      {response && (
        <div className="mt-4">
          <div className="font-semibold mb-1">Response:</div>
          <pre className="bg-muted dark:bg-muted p-2 rounded text-sm overflow-x-auto text-card-foreground">{typeof response === 'string' ? response : JSON.stringify(response, null, 2)}</pre>
        </div>
      )}
    </div>
  );
};

const WebhookSettingsPage: React.FC = () => {
  const [configs, setConfigs] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState<{ [key: string]: boolean }>({});
  const [message, setMessage] = useState<{ [key: string]: string | null }>({});
  const [error, setError] = useState<{ [key: string]: string | null }>({});
  const [loading, setLoading] = useState(true);
  const [testOpen, setTestOpen] = useState<{ [key: string]: boolean }>({});
  const [testPayload, setTestPayload] = useState<{ [key: string]: string }>({});
  const [testLoading, setTestLoading] = useState<{ [key: string]: boolean }>({});
  const [testResponse, setTestResponse] = useState<{ [key: string]: any }>({});
  const [testError, setTestError] = useState<{ [key: string]: string | null }>({});
  const [availableTriggers, setAvailableTriggers] = useState<typeof triggerList>([]);
  const [selectedTrigger, setSelectedTrigger] = useState<string>('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  useEffect(() => {
    const fetchConfigs = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/settings/webhook-config");
        const data = await res.json();
        if (data.success && Array.isArray(data.configs)) {
          const configMap: any = {};
          for (const c of data.configs) {
            configMap[c.trigger_type] = c;
          }
          setConfigs(configMap);
        }
      } catch (err) {
        // Optionally handle error
      } finally {
        setLoading(false);
      }
    };
    fetchConfigs();
  }, []);

  useEffect(() => {
    // Set available triggers (those in trigger.json but not in DB/configs)
    setAvailableTriggers(triggerList.filter(t => !configs[t.trigger_type]));
  }, [configs]);

  const handleChange = (trigger: string, field: string, value: any) => {
    setConfigs((prev: Record<string, any>) => ({
      ...prev,
      [trigger]: {
        ...prev[trigger],
        [field]: value,
      },
    }));
  };

  const handleSave = async (trigger: string) => {
    setSaving((prev: Record<string, boolean>) => ({ ...prev, [trigger]: true }));
    setMessage((prev: Record<string, string | null>) => ({ ...prev, [trigger]: null }));
    setError((prev: Record<string, string | null>) => ({ ...prev, [trigger]: null }));
    try {
      const configToSave = {
        trigger_type: trigger,
        enabled: configs[trigger].enabled,
        webhook_url: configs[trigger].webhook_url,
        payload_template: configs[trigger].payload_template || null,
        headers: configs[trigger].headers || null,
      };
      const res = await fetch("/api/admin/settings/webhook-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configs: [configToSave] }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage((prev: Record<string, string | null>) => ({ ...prev, [trigger]: "Settings saved successfully." }));
      } else {
        setError((prev: Record<string, string | null>) => ({ ...prev, [trigger]: data.error || "Failed to save settings." }));
      }
    } catch (err: any) {
      setError((prev: Record<string, string | null>) => ({ ...prev, [trigger]: err.message || "Failed to save settings." }));
    } finally {
      setSaving((prev: Record<string, boolean>) => ({ ...prev, [trigger]: false }));
    }
  };

  const handleTestOpen = (trigger: string) => {
    setTestOpen(prev => ({ ...prev, [trigger]: !prev[trigger] }));
    if (!testPayload[trigger]) {
      // Prepare payload using template or full sample
      const config = configs[trigger];
      const payload = config?.payload_template
        ? JSON.stringify(applyTemplate(config.payload_template, sampleSubmission), null, 2)
        : JSON.stringify(sampleSubmission, null, 2);
      setTestPayload(prev => ({ ...prev, [trigger]: payload }));
    }
  };

  const handleTestWebhook = async (trigger: string) => {
    setTestLoading(prev => ({ ...prev, [trigger]: true }));
    setTestError(prev => ({ ...prev, [trigger]: null }));
    setTestResponse(prev => ({ ...prev, [trigger]: null }));
    try {
      const config = configs[trigger];
      const url = config.webhook_url;
      const payload = JSON.parse(testPayload[trigger]);
      let headers = { 'Content-Type': 'application/json' };
      if (config.headers) {
        try {
          const custom = JSON.parse(config.headers);
          headers = { ...headers, ...custom };
        } catch {}
      }
      let res, data;
      if (url.startsWith('/')) {
        res = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        try { data = await res.json(); } catch { data = await res.text(); }
      } else {
        res = await fetch('/api/proxy-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url, payload, headers }),
        });
        try { data = await res.json(); } catch { data = await res.text(); }
      }
      setTestResponse(prev => ({ ...prev, [trigger]: data }));
    } catch (err: any) {
      setTestError(prev => ({ ...prev, [trigger]: err.message || 'Failed to send test webhook.' }));
    } finally {
      setTestLoading(prev => ({ ...prev, [trigger]: false }));
    }
  };

  const handleAddTrigger = async () => {
    if (!selectedTrigger) return;
    setAddLoading(true);
    setAddError(null);
    const trigger = triggerList.find(t => t.trigger_type === selectedTrigger);
    if (!trigger) return;
    try {
      const newConfig = {
        trigger_type: trigger.trigger_type,
        description: trigger.description,
        enabled: false,
        webhook_url: null,
        payload_template: null,
        headers: null,
      };
      const res = await fetch('/api/admin/settings/webhook-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: [newConfig] }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to add trigger');
      // Refetch configs
      setConfigs((prev: any) => ({ ...prev, [trigger.trigger_type]: newConfig }));
      setSelectedTrigger('');
    } catch (err: any) {
      setAddError(err.message || 'Failed to add trigger');
    } finally {
      setAddLoading(false);
    }
  };

  return (
    <div className="w-full px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Webhook Settings</h1>
      <WebhookTestBlock />
      <div className="mb-6 flex items-center gap-4">
        <select
          className="border rounded p-2 min-w-[220px]"
          value={selectedTrigger}
          onChange={e => setSelectedTrigger(e.target.value)}
        >
          <option value="">Select trigger to add...</option>
          {availableTriggers.map(t => (
            <option key={t.trigger_type} value={t.trigger_type}>{t.description} ({t.trigger_type})</option>
          ))}
        </select>
        <Button onClick={handleAddTrigger} disabled={!selectedTrigger || addLoading} size="sm">
          {addLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : '+'}
          Add Trigger
        </Button>
        {addError && <span className="text-red-600 text-xs ml-2">{addError}</span>}
      </div>
      {loading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto w-full">
          <div className="rounded-lg border border-border bg-card dark:bg-card">
            <table className="min-w-full bg-card dark:bg-card text-card-foreground">
              <thead className="bg-muted dark:bg-muted text-card-foreground">
                <tr>
                  <th className="p-2 border-b font-semibold">Trigger Name</th>
                  <th className="p-2 border-b font-semibold">Description</th>
                  <th className="p-2 border-b font-semibold">Enabled</th>
                  <th className="p-2 border-b font-semibold">Webhook URL</th>
                  <th className="p-2 border-b font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(configs).length === 0 ? (
                  <tr><td colSpan={5} className="text-center text-muted-foreground p-4">No triggers configured. Add one above.</td></tr>
                ) : (
                  Object.entries(configs).map(([trigger, config]) => {
                    const typedConfig = config as {
                      description?: string;
                      enabled: boolean;
                      webhook_url?: string;
                      payload_template?: string;
                      headers?: string;
                    };
                    return (
                      <tr key={trigger} className="border-b bg-card dark:bg-card text-card-foreground">
                        <td className="p-2 font-mono text-xs">{trigger}</td>
                        <td className="p-2 text-sm">{typedConfig.description || ''}</td>
                        <td className="p-2">
                          <input
                            type="checkbox"
                            checked={typedConfig.enabled}
                            onChange={e => handleChange(trigger, 'enabled', e.target.checked)}
                            className="form-checkbox h-5 w-5 text-blue-600"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            className="w-full border rounded p-2 text-xs"
                            value={typedConfig.webhook_url || ''}
                            onChange={e => handleChange(trigger, 'webhook_url', e.target.value)}
                            placeholder="https://example.com/webhook"
                          />
                        </td>
                        <td className="p-2">
                          <Button
                            className={`mr-2 ${theme.primary} ${theme.primaryText}`}
                            onClick={() => handleSave(trigger)}
                            disabled={saving[trigger]}
                            size="sm"
                          >
                            {saving[trigger] ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <Save className="h-4 w-4 mr-2" />
                            )}
                            Save
                          </Button>
                          {message[trigger] && <span className="text-green-600 text-xs ml-1">{message[trigger]}</span>}
                          {error[trigger] && <span className="text-red-600 text-xs ml-1">{error[trigger]}</span>}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default WebhookSettingsPage; 