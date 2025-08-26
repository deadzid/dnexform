"use client";
import { useEffect, useState, useRef } from "react";
import QRCodeStyling from 'qr-code-styling';
import { Card } from "@/components/ui/card";

export default function TelegramRegistrationStep({ user, onSuccess }: { user: any, onSuccess: () => void }) {
  const [telegramBot, setTelegramBot] = useState<{ username: string, botToken: string } | null>(null);
  const [telegramRegistered, setTelegramRegistered] = useState(false);
  const [lastPollDebugs, setLastPollDebugs] = useState<any[]>([]);
  const qrRef = useRef<HTMLDivElement>(null);

  // Fetch Telegram bot settings
  useEffect(() => {
    (async () => {
      const tgRes = await fetch('/api/admin/settings/telegram');
      const tgData = await tgRes.json();
      if (tgData.success && tgData.value && tgData.value.botToken && tgData.value.botUsername) {
        setTelegramBot({ username: tgData.value.botUsername, botToken: tgData.value.botToken });
      }
    })();
  }, []);

  // Poll for Telegram registration (robust recursive setTimeout)
  useEffect(() => {
    let stopped = false;
    async function poll() {
      if (stopped) return;
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ table: "users_profiles", operation: "read", data: { user_id: user.id } })
      });
      const data = await res.json();
      setLastPollDebugs(prev => [{ timestamp: new Date().toLocaleTimeString(), data }, ...prev]);
      if (Array.isArray(data.data) && data.data[0]?.telegram) {
        setTelegramRegistered(true);
        if (onSuccess) onSuccess();
        return;
      }
      if (!stopped && !telegramRegistered) {
        setTimeout(poll, 2000);
      }
    }
    if (user && telegramBot && !telegramRegistered) {
      poll();
    }
    return () => { stopped = true; };
  }, [user, telegramBot, telegramRegistered, onSuccess]);

  // QR code generation
  useEffect(() => {
    if (user && telegramBot && qrRef.current) {
      const tgLink = `https://t.me/${telegramBot.username}?start=${user.id}`;
      const qrCode = new QRCodeStyling({
        width: 180,
        height: 180,
        data: tgLink,
        image: '/logo-red.png',
        dotsOptions: { color: '#b71c1c', type: 'rounded' },
        backgroundOptions: { color: '#fff' },
        imageOptions: { crossOrigin: 'anonymous', imageSize: 0.27 },
      });
      qrRef.current.innerHTML = '';
      qrCode.append(qrRef.current);
    }
  }, [user, telegramBot]);

  if (!user || !telegramBot) return null;
  const tgLink = `https://t.me/${telegramBot.username}?start=${user.id}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60">
      <Card className="w-full max-w-lg shadow-2xl animate-fade-in flex flex-col items-center p-8">
        <h2 className="text-xl font-bold mb-4">Register Your Telegram</h2>
        <div className="mb-2 text-gray-700 dark:text-gray-200 text-center">
          Scan the QR code or click the link below to start a chat with our Telegram bot.<br />
          <span className="font-semibold">After clicking \"Start\" in Telegram, this page will automatically continue.</span>
        </div>
        <div className="my-4">
          <div ref={qrRef} style={{ background: 'white', padding: 8, borderRadius: 8, display: 'inline-block' }} />
        </div>
        <a href={tgLink} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-lg mb-4">Open Telegram Bot</a>
        <div className="text-xs text-gray-500 mb-2">If you are on your phone, just tap the link above.</div>
        <div className="text-xs text-gray-500 mb-2">Waiting for Telegram registration...</div>
      </Card>
    </div>
  );
} 