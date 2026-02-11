import { useState } from 'react';

function StickyNote({ note, onUpdate, onDelete, isOwner }) {
  const [isEditing, setIsEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState({ x: note.x, y: note.y });
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e) => {
    if (!isEditing) {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - position.x,
        y: e.clientY - position.y,
      });
    }
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setPosition({ x: newX, y: newY });
    }
  };

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
      onUpdate(note.id, text, position.x, position.y);
    }
  };

  const handleSave = () => {
    setIsEditing(false);
    onUpdate(note.id, text, position.x, position.y);
  };

  return (
    <div
      className={`absolute w-64 h-64 bg-yellow-200 dark:bg-yellow-600 rounded-lg shadow-2xl p-4 ${
        isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
      } transition-transform`}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3 cursor-grab">
        <span className="text-xs font-bold text-yellow-900 dark:text-yellow-100">
          {note.userName}
        </span>
        {isOwner && (
          <button
            onClick={() => onDelete(note.id)}
            className="p-1 hover:bg-yellow-300 dark:hover:bg-yellow-700 rounded transition"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <svg className="w-4 h-4 text-yellow-900 dark:text-yellow-100" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
      </div>

      {/* Content */}
      {isEditing ? (
        <div onMouseDown={(e) => e.stopPropagation()}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-40 bg-transparent border-none outline-none resize-none text-yellow-900 dark:text-yellow-100 placeholder-yellow-700 dark:placeholder-yellow-300"
            placeholder="Type your note..."
            autoFocus
          />
          <button
            onClick={handleSave}
            className="w-full mt-2 px-3 py-1 bg-yellow-300 dark:bg-yellow-700 text-yellow-900 dark:text-yellow-100 font-bold rounded hover:bg-yellow-400 dark:hover:bg-yellow-800 transition"
          >
            Save
          </button>
        </div>
      ) : (
        <div
          onClick={() => isOwner && setIsEditing(true)}
          onMouseDown={(e) => e.stopPropagation()}
          className="h-48 overflow-y-auto text-yellow-900 dark:text-yellow-100 whitespace-pre-wrap cursor-text"
        >
          {text || 'Click to edit...'}
        </div>
      )}
    </div>
  );
}

export default StickyNote;