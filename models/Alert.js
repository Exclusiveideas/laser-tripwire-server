const db = require('../config/database');

const Alert = {
  create({ id, timestamp, trigger_count, device_id, image_path }) {
    const stmt = db.prepare(
      'INSERT INTO alerts (id, timestamp, trigger_count, device_id, image_path) VALUES (?, ?, ?, ?, ?)'
    );
    stmt.run(id, timestamp, trigger_count, device_id, image_path);
    return this.findById(id);
  },

  findAll({ limit = 50, offset = 0 } = {}) {
    const alerts = db.prepare(
      'SELECT * FROM alerts ORDER BY timestamp DESC LIMIT ? OFFSET ?'
    ).all(limit, offset);

    const { total } = db.prepare('SELECT COUNT(*) as total FROM alerts').get();

    return { alerts, total };
  },

  findById(id) {
    return db.prepare('SELECT * FROM alerts WHERE id = ?').get(id);
  },

  deleteById(id) {
    const alert = this.findById(id);
    if (!alert) return null;
    db.prepare('DELETE FROM alerts WHERE id = ?').run(id);
    return alert;
  },

  countToday() {
    const { count } = db.prepare(
      "SELECT COUNT(*) as count FROM alerts WHERE date(timestamp) = date('now')"
    ).get();
    return count;
  },

  getLatest() {
    return db.prepare('SELECT * FROM alerts ORDER BY timestamp DESC LIMIT 1').get();
  }
};

module.exports = Alert;
