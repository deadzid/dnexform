# Telegram Bot Integration & Webhook Setup (DNeX Forms)

## Overview

This document explains how the Telegram bot integration works in the DNeX Forms system, including webhook setup, onboarding flow, and troubleshooting.

---

## 1. How the Integration Works

- The Telegram bot is used for user onboarding and notifications.
- When a user completes their profile, they are prompted to scan a QR code or click a link to start a chat with the bot.
- The QR/link is: `https://t.me/<bot_username>?start=<user_id>`
- When the user clicks "Start" in Telegram, Telegram sends a webhook POST to your server (`/api/webhook/telegram`).
- The webhook handler updates the user's profile with their Telegram chat ID and completes onboarding.

---

## 2. Setting the Webhook URL

**Telegram will only send updates to your server if a webhook is set!**

### Set the webhook using your bot token and your public webhook URL:

```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=<YOUR_WEBHOOK_URL>
```

**Example:**

```
https://api.telegram.org/bot7722218940:AAETk3tWercxXAdOk_KOwhetch7eoIAm4x0/setWebhook?url=https://forms.dnex.work/api/webhook/telegram
```

- Open this link in your browser. You should see:
  ```
  {"ok":true,"result":true,"description":"Webhook was set"}
  ```

---

## 3. Checking Webhook Status

To verify the webhook is set and see any errors:

```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo
```

- You should see your webhook URL in the `"url"` field.
- If `"url": ""`, **no webhook is set** and Telegram will not send updates.
- `pending_update_count` shows how many updates are waiting to be delivered.

---

## 4. Admin UI Configuration

- Set your bot token in the admin Telegram settings page.
- The system will fetch and store the bot username automatically.
- The webhook URL is also shown and can be copied.
- You can check the webhook status from the onboarding debug panel.

---

## 5. Onboarding Flow

- User completes their profile.
- User is shown a QR code and link to the Telegram bot.
- User clicks "Start" in Telegram.
- Telegram sends a webhook POST to `/api/webhook/telegram`.
- The backend updates the user's `telegram` field in `users_profiles`.
- The frontend polls for this field and completes onboarding when set.

---

## 6. Troubleshooting

### Onboarding stuck at "Waiting for Telegram registration..."

- **Check the webhook status** using the debug panel or `/getWebhookInfo`.
- If `url` is empty, set the webhook as described above.
- If there are pending updates, they will be delivered once the webhook is set.
- Check your server logs for POSTs to `/api/webhook/telegram`.
- Make sure your server is publicly accessible (not localhost) for Telegram to reach it.

### Common Issues

- **No webhook set:** Telegram is not sending updates. Set the webhook.
- **SSL or 404 errors:** Your webhook URL must be HTTPS and reachable from the public internet.
- **Bot token invalid:** Double-check your bot token in the admin UI.
- **User not registered:** Make sure the `/start <user_id>` command is sent (the QR/link does this automatically).

---

## 7. Example API Calls

**Set webhook:**

```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=<YOUR_WEBHOOK_URL>
```

**Check webhook status:**

```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/getWebhookInfo
```

---

## 8. References

- [Telegram Bot API: setWebhook](https://core.telegram.org/bots/api#setwebhook)
- [Telegram Bot API: getWebhookInfo](https://core.telegram.org/bots/api#getwebhookinfo)
- [DNeX Forms Admin UI: Telegram Settings]

---

**If you encounter issues not covered here, check your server logs and the onboarding debug panel, or contact the development team.**

## Bug: setInterval Polling Not Working in Telegram Registration Step

### Symptoms

- Automatic polling for Telegram registration did not work (no DB polls shown in debug panel), but manual polling worked fine.
- The polling debug panel stayed quiet, and registration never completed automatically.

### Diagnosis

- The polling logic used setInterval inside a useEffect hook.
- In React (especially with Next.js and React 18+), setInterval in useEffect can be unreliable due to effect cleanup, re-renders, and stale closures.
- The interval was being cleared or not restarted as expected, so polling never happened after the first render.

### Solution

- Refactored the polling logic to use a recursive setTimeout approach instead of setInterval.
- This ensures only one poll runs at a time, and polling is robust against re-renders and state changes.
- After this change, automatic polling worked as expected and registration completed automatically when the DB was updated.

### Code Example

```tsx
useEffect(() => {
  let stopped = false;
  async function poll() {
    if (stopped) return;
    // ...fetch logic...
    if (!stopped && !telegramRegistered) {
      setTimeout(poll, 2000);
    }
  }
  if (user && telegramBot && !telegramRegistered) {
    poll();
  }
  return () => {
    stopped = true;
  };
}, [user, telegramBot, telegramRegistered]);
```
