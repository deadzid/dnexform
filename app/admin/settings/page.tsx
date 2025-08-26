'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';

const WebhookSettings = dynamic(() => import('./webhook/page'), { ssr: false });
const TelegramSettings = dynamic(() => import('./telegram/page'), { ssr: false });
const FieldSettings = dynamic(() => import('../../admin/fieldsetting/page'), { ssr: false });

const TABS = [
  { key: 'webhook', label: 'Webhook Settings' },
  { key: 'telegram', label: 'Telegram Settings' },
  { key: 'field', label: 'Field Settings' },
];

export default function AdminSettingsTabs() {
  const [tab, setTab] = useState('webhook');

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Admin Settings</h1>
      <div className="flex border-b border-border mb-6">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-6 py-3 -mb-px border-b-2 transition-colors font-semibold text-lg focus:outline-none
              ${tab === t.key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-primary'}`}
            style={{ minWidth: 180 }}
            type="button"
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="w-full">
        {tab === 'webhook' && <WebhookSettings />}
        {tab === 'telegram' && <TelegramSettings />}
        {tab === 'field' && <FieldSettings />}
      </div>
    </div>
  );
} 