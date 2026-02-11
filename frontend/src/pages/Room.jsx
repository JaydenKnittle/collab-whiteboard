import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Canvas from '../components/Canvas';
import Navbar from '../components/Navbar';
import StickyNote from '../components/StickyNote';
import Toolbar from '../components/Toolbar';
import socketService from '../services/socket';
import { generateRandomName, generateUserColor } from '../utils/formatters';

function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [connected, setConnected] = useState(false);
  const [userName, setUserName] = useState('');
  const [userColor, setUserColor] = useState('');
  const [users, setUsers] = useState([]);
  const [stickyNotes, setStickyNotes] = useState([]);

  // Drawing tool state
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#000000');
  const [lineWidth, setLineWidth] = useState(3);

  useEffect(() => {
    if (!roomId) {
      navigate('/');
      return;
    }

    // Generate user info
    const name = generateRandomName();
    const userCol = generateUserColor();
    setUserName(name);
    setUserColor(userCol);

    // Connect to socket
    const socket = socketService.connect();

    socket.on('connect', () => {
      console.log('Connected to room:', roomId);
      socketService.joinRoom(roomId, name, userCol);
      setConnected(true);
    });

    // Listen for users
    socketService.onRoomUsers((roomUsers) => {
      setUsers(roomUsers);
    });

    socketService.onCanvasState(({ stickyNotes: notes }) => {
  if (notes && notes.length > 0) {
    setStickyNotes(notes);
  }
});

socketService.onAddSticky((note) => {
  setStickyNotes((prev) => {
    // Check if note already exists (avoid duplicates)
    if (prev.find(n => n.id === note.id)) {
      return prev;
    }
    return [...prev, note];
  });
});

socketService.onUpdateSticky((data) => {
  setStickyNotes((prev) =>
    prev.map((note) =>
      note.id === data.id
        ? { ...note, text: data.text, x: data.x, y: data.y }
        : note
    )
  );
});

socketService.onDeleteSticky((id) => {
  setStickyNotes((prev) => prev.filter((note) => note.id !== id));
});

    return () => {
      socketService.disconnect();
       socketService.disconnect();
    };
  }, [roomId, navigate]);

  const handleAddSticky = () => {
    const note = {
      text: '',
      x: Math.random() * (window.innerWidth - 300) + 50,
      y: Math.random() * (window.innerHeight - 400) + 150,
      color: '#fef08a',
    };
    socketService.emitAddSticky(note);
  };

  const handleUpdateSticky = (id, text, x, y) => {
    socketService.emitUpdateSticky({ id, text, x, y });
  };

  const handleDeleteSticky = (id) => {
    socketService.emitDeleteSticky(id);
  };

  const handleClearCanvas = () => {
    if (window.confirm('Clear the entire canvas? This cannot be undone.')) {
      socketService.emitClearCanvas();
      setStickyNotes([]);
    }
  };

  const handleUndo = () => {
    socketService.emitUndo();
  };

  if (!connected) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-black font-medium text-lg">Connecting to room...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-white">
      <Navbar
        roomId={roomId}
        users={users}
        onClearCanvas={handleClearCanvas}
        onUndo={handleUndo}
      />

      <Toolbar
        tool={tool}
        setTool={setTool}
        color={color}
        setColor={setColor}
        lineWidth={lineWidth}
        setLineWidth={setLineWidth}
        onAddSticky={handleAddSticky}
      />

      <div className="flex-1 relative overflow-hidden bg-white">
        <Canvas
          roomId={roomId}
          tool={tool}
          color={color}
          lineWidth={lineWidth}
          userName={userName}
          userColor={userColor}
        />

        {/* Sticky Notes */}
        {stickyNotes.map((note) => (
          <StickyNote
            key={note.id}
            note={note}
            onUpdate={handleUpdateSticky}
            onDelete={handleDeleteSticky}
            isOwner={note.userId === socketService.socket?.id}
          />
        ))}
      </div>
    </div>
  );
}

export default Room;