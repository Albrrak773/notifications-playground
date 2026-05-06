'use client'

import { useState, useEffect, useCallback } from 'react'
import { subscribeUser, unsubscribeUser, sendNotification } from './actions'

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

type LogEntry = {
  id: number
  timestamp: Date
  type: 'info' | 'success' | 'error' | 'notification'
  message: string
}

let logIdCounter = 0

function useBrowserNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  )

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return
    const handler = () => {
      setPermission(Notification.permission)
    }
    navigator.permissions?.query({ name: 'notifications' }).then((status) => {
      status.addEventListener('change', handler)
    })
    return () => {
      navigator.permissions?.query({ name: 'notifications' }).then((status) => {
        status.removeEventListener('change', handler)
      })
    }
  }, [])

  const requestPermission = useCallback(async () => {
    if (!('Notification' in window)) return
    const result = await Notification.requestPermission()
    setPermission(result)
    return result
  }, [])

  return { permission, requestPermission }
}

function LocalNotificationPanel({ addLog }: { addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void }) {
  const { permission, requestPermission } = useBrowserNotificationPermission()
  const [title, setTitle] = useState('Hello from Playground!')
  const [body, setBody] = useState('This is a local browser notification.')
  const [tag, setTag] = useState('')
  const [requireInteraction, setRequireInteraction] = useState(false)
  const [silent, setSilent] = useState(false)

  async function handleRequestPermission() {
    if (!('Notification' in window)) {
      addLog({ type: 'error', message: 'Notifications not supported in this browser' })
      return
    }
    const result = await requestPermission()
    addLog({ type: result === 'granted' ? 'success' : 'error', message: `Permission: ${result}` })
  }

  function sendLocal() {
    if (permission !== 'granted') {
      addLog({ type: 'error', message: 'Notification permission not granted' })
      return
    }
    const options: NotificationOptions = {
      body,
      icon: '/icon-192x192.png',
      tag: tag || undefined,
      requireInteraction,
      silent: silent ? true : undefined,
    }
    new Notification(title, options)
    addLog({ type: 'notification', message: `Local: "${title}"` })
  }

  return (
    <div className="rounded-2xl border border-card-border bg-card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
            <svg className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Local Notifications</h2>
            <p className="text-sm text-gray-400">Browser Notification API — no server needed</p>
          </div>
        </div>
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
          permission === 'granted'
            ? 'bg-success/10 text-success'
            : permission === 'denied'
              ? 'bg-danger/10 text-danger'
              : 'bg-warning/10 text-warning'
        }`}>
          {permission === 'granted' ? 'Granted' : permission === 'denied' ? 'Denied' : 'Default'}
        </span>
      </div>

      {permission !== 'granted' && (
        <button
          onClick={handleRequestPermission}
          className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-medium text-black transition hover:bg-amber-400 cursor-pointer"
        >
          Request Permission
        </button>
      )}

      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400 uppercase tracking-wider">Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-card-border bg-gray-900 px-3 py-2 text-sm text-foreground placeholder-gray-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400 uppercase tracking-wider">Body</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-card-border bg-gray-900 px-3 py-2 text-sm text-foreground placeholder-gray-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent resize-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-400 uppercase tracking-wider">Tag <span className="normal-case text-gray-500">(optional, replaces same-tag)</span></label>
          <input
            type="text"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="e.g. message-1"
            className="w-full rounded-lg border border-card-border bg-gray-900 px-3 py-2 text-sm text-foreground placeholder-gray-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={requireInteraction}
            onChange={(e) => setRequireInteraction(e.target.checked)}
            className="h-4 w-4 rounded border-card-border bg-gray-900 text-accent focus:ring-accent accent-accent"
          />
          <span className="text-gray-300">Require Interaction</span>
        </label>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={silent}
            onChange={(e) => setSilent(e.target.checked)}
            className="h-4 w-4 rounded border-card-border bg-gray-900 text-accent focus:ring-accent accent-accent"
          />
          <span className="text-gray-300">Silent</span>
        </label>
      </div>

      <button
        onClick={sendLocal}
        disabled={permission !== 'granted'}
        className="w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-medium text-black transition hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        Send Local Notification
      </button>
    </div>
  )
}

function PushNotificationPanel({ addLog }: { addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void }) {
  const [subscription, setSubscription] = useState<PushSubscription | null>(null)
  const [message, setMessage] = useState('Hello from Push Notifications!')
  const [loading, setLoading] = useState(false)
  const [isSupported] = useState(() =>
    typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
  )

  useEffect(() => {
    if (!isSupported) return
    let cancelled = false
    async function init() {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        })
        const sub = await registration.pushManager.getSubscription()
        if (cancelled) return
        setSubscription(sub)
        if (sub) {
          addLog({ type: 'info', message: 'Found existing push subscription' })
        }
        } catch (err) {
        if (cancelled) return
        addLog({ type: 'error', message: `SW registration failed: ${err instanceof Error ? err.message : String(err)}` })
      }
    }
    init()
    return () => { cancelled = true }
  }, [isSupported, addLog])

  async function subscribeToPush() {
    setLoading(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      })
      setSubscription(sub)
      const serializedSub = JSON.parse(JSON.stringify(sub))
      const result = await subscribeUser(serializedSub)
      if (result.success) {
        addLog({ type: 'success', message: 'Subscribed to push notifications' })
      } else {
        addLog({ type: 'error', message: 'Server failed to save subscription' })
      }
    } catch (err) {
      addLog({ type: 'error', message: `Subscribe failed: ${err instanceof Error ? err.message : String(err)}` })
    } finally {
      setLoading(false)
    }
  }

  async function unsubscribeFromPush() {
    setLoading(true)
    try {
      await subscription?.unsubscribe()
      setSubscription(null)
      await unsubscribeUser()
      addLog({ type: 'info', message: 'Unsubscribed from push notifications' })
    } catch (err) {
      addLog({ type: 'error', message: `Unsubscribe failed: ${err instanceof Error ? err.message : String(err)}` })
    } finally {
      setLoading(false)
    }
  }

  async function sendTestNotification() {
    if (!subscription) return
    setLoading(true)
    try {
      const result = await sendNotification(message)
      if (result.success) {
        addLog({ type: 'notification', message: `Push sent: "${message}"` })
      } else {
        addLog({ type: 'error', message: `Push failed: ${'error' in result ? result.error : 'unknown error'}` })
      }
    } catch (err) {
      addLog({ type: 'error', message: `Push error: ${err instanceof Error ? err.message : String(err)}` })
    } finally {
      setLoading(false)
    }
  }

  if (!isSupported) {
    return (
      <div className="rounded-2xl border border-card-border bg-card p-6">
        <p className="text-gray-400">Push notifications are not supported in this browser.</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-card-border bg-card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10">
            <svg className="h-5 w-5 text-accent" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456Z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">Push Notifications</h2>
            <p className="text-sm text-gray-400">Web Push API — requires VAPID keys</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {subscription ? (
            <>
              <span className="relative flex h-3 w-3">
                <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-success" />
              </span>
              <span className="text-xs font-medium text-success">Subscribed</span>
            </>
          ) : (
            <>
              <span className="relative inline-flex h-3 w-3 rounded-full bg-gray-600" />
              <span className="text-xs font-medium text-gray-400">Not subscribed</span>
            </>
          )}
        </div>
      </div>

      {subscription ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-gray-900/50 border border-card-border p-3">
            <p className="text-xs text-gray-500 mb-1">Endpoint</p>
            <p className="text-xs text-gray-300 font-mono break-all">{subscription.endpoint.slice(0, 80)}...</p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-400 uppercase tracking-wider">Message</label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-card-border bg-gray-900 px-3 py-2 text-sm text-foreground placeholder-gray-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={sendTestNotification}
              disabled={loading || !message}
              className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'Sending...' : 'Send Push Notification'}
            </button>
            <button
              onClick={unsubscribeFromPush}
              disabled={loading}
              className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-2.5 text-sm font-medium text-danger transition hover:bg-danger/20 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              Unsubscribe
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={subscribeToPush}
          disabled={loading}
          className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:bg-accent-hover disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          {loading ? 'Subscribing...' : 'Subscribe to Push Notifications'}
        </button>
      )}
    </div>
  )
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function InstallPrompt() {
  const [isStandalone] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
  )
  const [isIOS] = useState(
    () => typeof window !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)
  )
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  async function handleInstall() {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    await deferredPrompt.userChoice
    setDeferredPrompt(null)
  }

  if (isStandalone) return null

  return (
    <div className="rounded-2xl border border-card-border bg-card p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
          <svg className="h-5 w-5 text-emerald-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-semibold text-foreground">Install App</h2>
          <p className="text-sm text-gray-400">Add to home screen for the full PWA experience</p>
        </div>
      </div>

      {deferredPrompt && (
        <button
          onClick={handleInstall}
          className="w-full rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-medium text-black transition hover:bg-emerald-400 cursor-pointer mb-3"
        >
          Install to Home Screen
        </button>
      )}

      {isIOS && (
        <div className="rounded-xl bg-gray-900/50 border border-card-border p-4 text-sm text-gray-300">
          To install on iOS, tap the share button <span className="text-lg">&#x2398;</span> and then &quot;Add to Home Screen&quot; <span className="text-lg">&#x2795;</span>
        </div>
      )}

      {!deferredPrompt && !isIOS && (
        <p className="text-sm text-gray-400">Your browser will prompt you to install this app when available.</p>
      )}
    </div>
  )
}

function NotificationLog({ logs }: { logs: LogEntry[] }) {
  if (logs.length === 0) {
    return (
      <div className="rounded-2xl border border-card-border bg-card p-6">
        <h3 className="text-sm font-medium text-gray-400 mb-2">Activity Log</h3>
        <p className="text-xs text-gray-600">Events will appear here...</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-card-border bg-card p-6">
      <h3 className="text-sm font-medium text-gray-400 mb-3">Activity Log</h3>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {logs.map((entry) => (
          <div key={entry.id} className={`animate-fade-in flex items-start gap-2 rounded-lg px-3 py-2 text-xs font-mono ${
            entry.type === 'error' ? 'bg-danger/10 text-danger' :
            entry.type === 'success' ? 'bg-success/10 text-success' :
            entry.type === 'notification' ? 'bg-accent/10 text-accent-hover' :
            'bg-gray-900/50 text-gray-400'
          }`}>
            <span className="opacity-50 shrink-0">{entry.timestamp.toLocaleTimeString()}</span>
            <span>{entry.message}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Page() {
  const [logs, setLogs] = useState<LogEntry[]>([])

  const addLog = useCallback((entry: Omit<LogEntry, 'id' | 'timestamp'>) => {
    setLogs((prev) => [
      ...prev.slice(-49),
      { ...entry, id: ++logIdCounter, timestamp: new Date() },
    ])
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-2xl px-4 py-12 space-y-8">
        <header className="text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Notifications Playground
          </h1>
          <p className="text-gray-400 text-sm max-w-md mx-auto">
            Test browser Notification API and Web Push in real-time. Experiment with permissions, local notifications, and push subscriptions.
          </p>
        </header>

        <div className="space-y-6">
          <LocalNotificationPanel addLog={addLog} />
          <PushNotificationPanel addLog={addLog} />
          <InstallPrompt />
          <NotificationLog logs={logs} />
        </div>

        <footer className="text-center text-xs text-gray-600 pt-8 border-t border-card-border">
          Run locally with <code className="px-1.5 py-0.5 rounded bg-gray-900 text-gray-400 font-mono text-xs">next dev --experimental-https</code> to test push notifications
        </footer>
      </div>
    </div>
  )
}