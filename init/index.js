/**
 * Phase 2 Database Seed Script
 * Run with: npm run seed
 *
 * Creates a demo user (demo / password123) and seeds 30 listings
 * with that user as the owner. Geometry coordinates are left as
 * [0,0] defaults — they are geocoded live by Mapbox when listings
 * are created or updated through the UI.
 */

require("dotenv").config();
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing  = require("../models/listing.js");
const User     = require("../models/user.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust";

main()
  .then(() => console.log("Connected to MongoDB."))
  .catch((err) => { console.error(err); process.exit(1); });

async function main() {
  await mongoose.connect(MONGO_URL);
}

const initDB = async () => {
  try {
    // Clear existing data
    await Listing.deleteMany({});
    await User.deleteMany({});
    console.log("Cleared existing listings and users.");

    // Create demo user
    const demoUser = new User({ username: "demo", email: "demo@wanderlust.com" });
    await User.register(demoUser, "password123");
    console.log("Demo user created: username=demo, password=password123");

    // Seed listings with demo user as owner
    const listingsWithOwner = initData.data.map((listing) => ({
      ...listing,
      owner: demoUser._id,
      geometry: { type: "Point", coordinates: [0, 0] },
    }));

    await Listing.insertMany(listingsWithOwner);
    console.log(`Inserted ${listingsWithOwner.length} sample listings.`);
  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

initDB();
