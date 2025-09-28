// app/board/[id]/page.tsx  (server component)
import Whiteboard from "@/components/Whiteboard";
import clientPromise from "@/lib/mongodb";

export default async function BoardPage({ params }: { params: { id: string } }) {
  const client = await clientPromise;
  const db = client.db("whiteboard");
  const board = await db.collection("boards").findOne({ id: params.id });

  if (!board) {
    return <div style={{ padding: 24 }}>Board not found.</div>;
  }

  // pass items and board id to client Whiteboard
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      {/* Whiteboard is a client component that accepts initialItems & initialBoardId */}
      {/* @ts-ignore */}
      <Whiteboard initialItems={board.items} initialBoardId={board.id} />
    </div>
  );
}
