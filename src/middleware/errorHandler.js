// ── Global Error Handler ──────────────────────────────────────────────────────
// Must be registered LAST in app.js (after all routes).
// Catches errors forwarded via next(err).

/**
 * @param {Error} err
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    const status  = err.status || 500;
    const message = err.message || 'Internal Server Error';

    // Log server-side errors only (don't leak in production if desired)
    if (status >= 500) {
        console.error(`[${new Date().toISOString()}] ${status} – ${message}`, err.stack || '');
    }

    const body = {
        success: false,
        message
    };

    // Attach field-level validation errors when present
    if (err.errors) {
        body.errors = err.errors;
    }

    res.status(status).json(body);
}

module.exports = errorHandler;
