import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { roomAPI } from '../services/api';

function Home() {
  const navigate = useNavigate();
  const [roomId, setRoomId] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateRoom = async () => {
    setLoading(true);
    try {
      const response = await roomAPI.createRoom();
      navigate(`/room/${response.data.roomId}`);
    } catch (error) {
      console.error('Failed to create room:', error);
      alert('Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = (e) => {
    if (e) e.preventDefault();
    
    let trimmedRoomId = roomId.trim();
    
    if (!trimmedRoomId) {
      alert('Please enter a room ID');
      return;
    }

    // Extract room ID from full URL if needed
    if (trimmedRoomId.includes('localhost') || trimmedRoomId.includes('http')) {
      const urlParts = trimmedRoomId.split('/');
      trimmedRoomId = urlParts[urlParts.length - 1];
    }

    console.log('Joining room:', trimmedRoomId);
    navigate(`/room/${trimmedRoomId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-orange-500 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Logo */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
            <svg className="w-12 h-12 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          <h1 className="text-6xl font-black text-white mb-4">CollabBoard</h1>
          <p className="text-xl text-white text-opacity-90 font-semibold">
            Real-Time Collaborative Whiteboard
          </p>
        </div>

        {/* Actions */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 mb-8">
          <h2 className="text-3xl font-black text-black mb-6">Get Started</h2>

          {/* Create Room */}
          <div className="mb-8">
            <button
              onClick={handleCreateRoom}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-black py-4 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none text-lg"
            >
              {loading ? 'Creating Room...' : '🎨 Create New Room'}
            </button>
          </div>

          <div className="relative mb-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500 font-bold">OR</span>
            </div>
          </div>

          {/* Join Room */}
          <form onSubmit={handleJoinRoom}>
            <label className="block text-sm font-bold text-black mb-2">
              Join Existing Room
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="Paste room link or enter room ID"
                className="flex-1 px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-black transition"
              />
              <button
                type="submit"
                disabled={!roomId.trim()}
                className="px-8 py-3 bg-black text-white font-bold rounded-xl hover:bg-gray-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Join
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              💡 You can paste the full room URL - we'll extract the ID automatically
            </p>
          </form>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-2xl p-6 text-center">
            <div className="text-4xl mb-3">🎨</div>
            <h3 className="text-white font-bold text-lg mb-2">Draw Together</h3>
            <p className="text-white text-opacity-80 text-sm">
              Real-time collaborative drawing
            </p>
          </div>

          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-2xl p-6 text-center">
            <div className="text-4xl mb-3">👥</div>
            <h3 className="text-white font-bold text-lg mb-2">Live Cursors</h3>
            <p className="text-white text-opacity-80 text-sm">
              See where teammates are pointing
            </p>
          </div>

          <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-2xl p-6 text-center">
            <div className="text-4xl mb-3">📝</div>
            <h3 className="text-white font-bold text-lg mb-2">Sticky Notes</h3>
            <p className="text-white text-opacity-80 text-sm">
              Add notes and organize ideas
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Home;