# IoT Laser Tripwire Security System

A Node.js backend server for an IoT Laser Tripwire security system. Receives alerts from an ESP32-CAM device when an intruder breaks a laser beam, stores captured photos, sends Telegram notifications, and displays everything on a real-time web dashboard.

## Architecture

```
ESP32-CAM --(HTTP POST)--> Node.js Server --> Telegram Bot (phone notifications)
                                |
                                └--> Web Dashboard (browser via WebSocket)
```

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your Telegram credentials (optional)
# The server works without Telegram - notifications just won't be sent

# Run in development (with auto-reload)
npm run dev

# Run in production
npm start
```

Open http://localhost:3000 to view the dashboard.

## Testing Without Hardware

Visit http://localhost:3000/api/test/trigger to simulate an alert. The dashboard will update in real-time.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/alert` | Receive alert from ESP32-CAM (multipart/form-data) |
| GET | `/api/alerts` | List alerts (`?limit=50&offset=0`) |
| GET | `/api/alerts/:id` | Get single alert |
| DELETE | `/api/alerts/:id` | Delete alert and image |
| GET | `/api/status` | System status |
| POST | `/api/arm` | Arm the system |
| POST | `/api/disarm` | Disarm the system |
| POST | `/api/heartbeat` | ESP32 heartbeat |
| GET | `/api/test/trigger` | Simulate an alert |
| GET | `/health` | Health check |

## Setting Up Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Send `/newbot` and follow the prompts to create a bot
3. Copy the **bot token** and add it to `.env` as `TELEGRAM_BOT_TOKEN`
4. To get your **chat ID**:
   - Send a message to your new bot
   - Visit `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates`
   - Find your `chat.id` in the response
5. Add the chat ID to `.env` as `TELEGRAM_CHAT_ID`

### Telegram Bot Commands

| Command | Description |
|---------|-------------|
| `/status` | Get system status |
| `/arm` | Arm the system |
| `/disarm` | Disarm the system |
| `/history` | Get last 5 alerts |

## ESP32-CAM Integration

Send alerts to the server with a `POST` request:

```cpp
// Arduino/ESP32 example
HTTPClient http;
http.begin("http://YOUR_SERVER_IP:3000/api/alert");

// Build multipart form data with image and metadata
http.addHeader("Content-Type", "multipart/form-data; boundary=boundary");
// ... attach image buffer, timestamp, device_id, trigger_count
http.POST(body);
```

Send heartbeats every 30 seconds:

```cpp
HTTPClient http;
http.begin("http://YOUR_SERVER_IP:3000/api/heartbeat");
http.addHeader("Content-Type", "application/json");
http.POST("{\"device_id\":\"esp32-cam-01\",\"uptime\":3600,\"wifi_strength\":-45}");
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment | `development` |
| `TELEGRAM_BOT_TOKEN` | Telegram bot token | _(disabled)_ |
| `TELEGRAM_CHAT_ID` | Telegram chat ID | _(disabled)_ |
| `API_KEY` | Optional API key for disarm endpoint | _(disabled)_ |
| `DATABASE_PATH` | SQLite database path | `./database/tripwire.db` |

## Tech Stack

- **Express.js** - HTTP server
- **better-sqlite3** - SQLite database
- **ws** - WebSocket for real-time updates
- **multer** - File upload handling
- **node-telegram-bot-api** - Telegram integration
