'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { sendNotification, getSubscribers } from '../actions'

type Subscriber = {
  id: string
  endpoint: string
  createdAt: Date
}

export default function AdminPage() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const subs = await getSubscribers()
      if (!cancelled) setSubscribers(subs as Subscriber[])
    }
    load()
    return () => { cancelled = true }
  }, [])

  const refresh = useCallback(async () => {
    const subs = await getSubscribers()
    setSubscribers(subs as Subscriber[])
  }, [])

  async function handleSend() {
    if (!message.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const res = await sendNotification(message)
      if (res.success && 'sent' in res) {
        setResult({ sent: res.sent ?? 0, failed: res.failed ?? 0 })
      }
      setMessage('')
    } catch {
      // error
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-lg space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
            <p className="text-sm text-muted-foreground">Send push notifications to all subscribers</p>
          </div>
          <Link href="/" className="text-xs text-muted-foreground hover:text-foreground transition">
            &larr; Subscriber View
          </Link>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Subscribers</h2>
            <span className="text-xs text-muted-foreground">{subscribers.length} total</span>
          </div>

          {subscribers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No subscribers yet.</p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {subscribers.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                  <span className="font-mono text-xs text-muted-foreground truncate max-w-[280px]">
                    {sub.endpoint.replace('https://fcm.googleapis.com/fcm/send/', '').slice(0, 40)}...
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(sub.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={refresh}
            className="text-xs text-muted-foreground hover:text-foreground transition cursor-pointer"
          >
            Refresh
          </button>
        </div>

        <div className="rounded-lg border bg-card text-card-foreground p-6 space-y-4">
          <h2 className="font-semibold">Send Notification</h2>
          <div className="space-y-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder="Enter notification message..."
              className="w-full rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
            />
            <button
              onClick={handleSend}
              disabled={loading || !message.trim() || subscribers.length === 0}
              className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Sending...' : 'Send to All'}
            </button>
          </div>

          {result && (
            <div className="text-sm space-y-1">
              <p className="text-emerald-600">Sent: {result.sent}</p>
              {result.failed > 0 && <p className="text-destructive">Failed: {result.failed}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}