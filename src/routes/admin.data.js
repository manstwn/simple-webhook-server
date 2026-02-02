const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../services/data.service');
const adminAuth = require('../middlewares/adminAuth');

// Protect all routes
router.use(adminAuth);

// GET /data
router.get('/', (req, res) => {
    const data = readDB();
    res.json(data);
});

// POST /data
router.post('/', (req, res) => {
    const { type, data } = req.body;
    const db = readDB();

    if (type === 'invitation') {
        const newInvitation = {
            ...data,
            messages: [],
            created_at: new Date().toISOString(),
            is_active: true
        };

        if (db.invitations.find(i => i.id === newInvitation.id)) {
            return res.status(400).json({ error: 'ID already exists' });
        }

        db.invitations.push(newInvitation);
        writeDB(db);
        res.json(newInvitation);
    } else {
        res.status(400).json({ error: 'Unknown type' });
    }
});

// PATCH /data
router.patch('/', (req, res) => {
    const { type, id, update } = req.body;
    const db = readDB();

    if (type === 'invitation') {
        const idx = db.invitations.findIndex(i => i.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Not found' });

        db.invitations[idx] = { ...db.invitations[idx], ...update };
        writeDB(db);
        res.json(db.invitations[idx]);
    } else if (type === 'settings') {
        db.settings = { ...db.settings, ...update };
        writeDB(db);
        res.json(db.settings);
    } else {
        res.status(400).json({ error: 'Unknown type' });
    }
});

// DELETE /data
router.delete('/', (req, res) => {
    const { type, id } = req.body;
    const db = readDB();

    if (type === 'invitation') {
        const idx = db.invitations.findIndex(i => i.id === id);
        if (idx === -1) return res.status(404).json({ error: 'Not found' });

        db.invitations.splice(idx, 1);
        writeDB(db);
        res.json({ success: true });
    } else if (type === 'message') {
        const { invitationId, messageIndex } = req.body;
        const idx = db.invitations.findIndex(i => i.id === invitationId);
        if (idx === -1) return res.status(404).json({ error: 'Invitation not found' });

        if (db.invitations[idx].messages[messageIndex]) {
            db.invitations[idx].messages.splice(messageIndex, 1);
            writeDB(db);
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'Message not found' });
        }
    } else {
        res.status(400).json({ error: 'Unknown type' });
    }
});

module.exports = router;
