"use client";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FaTextHeight, FaImage, FaTrash, FaSave } from "react-icons/fa";
import styles from './Whiteboard.module.css';


type ImageItem = {
  id: string;
  type: "image";
  x: number;
  y: number;
  w: number;
  h: number;
  src: string; // data URL or external URL
};
type TextItem = { id: string; type: "text"; x: number; y: number; text: string; fontSize?: number };
export type BoardItem = ImageItem | TextItem;

function genId() {
  return Math.random().toString(36).slice(2, 9);
}

export default function Whiteboard({
  initialItems = [],
  initialBoardId = undefined,
}: {
  initialItems?: BoardItem[];
  initialBoardId?: string;
}) {
  const router = useRouter();

  const [items, setItems] = useState<BoardItem[]>(initialItems.length ? initialItems : [
    // initial sample if needed
  ]);
  const [boardId, setBoardId] = useState<string | undefined>(initialBoardId);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [resizingId, setResizingId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [lastMouse, setLastMouse] = useState<{ x: number; y: number } | null>(null);

  const saveTimer = useRef<number | null>(null);
  const savingRef = useRef(false);

  // --- Zoom with wheel
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomIntensity = 0.1;
    const newScale = e.deltaY < 0 ? scale + zoomIntensity : scale - zoomIntensity;
    setScale(Math.max(0.2, Math.min(newScale, 5)));
  };
  useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    const ctrl = e.ctrlKey || e.metaKey; // mac cmd key

    // Add Text: Ctrl+T
    if (ctrl && e.key.toLowerCase() === "t") {
      e.preventDefault();
      addText();
    }

    // Add Image: Ctrl+I (will open file picker)
    if (ctrl && e.key.toLowerCase() === "i") {
      e.preventDefault();
      const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
      fileInput?.click();
    }

    // Save Board: Ctrl+S
    if (ctrl && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveBoard();
    }

    // Delete selected: Delete key
    if (e.key === "Delete") {
      deleteSelected();
    }

    // Undo (Ctrl+Z)
    if (ctrl && e.key.toLowerCase() === "z") {
      e.preventDefault();
      // simple undo: remove last added item
      setItems((prev) => prev.slice(0, -1));
    }

    // Select all (Ctrl+A)
    if (ctrl && e.key.toLowerCase() === "a") {
      e.preventDefault();
      if (items.length > 0) setSelectedId(items[items.length - 1].id);
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        newBoard();
    }
  };

  window.addEventListener("keydown", handleKeyDown);
  return () => window.removeEventListener("keydown", handleKeyDown);
}, [items, selectedId]);


  // --- Adding text
  const addText = () => {
    const id = genId();
    setItems((p) => [...p, { id, type: "text", x: 150, y: 150, text: "New text", fontSize: 24 }]);
    setTimeout(() => setSelectedId(id), 30);
  };

  // --- Adding image (read file -> data URL -> insert)
  const handleAddImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const src = ev.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxW = 400;
        const ratio = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * ratio);
        const h = Math.round(img.height * ratio);
        const id = genId();
        setItems((p) => [...p, { id, type: "image", x: 100, y: 100, w, h, src }]);
        setTimeout(() => setSelectedId(id), 30);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
    e.currentTarget.value = "";
  };

  const newBoard = () => {
  // just reset local states for a fresh board
  setItems([]);               // clear items
  setBoardId(undefined);      // new board ID on save
  setSelectedId(null);        // clear selection
  setTranslate({ x: 0, y: 0 }); // reset pan
  setScale(1);                // reset zoom
};

  // --- Mouse down on item (start drag)
  const handleMouseDownItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedId(id);
    setDraggingId(id);
    setLastMouse({ x: e.clientX, y: e.clientY });
  };

  // --- Start resizing (bottom-right handle)
  const handleStartResize = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setResizingId(id);
    setLastMouse({ x: e.clientX, y: e.clientY });
  };

  // --- Mouse move -> dragging or resizing
