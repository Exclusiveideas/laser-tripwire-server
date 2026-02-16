const TelegramBot = require('node-telegram-bot-api');
const path = require('path');
const fs = require('fs');

let bot = null;
const chatId = process.env.TELEGRAM_CHAT_ID;

function initialize() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token || token === 'your_bot_token_here') {
    console.log('[Telegram] No bot token configured - Telegram notifications disabled');
    return;
  }

  bot = new TelegramBot(token, { polling: true });

  bot.on('polling_error', (err) => {
    console.error('[Telegram] Polling error:', err.message);
  });

  console.log('[Telegram] Bot initialized successfully');
}

function setupCommands({ Alert, Device, Setting }) {
  if (!bot) return;

  bot.onText(/\/status/, async (msg) => {
    const online = Device.isAnyOnline();
    const armed = Setting.isArmed();
    const { total } = Alert.findAll({ limit: 1 });
    const today = Alert.countToday();
    const lastHeartbeat = Device.getLastHeartbeat();

    const message = [
      `*System Status*`,
      ``,
      `Status: ${online ? 'Online' : 'Offline'}`,
      `Armed: ${armed ? 'Yes' : 'No'}`,
      `Total Alerts: ${total}`,
      `Alerts Today: ${today}`,
      `Last Heartbeat: ${lastHeartbeat || 'Never'}`
    ].join('\n');

    bot.sendMessage(msg.chat.id, message, { parse_mode: 'Markdown' });
  });

  bot.onText(/\/arm/, (msg) => {
    Setting.setArmed(true);
    bot.sendMessage(msg.chat.id, 'System ARMED');
  });

  bot.onText(/\/disarm/, (msg) => {
    Setting.setArmed(false);
    bot.sendMessage(msg.chat.id, 'System DISARMED');
  });

  bot.onText(/\/history/, (msg) => {
    const { alerts } = Alert.findAll({ limit: 5 });

    if (alerts.length === 0) {
      bot.sendMessage(msg.chat.id, 'No alerts recorded.');
      return;
    }

    const message = alerts.map((a, i) =>
      `${i + 1}. ${a.timestamp} - Device: ${a.device_id} (#${a.trigger_count})`
    ).join('\n');

    bot.sendMessage(msg.chat.id, `*Last 5 Alerts:*\n\n${message}`, { parse_mode: 'Markdown' });
  });
}

async function sendAlert(alert) {
  if (!bot || !chatId) return;

  const caption = [
    `INTRUSION DETECTED!`,
    `Device: ${alert.device_id}`,
    `Time: ${alert.timestamp}`,
    `Alert #${alert.trigger_count}`,
    ``,
    `Photo attached below.`
  ].join('\n');

  const imagePath = path.join(__dirname, '..', alert.image_path);

  try {
    if (fs.existsSync(imagePath)) {
      await bot.sendPhoto(chatId, imagePath, { caption });
    } else {
      await bot.sendMessage(chatId, caption);
    }
  } catch (err) {
    console.error('[Telegram] Failed to send alert:', err.message);
  }
}

module.exports = { initialize, setupCommands, sendAlert };
