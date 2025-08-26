import { supabaseAdmin } from './supabaseAdmin';

export async function triggerWebhook(trigger_type: string, payload: any) {
  try {
    const { data: config, error } = await supabaseAdmin
      .schema('dnexforms')
      .from('webhook_configs')
      .select('*')
      .eq('trigger_type', trigger_type)
      .single();
    if (error || !config) {
      console.warn(`[Webhook] No config found for trigger_type: ${trigger_type}`);
      return;
    }
    if (!config.enabled || !config.webhook_url) {
      console.info(`[Webhook] Trigger ${trigger_type} is disabled or has no URL.`);
      return;
    }
    let headers = { 'Content-Type': 'application/json' };
    if (config.headers) {
      try {
        const custom = typeof config.headers === 'string' ? JSON.parse(config.headers) : config.headers;
        headers = { ...headers, ...custom };
      } catch {}
    }
    const res = await fetch(config.webhook_url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error(`[Webhook] Failed to send webhook for ${trigger_type}:`, res.status, text);
    } else {
      console.info(`[Webhook] Webhook sent for ${trigger_type}`);
    }
  } catch (err) {
    console.error(`[Webhook] Error triggering webhook for ${trigger_type}:`, err);
  }
} 