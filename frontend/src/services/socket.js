import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (!this.socket) {
      this.socket = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
      });

      this.socket.on('connect', () => {
        console.log('✅ Socket connected:', this.socket.id);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('❌ Socket disconnected:', reason);
        if (reason === 'io server disconnect') {
          // Server disconnected, try to reconnect
          this.socket.connect();
        }
      });

      this.socket.on('connect_error', (error) => {
        console.error('Connection error:', error);
      });

      this.socket.on('reconnect', (attemptNumber) => {
        console.log('🔄 Reconnected after', attemptNumber, 'attempts');
      });

      this.socket.on('reconnect_attempt', () => {
        console.log('🔄 Attempting to reconnect...');
      });
    }
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinRoom(roomId, userName, userColor) {
    if (this.socket) {
      this.socket.emit('join-room', { roomId, userName, userColor });
    }
  }

  onCanvasState(callback) {
    if (this.socket) {
      this.socket.on('canvas-state', callback);
    }
  }

  onUserJoined(callback) {
    if (this.socket) {
      this.socket.on('user-joined', callback);
    }
  }

  onUserLeft(callback) {
    if (this.socket) {
      this.socket.on('user-left', callback);
    }
  }

  onRoomUsers(callback) {
    if (this.socket) {
      this.socket.on('room-users', callback);
    }
  }

  onDraw(callback) {
    if (this.socket) {
      this.socket.on('draw', callback);
    }
  }

  emitDraw(data) {
    if (this.socket) {
      this.socket.emit('draw', data);
    }
  }

  onCursorMove(callback) {
    if (this.socket) {
      this.socket.on('cursor-move', callback);
    }
  }

  emitCursorMove(x, y) {
    if (this.socket) {
      this.socket.emit('cursor-move', { x, y });
    }
  }

  onAddSticky(callback) {
    if (this.socket) {
      this.socket.on('add-sticky', callback);
    }
  }

  emitAddSticky(note) {
    if (this.socket) {
      this.socket.emit('add-sticky', note);
    }
  }

  onUpdateSticky(callback) {
    if (this.socket) {
      this.socket.on('update-sticky', callback);
    }
  }

  emitUpdateSticky(data) {
    if (this.socket) {
      this.socket.emit('update-sticky', data);
    }
  }

  onDeleteSticky(callback) {
    if (this.socket) {
      this.socket.on('delete-sticky', callback);
    }
  }

  emitDeleteSticky(id) {
    if (this.socket) {
      this.socket.emit('delete-sticky', id);
    }
  }

  onClearCanvas(callback) {
    if (this.socket) {
      this.socket.on('clear-canvas', callback);
    }
  }

  emitClearCanvas() {
    if (this.socket) {
      this.socket.emit('clear-canvas');
    }
  }

  onUndo(callback) {
    if (this.socket) {
      this.socket.on('undo', callback);
    }
  }

  emitUndo() {
    if (this.socket) {
      this.socket.emit('undo');
    }
  }

  leaveRoom() {
  if (this.socket && this.socket.connected) {
    this.socket.emit('leave-room');
  }
}

  off(event) {
    if (this.socket) {
      this.socket.off(event);
    }
  }
}

const socketService = new SocketService();
export default socketService;