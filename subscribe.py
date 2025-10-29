import paho.mqtt.client as mqtt

BROKER_HOST = "161.200.92.6"
BROKER_PORT = 27004
TOPIC_SUB   = "IotMsgPlatformPartOne/respond"

def on_connect(client, userdata, flags, rc):
    print("Connected:", rc)
    client.subscribe(TOPIC_SUB)

def on_message(client, userdata, msg):
    print("RESP:", msg.topic, msg.payload.decode())

client = mqtt.Client()
client.on_connect = on_connect
client.on_message = on_message
client.connect(BROKER_HOST, BROKER_PORT, keepalive=60)
client.loop_forever()
