const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');

// ── Helpers ───────────────────────────────────────────────────────────────────

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
    return EMAIL_REGEX.test(String(email || '').trim());
}

function getPasswordStrength(pw) {
    let score = 0;
    if (pw.length >= 8)           score++;
    if (pw.length >= 12)          score++;
    if (/[A-Z]/.test(pw))        score++;
    if (/[0-9]/.test(pw))        score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return score; // 0-5
}

// ── Auth Service ──────────────────────────────────────────────────────────────

/**
 * Register a new user.
 * Throws a structured error if validation fails or the email is taken.
 *
 * @param {string} name
 * @param {string} email
 * @param {string} password
 * @returns {Promise<number>} insertId of the new user
 */
async function signup(name, email, password) {
    const errors = [];

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
        errors.push({ field: 'name', message: 'Full name must be at least 2 characters.' });
    }
    if (!email || !isValidEmail(email)) {
        errors.push({ field: 'email', message: 'A valid email address is required.' });
    }
    if (!password || typeof password !== 'string') {
        errors.push({ field: 'password', message: 'Password is required.' });
    } else if (password.length < 8) {
        errors.push({ field: 'password', message: 'Password must be at least 8 characters.' });
    } else if (getPasswordStrength(password) < 2) {
        errors.push({ field: 'password', message: 'Password is too weak. Add numbers or symbols.' });
    }

    if (errors.length > 0) {
        const err = new Error(errors[0].message);
        err.status = 422;
        err.errors = errors;
        throw err;
    }

    const existing = await userModel.findByEmail(email);
    if (existing) {
        const err = new Error('This email is already registered. Please log in.');
        err.status = 409;
        throw err;
    }

    const hashed = await bcrypt.hash(password, 10);
    return userModel.create(name, email, hashed);
}

/**
 * Authenticate a user.
 * Returns the user row on success, or throws a structured error.
 *
 * @param {string} email
 * @param {string} password
 * @returns {Promise<object>} user row
 */
async function login(email, password) {
    if (!email || !isValidEmail(email)) {
        const err = new Error('A valid email address is required.');
        err.status = 422;
        throw err;
    }
    if (!password || typeof password !== 'string') {
        const err = new Error('Password is required.');
        err.status = 422;
        throw err;
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
        const err = new Error('Invalid email or password.');
        err.status = 401;
        throw err;
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
        const err = new Error('Invalid email or password.');
        err.status = 401;
        throw err;
    }

    return user;
}

module.exports = { signup, login };
