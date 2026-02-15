import { useEffect, useRef, useState } from 'react';
import socketService from '../services/socket';

function Canvas({ tool, color, lineWidth, initialCanvas }) {
  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [remoteCursors, setRemoteCursors] = useState({});
  const cursorTimeouts = useRef({});
  // Tracks the active drawing style so resize can restore it after canvas reset
  const drawStyleRef = useRef({ strokeStyle: '#000000', lineWidth: 3 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 140;

    const context = canvas.getContext('2d');
    context.lineCap = 'round';
    context.lineJoin = 'round';
    contextRef.current = context;

    const handleResize = () => {
      const tempCanvas = document.createElement('canvas');
      const tempContext = tempCanvas.getContext('2d');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      tempContext.drawImage(canvas, 0, 0);

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight - 140;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      // Restore the user's active drawing style, which is wiped when canvas.width is set
      context.strokeStyle = drawStyleRef.current.strokeStyle;
      context.lineWidth = drawStyleRef.current.lineWidth;
      context.drawImage(tempCanvas, 0, 0);
    };

    window.addEventListener('resize', handleResize);

    socketService.onDraw((data) => {
      if (data.type === 'draw') {
        drawLine(data.x0, data.y0, data.x1, data.y1, data.color, data.width);
      }
    });

    socketService.onClearCanvas(() => {
      const ctx = contextRef.current;
      const cvs = canvasRef.current;
      if (ctx && cvs) ctx.clearRect(0, 0, cvs.width, cvs.height);
      setRemoteCursors({});
    });

    socketService.onCursorMove((data) => {
      if (cursorTimeouts.current[data.userId]) {
        clearTimeout(cursorTimeouts.current[data.userId]);
      }

      setRemoteCursors((prev) => ({
        ...prev,
        [data.userId]: {
          x: data.x,
          y: data.y,
          name: data.userName,
          color: data.userColor,
        },
      }));

      cursorTimeouts.current[data.userId] = setTimeout(() => {
        setRemoteCursors((prev) => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
        delete cursorTimeouts.current[data.userId];
      }, 5000);
    });

    socketService.onUserLeft((userId) => {
      if (cursorTimeouts.current[userId]) {
        clearTimeout(cursorTimeouts.current[userId]);
        delete cursorTimeouts.current[userId];
      }
      setRemoteCursors((prev) => {
        const next = { ...prev };
        delete next[userId];
        return next;
      });
    });

    return () => {
      Object.values(cursorTimeouts.current).forEach(clearTimeout);
      cursorTimeouts.current = {};
      window.removeEventListener('resize', handleResize);
      socketService.off('draw');
      socketService.off('cursor-move');
      socketService.off('user-left');
      // Note: 'clear-canvas' is intentionally not removed here because
      // Room.jsx also listens to it and handles cleanup there.
    };
  }, []);

  // Replay canvas history when joining a room that already has drawings
  useEffect(() => {
    if (!initialCanvas || initialCanvas.length === 0 || !contextRef.current) return;
    const context = contextRef.current;
    initialCanvas.forEach((stroke) => {
      if (stroke.type !== 'draw') return;
      context.beginPath();
      context.moveTo(stroke.x0, stroke.y0);
      context.lineTo(stroke.x1, stroke.y1);
      context.strokeStyle = stroke.color;
      context.lineWidth = stroke.width;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke();
      context.closePath();
    });
  }, [initialCanvas]);

  // Update drawing style when tool/color/width changes
  useEffect(() => {
    const context = contextRef.current;
    if (!context) return;
    const strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    const strokeWidth = tool === 'eraser' ? lineWidth * 2 : lineWidth;
    context.strokeStyle = strokeStyle;
    context.lineWidth = strokeWidth;
    drawStyleRef.current = { strokeStyle, lineWidth: strokeWidth };
  }, [tool, color, lineWidth]);

  const drawLine = (x0, y0, x1, y1, strokeColor, strokeWidth) => {
    const context = contextRef.current;
    if (!context) return;
    // save/restore ensures remote strokes don't overwrite the local user's
    // active strokeStyle/lineWidth set by the tool/color/lineWidth useEffect
    context.save();
    context.beginPath();
    context.moveTo(x0, y0);
    context.lineTo(x1, y1);
    context.strokeStyle = strokeColor;
    context.lineWidth = strokeWidth;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.stroke();
    context.closePath();
    context.restore();
  };

  const startDrawing = (e) => {
    if (tool === 'sticky') return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    isDrawingRef.current = true;
    const context = contextRef.current;
    context.beginPath();
    context.moveTo(x, y);
    context.currentX = x;
    context.currentY = y;
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const context = contextRef.current;
    if (context) {
      context.currentX = null;
      context.currentY = null;
    }
  };

  const handleMouseMove = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Emit cursor position (once per mouse move, not duplicated inside draw)
    socketService.emitCursorMove(x, y);

    if (!isDrawingRef.current || tool === 'sticky') return;

    const context = contextRef.current;
    const x0 = context.currentX ?? x;
    const y0 = context.currentY ?? y;

    drawLine(x0, y0, x, y, context.strokeStyle, context.lineWidth);

    socketService.emitDraw({
      type: 'draw',
      x0,
      y0,
      x1: x,
      y1: y,
      color: context.strokeStyle,
      width: context.lineWidth,
    });

    context.currentX = x;
    context.currentY = y;
  };

  return (
    <div className="relative bg-white w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        className="absolute top-0 left-0 cursor-crosshair"
        style={{ touchAction: 'none' }}
      />

      {Object.entries(remoteCursors).map(([userId, cursor]) => (
        <div
          key={userId}
          className="absolute pointer-events-none transition-all duration-75 z-50"
          style={{
            left: `${cursor.x}px`,
            top: `${cursor.y}px`,
            transform: 'translate(-12px, -12px)',
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill={cursor.color}
            className="drop-shadow-lg"
          >
            <path d="M5.5 3.21V20.8c0 .45.54.67.85.35l4.86-4.86a.5.5 0 01.35-.15h6.87a.5.5 0 00.35-.85L6.35 2.85a.5.5 0 00-.85.35z" />
          </svg>
          <div
            className="absolute top-6 left-6 px-2 py-1 rounded text-white text-xs font-bold whitespace-nowrap shadow-lg"
            style={{ backgroundColor: cursor.color }}
          >
            {cursor.name}
          </div>
        </div>
      ))}
    </div>
  );
}

export default Canvas;
