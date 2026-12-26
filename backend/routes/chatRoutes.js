const express = require("express");

const router = express.Router();

const {
    sendMessage,
    getMessages
} = require("../controllers/chatController");

const {
    protect
} = require("../middleware/authMiddleware");

const {
    chatRateLimiter,
    chatModeration
} = require("../middleware/chatMiddleware");

// Send Chat Message
router.post(
    "/:id/chat",
    protect,
    chatRateLimiter,
    chatModeration,
    sendMessage
);

// Get Chat Messages
router.get(
    "/:id/chat",
    protect,
    getMessages
);

module.exports = router;