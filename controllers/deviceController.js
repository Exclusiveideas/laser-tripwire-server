const Device = require('../models/Device');
const websocketService = require('../services/websocketService');

const deviceController = {
  heartbeat(req, res) {
    try {
      const { device_id, uptime, wifi_strength } = req.body;

      if (!device_id) {
        return res.status(400).json({ success: false, message: 'device_id is required' });
      }

      const device = Device.upsert({
        id: device_id,
        uptime: uptime || 0,
        wifi_strength: wifi_strength || 0
      });

      websocketService.broadcast('heartbeat', {
        device_id: device.id,
        timestamp: device.last_heartbeat,
        wifi_strength: device.wifi_strength,
        uptime: device.uptime
      });

      res.json({ success: true, message: 'Heartbeat received' });
    } catch (err) {
      console.error('[Device] Error processing heartbeat:', err.message);
      res.status(500).json({ success: false, message: 'Failed to process heartbeat' });
    }
  }
};

module.exports = deviceController;
