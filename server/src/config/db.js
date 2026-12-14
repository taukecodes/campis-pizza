const mongoose = require("mongoose");

const globalCache = globalThis;
if (!globalCache.__campisMongooseCache) {
  globalCache.__campisMongooseCache = {
    conn: null,
    promise: null,
    indexesEnsured: false,
    listenersAttached: false,
  };
}

const cache = globalCache.__campisMongooseCache;

async function ensureIndexes(db) {
  if (cache.indexesEnsured || !db) return;
  cache.indexesEnsured = true;
  try {
    await Promise.allSettled([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("pizzas").createIndex({ status: 1, createdAt: -1 }),
      db.collection("pizzas").createIndex({ vendorId: 1, createdAt: -1 }),
      db.collection("orders").createIndex({ customerId: 1, createdAt: -1 }),
      db.collection("orders").createIndex({ vendorId: 1, createdAt: -1 }),
      db.collection("payments").createIndex({ sessionId: 1 }, { unique: true }),
      db.collection("payments").createIndex({ userId: 1, verifiedAt: -1 }),
    ]);
  } catch {
    // Non-fatal: continue even if index creation fails on restricted user
  }
}

/**
 * Reusable singleton MongoDB connection via Mongoose with cached promise.
 * Safe for long-running servers and serverless environments.
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || "campis_pizza";

  if (!uri) {
    throw new Error("MONGODB_URI is missing in environment variables.");
  }

  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (
    mongoose.connection.readyState === 0 ||
    mongoose.connection.readyState === 3
  ) {
    cache.conn = null;
  }

  if (!cache.listenersAttached) {
    cache.listenersAttached = true;
    mongoose.connection.on("disconnected", () => {
      cache.conn = null;
      cache.promise = null;
    });
    mongoose.connection.on("error", () => {
      cache.conn = null;
      cache.promise = null;
    });
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        dbName,
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cache.conn = await cache.promise;
    await ensureIndexes(mongoose.connection.db);
    return cache.conn;
  } catch (err) {
    cache.promise = null;
    cache.conn = null;
    throw err;
  }
}

/**
 * Returns the active MongoDB database instance (`campis_pizza`).
 */
function getDB() {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return mongoose.connection.db;
}

module.exports = {
  connectDB,
  getDB,
  mongoose,
};
