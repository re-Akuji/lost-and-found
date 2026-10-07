const itemService = require('../services/item.service');

// ── Item Controller ───────────────────────────────────────────────────────────
// Handles HTTP request/response; delegates business logic to item.service.js

/**
 * GET /api/reports
 */
async function getAllReports(req, res, next) {
    try {
        const items = await itemService.getAllItems();
        res.json(items);
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/reports/found
 */
async function getFoundReports(req, res, next) {
    try {
        const items = await itemService.getItemsByType('found');
        res.json(items);
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/reports/lost
 */
async function getLostReports(req, res, next) {
    try {
        const items = await itemService.getItemsByType('lost');
        res.json(items);
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/reports/mine
 */
async function getMyReports(req, res, next) {
    try {
        const userEmail = req.session && req.session.userEmail;
        const { type } = req.query;
        const items = await itemService.getMyItems(userEmail, type);
        res.json(items);
    } catch (err) {
        next(err);
    }
}

/**
 * POST /api/reports
 */
async function createReport(req, res, next) {
    try {
        console.log('New report received:', req.body);
        const insertId = await itemService.createItem(req.body);
        res.status(201).json({
            success: true,
            message: 'Report created successfully',
            reportId: insertId
        });
    } catch (err) {
        next(err);
    }
}

/**
 * PATCH /api/reports/:id/status
 */
async function updateReportStatus(req, res, next) {
    try {
        const { id } = req.params;
        const { status } = req.body;
        await itemService.updateItemStatus(id, status);
        res.json({
            success: true,
            message: `Report status updated to "${status}" successfully`
        });
    } catch (err) {
        next(err);
    }
}

/**
 * DELETE /api/reports/:id
 */
async function deleteReport(req, res, next) {
    try {
        const { id } = req.params;
        await itemService.deleteItem(id);
        res.json({ success: true, message: 'Report deleted successfully' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    getAllReports,
    getFoundReports,
    getLostReports,
    getMyReports,
    createReport,
    updateReportStatus,
    deleteReport
};
