
import mongoose from "mongoose";
import { readFile } from "node:fs/promises";
import connectDB from "./config/db.js";

import Classroom from "./models/Classroom.js";
import Library from "./models/Library.js";
import Parking from "./models/Parking.js";
import Canteen from "./models/Canteen.js";
import Resource from "./models/Resource.js";
import Alert from "./models/Alert.js";

const seedDatabase = async () => {
  try {
    await connectDB();

    const fileUrl = new URL("./data.json", import.meta.url);
    const fileContent = await readFile(fileUrl, "utf-8");
    const data = JSON.parse(fileContent);

    const collections = [
      { name: "Classrooms", model: Classroom, records: data.classrooms },
      { name: "Library", model: Library, records: data.library },
      { name: "Parking", model: Parking, records: data.parking },
      { name: "Canteen", model: Canteen, records: data.canteen },
      { name: "Resources", model: Resource, records: data.resources },
      { name: "Alerts", model: Alert, records: data.alerts },
    ];

    for (const collection of collections) {
      let inserted = 0;

      for (const record of collection.records) {
        const result = await collection.model.updateOne(
          { id: record.id },
          { $setOnInsert: record },
          { upsert: true }
        );

        if (result.upsertedCount > 0) {
          inserted++;
        }
      }

      console.log(
        `${collection.name}: ${inserted} new records migrated.`
      );
    }

    console.log("Database migration completed successfully!");
  } catch (error) {
    console.error("Migration failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
