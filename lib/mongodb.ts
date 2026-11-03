import { MongoClient } from "mongodb";

declare global {
  var _mongoClient: Promise<MongoClient> | undefined;
}

/**
 * Lazily creates (and caches) the MongoDB client.
 * Resolving the env var and connecting at call time — not import time —
 * keeps `next build` from failing when it evaluates API route modules.
 */
export default function getMongoClient(): Promise<MongoClient> {
  if (!global._mongoClient) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not defined");

    global._mongoClient = new MongoClient(uri).connect().catch((err) => {
      // Allow a retry on the next call instead of caching a rejected promise.
      global._mongoClient = undefined;
      throw err;
    });
  }
  return global._mongoClient;
}
