const NodeCache = require('node-cache');

// Shared cache instance with 60-second default TTL
const cache = new NodeCache({ stdTTL: 60 });

module.exports = cache;
