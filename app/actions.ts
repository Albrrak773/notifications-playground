'use server'

import { eq } from 'drizzle-orm'
import webpush from 'web-push'
import { db } from '@/db'
import { subscriptions } from '@/db/schema'

webpush.setVapidDetails(
  'mailto:test@example.com',
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

export async function subscribeUser(sub: { endpoint: string; keys: { p256dh: string; auth: string } }) {
  try {
    await db.insert(subscriptions).values({
      endpoint: sub.endpoint,
      keys: JSON.stringify(sub.keys),
    }).onConflictDoNothing()
    return { success: true }
  } catch (error) {
    console.error('Error saving subscription:', error)
    return { success: false, error: 'Failed to save subscription' }
  }
}

export async function unsubscribeUser(endpoint: string) {
  try {
    await db.delete(subscriptions).where(eq(subscriptions.endpoint, endpoint))
    return { success: true }
  } catch (error) {
    console.error('Error removing subscription:', error)
    return { success: false, error: 'Failed to remove subscription' }
  }
}

export async function sendNotification(message: string) {
  const allSubs = await db.select().from(subscriptions)

  if (allSubs.length === 0) {
    return { success: false, error: 'No subscribers' }
  }

  const payload = JSON.stringify({
    title: 'Notifications Playground',
    body: message,
    icon: '/icon-192x192.png',
  })

  let sent = 0
  let failed = 0

  for (const sub of allSubs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: JSON.parse(sub.keys),
        },
        payload
      )
      sent++
    } catch {
      failed++
    }
  }

  return { success: true, sent: sent as number, failed: failed as number }
}

export async function getSubscribers() {
  const allSubs = await db.select().from(subscriptions)
  return allSubs
}