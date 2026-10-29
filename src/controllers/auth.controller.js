const authService = require('../services/auth.service');

function clearSessionCookie(res) {
    res.clearCookie('lostfound.sid', {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    });
}

// ── Auth Controller ───────────────────────────────────────────────────────────
// Handles HTTP request/response; delegates business logic to auth.service.js

/**
 * POST /api/auth/signup
 */
async function signup(req, res, next) {
    try {
        const { name, email, password } = req.body || {};
        await authService.signup(name, email, password);
        res.status(201).json({ success: true, message: 'Account created successfully' });
    } catch (err) {
        next(err);
    }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
    try {
        const { email, password } = req.body || {};
        const user = await authService.login(email, password);

        await new Promise((resolve, reject) => {
            req.session.regenerate(err => err ? reject(err) : resolve());
        });

        req.session.userId    = user.id;
        req.session.userName  = user.name;
        req.session.userEmail = user.email;

        res.json({ success: true, message: 'Login successful' });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/auth/me
 */
function me(req, res) {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ message: 'Not logged in' });
    }
    res.json({
        id:    req.session.userId,
        name:  req.session.userName,
        email: req.session.userEmail || ''
    });
}

/**
 * POST /api/auth/logout
 */
function logout(req, res, next) {
    if (!req.session) {
        clearSessionCookie(res);
        return res.json({ success: true, message: 'Logged out successfully' });
    }

    req.session.destroy(err => {
        if (err) return next(err);
        clearSessionCookie(res);
        res.json({ success: true, message: 'Logged out successfully' });
    });
}

module.exports = { signup, login, me, logout };
