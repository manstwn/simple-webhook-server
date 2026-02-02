module.exports = (req, res, next) => {
    if (req.session && req.session.isAdmin) {
        next();
    } else {
        // If it's an API request, return 401
        if (req.path.startsWith('/data') || req.path.startsWith('/admin/api')) {
            return res.status(401).json({ error: 'Unauthorized' });
        }
        // Otherwise redirect to login
        res.redirect('/login');
    }
};
