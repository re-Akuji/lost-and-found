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
    const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600
        ? err.status
        : 500;
    const isProduction = process.env.NODE_ENV === 'production';
    const message = status >= 500 && isProduction
        ? 'Internal Server Error'
        : (err.message || 'Internal Server Error');

    // Keep server details in logs, not in production API responses.
    if (status >= 500) {
        console.error(`[${new Date().toISOString()}] ${status} – ${message}`, err.stack || '');
    }

    const body = {
        success: false,
        message
    };

    // Attach field-level validation errors when present
    if (status < 500 && err.errors) {
        body.errors = err.errors;
    }

    res.status(status).json(body);
}

module.exports = errorHandler;
