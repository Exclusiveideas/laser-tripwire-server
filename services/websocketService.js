const { WebSocketServer } = require('ws');

let wss = null;

function initialize(server) {
  wss = new WebSocketServer({ server });

  wss.on('connection', (ws) => {
    console.log(`[WebSocket] Client connected (total: ${wss.clients.size})`);

    ws.on('close', () => {
      console.log(`[WebSocket] Client disconnected (total: ${wss.clients.size})`);
    });

    ws.on('error', (err) => {
      console.error('[WebSocket] Client error:', err.message);
    });
  });

  console.log('[WebSocket] Server initialized');
}

function broadcast(type, data) {
  if (!wss) return;

  const message = JSON.stringify({ type, data });

  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(message);
    }
  });
}

function getClientCount() {
  return wss ? wss.clients.size : 0;
}

module.exports = { initialize, broadcast, getClientCount };
