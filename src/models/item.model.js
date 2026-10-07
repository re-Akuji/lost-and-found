const db = require('../config/db');

// ── Item Model ────────────────────────────────────────────────────────────────
// Raw database access for the `reports` table.
// Business logic lives in the service layer.

/**
 * Fetch all reports, newest first.
 * @returns {Promise<object[]>}
 */
async function findAll() {
    const [rows] = await db.query(`
        SELECT * FROM reports
        ORDER BY created_at DESC
    `);
    return rows;
}

/**
 * Fetch active reports by type ('lost' | 'found').
 * @param {'lost'|'found'} type
 * @returns {Promise<object[]>}
 */
async function findByType(type) {
    const [rows] = await db.query(`
        SELECT * FROM reports
        WHERE type = ? AND status = 'active'
        ORDER BY created_at DESC
    `, [type]);
    return rows;
}

/**
 * Fetch all reports belonging to a specific user email,
 * optionally filtered by type.
 * @param {string} email
 * @param {'lost'|'found'|undefined} type
 * @returns {Promise<object[]>}
 */
async function findByEmail(email, type) {
    let sql = `SELECT * FROM reports WHERE email = ?`;
    const params = [email];

    if (type && (type === 'lost' || type === 'found')) {
        sql += ` AND type = ?`;
        params.push(type);
    }

    sql += ` ORDER BY created_at DESC`;

    const [rows] = await db.query(sql, params);
    return rows;
}

/**
 * Insert a new report record.
 * @param {object} data
 * @returns {Promise<number>} insertId
 */
async function create({ type, name, category, description, location, date, email, phone }) {
    const sql = `
        INSERT INTO reports
            (type, name, category, description, location, date, email, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const values = [
        type,
        name.trim(),
        category,
        description.trim(),
        location.trim(),
        date,
        String(email).trim(),
        phone ? String(phone).trim() : null
    ];
    const [result] = await db.query(sql, values);
    return result.insertId;
}

/**
 * Update the status of a single report.
 * @param {number} id
 * @param {string} status
 * @returns {Promise<number>} affectedRows
 */
async function updateStatus(id, status) {
    const [result] = await db.query(
        `UPDATE reports SET status = ? WHERE id = ?`,
        [status, id]
    );
    return result.affectedRows;
}

/**
 * Delete a report by its primary key.
 * @param {number} id
 * @returns {Promise<number>} affectedRows
 */
async function remove(id) {
    const [result] = await db.query(
        `DELETE FROM reports WHERE id = ?`,
        [id]
    );
    return result.affectedRows;
}

module.exports = { findAll, findByType, findByEmail, create, updateStatus, remove };
