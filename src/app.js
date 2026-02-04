const express = require('express');
const session = require('express-session');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configurations
app.use(cors({
    origin: process.env.DOMAIN,
    credentials: true
}));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.text({ type: '*/*' }));
app.use(express.static(path.join(__dirname, '../public')));

// Session
app.use(session({
    secret: process.env.SESSION_SECRET || 'secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false } // Set true in production with HTTPS
}));

// Routes
const authRoutes = require('./routes/auth');
const adminDataRoutes = require('./routes/admin.data');
const webhookRoutes = require('./routes/webhook');
const adminAuth = require('./middlewares/adminAuth');

app.use('/', authRoutes); // /login, /logout
app.use('/data', adminDataRoutes);
app.use('/webhook', webhookRoutes);

// Pages
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/login.html'));
});

// Admin Dashboard - Protected
app.get('/admin', adminAuth, (req, res) => {
    res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Root Redirect
app.get('/', (req, res) => {
    res.redirect('/login');
});

app.listen(PORT, () => {
    console.log(`Server running at ${PORT}`);
});
