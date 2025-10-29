// OBU/consumer.js
const {
  setActiveStatus,
  setLatitude,
  setLongitude,
  setSpeed,
  setColor,
} = require('./obu.js');

const mqtt = require('mqtt');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// ── ENV ที่ต้องมีใน OBU/.env ───────────────────────────────
// MQTT_URL=mqtt://161.200.92.6:27004
// V2X_TOPIC=mike-skylark-aspen-crazy
// CAR_IDENTIFIER=65ac9720191a85b6842de0ec   (ไม่ใช้ในไฟล์นี้ แต่ควรมีให้ตรงระบบ)
// OBU_SOCKET_PORT=8002                      (ไม่ใช้ตรงนี้)
// ──────────────────────────────────────────────────────────

const MQTT_URL = process.env.MQTT_URL || 'mqtt://161.200.92.6:27004';
const V2X_TOPIC = process.env.V2X_TOPIC || 'mike-skylark-aspen-crazy';

const client = mqtt.connect(MQTT_URL, { reconnectPeriod: 1000 });

client.on('connect', () => {
  console.log('[OBU] Connected to', MQTT_URL);
  const root = `${V2X_TOPIC}/#`;
  client.subscribe(root, { qos: 1 }, (err) => {
    if (err) console.error('[OBU] Subscribe error:', err.message);
    else console.log('[OBU] Subscribed:', root);
  });
});

client.on('error', (err) => {
  console.error('[OBU] MQTT error:', err.message);
});

client.on('message', (topic, buffer) => {
  const payload = safeJSON(buffer);
  console.log('[OBU] <-', topic, payload);

  try {
    if (topic.endsWith('/heartbeat')) {
      // { "heartbeat": true|false }
      const active = !!payload.heartbeat;
      setActiveStatus(active);
    } else if (topic.endsWith('/speed')) {
      // { "speed": number }
      const spd = Number(payload.speed) || 0;
      setSpeed(spd);
    } else if (topic.endsWith('/route')) {
      // { "latitude": number, "longitude": number, "color": "blue|green|red|violet|yellow|no" }
      const lat = Number(payload.latitude);
      const lng = Number(payload.longitude);
      const color = String(payload.color || 'blue');

      // อัปเดตตำแหน่ง + สี pin
      if (!Number.isNaN(lat)) setLatitude(lat);
      if (!Number.isNaN(lng)) setLongitude(lng);
      setColor(color);
    }
  } catch (e) {
    console.error('[OBU] Handler error:', e.message);
  }
});

function safeJSON(buf) {
  try { return JSON.parse(buf.toString()); }
  catch { return {}; }
}
