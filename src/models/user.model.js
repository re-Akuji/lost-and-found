const db = require('../config/db');

// ── User Model ────────────────────────────────────────────────────────────────
// Raw database access for the `users` table.
// Business logic lives in the service layer.

/**
 * Find a user by their email address.
 * @param {string} email
 * @returns {Promise<object|null>}
 */
async function findByEmail(email) {
    const [rows] = await db.query(
        'SELECT * FROM users WHERE email = ?',
        [email.trim()]
    );
    return rows[0] || null;
}

/**
 * Find a user by their primary key.
 * @param {number} id
 * @returns {Promise<object|null>}
 */
async function findById(id) {
    const [rows] = await db.query(
        'SELECT id, name, email, created_at FROM users WHERE id = ?',
        [id]
    );
    return rows[0] || null;
}

/**
 * Insert a new user record.
 * @param {string} name
 * @param {string} email
 * @param {string} hashedPassword
 * @returns {Promise<number>} insertId
 */
async function create(name, email, hashedPassword) {
    const [result] = await db.query(
        'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
        [name.trim(), email.trim(), hashedPassword]
    );
    return result.insertId;
}

module.exports = { findByEmail, findById, create };
