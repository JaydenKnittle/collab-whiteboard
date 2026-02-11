import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function Navbar({ roomId, onClearCanvas, onUndo, users = [] }) {
  const navigate = useNavigate();
  const [showUsers, setShowUsers] = useState(false);

  const copyRoomLink = () => {
    const link = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(link);
    alert('Room link copied to clipboard!');
  };

  const leaveRoom = () => {
    if (window.confirm('Leave this room?')) {
      navigate('/');
    }
  };

  return (
    <nav className="bg-white dark:bg-neutral-900 border-b border-gray-200 dark:border-neutral-800 px-6 py-4">
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div 
          onClick={leaveRoom} 
          className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-black text-black dark:text-white">CollabBoard</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Real-Time Whiteboard</p>
          </div>
        </div>

        {/* Actions */}
        {roomId && (
          <div className="flex items-center gap-4">
            {/* Users */}
            <div className="relative">
              <button
                onClick={() => setShowUsers(!showUsers)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-neutral-800 rounded-xl hover:bg-gray-200 dark:hover:bg-neutral-700 transition"
              >
                <div className="flex -space-x-2">
                  {users.slice(0, 3).map((user, index) => (
                    <div
                      key={user.id}
                      className="w-8 h-8 rounded-full border-2 border-white dark:border-neutral-900 flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: user.color, zIndex: 3 - index }}
                    >
                      {user.name[0]}
                    </div>
                  ))}
                </div>
                <span className="text-sm font-bold text-black dark:text-white">
                  {users.length} online
                </span>
              </button>

              {showUsers && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-neutral-800 rounded-xl shadow-2xl border border-gray-200 dark:border-neutral-700 p-4 z-50">
                  <h3 className="text-sm font-bold text-black dark:text-white mb-3">Online Users</h3>
                  <div className="space-y-2">
                    {users.map((user) => (
                      <div key={user.id} className="flex items-center gap-2">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                          style={{ backgroundColor: user.color }}
                        >
                          {user.name[0]}
                        </div>
                        <span className="text-sm text-black dark:text-white">{user.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Undo */}
            <button
              onClick={onUndo}
              className="p-2 hover:bg-gray-100 dark:hover:bg-neutral-800 rounded-lg transition"
              title="Undo"
            >
              <svg className="w-5 h-5 text-black dark:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
            </button>

            {/* Clear */}
            <button
              onClick={onClearCanvas}
              className="p-2 hover:bg-red-100 dark:hover:bg-red-950/30 rounded-lg transition"
              title="Clear Canvas"
            >
              <svg className="w-5 h-5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>

            {/* Share */}
            <button
              onClick={copyRoomLink}
              className="px-4 py-2 bg-purple-500 text-white font-bold rounded-xl hover:bg-purple-600 transition"
            >
              Share Room
            </button>

            {/* Leave Room */}
            <button
              onClick={leaveRoom}
              className="px-4 py-2 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition"
            >
              Leave Room
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;