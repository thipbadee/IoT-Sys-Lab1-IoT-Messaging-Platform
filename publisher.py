import paho.mqtt.client as mqtt
import json

BROKER_HOST = "161.200.92.6"
BROKER_PORT = 27004
GROUP_NAME  = "SquidSquad"  # 🔹แก้เป็นกลุ่มของคุณ

TOPIC_PUB   = f"IotMsgPlatformPartOne/{GROUP_NAME}"
MAC = "10:91:D1:4C:6B:3E"  # ✅ ใส่ให้แล้ว

payload = {"mac_address": MAC}

client = mqtt.Client()
client.connect(BROKER_HOST, BROKER_PORT, keepalive=60)
client.publish(TOPIC_PUB, json.dumps(payload), qos=1)
client.disconnect()
print("Published to", TOPIC_PUB, payload)
