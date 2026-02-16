const db = require('../config/database');

const Device = {
  upsert({ id, wifi_strength, uptime }) {
    const existing = this.findById(id);
    const now = new Date().toISOString();

    if (existing) {
      db.prepare(
        'UPDATE devices SET last_heartbeat = ?, wifi_strength = ?, uptime = ?, is_online = 1 WHERE id = ?'
      ).run(now, wifi_strength, uptime, id);
    } else {
      db.prepare(
        'INSERT INTO devices (id, name, last_heartbeat, wifi_strength, uptime, is_online) VALUES (?, ?, ?, ?, ?, 1)'
      ).run(id, id, now, wifi_strength, uptime);
    }

    return this.findById(id);
  },

  findById(id) {
    return db.prepare('SELECT * FROM devices WHERE id = ?').get(id);
  },

  getAll() {
    return db.prepare('SELECT * FROM devices').all();
  },

  isAnyOnline() {
    // Consider device offline if no heartbeat in 60 seconds
    const cutoff = new Date(Date.now() - 60000).toISOString();
    const device = db.prepare(
      'SELECT * FROM devices WHERE last_heartbeat > ? LIMIT 1'
    ).get(cutoff);
    return !!device;
  },

  getLastHeartbeat() {
    const device = db.prepare(
      'SELECT last_heartbeat FROM devices ORDER BY last_heartbeat DESC LIMIT 1'
    ).get();
    return device ? device.last_heartbeat : null;
  }
};

module.exports = Device;
