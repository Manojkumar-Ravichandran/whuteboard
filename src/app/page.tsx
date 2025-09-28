// app/page.tsx (server component)
import Whiteboard from "@/components/Whiteboard";

export default function HomePage() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      {/* blank board */}
      {/* @ts-ignore */}
      <Whiteboard />
    </div>
  );
}
