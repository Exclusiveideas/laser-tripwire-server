const { v4: uuidv4 } = require('uuid');
const Alert = require('../models/Alert');
const Setting = require('../models/Setting');
const telegramService = require('../services/telegramService');
const websocketService = require('../services/websocketService');
const { deleteImage } = require('../services/storageService');

const alertController = {
  createAlert(req, res) {
    try {
      if (!Setting.isArmed()) {
        return res.status(200).json({ success: false, message: 'System is disarmed, alert ignored' });
      }

      const id = uuidv4();
      const timestamp = req.body.timestamp || new Date().toISOString();
      const trigger_count = parseInt(req.body.trigger_count) || 0;
      const device_id = req.body.device_id || 'unknown';
      const image_path = req.file ? `uploads/${req.file.filename}` : null;

      const alert = Alert.create({ id, timestamp, trigger_count, device_id, image_path });

      // Send Telegram notification
      telegramService.sendAlert(alert);

      // Broadcast to WebSocket clients
      websocketService.broadcast('alert', {
        id: alert.id,
        timestamp: alert.timestamp,
        image_url: alert.image_path ? `/${alert.image_path}` : null,
        trigger_count: alert.trigger_count,
        device_id: alert.device_id
      });

      console.log(`[Alert] New alert from ${device_id} - ID: ${id}`);

      res.status(201).json({ success: true, message: 'Alert received', alert_id: id });
    } catch (err) {
      console.error('[Alert] Error creating alert:', err.message);
      res.status(500).json({ success: false, message: 'Failed to process alert' });
    }
  },

  getAlerts(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const offset = parseInt(req.query.offset) || 0;
      const { alerts, total } = Alert.findAll({ limit, offset });

      const formatted = alerts.map(a => ({
        ...a,
        image_url: a.image_path ? `/${a.image_path}` : null
      }));

      res.json({ alerts: formatted, total });
    } catch (err) {
      console.error('[Alert] Error fetching alerts:', err.message);
      res.status(500).json({ success: false, message: 'Failed to fetch alerts' });
    }
  },

  getAlert(req, res) {
    try {
      const alert = Alert.findById(req.params.id);
      if (!alert) {
        return res.status(404).json({ success: false, message: 'Alert not found' });
      }
      res.json({ ...alert, image_url: alert.image_path ? `/${alert.image_path}` : null });
    } catch (err) {
      console.error('[Alert] Error fetching alert:', err.message);
      res.status(500).json({ success: false, message: 'Failed to fetch alert' });
    }
  },

  deleteAlert(req, res) {
    try {
      const alert = Alert.deleteById(req.params.id);
      if (!alert) {
        return res.status(404).json({ success: false, message: 'Alert not found' });
      }

      if (alert.image_path) {
        deleteImage(alert.image_path);
      }

      res.json({ success: true, message: 'Alert deleted' });
    } catch (err) {
      console.error('[Alert] Error deleting alert:', err.message);
      res.status(500).json({ success: false, message: 'Failed to delete alert' });
    }
  },

  testTrigger(req, res) {
    try {
      const id = uuidv4();
      const timestamp = new Date().toISOString();
      const trigger_count = Math.floor(Math.random() * 100) + 1;
      const device_id = 'esp32-cam-test';

      // Create a simple placeholder image (1x1 red pixel JPEG)
      const fs = require('fs');
      const path = require('path');
      const filename = `alert-${id}.jpg`;
      const imagePath = path.join(__dirname, '..', 'uploads', filename);

      // Minimal valid JPEG (red pixel)
      const jpegBuffer = Buffer.from([
        0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01,
        0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
        0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08, 0x07, 0x07, 0x07, 0x09,
        0x09, 0x08, 0x0A, 0x0C, 0x14, 0x0D, 0x0C, 0x0B, 0x0B, 0x0C, 0x19, 0x12,
        0x13, 0x0F, 0x14, 0x1D, 0x1A, 0x1F, 0x1E, 0x1D, 0x1A, 0x1C, 0x1C, 0x20,
        0x24, 0x2E, 0x27, 0x20, 0x22, 0x2C, 0x23, 0x1C, 0x1C, 0x28, 0x37, 0x29,
        0x2C, 0x30, 0x31, 0x34, 0x34, 0x34, 0x1F, 0x27, 0x39, 0x3D, 0x38, 0x32,
        0x3C, 0x2E, 0x33, 0x34, 0x32, 0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01,
        0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xFF, 0xC4, 0x00, 0x1F, 0x00, 0x00,
        0x01, 0x05, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x00, 0x00, 0x00, 0x00,
        0x00, 0x00, 0x00, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08,
        0x09, 0x0A, 0x0B, 0xFF, 0xC4, 0x00, 0xB5, 0x10, 0x00, 0x02, 0x01, 0x03,
        0x03, 0x02, 0x04, 0x03, 0x05, 0x05, 0x04, 0x04, 0x00, 0x00, 0x01, 0x7D,
        0x01, 0x02, 0x03, 0x00, 0x04, 0x11, 0x05, 0x12, 0x21, 0x31, 0x41, 0x06,
        0x13, 0x51, 0x61, 0x07, 0x22, 0x71, 0x14, 0x32, 0x81, 0x91, 0xA1, 0x08,
        0x23, 0x42, 0xB1, 0xC1, 0x15, 0x52, 0xD1, 0xF0, 0x24, 0x33, 0x62, 0x72,
        0x82, 0x09, 0x0A, 0x16, 0x17, 0x18, 0x19, 0x1A, 0x25, 0x26, 0x27, 0x28,
        0x29, 0x2A, 0x34, 0x35, 0x36, 0x37, 0x38, 0x39, 0x3A, 0x43, 0x44, 0x45,
        0x46, 0x47, 0x48, 0x49, 0x4A, 0x53, 0x54, 0x55, 0x56, 0x57, 0x58, 0x59,
        0x5A, 0x63, 0x64, 0x65, 0x66, 0x67, 0x68, 0x69, 0x6A, 0x73, 0x74, 0x75,
        0x76, 0x77, 0x78, 0x79, 0x7A, 0x83, 0x84, 0x85, 0x86, 0x87, 0x88, 0x89,
        0x8A, 0x92, 0x93, 0x94, 0x95, 0x96, 0x97, 0x98, 0x99, 0x9A, 0xA2, 0xA3,
        0xA4, 0xA5, 0xA6, 0xA7, 0xA8, 0xA9, 0xAA, 0xB2, 0xB3, 0xB4, 0xB5, 0xB6,
        0xB7, 0xB8, 0xB9, 0xBA, 0xC2, 0xC3, 0xC4, 0xC5, 0xC6, 0xC7, 0xC8, 0xC9,
        0xCA, 0xD2, 0xD3, 0xD4, 0xD5, 0xD6, 0xD7, 0xD8, 0xD9, 0xDA, 0xE1, 0xE2,
        0xE3, 0xE4, 0xE5, 0xE6, 0xE7, 0xE8, 0xE9, 0xEA, 0xF1, 0xF2, 0xF3, 0xF4,
        0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01,
        0x00, 0x00, 0x3F, 0x00, 0x7B, 0x40, 0x1B, 0xFF, 0xD9
      ]);

      fs.writeFileSync(imagePath, jpegBuffer);

      const alert = Alert.create({
        id,
        timestamp,
        trigger_count,
        device_id,
        image_path: `uploads/${filename}`
      });

      // Broadcast to WebSocket clients
      websocketService.broadcast('alert', {
        id: alert.id,
        timestamp: alert.timestamp,
        image_url: `/${alert.image_path}`,
        trigger_count: alert.trigger_count,
        device_id: alert.device_id
      });

      console.log(`[Test] Simulated alert - ID: ${id}`);

      res.status(201).json({ success: true, message: 'Test alert triggered', alert_id: id });
    } catch (err) {
      console.error('[Test] Error triggering test alert:', err.message);
      res.status(500).json({ success: false, message: 'Failed to trigger test alert' });
    }
  }
};

module.exports = alertController;
