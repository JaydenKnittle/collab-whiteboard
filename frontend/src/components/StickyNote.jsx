import { useEffect, useRef, useState } from 'react';

function StickyNote({ note, onUpdate, onDelete, isOwner }) {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: note.x, y: note.y });
  const noteRef = useRef(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const positionRef = useRef({ x: note.x, y: note.y });
  const textRef = useRef(note.text);
  const lastDragEmit = useRef(0);
  // Ref mirror of isDragging — synchronously up to date, safe to read in effects/closures
  const isDraggingRef = useRef(false);

  // Sync text from remote updates (other user typed/saved)
  useEffect(() => {
    if (!isEditing) {
      setText(note.text);
      textRef.current = note.text;
    }
  }, [note.text, isEditing]);

  // Sync position from remote updates (other user dragged).
  // Uses isDraggingRef (not the isDragging state) to avoid the race condition
  // where the server echo arrives before React commits isDragging = true,
  // which would snap the position back mid-drag.
  useEffect(() => {
    if (!isDraggingRef.current) {
      setPosition({ x: note.x, y: note.y });
      positionRef.current = { x: note.x, y: note.y };
    }
  }, [note.x, note.y]);

  const handleMouseDown = (e) => {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
    e.preventDefault();
    isDraggingRef.current = true;
    setIsDragging(true);
    dragOffset.current = {
      x: e.clientX - positionRef.current.x,
      y: e.clientY - positionRef.current.y,
    };
    document.addEventListener('mousemove', handleDocumentMouseMove);
    document.addEventListener('mouseup', handleDocumentMouseUp);
  };

  const handleDocumentMouseMove = (e) => {
    const newX = e.clientX - dragOffset.current.x;
    const newY = e.clientY - dragOffset.current.y;
    positionRef.current = { x: newX, y: newY };
    setPosition({ x: newX, y: newY });

    // Emit live drag position, throttled to ~20fps
    const now = Date.now();
    if (now - lastDragEmit.current > 50) {
      lastDragEmit.current = now;
      onUpdate(note.id, textRef.current, newX, newY);
    }
  };

  const handleDocumentMouseUp = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
    document.removeEventListener('mousemove', handleDocumentMouseMove);
    document.removeEventListener('mouseup', handleDocumentMouseUp);
    // Final emit on drop to ensure the last position is synced
    onUpdate(note.id, textRef.current, positionRef.current.x, positionRef.current.y);
  };

  const handleTextChange = (e) => {
    const val = e.target.value;
    textRef.current = val;
    setText(val);
    // Emit live as the user types so the other user sees it in real time
    onUpdate(note.id, val, positionRef.current.x, positionRef.current.y);
  };

  const handleSave = () => {
    setIsEditing(false);
    onUpdate(note.id, textRef.current, positionRef.current.x, positionRef.current.y);
  };

  const handleDoubleClick = () => {
    if (isOwner) setIsEditing(true);
  };

  return (
    <div
      ref={noteRef}
      className={`absolute w-64 bg-yellow-200 dark:bg-yellow-600 rounded-lg shadow-2xl transition-transform select-none ${
        isDragging ? 'cursor-grabbing scale-105 z-50' : 'cursor-grab z-10'
      }`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        userSelect: 'none',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-yellow-300 dark:border-yellow-700 cursor-grab active:cursor-grabbing">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-yellow-900 dark:text-yellow-100">
            📌 {note.userName}
          </span>
          {isOwner && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(note.id);
              }}
              className="p-1 hover:bg-yellow-300 dark:hover:bg-yellow-700 rounded transition"
            >
              <svg className="w-4 h-4 text-yellow-900 dark:text-yellow-100" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-4" onMouseDown={(e) => e.stopPropagation()}>
        {isEditing ? (
          <div>
            <textarea
              value={text}
              onChange={handleTextChange}
              className="w-full h-40 bg-transparent border-none outline-none resize-none text-yellow-900 dark:text-yellow-100 placeholder-yellow-700 dark:placeholder-yellow-300"
              placeholder="Type your note..."
              autoFocus
              onMouseDown={(e) => e.stopPropagation()}
            />
            <button
              onClick={handleSave}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full mt-2 px-3 py-2 bg-yellow-300 dark:bg-yellow-700 text-yellow-900 dark:text-yellow-100 font-bold rounded hover:bg-yellow-400 dark:hover:bg-yellow-800 transition"
            >
              Save
            </button>
          </div>
        ) : (
          <div
            onDoubleClick={handleDoubleClick}
            className="min-h-[160px] overflow-y-auto text-yellow-900 dark:text-yellow-100 whitespace-pre-wrap cursor-text"
          >
            {text || (isOwner ? 'Double-click to edit...' : 'Empty note')}
          </div>
        )}
      </div>
    </div>
  );
}

export default StickyNote;
