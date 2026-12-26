const rateLimit = require("express-rate-limit");

// Maximum 5 messages in 10 seconds
const chatRateLimiter = rateLimit({
    windowMs: 10 * 1000,
    max: 5,
    message: {
        message: "Too many messages. Please wait 10 seconds."
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Basic abusive-content moderation
const chatModeration = (req, res, next) => {
    const { text } = req.body;

    if (!text || typeof text !== "string") {
        return res.status(400).json({
            message: "Please enter a valid message."
        });
    }

    const abusiveWords = [
        "fuck",
        "shit",
        "bitch",
        "asshole",
        "motherfucker"
    ];

    const normalizedText = text.toLowerCase();

    const containsAbusiveContent = abusiveWords.some(word => {
        const pattern = new RegExp(`\\b${word}\\b`, "i");
        return pattern.test(normalizedText);
    });

    if (containsAbusiveContent) {
        return res.status(422).json({
            message: "Your message was rejected due to abusive content."
        });
    }

    next();
};

module.exports = {
    chatRateLimiter,
    chatModeration
};