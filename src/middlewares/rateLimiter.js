const { readDB } = require('../services/data.service');

// Stores per IP: { count, startTime }
const rateStore = {};

module.exports = (req, res, next) => {
    const db = readDB();
    const settings = db.settings || {};

    // Default: 10 req / 1 second if not set
    const limit = settings.rateLimit || 10;
    const windowMs = settings.rateWindowMs || 1000;

    const key = req.ip; // Rate limit by IP globally for webhooks
    const now = Date.now();

    if (!rateStore[key]) {
        rateStore[key] = { count: 1, startTime: now };
    } else {
        const entry = rateStore[key];
        if (now - entry.startTime > windowMs) {
            // New window
            entry.count = 1;
            entry.startTime = now;
        } else {
            entry.count++;
            if (entry.count > limit) {
                return res.status(429).json({ error: 'Too many requests' });
            }
        }
    }
    next();
};
