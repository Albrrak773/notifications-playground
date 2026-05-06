'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { subscribeUser, unsubscribeUser } from './actions'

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

function InstallPrompt() {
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

  return (
    <div className="rounded-lg border bg-card text-card-foreground p-6 text-left space-y-3">
      <h2 className="font-semibold">Install This App</h2>
      <p className="text-sm text-muted-foreground">
        Push notifications on iOS require this app to be installed to your home screen.
      </p>

      <div className="rounded-md bg-muted p-3 text-sm space-y-2">
        <p className="font-medium text-foreground">On iOS / Safari:</p>
        <ol className="list-decimal list-inside text-muted-foreground space-y-1">
          <li>Tap the <strong>Share</strong> button <span className="text-lg leading-none">&#x2398;</span> at the bottom of Safari</li>
          <li>Tap <strong>Add to Home Screen</strong> <span className="text-lg leading-none">&#x2795;</span></li>
          <li>Open the app from your home screen</li>
        </ol>
      </div>

      {deferredPrompt && (
        <button
          onClick={handleInstall}
          className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 cursor-pointer"
        >
          Install to Home Screen
        </button>
      )}

      <p className="text-xs text-muted-foreground">
        On Android / Chrome, you may see an automatic install prompt at the bottom of the screen.
      </p>
    </div>
  )
}

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function SubscribePage() {
  const [subscription, setSubscription] = useState<PushSubscription | null>(null)
  const [loading, setLoading] = useState(false)
  const [isSupported] = useState(() =>
    typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
  )
  const [isIOS] = useState(
    () => typeof window !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent)
  )
  const [isStandalone] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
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
        if (!cancelled) setSubscription(sub)
      } catch {
        // SW registration failed silently
      }
    }
    init()
    return () => { cancelled = true }
  }, [isSupported])

  const subscribe = useCallback(async () => {
    setLoading(true)
    try {
      const registration = await navigator.serviceWorker.ready
      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!),
      })
      setSubscription(sub)
      await subscribeUser(JSON.parse(JSON.stringify(sub)))
    } catch (err) {
      console.error('Subscribe failed:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const unsubscribe = useCallback(async () => {
    if (!subscription) return
    setLoading(true)
    try {
      const endpoint = subscription.endpoint
      await subscription.unsubscribe()
      setSubscription(null)
      await unsubscribeUser(endpoint)
    } catch (err) {
      console.error('Unsubscribe failed:', err)
    } finally {
      setLoading(false)
    }
  }, [subscription])

  const showInstallPrompt = !isSupported && (isIOS || !isStandalone) && !isStandalone

  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {isSupported
              ? subscription
                ? "You're subscribed and will receive push notifications."
                : 'Subscribe to receive push notifications from this app.'
              : 'Push notifications require this app to be installed first.'}
          </p>
        </div>

        {isSupported ? (
          <div className="flex flex-col gap-3">
            {subscription ? (
              <>
                <div className="flex items-center justify-center gap-2 text-sm text-emerald-600">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  Subscribed
                </div>
                <button
                  onClick={unsubscribe}
                  disabled={loading}
                  className="w-full rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive transition hover:bg-destructive/20 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Unsubscribing...' : 'Unsubscribe'}
                </button>
              </>
            ) : (
              <button
                onClick={subscribe}
                disabled={loading}
                className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Subscribing...' : 'Subscribe'}
              </button>
            )}
          </div>
        ) : showInstallPrompt && (
          <InstallPrompt />
        )}

        <Link href="/admin" className="inline-block text-xs text-muted-foreground hover:text-foreground transition">
          Admin Dashboard &rarr;
        </Link>
      </div>
    </div>
  )
}