
import cors from "cors";
import express from "express";
import connectDB from "./config/db.js";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const app = express();
const port = Number(process.env.PORT) || 5000;
const dataPath = path.join(path.dirname(fileURLToPath(import.meta.url)), "data.json");
const collections = ["classrooms", "library", "parking", "canteen", "resources", "alerts"];

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));

app.get("/", (_req, res) => {
  res.send("SmartCampus360 Backend is Running!");
});

async function readStore() {
  return JSON.parse(await readFile(dataPath, "utf8"));
}

async function writeStore(store) {
  await writeFile(dataPath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

function validCollection(name) {
  return collections.includes(name);
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "SmartCampus360 API" });
});

app.get("/api/dashboard", async (_req, res, next) => {
  try {
    const store = await readStore();
    const totalCapacity = store.classrooms.reduce((sum, room) => sum + (Number(room.capacity) || 0), 0);
    const occupied = store.classrooms.reduce((sum, room) => sum + (Number(room.occupied) || 0), 0);
    const parkingCapacity = store.parking.reduce((sum, lot) => sum + (Number(lot.capacity) || 0), 0);
    const parkingOccupied = store.parking.reduce((sum, lot) => sum + (Number(lot.occupied) || 0), 0);
    res.json({
      totals: {
        classrooms: store.classrooms.length,
        students: occupied,
        parkingAvailability: parkingCapacity ? Math.round(((parkingCapacity - parkingOccupied) / parkingCapacity) * 100) : 0,
        resourceUtilization: store.resources.length
          ? Math.round(store.resources.reduce((sum, item) => {
            const value = Number(item.utilization ?? item.usage) || 0;
            return sum + Math.min(100, Math.max(0, value));
          }, 0) / store.resources.length)
          : 0,
        classroomUtilization: totalCapacity ? Math.round((occupied / totalCapacity) * 100) : 0,
        unreadAlerts: store.alerts.filter((alert) => !alert.read).length
      },
      utilization: [
        { day: "Mon", usage: 45 }, { day: "Tue", usage: 65 }, { day: "Wed", usage: 55 },
        { day: "Thu", usage: 78 }, { day: "Fri", usage: 68 }, { day: "Sat", usage: 85 }, { day: "Sun", usage: 60 }
      ],
      distribution: [
        { name: "Classrooms", value: 35 }, { name: "Library", value: 25 },
        { name: "Parking", value: 20 }, { name: "Canteen", value: 20 }
      ],
      recentAlerts: store.alerts.slice(0, 5)
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/:collection", async (req, res, next) => {
  if (!validCollection(req.params.collection)) return res.status(404).json({ error: "Collection not found" });
  try {
    const store = await readStore();
    res.json(store[req.params.collection]);
  } catch (error) {
    next(error);
  }
});

app.post("/api/:collection", async (req, res, next) => {
  if (!validCollection(req.params.collection)) return res.status(404).json({ error: "Collection not found" });
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object" });
  }
  try {
    const store = await readStore();
    const record = { ...req.body, id: req.body.id || randomUUID() };
    store[req.params.collection].unshift(record);
    await writeStore(store);
    res.status(201).json(record);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/:collection/:id", async (req, res, next) => {
  if (!validCollection(req.params.collection)) return res.status(404).json({ error: "Collection not found" });
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Request body must be a JSON object" });
  }
  try {
    const store = await readStore();
    const records = store[req.params.collection];
    const index = records.findIndex((record) => String(record.id) === req.params.id);
    if (index < 0) return res.status(404).json({ error: "Record not found" });
    records[index] = { ...records[index], ...req.body, id: records[index].id };
    await writeStore(store);
    res.json(records[index]);
  } catch (error) {
    next(error);
  }
});

app.delete("/api/:collection/:id", async (req, res, next) => {
  if (!validCollection(req.params.collection)) return res.status(404).json({ error: "Collection not found" });
  try {
    const store = await readStore();
    const records = store[req.params.collection];
    const index = records.findIndex((record) => String(record.id) === req.params.id);
    if (index < 0) return res.status(404).json({ error: "Record not found" });
    const [deleted] = records.splice(index, 1);
    await writeStore(store);
    res.json({ deleted });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});
const startServer = async () => {
  await connectDB();

  app.listen(port, () => {
    console.log(`SmartCampus360 API listening on http://localhost:${port}`);
  });
};

startServer();