const itemModel = require('../models/item.model');

// ── Validation constants ──────────────────────────────────────────────────────

const VALID_TYPES      = ['lost', 'found'];
const VALID_CATEGORIES = ['electronics', 'documents', 'clothing', 'accessories', 'other'];
const VALID_STATUSES   = ['active', 'resolved', 'claimed'];
const EMAIL_REGEX      = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX      = /^[+\d][\d\s\-().]{6,14}$/;

// ── Item Service ──────────────────────────────────────────────────────────────

/**
 * Return all reports.
 * @returns {Promise<object[]>}
 */
async function getAllItems() {
    return itemModel.findAll();
}

/**
 * Return active reports of a given type.
 * @param {'lost'|'found'} type
 * @returns {Promise<object[]>}
 */
async function getItemsByType(type) {
    return itemModel.findByType(type);
}

/**
 * Return reports for the currently logged-in user.
 * @param {string} email
 * @param {string|undefined} type
 * @returns {Promise<object[]>}
 */
async function getMyItems(email, type) {
    if (!email) {
        const err = new Error('Not logged in');
        err.status = 401;
        throw err;
    }
    return itemModel.findByEmail(email, type);
}

/**
 * Validate and create a new report.
 * @param {object} data
 * @returns {Promise<number>} insertId
 */
async function createItem(data) {
    const { type, name, category, description, location, date, email, phone } = data;
    const errors = [];

    if (!type || !VALID_TYPES.includes(type)) {
        errors.push({ field: 'type', message: 'Report type must be "lost" or "found".' });
    }
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
        errors.push({ field: 'name', message: 'Item name must be at least 2 characters.' });
    }
    if (!category || !VALID_CATEGORIES.includes(category)) {
        errors.push({ field: 'category', message: 'Please select a valid category.' });
    }
    if (!description || typeof description !== 'string' || description.trim().length < 10) {
        errors.push({ field: 'description', message: 'Description must be at least 10 characters.' });
    }
    if (!location || typeof location !== 'string' || location.trim().length < 3) {
        errors.push({ field: 'location', message: 'Location must be at least 3 characters.' });
    }
    if (!date) {
        errors.push({ field: 'date', message: 'Date is required.' });
    } else {
        const parsedDate = new Date(date);
        if (isNaN(parsedDate.getTime())) {
            errors.push({ field: 'date', message: 'Date is invalid.' });
        } else if (parsedDate > new Date()) {
            errors.push({ field: 'date', message: 'Date cannot be in the future.' });
        }
    }
    if (!email || !EMAIL_REGEX.test(String(email).trim())) {
        errors.push({ field: 'email', message: 'A valid contact email is required.' });
    }
    if (phone && String(phone).trim() && !PHONE_REGEX.test(String(phone).trim())) {
        errors.push({ field: 'phone', message: 'Phone number format is invalid.' });
    }

    if (errors.length > 0) {
        const err = new Error(`Please fix ${errors.length} error${errors.length > 1 ? 's' : ''} in your report.`);
        err.status = 422;
        err.errors = errors;
        throw err;
    }

    return itemModel.create(data);
}

/**
 * Update a report's status.
 * @param {number} id
 * @param {string} status
 * @returns {Promise<void>}
 */
async function updateItemStatus(id, status) {
    if (!status) {
        const err = new Error('Status is required');
        err.status = 400;
        throw err;
    }
    if (!VALID_STATUSES.includes(status)) {
        const err = new Error(`Status must be one of: ${VALID_STATUSES.join(', ')}`);
        err.status = 400;
        throw err;
    }

    const affected = await itemModel.updateStatus(id, status);
    if (affected === 0) {
        const err = new Error('Report not found');
        err.status = 404;
        throw err;
    }
}

/**
 * Delete a report by ID.
 * @param {number|string} id
 * @returns {Promise<void>}
 */
async function deleteItem(id) {
    if (!id || isNaN(Number(id))) {
        const err = new Error('Invalid report ID');
        err.status = 400;
        throw err;
    }

    const affected = await itemModel.remove(id);
    if (affected === 0) {
        const err = new Error('Report not found or already deleted');
        err.status = 404;
        throw err;
    }
}

module.exports = { getAllItems, getItemsByType, getMyItems, createItem, updateItemStatus, deleteItem };
