import { useEffect, useRef, useState } from 'react';
import socketService from '../services/socket';

function Canvas({ roomId, tool, color, lineWidth, userName, userColor }) {
  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [remoteCursors, setRemoteCursors] = useState({});
  const cursorTimeouts = useRef({});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Set canvas size
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 140;

    // Get 2D context
    const context = canvas.getContext('2d');
    context.lineCap = 'round';
    context.lineJoin = 'round';
    contextRef.current = context;

    // Handle window resize
    const handleResize = () => {
      const tempCanvas = document.createElement('canvas');
      const tempContext = tempCanvas.getContext('2d');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      tempContext.drawImage(canvas, 0, 0);

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight - 140;
      context.drawImage(tempCanvas, 0, 0);
    };

    window.addEventListener('resize', handleResize);

    // Socket listeners
    socketService.onDraw((data) => {
      if (data.type === 'draw') {
        drawLine(data.x0, data.y0, data.x1, data.y1, data.color, data.width);
      }
    });

    socketService.onClearCanvas(() => {
      clearCanvas();
      setRemoteCursors({});
    });

    socketService.onCursorMove((data) => {
      // Clear existing timeout for this user
      if (cursorTimeouts.current[data.userId]) {
        clearTimeout(cursorTimeouts.current[data.userId]);
      }

      // Update cursor position
      setRemoteCursors((prev) => ({
        ...prev,
        [data.userId]: {
          x: data.x,
          y: data.y,
          name: data.userName,
          color: data.userColor,
        },
      }));

      // Remove cursor after 5 seconds of inactivity
      cursorTimeouts.current[data.userId] = setTimeout(() => {
        setRemoteCursors((prev) => {
          const newCursors = { ...prev };
          delete newCursors[data.userId];
          return newCursors;
        });
      }, 5000);
    });

    socketService.onUserLeft((userId) => {
      // Clear timeout for leaving user
      if (cursorTimeouts.current[userId]) {
        clearTimeout(cursorTimeouts.current[userId]);
        delete cursorTimeouts.current[userId];
      }
      
      // Remove cursor
      setRemoteCursors((prev) => {
        const newCursors = { ...prev };
        delete newCursors[userId];
        return newCursors;
      });
    });

    return () => {
      // Clear all cursor timeouts
      Object.values(cursorTimeouts.current).forEach(timeout => clearTimeout(timeout));
      
      window.removeEventListener('resize', handleResize);
      socketService.off('draw');
      socketService.off('clear-canvas');
      socketService.off('cursor-move');
      socketService.off('user-left');
    };
  }, []);

  // Update drawing style when tool/color/width changes
  useEffect(() => {
    const context = contextRef.current;
    if (!context) return;

    context.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    context.lineWidth = tool === 'eraser' ? lineWidth * 2 : lineWidth;
  }, [tool, color, lineWidth]);

  const drawLine = (x0, y0, x1, y1, strokeColor, strokeWidth) => {
    const context = contextRef.current;
    if (!context) return;

    context.beginPath();
    context.moveTo(x0, y0);
    context.lineTo(x1, y1);
    context.strokeStyle = strokeColor;
    context.lineWidth = strokeWidth;
    context.stroke();
    context.closePath();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const context = contextRef.current;
    if (!canvas || !context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  // Mouse events
  const startDrawing = (e) => {
    if (tool === 'sticky') return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    isDrawingRef.current = true;
    contextRef.current.beginPath();
    contextRef.current.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawingRef.current || tool === 'sticky') return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const context = contextRef.current;
    const x0 = context.currentX || x;
    const y0 = context.currentY || y;

    // Draw locally
    drawLine(x0, y0, x, y, context.strokeStyle, context.lineWidth);

    // Emit to others
    socketService.emitDraw({
      type: 'draw',
      x0,
      y0,
      x1: x,
      y1: y,
      color: context.strokeStyle,
      width: context.lineWidth,
    });

    // Emit cursor position
    socketService.emitCursorMove(x, y);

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

    // Always emit cursor position
    socketService.emitCursorMove(x, y);

    // Draw if mouse is down
    if (isDrawingRef.current) {
      draw(e);
    }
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

      {/* Remote Cursors */}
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