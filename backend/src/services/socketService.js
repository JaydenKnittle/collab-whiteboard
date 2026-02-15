// Max lengths for sanitizing user input
const MAX_ROOM_ID_LEN = 64;
const MAX_NAME_LEN = 50;
const MAX_COLOR_LEN = 20;
const MAX_STICKY_TEXT_LEN = 2000;
const MAX_CANVAS_HISTORY = 5000;

function sanitizeString(val, maxLen) {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidNumber(val) {
  return typeof val === 'number' && isFinite(val);
}

class SocketService {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // roomId -> { users: Map, canvas: [], stickyNotes: [] }
  }

  initialize() {
    this.io.on('connection', (socket) => {
      console.log(`✅ User connected: ${socket.id}`);

      // Join room
      socket.on('join-room', (payload) => {
        if (!payload || typeof payload !== 'object') return;

        const roomId = sanitizeString(payload.roomId, MAX_ROOM_ID_LEN);
        const userName = sanitizeString(payload.userName, MAX_NAME_LEN) || 'Anonymous';
        const userColor = sanitizeString(payload.userColor, MAX_COLOR_LEN) || '#3B82F6';

        if (!roomId) return;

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

        // Send updated user list to all
        const users = Array.from(room.users.values());
        socket.emit('room-users', users);
        this.io.to(roomId).emit('room-users', users);
      });

      // Drawing events
      socket.on('draw', (data) => {
        if (!data || typeof data !== 'object') return;

        const room = this.rooms.get(socket.roomId);
        if (!room) return;

        // Validate draw payload
        if (
          data.type !== 'draw' ||
          !isValidNumber(data.x0) || !isValidNumber(data.y0) ||
          !isValidNumber(data.x1) || !isValidNumber(data.y1) ||
          !isValidNumber(data.width)
        ) return;

        const strokeColor = sanitizeString(data.color, MAX_COLOR_LEN) || '#000000';
        const strokeWidth = Math.min(Math.max(data.width, 0.5), 100);

        const stroke = {
          type: 'draw',
          x0: data.x0,
          y0: data.y0,
          x1: data.x1,
          y1: data.y1,
          color: strokeColor,
          width: strokeWidth,
          id: `${socket.id}-${Date.now()}`,
          userId: socket.id,
          userName: socket.userName,
        };

        // Cap canvas history to avoid unbounded memory growth
        if (room.canvas.length < MAX_CANVAS_HISTORY) {
          room.canvas.push(stroke);
        }

        // Broadcast to others in room
        socket.to(socket.roomId).emit('draw', stroke);
      });

      // Cursor movement
      socket.on('cursor-move', (payload) => {
        if (!payload || typeof payload !== 'object') return;
        if (!isValidNumber(payload.x) || !isValidNumber(payload.y)) return;

        const room = this.rooms.get(socket.roomId);
        if (room && room.users.has(socket.id)) {
          room.users.get(socket.id).cursor = { x: payload.x, y: payload.y };

          socket.to(socket.roomId).emit('cursor-move', {
            userId: socket.id,
            userName: socket.userName,
            userColor: socket.userColor,
            x: payload.x,
            y: payload.y,
          });
        }
      });

      // Sticky note events
      socket.on('add-sticky', (note) => {
        if (!note || typeof note !== 'object') return;

        const room = this.rooms.get(socket.roomId);
        if (!room) return;

        const newNote = {
          text: sanitizeString(note.text, MAX_STICKY_TEXT_LEN),
          x: isValidNumber(note.x) ? note.x : 100,
          y: isValidNumber(note.y) ? note.y : 100,
          color: sanitizeString(note.color, MAX_COLOR_LEN) || '#fef08a',
          id: `sticky-${Date.now()}-${socket.id}`,
          userId: socket.id,
          userName: socket.userName,
        };
        room.stickyNotes.push(newNote);
        this.io.to(socket.roomId).emit('add-sticky', newNote);
      });

      socket.on('update-sticky', (payload) => {
        if (!payload || typeof payload !== 'object') return;

        const room = this.rooms.get(socket.roomId);
        if (!room) return;

        const id = sanitizeString(payload.id, MAX_ROOM_ID_LEN);
        const note = room.stickyNotes.find((n) => n.id === id);
        if (!note) return;

        // Anyone in the room can move a note
        note.x = isValidNumber(payload.x) ? payload.x : note.x;
        note.y = isValidNumber(payload.y) ? payload.y : note.y;
        // Only the owner can change the text
        if (note.userId === socket.id) {
          note.text = sanitizeString(payload.text, MAX_STICKY_TEXT_LEN);
        }

        this.io.to(socket.roomId).emit('update-sticky', {
          id: note.id,
          text: note.text,
          x: note.x,
          y: note.y,
        });
      });

      socket.on('delete-sticky', (id) => {
        const room = this.rooms.get(socket.roomId);
        if (!room) return;

        const safeId = sanitizeString(id, MAX_ROOM_ID_LEN);
        const note = room.stickyNotes.find((n) => n.id === safeId);
        if (!note) return;

        // Only the note's owner can delete it
        if (note.userId !== socket.id) return;

        room.stickyNotes = room.stickyNotes.filter((n) => n.id !== safeId);
        this.io.to(socket.roomId).emit('delete-sticky', safeId);
      });

      // Clear canvas
      socket.on('clear-canvas', () => {
        const room = this.rooms.get(socket.roomId);
        if (room) {
          room.canvas = [];
          room.stickyNotes = [];
          this.io.to(socket.roomId).emit('clear-canvas');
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
            socket.to(socket.roomId).emit('user-left', socket.id);

            const users = Array.from(room.users.values());
            this.io.to(socket.roomId).emit('room-users', users);

            if (room.users.size === 0) {
              this.rooms.delete(socket.roomId);
              console.log(`🗑️ Room ${socket.roomId} deleted (empty)`);
            }
          }
        }
      });

      // Explicit leave room
      socket.on('leave-room', () => {
        if (socket.roomId) {
          const room = this.rooms.get(socket.roomId);
          if (room) {
            room.users.delete(socket.id);
            socket.to(socket.roomId).emit('user-left', socket.id);

            const users = Array.from(room.users.values());
            this.io.to(socket.roomId).emit('room-users', users);

            if (room.users.size === 0) {
              this.rooms.delete(socket.roomId);
            }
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
