import { useRef } from "react";

/**
 * Encabezado <th> redimensionable arrastrando la línea derecha con el mouse.
 */
export default function ResizableTh({ children, className = "", style, ...props }) {
  const thRef = useRef(null);

  const handleMouseDown = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const th = thRef.current;
    if (!th) return;

    const table = th.closest("table");
    if (table) {
      const headers = table.querySelectorAll("thead th");
      if (table.style.tableLayout !== "fixed") {
        const totalWidth = table.getBoundingClientRect().width;
        headers.forEach((h) => {
          const w = h.getBoundingClientRect().width;
          h.style.width = `${w}px`;
          h.style.minWidth = `${w}px`;
          h.style.maxWidth = `${w}px`;
        });
        table.style.tableLayout = "fixed";
        table.style.width = `${totalWidth}px`;
        table.classList.add("hot-table-resized");
      }
    }

    const startX = e.clientX;
    const startWidth = th.getBoundingClientRect().width;
    const startTableWidth = table ? table.getBoundingClientRect().width : 0;
    const resizer = e.currentTarget;
    resizer.classList.add("resizing");
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onMouseMove = (moveEvent) => {
      const nextWidth = Math.max(56, startWidth + (moveEvent.clientX - startX));
      const delta = nextWidth - startWidth;
      th.style.width = `${nextWidth}px`;
      th.style.minWidth = `${nextWidth}px`;
      th.style.maxWidth = `${nextWidth}px`;
      if (table) {
        table.style.width = `${Math.max(200, startTableWidth + delta)}px`;
      }
    };

    const onMouseUp = () => {
      resizer.classList.remove("resizing");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleDoubleClick = () => {
    const th = thRef.current;
    if (!th) return;
    const table = th.closest("table");
    if (table) {
      table.querySelectorAll("thead th").forEach((h) => {
        h.style.width = "";
        h.style.minWidth = "";
        h.style.maxWidth = "";
      });
      table.style.tableLayout = "";
      table.style.width = "";
      table.classList.remove("hot-table-resized");
    }
  };

  return (
    <th
      ref={thRef}
      className={`hot-resizable-th ${className}`.trim()}
      style={style}
      {...props}
    >
      <div className="hot-th-content">{children}</div>
      <span
        role="separator"
        aria-orientation="vertical"
        title="Arrastra para ajustar el ancho (doble clic para restablecer)"
        className="hot-col-resizer"
        onMouseDown={handleMouseDown}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => {
          e.stopPropagation();
          handleDoubleClick();
        }}
      />
    </th>
  );
}
