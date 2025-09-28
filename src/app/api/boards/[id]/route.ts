// app/api/boards/[id]/route.ts
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const client = await clientPromise;
  const db = client.db("whiteboard");
  const board = await db.collection("boards").findOne({ id: params.id });
  if (!board) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(board);
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const payload = await req.json();
  const client = await clientPromise;
  const db = client.db("whiteboard");
  await db
    .collection("boards")
    .updateOne({ id: params.id }, { $set: { items: payload.items, updatedAt: new Date() } }, { upsert: true });
  return NextResponse.json({ ok: true });
}
