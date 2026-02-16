const Alert = require('../models/Alert');
const Device = require('../models/Device');
const Setting = require('../models/Setting');
const websocketService = require('../services/websocketService');

const statusController = {
  getStatus(req, res) {
    try {
      const online = Device.isAnyOnline();
      const lastHeartbeat = Device.getLastHeartbeat();
      const { total } = Alert.findAll({ limit: 1 });
      const alertsToday = Alert.countToday();
      const systemArmed = Setting.isArmed();

      res.json({
        online,
        last_heartbeat: lastHeartbeat,
        total_alerts: total,
        alerts_today: alertsToday,
        system_armed: systemArmed
      });
    } catch (err) {
      console.error('[Status] Error getting status:', err.message);
      res.status(500).json({ success: false, message: 'Failed to get status' });
    }
  },

  armSystem(req, res) {
    try {
      Setting.setArmed(true);
      websocketService.broadcast('status', { system_armed: true });
      console.log('[System] Armed');
      res.json({ success: true, message: 'System armed', system_armed: true });
    } catch (err) {
      console.error('[Status] Error arming system:', err.message);
      res.status(500).json({ success: false, message: 'Failed to arm system' });
    }
  },

  disarmSystem(req, res) {
    try {
      // Optional: check API key for disarm
      const apiKey = process.env.API_KEY;
      if (apiKey && apiKey !== 'your_api_key_for_esp32') {
        const provided = req.headers['x-api-key'] || req.body.api_key;
        if (provided !== apiKey) {
          return res.status(401).json({ success: false, message: 'Invalid API key' });
        }
      }

      Setting.setArmed(false);
      websocketService.broadcast('status', { system_armed: false });
      console.log('[System] Disarmed');
      res.json({ success: true, message: 'System disarmed', system_armed: false });
    } catch (err) {
      console.error('[Status] Error disarming system:', err.message);
      res.status(500).json({ success: false, message: 'Failed to disarm system' });
    }
  }
};

module.exports = statusController;
