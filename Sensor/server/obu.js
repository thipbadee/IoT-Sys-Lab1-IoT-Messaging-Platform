const { chula_route } = require('./static/chula_route.js');

// ================ Import necessary libraries ================
const mqtt = require('mqtt');
const dotenv = require('dotenv');
// โหลด env ของ OBU (อยู่ที่ ../../OBU/.env จากตำแหน่งไฟล์นี้)
dotenv.config({ path: '../../OBU/.env' });

const MQTT_URL = process.env.MQTT_URL || 'mqtt://161.200.92.6:27004';
const V2X_TOPIC = process.env.V2X_TOPIC || 'mike-skylark-aspen-crazy';
// ============================================================

let route_counter = 0;
let location_route = null;
let location_runner = null;
let activeStatus = false;

// ---------- สร้าง MQTT client ----------
const client = mqtt.connect(MQTT_URL, { reconnectPeriod: 1000 });

client.on('connect', () => {
  console.log('[Publisher] Connected to', MQTT_URL);
});
client.on('error', (err) => {
  console.error('[Publisher] MQTT error:', err.message);
});

// ---------- Helper: publish ด้วย QoS 1 ----------
function publishJSON(topic, obj) {
  const payload = JSON.stringify(obj);
  client.publish(topic, payload, { qos: 1 }, (err) => {
    if (err) console.error('[Publisher] Publish error:', topic, err.message);
    else console.log('[Publisher] ->', topic, payload);
  });
}

// ---------- รับ command จาก parent (Sensor/web / server ส่วนที่ติดต่อ Simulator) ----------
process.on('message', async (message) => {
  const { type, value } = message;
  console.log('Message from parent:', type, value);

  if (type === 'speed') {
    // value: ตัวเลขความเร็ว (km/h)
    // ส่งไปที่ "<v2x_topic>/speed" เป็น { "speed": <number> }
    const speed = Number(value) || 0;
    publishJSON(`${V2X_TOPIC}/speed`, { speed });

  } else if (type === 'heartbeat') {
    // value: 'ACTIVE' | 'INACTIVE'  -> แปลงเป็น boolean (ACTIVE=true, INACTIVE=false)
    // ส่งไปที่ "<v2x_topic>/heartbeat" เป็น { "heartbeat": <boolean> }
    const isActive = String(value).toUpperCase() === 'ACTIVE';
    activeStatus = isActive;
    publishJSON(`${V2X_TOPIC}/heartbeat`, { heartbeat: isActive });

    // ถ้า INACTIVE ให้หยุดส่ง route ทันที (ตามพฤติกรรมที่ใบงานอธิบาย)
    if (!isActive && location_runner) {
      clear_route();
    }

  } else if (type === 'route') {
    // value: 'chula' | 'fixed' (ตาม UI)
    // ถ้า 'chula' ให้เริ่มส่งตำแหน่งตามเส้นทาง chula_route ทุกๆ 1 วิ
    if (location_route) {
      clear_route();
    }
    if (value === 'chula') {
      change_route('chula', chula_route);
    }
    // หมายเหตุ: ถ้า UI มีโหมด fixed คุณสามารถต่อเติมเองได้ เช่น publish จุดเดียวซ้ำๆ
  }
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM. Shutting down gracefully...');
  if (location_runner) clearInterval(location_runner);
  client?.end(true);
  process.exit(0);
});

// ---------- เปลี่ยนเส้นทาง / ส่งตำแหน่งทุก 1 วิ ----------
function change_route(route_name, position_route) {
  location_route = route_name;
  location_runner = setInterval(() => {
    // ถ้า INACTIVE ไม่ต้องส่งตำแหน่ง
    if (!activeStatus) return;

    // อ่าน lat/long/color ตาม index
    route_counter = (route_counter + 1) % position_route.length;
    const point = position_route[route_counter];

    // ส่งไปที่ "<v2x_topic>/route" เป็น { latitude, longitude, color }
    publishJSON(`${V2X_TOPIC}/route`, {
      latitude: Number(point.latitude),
      longitude: Number(point.longitude),
      color: String(point.color || 'blue'),
    });
  }, 1000);
}

function clear_route() {
  clearInterval(location_runner);
  location_runner = null;
  location_route = null;
  console.log('Cleared previous route');
}
