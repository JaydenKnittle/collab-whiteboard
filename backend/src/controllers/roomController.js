const { v4: uuidv4 } = require('uuid');

const createRoom = (req, res) => {
  const roomId = uuidv4();
  res.json({
    roomId,
    message: 'Room created successfully',
  });
};

const getRoomInfo = (req, res) => {
  const { roomId } = req.params;
  res.json({
    roomId,
    exists: true,
  });
};

module.exports = {
  createRoom,
  getRoomInfo,
};