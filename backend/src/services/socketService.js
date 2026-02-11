class SocketService {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomId -> { users: Map, canvas: [] }
  }

  initialize() {
    this.io.on('connection', (socket) => {
      console.log(`✅ User connected: ${socket.id}`);

      // Join room
      socket.on('join-room', ({ roomId, userName, userColor }) => {
        socket.join(roomId);
        socket.roomId = roomId;
        socket.userName = userName;
        socket.userColor = userColor;

        // Initialize room if doesn't exist
        if (!this.rooms.has(roomId)) {
          this.rooms.set(roomId, {
            users: new Map(),
            canvas: [],
            stickyNotes: [],
          });
        }

        const room = this.rooms.get(roomId);

        // Add user to room
        room.users.set(socket.id, {
          id: socket.id,
          name: userName,
          color: userColor,
          cursor: { x: 0, y: 0 },
        });

        console.log(`👤 ${userName} joined room: ${roomId}`);

        // Send existing canvas state to new user
        socket.emit('canvas-state', {
  canvas: room.canvas,
  stickyNotes: room.stickyNotes,
});

        // Notify others about new user
        socket.to(roomId).emit('user-joined', {
          id: socket.id,
          name: userName,
          color: userColor,
        });

        // Send all users in room to new user
        const users = Array.from(room.users.values());
        socket.emit('room-users', users);

        // Send updated user list to all
        this.io.to(roomId).emit('room-users', users);
      });

      // Drawing events
      socket.on('draw', (data) => {
        const room = this.rooms.get(socket.roomId);
        if (room) {
          room.canvas.push({
            ...data,
            id: `${socket.id}-${Date.now()}`,
            userId: socket.id,
            userName: socket.userName,
          });

          // Broadcast to others in room
          socket.to(socket.roomId).emit('draw', {
            ...data,
            userId: socket.id,
            userName: socket.userName,
          });
        }
      });

      // Cursor movement
      socket.on('cursor-move', ({ x, y }) => {
        const room = this.rooms.get(socket.roomId);
        if (room && room.users.has(socket.id)) {
          room.users.get(socket.id).cursor = { x, y };

          socket.to(socket.roomId).emit('cursor-move', {
            userId: socket.id,
            userName: socket.userName,
            userColor: socket.userColor,
            x,
            y,
          });
        }
      });

      // Sticky note events
socket.on('add-sticky', (note) => {
  const room = this.rooms.get(socket.roomId);
  if (room) {
    const newNote = {
      ...note,
      id: `sticky-${Date.now()}-${socket.id}`,
      userId: socket.id,
      userName: socket.userName,
    };
    room.stickyNotes.push(newNote);

    // Broadcast to ALL users including sender
    this.io.to(socket.roomId).emit('add-sticky', newNote);
  }
});

socket.on('update-sticky', ({ id, text, x, y }) => {
  const room = this.rooms.get(socket.roomId);
  if (room) {
    const note = room.stickyNotes.find((n) => n.id === id);
    if (note) {
      note.text = text;
      note.x = x;
      note.y = y;

      // Broadcast to ALL users including sender
      this.io.to(socket.roomId).emit('update-sticky', { id, text, x, y });
    }
  }
});

socket.on('delete-sticky', (id) => {
  const room = this.rooms.get(socket.roomId);
  if (room) {
    room.stickyNotes = room.stickyNotes.filter((n) => n.id !== id);
    
    // Broadcast to ALL users including sender
    this.io.to(socket.roomId).emit('delete-sticky', id);
  }
});

      // Clear canvas
socket.on('clear-canvas', () => {
  const room = this.rooms.get(socket.roomId);
  if (room) {
    room.canvas = [];
    room.stickyNotes = []; // Also clear sticky notes
    this.io.to(socket.roomId).emit('clear-canvas'); // Changed from socket.to to this.io.to
  }
});

      // Undo
      socket.on('undo', () => {
        const room = this.rooms.get(socket.roomId);
        if (room && room.canvas.length > 0) {
          const lastAction = room.canvas.pop();
          this.io.to(socket.roomId).emit('undo', lastAction);
        }
      });

      // Disconnect
socket.on('disconnect', () => {
  console.log(`❌ User disconnected: ${socket.id}`);

  if (socket.roomId) {
    const room = this.rooms.get(socket.roomId);
    if (room) {
      room.users.delete(socket.id);

      // Notify others that user left
      socket.to(socket.roomId).emit('user-left', socket.id);

      // Send updated user list
      const users = Array.from(room.users.values());
      this.io.to(socket.roomId).emit('room-users', users);

      // Clean up empty rooms
      if (room.users.size === 0) {
        this.rooms.delete(socket.roomId);
        console.log(`🗑️ Room ${socket.roomId} deleted (empty)`);
      }
    }
  }
});

// Handle explicit leave room
socket.on('leave-room', () => {
  if (socket.roomId) {
    const room = this.rooms.get(socket.roomId);
    if (room) {
      room.users.delete(socket.id);
      socket.to(socket.roomId).emit('user-left', socket.id);
      
      const users = Array.from(room.users.values());
      this.io.to(socket.roomId).emit('room-users', users);
    }
    
    socket.leave(socket.roomId);
    socket.roomId = null;
    socket.userName = null;
    socket.userColor = null;
  }
});
    });
  }
}

module.exports = SocketService;