const Hub = require('../models/Hub');
const cache = require('../utils/cache');

const HUBS_CACHE_KEY = 'hubs:all';

/**
 * GET /api/v1/hubs
 * Returns all hubs, cached in node-cache for 60 seconds with X-Cache header.
 */
const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs, 60);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      data: hubs,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to toggle hub operational status and invalidate cache.
 */
const toggleHubStatus = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational =
      typeof req.body?.isOperational === 'boolean' ? req.body.isOperational : !hub.isOperational;

    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      data: hub,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getHubs, toggleHubStatus };
