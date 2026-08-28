const webpush = require('web-push');

// Generate or load VAPID keys
let vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY,
  privateKey: process.env.VAPID_PRIVATE_KEY
};

if (!vapidKeys.publicKey || !vapidKeys.privateKey) {
  vapidKeys = webpush.generateVAPIDKeys();
}

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

const Settings = require('../models/Settings.model');

// Store latest subscription in-memory for minimal PoC fallback
let latestSubscription = null;

exports.getVapidPublicKey = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      publicKey: vapidKeys.publicKey
    }
  });
};

exports.subscribe = async (req, res) => {
  try {
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({
        success: false,
        error: { message: 'Invalid push subscription payload' }
      });
    }
    latestSubscription = subscription;
    console.log('✅ [Web Push] Stored subscription endpoint:', subscription.endpoint);

    // Persist in Settings DB if available
    const userId = req.user ? req.user._id : null;
    const filter = userId ? { userId } : {};
    await Settings.findOneAndUpdate(filter, { pushSubscription: subscription }, { new: true });

    res.status(200).json({
      success: true,
      data: { message: 'Push subscription stored successfully' }
    });
  } catch (err) {
    console.error('❌ [Web Push] Failed to persist subscription:', err);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to persist push subscription' }
    });
  }
};

const sendPushNotification = async (subscription, payload) => {
  if (!subscription || !subscription.endpoint) {
    throw new Error('No valid push subscription available');
  }
  const payloadStr = typeof payload === 'string' ? payload : JSON.stringify(payload);
  await webpush.sendNotification(subscription, payloadStr);
  console.log('🚀 [Web Push] Notification sent to endpoint:', subscription.endpoint);
};

exports.sendPushNotification = sendPushNotification;

exports.getSubscription = async () => {
  if (latestSubscription) return latestSubscription;
  const settings = await Settings.findOne({ pushSubscription: { $ne: null } });
  if (settings && settings.pushSubscription) {
    latestSubscription = settings.pushSubscription;
    return latestSubscription;
  }
  return null;
};

exports.sendTestNotification = async (req, res, next) => {
  try {
    let sub = latestSubscription;
    if (!sub) {
      const settings = await Settings.findOne({ pushSubscription: { $ne: null } });
      if (settings && settings.pushSubscription) {
        sub = settings.pushSubscription;
        latestSubscription = sub;
      }
    }

    if (!sub) {
      return res.status(400).json({
        success: false,
        error: { message: 'No active push subscription found. Enable notifications first.' }
      });
    }

    await sendPushNotification(sub, {
      title: 'Web Push Test',
      body: 'Your iPhone received a notification successfully.'
    });

    res.status(200).json({
      success: true,
      data: { message: 'Test notification sent successfully' }
    });
  } catch (err) {
    console.error('❌ [Web Push] Failed to send push:', err);
    res.status(err.statusCode || 500).json({
      success: false,
      error: { message: err.message || 'Failed to send push notification' }
    });
  }
};
