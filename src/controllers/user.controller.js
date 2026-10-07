const userModel = require('../models/user.model');

// ── User Controller ───────────────────────────────────────────────────────────
// Handles user profile / account management endpoints.
// Authentication logic is in auth.controller.js + auth.service.js.

/**
 * GET /api/users/profile
 * Returns the profile of the currently logged-in user.
 */
async function getProfile(req, res, next) {
    try {
        const user = await userModel.findById(req.session.userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        res.json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
}

module.exports = { getProfile };
