const express = require('express');
const { createRoom, getRoomInfo } = require('../controllers/roomController');

const router = express.Router();

router.post('/create', createRoom);
router.get('/:roomId', getRoomInfo);

module.exports = router;