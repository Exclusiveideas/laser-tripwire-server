const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const statusController = require('../controllers/statusController');
const deviceController = require('../controllers/deviceController');
const { upload } = require('../services/storageService');

// Alert endpoints
router.post('/alert', upload.single('image'), alertController.createAlert);
router.get('/alerts', alertController.getAlerts);
router.get('/alerts/:id', alertController.getAlert);
router.delete('/alerts/:id', alertController.deleteAlert);

// Status endpoints
router.get('/status', statusController.getStatus);
router.post('/arm', statusController.armSystem);
router.post('/disarm', statusController.disarmSystem);

// Device endpoints
router.post('/heartbeat', deviceController.heartbeat);

// Test endpoint
router.get('/test/trigger', alertController.testTrigger);

module.exports = router;
