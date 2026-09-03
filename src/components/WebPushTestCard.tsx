import { useEffect, useState } from 'react';
import { AlertCircleIcon, BellIcon, CheckCircle2Icon, SendIcon, SmartphoneIcon } from 'lucide-react';
import { api } from '../lib/api';
import { Button, Card } from './ui';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function WebPushTestCard() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Check iOS and Standalone / Home Screen status
  const isIOS = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isStandalone =
    typeof window !== 'undefined' &&
    ((window.navigator as any).standalone === true || window.matchMedia('(display-mode: standalone)').matches);

  useEffect(() => {
    checkStatus();
  }, []);

  const checkStatus = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (reg) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          setIsSubscribed(true);
        }
      }
    } catch (err) {
      console.warn('Error checking push subscription:', err);
    }
  };

  const handleEnableNotifications = async () => {
    setLoading(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      if (!('Notification' in window)) {
        throw new Error('Notifications are not supported by this browser.');
      }
      if (!('serviceWorker' in navigator)) {
        throw new Error('Service workers are not supported by this browser.');
      }

      // 1. Request Permission
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        throw new Error('Notification permission was denied.');
      }

      // 2. Register Service Worker
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;

      // 3. Get VAPID Public Key from Backend
      const vapidData = await api.push.getVapidPublicKey();
      if (!vapidData?.publicKey) {
        throw new Error('Failed to retrieve VAPID public key from backend server.');
      }

      // 4. Create or Refresh Push Subscription
      const applicationServerKey = urlBase64ToUint8Array(vapidData.publicKey);
      let sub = await reg.pushManager.getSubscription();
      
      // If an existing subscription exists, unsubscribe first to prevent stale key mismatches
      if (sub) {
        try {
          await sub.unsubscribe();
        } catch (unsubErr) {
          console.warn('[Web Push] Failed to unsubscribe existing push subscription:', unsubErr);
        }
      }

      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey
      });

      // 5. Send Subscription to Backend
      await api.push.subscribe(sub.toJSON());

      setIsSubscribed(true);
      setStatusMsg('Notifications enabled successfully! You can now send a test push.');
    } catch (err: any) {
      console.error('Failed to enable push notifications:', err);
      setErrorMsg(err.message || 'An error occurred while setting up Web Push.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendTestNotification = async () => {
    setSending(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      await api.push.sendTest();
      setStatusMsg('🚀 Test notification sent! Check your device notification banner/lock screen.');
    } catch (err: any) {
      console.error('Failed to send test notification:', err);
      setErrorMsg(err.message || 'Failed to trigger test notification.');
      // If subscription was invalidated or missing on server, prompt user to re-enable
      if (err.message && (err.message.includes('No active push subscription') || err.message.includes('expired') || err.message.includes('410') || err.message.includes('404'))) {
        setIsSubscribed(false);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <Card className="mb-4 p-4 sm:p-6 border-indigo-500/20 bg-gradient-to-br from-[#121324] to-[#0E0F17]">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <BellIcon size={16} />
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-ink">iOS Web Push Test (Proof-of-Concept)</h2>
            <p className="text-[12px] text-ink-muted">Verify if your iPhone receives push notifications</p>
          </div>
        </div>
        {isSubscribed ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2Icon size={12} /> Active
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Pending Setup
          </span>
        )}
      </div>

      {/* iOS Standalone Warning */}
      {isIOS && !isStandalone && (
        <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[12px] flex items-start gap-2.5">
          <SmartphoneIcon size={16} className="shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-200">iOS Safari Requirement</p>
            <p className="mt-0.5 text-amber-300/90 leading-relaxed">
              Apple requires this web app to be added to your <strong>Home Screen</strong> before Web Push can work.
              Tap the Safari <strong>Share button</strong> → <strong>Add to Home Screen</strong>, then launch the app from your Home Screen.
            </p>
          </div>
        </div>
      )}

      {/* Messages */}
      {statusMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[12px] flex items-center gap-2">
          <CheckCircle2Icon size={15} className="shrink-0 text-emerald-400" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-300 text-[12px] flex items-center gap-2">
          <AlertCircleIcon size={15} className="shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Action Controls */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button
          onClick={handleEnableNotifications}
          disabled={loading || isSubscribed}
          className={`h-9 px-4 text-[13px] ${isSubscribed ? 'bg-white/10 text-slate-400 cursor-default' : ''}`}
        >
          <BellIcon size={14} className="mr-1.5" />
          {loading ? 'Subscribing...' : isSubscribed ? 'Notifications Enabled' : 'Enable Notifications'}
        </Button>

        <Button
          onClick={handleSendTestNotification}
          disabled={sending || !isSubscribed}
          variant="secondary"
          className="h-9 px-4 text-[13px]"
        >
          <SendIcon size={14} className="mr-1.5" />
          {sending ? 'Sending Push...' : 'Send Test Notification'}
        </Button>
      </div>

      <div className="mt-3 text-[11px] text-ink-faint flex items-center gap-2">
        <span>Permission: <code className="text-slate-300">{permission}</code></span>
        <span>•</span>
        <span>Subscribed: <code className="text-slate-300">{isSubscribed ? 'Yes' : 'No'}</code></span>
        <span>•</span>
        <span>PWA Mode: <code className="text-slate-300">{isStandalone ? 'Standalone' : 'Browser'}</code></span>
      </div>
    </Card>
  );
}
