// === State ===
let ws = null;
let audioEnabled = false;
let systemArmed = true;

// === Initialize ===
document.addEventListener('DOMContentLoaded', () => {
  connectWebSocket();
  loadStatus();
  loadAlerts();
});

// === WebSocket ===
function connectWebSocket() {
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
  ws = new WebSocket(`${protocol}//${location.host}`);

  ws.onopen = () => {
    updateConnectionStatus(true);
    console.log('[WS] Connected');
  };

  ws.onclose = () => {
    updateConnectionStatus(false);
    console.log('[WS] Disconnected - reconnecting in 3s...');
    setTimeout(connectWebSocket, 3000);
  };

  ws.onerror = () => {
    updateConnectionStatus(false);
  };

  ws.onmessage = (event) => {
    const { type, data } = JSON.parse(event.data);

    switch (type) {
      case 'alert':
        handleNewAlert(data);
        break;
      case 'status':
        handleStatusUpdate(data);
        break;
      case 'heartbeat':
        handleHeartbeat(data);
        break;
    }
  };
}

function updateConnectionStatus(online) {
  const el = document.getElementById('connectionStatus');
  const dot = el.querySelector('.status-dot');
  const text = el.querySelector('.status-text');

  dot.className = `status-dot ${online ? 'online' : 'offline'}`;
  text.textContent = online ? 'Connected' : 'Disconnected';
}

// === API Calls ===
async function loadStatus() {
  try {
    const res = await fetch('/api/status');
    const data = await res.json();

    document.getElementById('totalAlerts').textContent = data.total_alerts;
    document.getElementById('alertsToday').textContent = data.alerts_today;
    document.getElementById('lastHeartbeat').textContent = data.last_heartbeat
      ? formatTime(data.last_heartbeat) : '--';

    systemArmed = data.system_armed;
    updateArmButton();

    const deviceEl = document.getElementById('deviceStatus');
    if (data.online) {
      deviceEl.innerHTML = '<span class="status-dot online"></span> Online';
    } else {
      deviceEl.innerHTML = '<span class="status-dot offline"></span> Offline';
    }
  } catch (err) {
    console.error('Failed to load status:', err);
  }
}

async function loadAlerts() {
  try {
    const res = await fetch('/api/alerts?limit=50');
    const data = await res.json();

    renderAlertGrid(data.alerts);

    if (data.alerts.length > 0) {
      renderLatestAlert(data.alerts[0]);
      document.getElementById('lastAlertTime').textContent = formatTime(data.alerts[0].timestamp);
    }
  } catch (err) {
    console.error('Failed to load alerts:', err);
  }
}

// === Event Handlers ===
function handleNewAlert(alert) {
  showToast(`INTRUSION DETECTED - ${alert.device_id}`, 'danger');
  playAlertSound();

  // Update latest alert card
  renderLatestAlert(alert);

  // Prepend to grid
  const grid = document.getElementById('alertGrid');
  const noAlerts = grid.querySelector('.no-alerts');
  if (noAlerts) noAlerts.remove();

  const card = createAlertCard(alert);
  grid.prepend(card);

  // Refresh stats
  loadStatus();
}

function handleStatusUpdate(data) {
  if (data.system_armed !== undefined) {
    systemArmed = data.system_armed;
    updateArmButton();
    showToast(`System ${systemArmed ? 'ARMED' : 'DISARMED'}`, systemArmed ? 'danger' : 'success');
  }
}

function handleHeartbeat(data) {
  document.getElementById('lastHeartbeat').textContent = formatTime(data.timestamp);
  document.getElementById('wifiStrength').textContent = `${data.wifi_strength} dBm`;
  document.getElementById('deviceUptime').textContent = formatUptime(data.uptime);

  const deviceEl = document.getElementById('deviceStatus');
  deviceEl.innerHTML = '<span class="status-dot online"></span> Online';
}

