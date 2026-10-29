// ── app.js ────────────────────────────────────────────────────────────────────
// Express application factory.
// The server is started in the root server.js entry point.

const express      = require('express');
const cors         = require('cors');
const path         = require('path');
const session      = require('express-session');

const isProduction = process.env.NODE_ENV === 'production';
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
}

// express-session's default MemoryStore is suitable for local development only.
// Fail closed in production until a persistent store is configured.
if (isProduction) {
    throw new Error('Production startup requires a persistent express-session store.');
}

const app = express();

const authMiddleware  = require('./middleware/auth');
const errorHandler    = require('./middleware/errorHandler');

const authRoutes  = require('./routes/auth.routes');
const itemRoutes  = require('./routes/item.routes');
const userRoutes  = require('./routes/user.routes');

const allowedOrigins = new Set(
    (process.env.CORS_ORIGINS || '')
        .split(',')
        .map(origin => origin.trim())
        .filter(Boolean)
);

// ── Core middleware ───────────────────────────────────────────────────────────

app.use(cors({
    origin(origin, callback) {
        // Same-origin and non-browser requests do not send an Origin header.
        callback(null, !origin || allowedOrigins.has(origin));
    },
    credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(session({
    name: 'lostfound.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        maxAge: 8 * 60 * 60 * 1000
    }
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
