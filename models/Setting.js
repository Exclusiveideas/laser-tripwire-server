const db = require('../config/database');

const Setting = {
  get(key) {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? row.value : null;
  },

  set(key, value) {
    db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, String(value));
  },

  getAll() {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    for (const row of rows) {
      settings[row.key] = row.value;
    }
    return settings;
  },

  isArmed() {
    return this.get('system_armed') === 'true';
  },

  setArmed(armed) {
    this.set('system_armed', armed ? 'true' : 'false');
  }
};

module.exports = Setting;
