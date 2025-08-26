import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: NextRequest) {
  // Fetch Telegram settings from the DB
  const { data, error } = await supabaseAdmin
    .schema('dnexforms')
    .from('admin_settings')
    .select('value')
    .eq('key', 'telegram')
    .single();

  if (error || !data || !data.value || !data.value.botToken) {
    return NextResponse.json({ error: 'Telegram bot token not set in admin settings' }, { status: 500 });
  }

  const config = data.value;
  const botToken = config.botToken;
  const welcomeMessage = config.welcomeMessage || 'Welcome to DNeX Bot!';
  const commands = Array.isArray(config.commands) ? config.commands : [];
  const defaultReply = config.defaultReply || "Sorry, I didn't understand that.";

  // Parse the incoming Telegram update
  const update = await req.json();
  const message = update.message;
  if (!message || !message.chat || !message.text) {
    return new NextResponse('No message to process', { status: 200 });
  }
  const chatId = message.chat.id;
  const text = message.text.trim();

  let replyType = 'text';
  let replyText = '';
  let replyButtons = undefined;
  let replyImage = undefined;
  let replyLink = undefined;

  // Handle /start <user_id> for registration
  if (text.startsWith('/start')) {
    // /start or /start <user_id>
    const parts = text.split(' ');
    if (parts.length === 2 && parts[1]) {
      const userId = parts[1];
      // Update users_profiles.telegram and users.role
      await supabaseAdmin
        .schema('dnexforms')
        .from('users_profiles')
        .update({ telegram: String(chatId) })
        .eq('user_id', userId);
      await supabaseAdmin
        .schema('dnexforms')
        .from('users')
        .update({ role: 'user' })
        .eq('id', userId);
      replyText = 'Telegram registration complete! You may now return to the web app.';
    } else {
      replyText = welcomeMessage;
    }
    replyType = 'text';
  } else if (text.startsWith('/')) {
    const cmd = commands.find((c: any) => c.command === text);
    if (cmd) {
      replyType = cmd.type || 'text';
      replyText = cmd.response || '';
      if (replyType === 'buttons') {
        replyButtons = Array.isArray(cmd.buttons) ? cmd.buttons : [];
      } else if (replyType === 'image') {
        replyImage = cmd.response;
      } else if (replyType === 'link') {
        replyLink = cmd.response;
      }
    } else {
      replyText = defaultReply;
      replyType = 'text';
    }
  } else {
    replyText = defaultReply;
    replyType = 'text';
  }

  // Send reply to Telegram based on type
  if (replyType === 'buttons' && replyButtons && replyButtons.length > 0) {
    // Inline keyboard
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: replyText,
        reply_markup: {
          inline_keyboard: [replyButtons.map((b: any) => ({ text: b.text, url: b.url, callback_data: b.callback_data }))],
        },
      }),
    });
  } else if (replyType === 'image' && replyImage) {
    await fetch(`https://api.telegram.org/bot${botToken}/sendPhoto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: replyImage,
        caption: replyText,
      }),
    });
  } else if (replyType === 'link' && replyLink) {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: `[${replyText}](${replyLink})`,
        parse_mode: 'Markdown',
      }),
    });
  } else {
    // Default to text
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: replyText,
      }),
    });
  }

  return new NextResponse('OK', { status: 200 });
} 