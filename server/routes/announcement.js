const express = require('express');
const { listLive } = require('../controllers/announcementController');
const router = express.Router();
router.get('/', listLive); // public
module.exports = router;