//   const handleMouseMove = (e: React.MouseEvent) => {
//     if (draggingId && lastMouse) {
//       const dx = (e.clientX - lastMouse.x) / scale;
//       const dy = (e.clientY - lastMouse.y) / scale;
//       setItems((prev) =>
//         prev.map((it) => (it.id === draggingId ? { ...it, x: it.x + dx, y: it.y + dy } : it))
//       );
//       setLastMouse({ x: e.clientX, y: e.clientY });
//     } else if (resizingId && lastMouse) {
//       // resizing only images
//       setItems((prev) =>
//         prev.map((it) => {
//           if (it.id !== resizingId || it.type !== "image") return it;
//           const dx = (e.clientX - lastMouse.x) / scale;
//           const dy = (e.clientY - lastMouse.y) / scale;
//           const newW = Math.max(20, Math.round(it.w + dx));
//           const newH = Math.max(20, Math.round(it.h + dy));
//           return { ...it, w: newW, h: newH };
//         })
//       );
//       setLastMouse({ x: e.clientX, y: e.clientY });
//     }
//   };
const handleMouseMove = (e: React.MouseEvent) => {
  if (isPanning && lastMouse) {
    const dx = e.clientX - lastMouse.x;
    const dy = e.clientY - lastMouse.y;
    setTranslate((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    setLastMouse({ x: e.clientX, y: e.clientY });
  } else if (draggingId && lastMouse) {
    const dx = (e.clientX - lastMouse.x) / scale;
    const dy = (e.clientY - lastMouse.y) / scale;
    setItems((prev) =>
      prev.map((it) =>
        it.id === draggingId ? { ...it, x: it.x + dx, y: it.y + dy } : it
      )
    );
    setLastMouse({ x: e.clientX, y: e.clientY });
  } else if (resizingId && lastMouse) {
    // resizing logic (same as before)
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== resizingId || it.type !== "image") return it;
        const dx = (e.clientX - lastMouse.x) / scale;
        const dy = (e.clientY - lastMouse.y) / scale;
        const newW = Math.max(20, Math.round(it.w + dx));
        const newH = Math.max(20, Math.round(it.h + dy));
        return { ...it, w: newW, h: newH };
      })
    );
    setLastMouse({ x: e.clientX, y: e.clientY });
  }
};


  // --- mouse up (stop drag/resize)
  const handleMouseUp = () => {
    setDraggingId(null);
    setResizingId(null);
    setLastMouse(null);
    setIsPanning(false);
  };

  // --- Click on empty space unselects
 const handleBackgroundMouseDown = (e: React.MouseEvent) => {
  setSelectedId(null);
  setIsPanning(true);
  setLastMouse({ x: e.clientX, y: e.clientY });
};

  // --- Delete selected
  const deleteSelected = () => {
    if (!selectedId) return;
    setItems((p) => p.filter((it) => it.id !== selectedId));
    setSelectedId(null);
  };

  // --- Double click to edit text
  const handleDoubleClickText = (it: TextItem) => {
    const newText = window.prompt("Edit text", it.text);
    if (newText !== null) {
      setItems((p) => p.map((x) => (x.id === it.id ? { ...x, text: newText } : x)));
    }
  };

  // --- Save board (create or update)
  const saveBoard = async (): Promise<void> => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      if (!boardId) {
        // create
        const res = await fetch("/api/boards", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
        const data = await res.json();
        if (data?.id) {
          setBoardId(data.id);
          // update URL to permanent link
          router.push(`/board/${data.id}`);
        }
      } else {
        // update
        await fetch(`/api/boards/${boardId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
      }
    } catch (err) {
      console.error("save error", err);
    } finally {
      savingRef.current = false;
    }
  };

  // --- Autosave (debounced)
  useEffect(() => {
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveBoard();
    }, 900);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  // --- Quick export link copy
  const copyLink = () => {
    const url = boardId ? `${window.location.origin}/board/${boardId}` : window.location.href;
    navigator.clipboard?.writeText(url);
    alert("Link copied: " + url);
  };

  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Toolbar */}
      {/* <div style={{ padding: 8, display: "flex", gap: 8, alignItems: "center", background: "#f3f4f6" }}>
        <button onClick={addText}>Add Text</button>

        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
          <input type="file" accept="image/*" onChange={handleAddImageFile} style={{ display: "none" }} />
          <span style={{ padding: "6px 10px", background: "#fff", borderRadius: 6, border: "1px solid #ddd" }}>
            Add Image
          </span>
        </label>

        <button onClick={deleteSelected} disabled={!selectedId}>
          Delete Selected
        </button>

        <button onClick={() => saveBoard()}>Save Now</button>

        <button onClick={copyLink} disabled={!boardId}>
          Copy Link
        </button>

        <div style={{ marginLeft: "auto", fontSize: 13, color: "#666" }}>
          {boardId ? `Board: ${boardId}` : "Unsaved board"}
        </div>
      </div> */}
      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
  <button className={styles.button} onClick={addText} title="Add Text (Ctrl+T)">
    <FaTextHeight size={18} />
  </button>
  <label title="Add Image (Ctrl+I)">
    <input type="file" accept="image/*" onChange={handleAddImageFile} style={{ display: "none" }} />
    <FaImage size={18} style={{ cursor: "pointer" }} />
  </label>
  <button className={styles.button} onClick={deleteSelected} disabled={!selectedId} title="Delete (Del)">
    <FaTrash size={18} />
  </button>
  <button className={styles.button} onClick={saveBoard} title="Save (Ctrl+S)">
    <FaSave size={18} />
  </button>
  <button className={styles.button} onClick={newBoard} title="New Board (Ctrl+N)">
  🆕
</button>
</div>


      {/* Canvas area */}
      <div
        style={{ flex: 1, position: "relative", overflow: "hidden", background: "#fff" }}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseDown={handleBackgroundMouseDown}
        onWheel={handleWheel}
      >
              <svg
                  width={50000}
                  height={50000}
                  style={{
                      transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
                      transformOrigin: "0 0",
                      userSelect: "none",
                      cursor: draggingId ? "grabbing" : "default",
                  }}
              >

          {/* grid (optional) */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0 L0 0 0 40" stroke="#eee" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="#fff" />

          {/* render items */}
          {items.map((it) =>
            it.type === "image" ? (
              <g key={it.id}>
                <image
                  href={it.src}
                  x={it.x}
                  y={it.y}
                  width={it.w}
                  height={it.h}
                  onMouseDown={(e) => handleMouseDownItem(it.id, e)}
                  style={{ cursor: "move", userSelect: "none" }}
                />
                {/* selection frame + resize handle */}
                {selectedId === it.id && (
                  <>
                    <rect
                      x={it.x - 4}
                      y={it.y - 4}
                      width={it.w + 8}
                      height={it.h + 8}
                      fill="none"
                      stroke="#1e90ff"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                    />
                    <circle
                      cx={it.x + it.w}
                      cy={it.y + it.h}
                      r={8}
                      fill="#1e90ff"
                      onMouseDown={(e) => handleStartResize(it.id, e)}
                      style={{ cursor: "se-resize" }}
                    />
                  </>
                )}
              </g>
            ) : (
              <text
                key={it.id}
                x={(it as TextItem).x}
                y={(it as TextItem).y}
                fontSize={(it as TextItem).fontSize || 24}
                fill="#111"
                onMouseDown={(e) => handleMouseDownItem(it.id, e)}
                onDoubleClick={() => handleDoubleClickText(it as TextItem)}
                style={{ cursor: "move", userSelect: "none" }}
              >
                {(it as TextItem).text}
              </text>
            )
          )}
        </svg>
      </div>
    </div>
  );
}
