const webpush = require('web-push');
const Settings = require('../models/Settings.model');

// Load VAPID keys from environment variables
let vapidKeys = {
  publicKey: process.env.VAPID_PUBLIC_KEY,
  privateKey: process.env.VAPID_PRIVATE_KEY
};

if (!vapidKeys.publicKey || !vapidKeys.privateKey) {
  console.warn('⚠️ [Web Push] VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY is missing from environment. Generating ephemeral VAPID keys for this session (subscriptions will invalidate on restart!).');
  vapidKeys = webpush.generateVAPIDKeys();
} else {
  console.log('✅ [Web Push] Loaded persistent VAPID key configuration.');
}

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:admin@example.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// Store latest subscription in-memory for fast fallback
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
    console.log('✅ [Web Push] Stored new subscription endpoint:', subscription.endpoint);

    // Persist in Settings DB
    const userId = req.user ? req.user._id : null;
    const filter = userId ? { userId } : {};
    await Settings.findOneAndUpdate(filter, { pushSubscription: subscription }, { new: true, upsert: true });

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

  try {
    await webpush.sendNotification(subscription, payloadStr);
    console.log('🚀 [Web Push] Notification successfully sent to endpoint:', subscription.endpoint);
  } catch (err) {
    const statusCode = err.statusCode || err.status;
    console.error(`❌ [Web Push] Error sending notification (HTTP ${statusCode || 'UNKNOWN'}):`, {
      message: err.message,
      statusCode,
      body: err.body,
      endpoint: subscription.endpoint
    });

    // Handle expired / invalid subscriptions (404 Not Found, 410 Gone, 401 Unauthorized, 403 Forbidden)
    if ([401, 403, 404, 410].includes(statusCode)) {
      console.warn(`🧹 [Web Push] Subscription is invalid or expired (HTTP ${statusCode}). Removing from database & memory...`);
      latestSubscription = null;
      try {
        await Settings.updateMany(
          { 'pushSubscription.endpoint': subscription.endpoint },
          { pushSubscription: null }
        );
      } catch (dbErr) {
        console.error('❌ [Web Push] Failed to remove expired subscription from database:', dbErr);
      }
    }

    throw err;
  }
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
    console.error('❌ [Web Push] Failed to send test push:', err.message);
    res.status(err.statusCode || 500).json({
      success: false,
      error: { message: err.message || 'Failed to send push notification' }
    });
  }
};

exports.triggerCheck = async (req, res) => {
  try {
    const { checkAndNotifyUser } = require('../jobs/pushNotifier.job');
    await checkAndNotifyUser();
    res.status(200).json({
      success: true,
      data: { message: 'Background notification check executed successfully' }
    });
  } catch (err) {
    console.error('❌ [Web Push] Failed to trigger notification check:', err);
    res.status(500).json({
      success: false,
      error: { message: err.message || 'Failed to execute notification check' }
    });
  }
};

