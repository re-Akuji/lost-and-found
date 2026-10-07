// ── app.js ────────────────────────────────────────────────────────────────────
// Express application factory.
// The server is started in the root server.js entry point.

const express      = require('express');
const cors         = require('cors');
const path         = require('path');
const session      = require('express-session');

const authMiddleware  = require('./middleware/auth');
const errorHandler    = require('./middleware/errorHandler');

const authRoutes  = require('./routes/auth.routes');
const itemRoutes  = require('./routes/item.routes');
const userRoutes  = require('./routes/user.routes');

const app = express();

// ── Core middleware ───────────────────────────────────────────────────────────

app.use(cors());
app.use(express.json());
app.use(session({
    secret: process.env.SESSION_SECRET || 'lost-and-found-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
}));

// ── Public API routes (before auth guard) ────────────────────────────────────

app.use('/api/auth', authRoutes);

// ── Auth guard — runs before static files & protected page routes ─────────────

app.use(authMiddleware);

// ── Root: redirect based on session ──────────────────────────────────────────

app.get('/', (req, res) => {
    if (req.session && req.session.userId) {
        res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
    } else {
        res.redirect('/login.html');
    }
});

// ── Static assets (CSS, JS, images) ──────────────────────────────────────────

app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Page routes ───────────────────────────────────────────────────────────────

app.get('/about',       (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'about.html')));
app.get('/found',       (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'found.html')));
app.get('/report-item', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'report-item.html')));
app.get('/reports',     (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'reports.html')));

// ── Protected API routes ──────────────────────────────────────────────────────

app.use('/api/reports', itemRoutes);
app.use('/api/users',   userRoutes);

// ── Global error handler (must be last) ──────────────────────────────────────

app.use(errorHandler);

module.exports = app;
