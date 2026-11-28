
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { Kafka } = require("kafkajs");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Store the latest processed reading for each ambulance.
const ambulances = new Map();
// Receive processed ambulance telemetry from Condense Output Connector.
app.post("/api/telemetry", (req, res) => {
  try {
    const data = req.body;
    const ambulanceId = data.ambulance_id || data.asset_id;

    if (!ambulanceId) {
      return res.status(400).json({
        success: false,
        message: "Ambulance ID is required"
      });
    }

    ambulances.set(ambulanceId, data);

    console.log(`Received telemetry from ${ambulanceId}`);

    return res.status(200).json({
      success: true,
      message: "Telemetry received successfully",
      ambulance_id: ambulanceId
    });
  } catch (error) {
    console.error("Telemetry error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to receive telemetry"
    });
  }
});
app.get("/api/health", (req, res) => {
  res.json({
    status: "Backend running",
    kafkaConnected,
    topic: process.env.KAFKA_OUTPUT_TOPIC
  });
});

app.get("/api/ambulances", (req, res) => {
  res.json({
    total: ambulances.size,
    ambulances: Array.from(ambulances.values())
  });
});

let kafkaConnected = false;

async function startKafkaConsumer() {
  const protocol = (process.env.KAFKA_SECURITY_PROTOCOL || "SASL_SSL").toUpperCase();
  const mechanism = (process.env.KAFKA_SASL_MECHANISM || "plain").toLowerCase();

  const kafkaConfig = {
    clientId: "lifeline-dashboard-backend",
    brokers: process.env.KAFKA_BOOTSTRAP_SERVERS
      .split(",")
      .map((broker) => broker.trim()),
    ssl: protocol.includes("SSL")
  };

  if (protocol.includes("SASL")) {
    kafkaConfig.sasl = {
      mechanism,
      username: process.env.KAFKA_USERNAME,
      password: process.env.KAFKA_PASSWORD
    };
  }

  const kafka = new Kafka(kafkaConfig);

  const consumer = kafka.consumer({
   groupId: "she-builds_lifeline-dashboard-consumer"
  });

  await consumer.connect();
  await consumer.subscribe({
    topic: process.env.KAFKA_OUTPUT_TOPIC,
    fromBeginning: false
  });

  kafkaConnected = true;
  console.log("Connected to Kafka");
  console.log("Listening to:", process.env.KAFKA_OUTPUT_TOPIC);

  await consumer.run({
    eachMessage: async ({ message }) => {
      try {
        const data = JSON.parse(message.value.toString());

        const ambulanceId = data.ambulance_id || data.asset_id;

        if (!ambulanceId) {
          console.log("Message has no ambulance ID");
          return;
        }

        ambulances.set(ambulanceId, data);

        console.log(
          `Processed ${ambulanceId} | Status: ${data.lifeline_status}`
        );
      } catch (error) {
        console.error("Unable to process Kafka message:", error.message);
      }
    }
  });
}

app.listen(PORT, () => {
  console.log(`Lifeline backend running at http://localhost:${PORT}`);
});

startKafkaConsumer().catch((error) => {
  kafkaConnected = false;
  console.error("Kafka connection failed:", error.message);
});
