const Chat = require("../models/Chat");

const {
    broadcastChat
} = require("../websocket/liveSocket");

// Send Chat Message
const sendMessage = async (req, res) => {
    try {
        const matchId = req.params.id;
        const { text } = req.body;

        if (!req.user || !req.user._id) {
            return res.status(401).json({
                message: "Authentication required"
            });
        }

        if (!text || typeof text !== "string" || !text.trim()) {
            return res.status(400).json({
                message: "Message cannot be empty"
            });
        }

        if (text.trim().length > 500) {
            return res.status(400).json({
                message: "Message cannot exceed 500 characters"
            });
        }

        const message = await Chat.create({
            matchId,
            userId: req.user._id,
            name: req.user.name,
            text: text.trim()
        });

        // Broadcast message to connected users
        broadcastChat(message);

        return res.status(201).json({
            message: "Chat message sent successfully!",
            chat: message
        });

    } catch (error) {
        console.error("Chat Error:", error.message);

        return res.status(500).json({
            message: "Unable to send message"
        });
    }
};

// Get Chat History
const getMessages = async (req, res) => {
    try {
        const matchId = req.params.id;

        const messages = await Chat.find({ matchId })
            .sort({ createdAt: -1 })
            .limit(100)
            .populate("userId", "name")
            .lean();

        return res.status(200).json({
            matchId,
            messages: messages.reverse()
        });

    } catch (error) {
        console.error("Get Chat Error:", error.message);

        return res.status(500).json({
            message: "Unable to fetch messages"
        });
    }
};

module.exports = {
    sendMessage,
    getMessages
};