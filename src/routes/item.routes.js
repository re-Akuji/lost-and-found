const express = require('express');
const router  = express.Router();
const itemController = require('../controllers/item.controller');

// GET  /api/reports
router.get('/',              itemController.getAllReports);

// GET  /api/reports/found
router.get('/found',         itemController.getFoundReports);

// GET  /api/reports/lost
router.get('/lost',          itemController.getLostReports);

// GET  /api/reports/mine
router.get('/mine',          itemController.getMyReports);

// POST /api/reports
router.post('/',             itemController.createReport);

// PATCH /api/reports/:id/status
router.patch('/:id/status',  itemController.updateReportStatus);

// DELETE /api/reports/:id
router.delete('/:id',        itemController.deleteReport);

module.exports = router;