// === Render Functions ===
function renderLatestAlert(alert) {
  const container = document.getElementById('latestAlertCard');

  if (alert.image_url) {
    container.innerHTML = `
      <img class="latest-alert-preview" src="${alert.image_url}" alt="Latest alert"
           onclick="openModal('${alert.image_url}', '${alert.timestamp} - ${alert.device_id}')">
      <div class="latest-alert-info">
        ${formatTime(alert.timestamp)} &mdash; ${alert.device_id} &mdash; Alert #${alert.trigger_count}
      </div>
    `;
  } else {
    container.innerHTML = `
      <div class="latest-alert-info">
        ${formatTime(alert.timestamp)} &mdash; ${alert.device_id} &mdash; Alert #${alert.trigger_count}
        <br><em>No image available</em>
      </div>
    `;
  }
}

function renderAlertGrid(alerts) {
  const grid = document.getElementById('alertGrid');

  if (alerts.length === 0) {
    grid.innerHTML = '<div class="no-alerts">No alerts recorded</div>';
    return;
  }

  grid.innerHTML = '';
  alerts.forEach(alert => {
    grid.appendChild(createAlertCard(alert));
  });
}

function createAlertCard(alert) {
  const card = document.createElement('div');
  card.className = 'alert-card';
  card.id = `alert-${alert.id}`;

  card.innerHTML = `
    ${alert.image_url
      ? `<img class="alert-card-image" src="${alert.image_url}" alt="Alert"
             onclick="openModal('${alert.image_url}', '${alert.timestamp}')">`
      : '<div class="alert-card-image" style="display:flex;align-items:center;justify-content:center;color:var(--text-muted)">No Image</div>'}
    <div class="alert-card-body">
      <div class="alert-card-time">${formatTime(alert.timestamp)}</div>
      <div class="alert-card-meta">
        <span>${alert.device_id} &mdash; #${alert.trigger_count}</span>
        <button class="alert-card-delete" onclick="event.stopPropagation(); deleteAlert('${alert.id}')">Delete</button>
      </div>
    </div>
  `;

  return card;
}

// === Actions ===
async function toggleArm() {
  const endpoint = systemArmed ? '/api/disarm' : '/api/arm';
  try {
    const res = await fetch(endpoint, { method: 'POST' });
    const data = await res.json();
    if (data.success) {
      systemArmed = data.system_armed;
      updateArmButton();
    }
  } catch (err) {
    console.error('Failed to toggle arm:', err);
    showToast('Failed to toggle system', 'danger');
  }
}

function updateArmButton() {
  const btn = document.getElementById('armToggle');
  const text = document.getElementById('armText');

  if (systemArmed) {
    btn.className = 'arm-btn armed';
    text.textContent = 'ARMED';
  } else {
    btn.className = 'arm-btn disarmed';
    text.textContent = 'DISARMED';
  }
}

async function deleteAlert(id) {
  if (!confirm('Delete this alert?')) return;

  try {
    const res = await fetch(`/api/alerts/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      const card = document.getElementById(`alert-${id}`);
      if (card) card.remove();
      loadStatus();
      showToast('Alert deleted', 'info');
    }
  } catch (err) {
    console.error('Failed to delete alert:', err);
  }
}

// === Modal ===
function openModal(imageUrl, info) {
  const modal = document.getElementById('imageModal');
  document.getElementById('modalImage').src = imageUrl;
  document.getElementById('modalInfo').textContent = info;
  modal.classList.add('active');
}

function closeModal() {
  document.getElementById('imageModal').classList.remove('active');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

// === Toast ===
function showToast(message, type = 'danger') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 5000);
}

// === Audio ===
function toggleAudio() {
  audioEnabled = !audioEnabled;
  document.getElementById('audioIcon').innerHTML = audioEnabled ? '&#x1F50A;' : '&#x1F507;';
}

function playAlertSound() {
  if (!audioEnabled) return;

  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.frequency.value = 880;
    osc.type = 'square';
    gain.gain.value = 0.3;

    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.stop(ctx.currentTime + 0.5);
  } catch (e) {
    // Audio not supported
  }
}

// === Helpers ===
function formatTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleString();
}

function formatUptime(seconds) {
  if (!seconds) return '--';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
