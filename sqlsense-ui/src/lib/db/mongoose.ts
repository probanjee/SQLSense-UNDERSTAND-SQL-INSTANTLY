import mongoose from "mongoose";

mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = globalThis.__mongooseCache ?? {
  conn: null,
  promise: null,
};
globalThis.__mongooseCache = cache;

/** Error thrown when MongoDB connection configuration is missing or still a placeholder. */
export class DatabaseConfigError extends Error {
  constructor(message = "MONGODB_URI is not configured.") {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

/** Returns true when MONGODB_URI is set to a valid non-placeholder MongoDB connection string. */
export function isMongoConfigured(): boolean {
  const uri = process.env.MONGODB_URI?.trim() || "";
  return Boolean(
    uri &&
      (uri.startsWith("mongodb://") || uri.startsWith("mongodb+srv://")) &&
      !uri.includes("<username>") &&
      !uri.includes("<cluster>") &&
      !uri.includes("<db_password>"),
  );
}

/**
 * Connects to MongoDB using a cached Mongoose connection for serverless reuse.
 */
export async function connectToDatabase(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim() || "";
  if (!isMongoConfigured()) {
    throw new DatabaseConfigError();
  }

  if (cache.conn) {
    if (mongoose.connection.readyState === 1) {
      return cache.conn;
    }
    cache.conn = null;
    cache.promise = null;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .catch(error => {
        cache.promise = null;
        throw error;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
