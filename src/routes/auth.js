const express = require('express');
const router = express.Router();

router.post('/login', (req, res) => {
    const { pin } = req.body;

    // Check against env
    if (pin === process.env.ADMIN_PIN) {
        req.session.isAdmin = true;
        // Return success for frontend redirect
        res.json({ success: true, redirect: '/admin' });
    } else {
        res.status(401).json({ error: 'Invalid PIN' });
    }
});

router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Could not log out' });
        }
        res.clearCookie('connect.sid'); // default name
        res.json({ success: true, redirect: '/login' });
    });
});

module.exports = router;
