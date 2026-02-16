const telegramService = require('../services/telegramService');
const Alert = require('../models/Alert');
const Device = require('../models/Device');
const Setting = require('../models/Setting');

function initialize() {
  telegramService.initialize();
  telegramService.setupCommands({ Alert, Device, Setting });
}

module.exports = { initialize };
