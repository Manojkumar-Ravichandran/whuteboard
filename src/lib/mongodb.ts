// lib/mongodb.ts
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Please define the MONGODB_URI environment variable in .env.local");

declare global {
  // eslint-disable-next-line no-var
  var __mongoClientPromise__: Promise<MongoClient>;
}

let clientPromise: Promise<MongoClient>;

if (typeof global.__mongoClientPromise__ === "undefined") {
  const client = new MongoClient(uri);
  global.__mongoClientPromise__ = client.connect();
}
clientPromise = global.__mongoClientPromise__;

export default clientPromise;
