const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../services/data.service');
const rateLimiter = require('../middlewares/rateLimiter');

// Public route
router.use(rateLimiter);

// GET /webhook/message/:id - Publicly retrieve messages
router.get('/message/:id', (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const invite = db.invitations.find(i => i.id === id);

    if (!invite) return res.status(404).json({ error: 'Invitation not found' });

    // Optional: Hide specific fields if sensitive, but here we just return what's needed for the congrats page
    res.json({
        id: invite.id,
        name: invite.name,
        desc: invite.desc,
        messages: invite.messages,
        is_active: invite.is_active
    });
});

// Helper to format date as "HH:mm MM/dd/YYYY"
const formatTimestamp = () => {
    const now = new Date();
    // Use US locale but with 24h preference or 2-digit format manually if needed. 
    // To match user request "00.00 12/31/2026" specifically:

    // HH.mm
    const hours = String(now.getHours()).padStart(2, '0');
    const mins = String(now.getMinutes()).padStart(2, '0');

    // MM/DD/YYYY
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const year = now.getFullYear();

    return `${hours}.${mins} ${month}/${day}/${year}`;
};

// POST /webhook/message/:id - Submit specific message
router.post('/message/:id', (req, res) => {
    const { id } = req.params;
    const { name, message } = req.body;

    if (!name || !message) {
        return res.status(400).json({ error: 'Name and message required' });
    }

    const db = readDB();
    const invite = db.invitations.find(i => i.id === id);

    if (!invite) return res.status(404).json({ error: 'Invitation not found' });
    if (!invite.is_active) return res.status(403).json({ error: 'Invitation closed' });

    invite.messages.push({
        name,
        message,
        timestamp: formatTimestamp()
    });

    writeDB(db);
    res.json({ success: true, count: invite.messages.length });
});

// POST /webhook/:id - Generic trigger
router.post('/:id', (req, res) => {
    const { id } = req.params;
    const { name, message } = req.body;

    const db = readDB();
    const invite = db.invitations.find(i => i.id === id);

    if (!invite) return res.status(404).json({ error: 'Invitation not found' });
    if (!invite.is_active) return res.status(403).json({ error: 'Invitation closed' });

    // Handle different payload types
    let savedName = 'Webhook Event';
    let savedMessage = '';

    if (typeof req.body === 'string') {
        savedMessage = req.body;
    } else if (typeof req.body === 'object') {
        if (req.body.name && req.body.message) {
            savedName = req.body.name;
            savedMessage = req.body.message;
        } else {
            savedMessage = JSON.stringify(req.body);
        }
    } else {
        savedMessage = String(req.body);
    }

    // Truncate if too long
    if (savedMessage.length > 500) savedMessage = savedMessage.substring(0, 500) + '...';

    invite.messages.push({
        name: savedName,
        message: savedMessage,
        timestamp: formatTimestamp()
    });

    writeDB(db);
    res.json({ success: true });
});

module.exports = router;
