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

// Store latest subscription in-memory for minimal PoC
let latestSubscription = null;

exports.getVapidPublicKey = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      publicKey: vapidKeys.publicKey
    }
  });
};

exports.subscribe = (req, res) => {
  const { subscription } = req.body;
  if (!subscription || !subscription.endpoint) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid push subscription payload' }
    });
  }
  latestSubscription = subscription;
  console.log('✅ [Web Push] Stored subscription endpoint:', subscription.endpoint);
  res.status(200).json({
    success: true,
    data: { message: 'Push subscription stored successfully' }
  });
};

exports.sendTestNotification = async (req, res, next) => {
  try {
    if (!latestSubscription) {
      return res.status(400).json({
        success: false,
        error: { message: 'No active push subscription found. Enable notifications first.' }
      });
    }

    const payload = JSON.stringify({
      title: 'Web Push Test',
      body: 'Your iPhone received a notification successfully.'
    });

    await webpush.sendNotification(latestSubscription, payload);
    console.log('🚀 [Web Push] Test push sent to endpoint:', latestSubscription.endpoint);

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
