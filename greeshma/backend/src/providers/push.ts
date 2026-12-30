import { envConfig } from '../config/env.config';

export interface PushMessageInput {
  token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Sends a push notification via Expo Push API or Firebase FCM when configured,
 * or logs in development when PUSH_PROVIDER=mock.
 */
export async function sendPushNotification(input: PushMessageInput): Promise<{ ok: boolean; provider: string }> {
  if (envConfig.pushProvider === 'mock') {
    return { ok: true, provider: 'mock' };
  }

  if (envConfig.pushProvider === 'expo') {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (envConfig.expoAccessToken) {
      headers.Authorization = `Bearer ${envConfig.expoAccessToken}`;
    }
    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: input.token,
        title: input.title,
        body: input.body,
        data: input.data ?? {},
      }),
    });
    if (!res.ok) throw new Error(`Expo push failed with status ${res.status}`);
    return { ok: true, provider: 'expo' };
  }

  if (envConfig.pushProvider === 'fcm') {
    if (!envConfig.fcmServerKey) throw new Error('FCM_SERVER_KEY is not configured');
    const res = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `key=${envConfig.fcmServerKey}`,
      },
      body: JSON.stringify({
        to: input.token,
        notification: { title: input.title, body: input.body },
        data: input.data ?? {},
      }),
    });
    if (!res.ok) throw new Error(`FCM push failed with status ${res.status}`);
    return { ok: true, provider: 'fcm' };
  }

  return { ok: false, provider: envConfig.pushProvider };
}
