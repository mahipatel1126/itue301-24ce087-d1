const parcelEvents = require('../events/parcelEvents');

/**
 * Simulates an asynchronous 2-second SMS notification when a parcel is booked.
 * Errors are caught and logged so the server never crashes.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, customerEmail }) => {
  try {
    console.log(
      `[NOTIFY] start [${new Date().toISOString()}] - Sending SMS to ${customerEmail} for parcel ${trackingId} -> ${destinationCity}`
    );

    if (!trackingId || !customerEmail) {
      throw new Error('Missing trackingId or customerEmail for notification');
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[NOTIFY] done [${new Date().toISOString()}] - SMS delivered to ${customerEmail} for parcel ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error [${new Date().toISOString()}] - ${err.message}`);
  }
});

parcelEvents.on('error', (err) => {
  console.error(`[NOTIFY] emitter error [${new Date().toISOString()}] - ${err.message}`);
});
