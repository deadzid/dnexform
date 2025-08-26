'use client';
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Save, Loader2, Send, Plus, Trash2, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

const getDefaultWebhookUrl = () => {
  if (typeof window !== 'undefined') {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;
    return baseUrl.replace(/\/$/, '') + '/api/webhook/telegram';
  }
  return '';
};

const COMMAND_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'buttons', label: 'Buttons' },
  { value: 'image', label: 'Image' },
  { value: 'link', label: 'Link' },
];

const emptyCommand = () => ({
  command: '',
  type: 'text',
  response: '',
  description: '',
  buttons: [],
});

const emptyButton = () => ({ text: '', url: '' });

const TelegramSettingsPage: React.FC = () => {
  const [botToken, setBotToken] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [chatId, setChatId] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [defaultReply, setDefaultReply] = useState('');
  const [commands, setCommands] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/admin/settings/telegram')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.value) {
          setBotToken(data.value.botToken || '');
          setChatId(data.value.chatId || '');
          setEnabled(!!data.value.enabled);
          setWelcomeMessage(data.value.welcomeMessage || '');
          setDefaultReply(data.value.defaultReply || '');
          setCommands(Array.isArray(data.value.commands) ? data.value.commands : []);
          if (data.value.webhookUrl) {
            setWebhookUrl(data.value.webhookUrl);
          } else {
            setWebhookUrl(getDefaultWebhookUrl());
          }
        } else {
          setWebhookUrl(getDefaultWebhookUrl());
        }
      });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      let botUsername = '';
      if (botToken) {
        try {
          const infoRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
          const info = await infoRes.json();
          if (info.ok && info.result && info.result.username) {
            botUsername = info.result.username;
          } else {
            throw new Error('Could not fetch bot username from Telegram API.');
          }
        } catch (err) {
          setError('Failed to fetch bot username from Telegram API. Please check your bot token.');
          setSaving(false);
          return;
        }
      }
      const res = await fetch('/api/admin/settings/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          botToken,
          botUsername,
          webhookUrl,
          chatId,
          enabled,
          welcomeMessage,
          defaultReply,
          commands,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Settings saved successfully.');
      } else {
        setError(data.error || 'Failed to save settings.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTestLoading(true);
    setTestResult(null);
    setError(null);
    try {
      const res = await fetch('/api/admin/settings/telegram/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ botToken, chatId }),
      });
      const data = await res.json();
      if (data.success) {
        setTestResult('Test message sent successfully!');
      } else {
        setError(data.error || 'Failed to send test message.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send test message.');
    } finally {
      setTestLoading(false);
    }
  };

  // Drag and drop handlers
  const onDragEnd = (result: any) => {
    if (!result.destination) return;
    const reordered = Array.from(commands);
    const [removed] = reordered.splice(result.source.index, 1);
    reordered.splice(result.destination.index, 0, removed);
    setCommands(reordered);
  };

  // Command CRUD
  const handleAddCommand = () => setCommands([...commands, emptyCommand()]);
  const handleDeleteCommand = (idx: number) => setCommands(commands.filter((_, i) => i !== idx));
  const handleCommandChange = (idx: number, field: string, value: any) => {
    setCommands(commands => commands.map((cmd, i) => i === idx ? { ...cmd, [field]: value } : cmd));
  };
  const handleButtonChange = (cmdIdx: number, btnIdx: number, field: string, value: any) => {
    setCommands(commands => commands.map((cmd, i) =>
      i === cmdIdx ? {
        ...cmd,
        buttons: cmd.buttons.map((b: any, j: number) => j === btnIdx ? { ...b, [field]: value } : b)
      } : cmd
    ));
  };
  const handleAddButton = (cmdIdx: number) => {
    setCommands(commands => commands.map((cmd, i) =>
      i === cmdIdx ? { ...cmd, buttons: [...(cmd.buttons || []), emptyButton()] } : cmd
    ));
  };
  const handleDeleteButton = (cmdIdx: number, btnIdx: number) => {
    setCommands(commands => commands.map((cmd, i) =>
      i === cmdIdx ? { ...cmd, buttons: cmd.buttons.filter((_: any, j: number) => j !== btnIdx) } : cmd
    ));
  };

  return (
    <div className="w-full rounded-lg p-8 shadow bg-card dark:bg-card text-card-foreground border border-border">
      <h1 className="text-3xl font-bold mb-6">Telegram Bot Settings</h1>
      <div className="mb-4">
        <label className="block font-medium mb-1">Bot API Token</label>
        <input
          type="text"
          className="w-full border rounded p-2 mb-2"
          value={botToken}
          onChange={e => setBotToken(e.target.value)}
          placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
        />
        <div className="text-xs text-gray-500">Get this from <a href="https://t.me/BotFather" target="_blank" rel="noopener noreferrer" className="underline">@BotFather</a> on Telegram.</div>
      </div>
      <div className="mb-4">
        <label className="block font-medium mb-1">Webhook URL</label>
        <input
          type="text"
          className="w-full border rounded p-2 mb-2"
          value={webhookUrl}
          onChange={e => setWebhookUrl(e.target.value)}
          placeholder="https://yourdomain.com/api/webhook/telegram"
        />
        <div className="text-xs text-gray-500">Set this as your webhook in Telegram. <a href="https://core.telegram.org/bots/api#setwebhook" target="_blank" rel="noopener noreferrer" className="underline">Docs</a></div>
      </div>
      <div className="mb-4">
        <label className="block font-medium mb-1">Default Chat ID (optional)</label>
        <input
          type="text"
          className="w-full border rounded p-2 mb-2"
          value={chatId}
          onChange={e => setChatId(e.target.value)}
          placeholder="123456789 or @channelusername"
        />
        <div className="text-xs text-gray-500">Where to send notifications by default.</div>
      </div>
      <div className="mb-4 flex items-center">
        <input
          type="checkbox"
          checked={enabled}
          onChange={e => setEnabled(e.target.checked)}
          className="form-checkbox h-5 w-5 text-blue-600 mr-2"
        />
        <span className="font-medium">Enable Telegram Integration</span>
      </div>
      <div className="mb-4">
        <label className="block font-medium mb-1">Welcome Message</label>
        <textarea
          className="w-full border rounded p-2 mb-2"
          value={welcomeMessage}
          onChange={e => setWelcomeMessage(e.target.value)}
          placeholder="Welcome to DNeX Bot!"
        />
      </div>
      <div className="mb-4">
        <label className="block font-medium mb-1">Default Reply</label>
        <textarea
          className="w-full border rounded p-2 mb-2"
          value={defaultReply}
          onChange={e => setDefaultReply(e.target.value)}
          placeholder="Sorry, I didn't understand that."
        />
      </div>
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <label className="block font-medium">Commands</label>
          <Button type="button" className="ml-2" onClick={handleAddCommand}>
            <Plus className="h-4 w-4 mr-1" /> Add Command
          </Button>
        </div>
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="commands-droppable">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps}>
                {commands.map((cmd, idx) => (
                  <Draggable key={idx} draggableId={`cmd-${idx}`} index={idx}>
                    {(dragProvided) => (
                      <div
                        className="mb-4 p-4 rounded border bg-white/80 shadow flex flex-col gap-2 relative"
                        ref={dragProvided.innerRef}
                        {...dragProvided.draggableProps}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <span {...dragProvided.dragHandleProps} className="cursor-move"><GripVertical className="h-4 w-4 text-gray-400" /></span>
                          <input
                            type="text"
                            className="border rounded px-2 py-1 flex-1"
                            value={cmd.command}
                            onChange={e => handleCommandChange(idx, 'command', e.target.value)}
                            placeholder="/command"
                          />
                          <select
                            className="border rounded px-2 py-1"
                            value={cmd.type}
                            onChange={e => handleCommandChange(idx, 'type', e.target.value)}
                          >
                            {COMMAND_TYPES.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                          </select>
                          <Button type="button" variant="ghost" onClick={() => handleDeleteCommand(idx)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                        </div>
                        <input
                          type="text"
                          className="border rounded px-2 py-1 mb-1"
                          value={cmd.description || ''}
                          onChange={e => handleCommandChange(idx, 'description', e.target.value)}
                          placeholder="Description/help text (optional)"
                        />
                        {cmd.type === 'text' && (
                          <textarea
                            className="border rounded px-2 py-1 w-full"
                            value={cmd.response}
                            onChange={e => handleCommandChange(idx, 'response', e.target.value)}
                            placeholder="Text response"
                          />
                        )}
                        {cmd.type === 'buttons' && (
                          <div className="flex flex-col gap-2">
                            <textarea
                              className="border rounded px-2 py-1 w-full"
                              value={cmd.response}
                              onChange={e => handleCommandChange(idx, 'response', e.target.value)}
                              placeholder="Message before buttons"
                            />
                            <div className="flex flex-col gap-2">
                              {cmd.buttons && cmd.buttons.map((btn: any, btnIdx: number) => (
                                <div key={btnIdx} className="flex gap-2 items-center">
                                  <input
                                    type="text"
                                    className="border rounded px-2 py-1 flex-1"
                                    value={btn.text}
                                    onChange={e => handleButtonChange(idx, btnIdx, 'text', e.target.value)}
                                    placeholder="Button text"
                                  />
                                  <input
                                    type="text"
                                    className="border rounded px-2 py-1 flex-1"
                                    value={btn.url}
                                    onChange={e => handleButtonChange(idx, btnIdx, 'url', e.target.value)}
                                    placeholder="Button URL (or callback_data)"
                                  />
                                  <Button type="button" variant="ghost" onClick={() => handleDeleteButton(idx, btnIdx)}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                                </div>
                              ))}
                              <Button type="button" size="sm" onClick={() => handleAddButton(idx)}><Plus className="h-4 w-4 mr-1" /> Add Button</Button>
                            </div>
                          </div>
                        )}
                        {cmd.type === 'image' && (
                          <div className="flex flex-col gap-2">
                            <input
                              type="text"
                              className="border rounded px-2 py-1"
                              value={cmd.response}
                              onChange={e => handleCommandChange(idx, 'response', e.target.value)}
                              placeholder="Image URL"
                            />
                            <textarea
                              className="border rounded px-2 py-1 w-full"
                              value={cmd.caption || ''}
                              onChange={e => handleCommandChange(idx, 'caption', e.target.value)}
                              placeholder="Caption (optional)"
                            />
                          </div>
                        )}
                        {cmd.type === 'link' && (
                          <div className="flex flex-col gap-2">
                            <input
                              type="text"
                              className="border rounded px-2 py-1"
                              value={cmd.response}
                              onChange={e => handleCommandChange(idx, 'response', e.target.value)}
                              placeholder="Link URL"
                            />
                            <input
                              type="text"
                              className="border rounded px-2 py-1"
                              value={cmd.linkText || ''}
                              onChange={e => handleCommandChange(idx, 'linkText', e.target.value)}
                              placeholder="Display text for link"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
      <div className="flex gap-4 mb-4">
        <Button className={`bg-primary text-primary-foreground`} onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save
        </Button>
        <Button className="bg-green-600 text-white" onClick={handleTest} disabled={testLoading || !botToken || !chatId}>
          {testLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Send className="h-4 w-4 mr-2" />}
          Send Test Message
        </Button>
      </div>
      {message && <div className="text-green-600 mb-2">{message}</div>}
      {testResult && <div className="text-green-600 mb-2">{testResult}</div>}
      {error && <div className="text-red-600 mb-2">{error}</div>}
      <div className="mt-6 text-xs text-gray-500">
        <b>Best Practices:</b>
        <ul className="list-disc ml-5 mt-1">
          <li>Keep your bot token secret. Do not expose it in client-side code.</li>
          <li>Set your webhook URL in Telegram using the <code>/setwebhook</code> command with @BotFather or the Telegram API.</li>
          <li>Use a dedicated chat or channel for notifications.</li>
          <li>Test your integration after saving settings.</li>
        </ul>
      </div>
    </div>
  );
};

export default TelegramSettingsPage; 