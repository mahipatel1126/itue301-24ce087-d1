const EventEmitter = require('events');

class ParcelEventEmitter extends EventEmitter {}

// Export a single shared EventEmitter instance across the application
const parcelEvents = new ParcelEventEmitter();

module.exports = parcelEvents;
