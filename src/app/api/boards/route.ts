// app/api/boards/route.ts
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function POST(req: Request) {
  const { items } = await req.json();
  const client = await clientPromise;
  const db = client.db("whiteboard");
  const col = db.collection("boards");

  const id = Math.random().toString(36).slice(2, 9); // short id
  const doc = { id, items, createdAt: new Date() };
  await col.insertOne(doc);

  return NextResponse.json({ id });
}
