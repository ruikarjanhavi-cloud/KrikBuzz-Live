const express = require("express");
const cors = require("cors");
const http = require("http");

require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const leaderboardRoutes = require("./routes/leaderboardRoutes");
const chatRoutes = require("./routes/chatRoutes");
const askRoutes = require("./routes/askRoutes");

const startBallSimulator = require("./simulator/ballSimulator");

const {
    attachWebSocket
} = require("./websocket/liveSocket");

const Match = require("./models/Match");
const Ball = require("./models/Ball");

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Home API
app.get("/", (req, res) => {
    res.send("Welcome to Krikbuzz Live!");
});

// Health API
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok"
    });
});

// Authentication API
app.use("/api/auth", authRoutes);

// Prediction API
app.use("/api/matches", predictionRoutes);

// Leaderboard API
app.use("/api/matches", leaderboardRoutes);

// Chat API
app.use("/api/matches", chatRoutes);

// AI Ask API
app.use("/api/matches", askRoutes);

// Get All Matches
app.get("/api/matches", async (req, res) => {
    try {
        const matches = await Match.find();

        res.status(200).json({
            matches
        });

    } catch (error) {
        console.error("Match Error:", error.message);

        res.status(500).json({
            message: "Unable to fetch matches"
        });
    }
});

// Get Ball Data
app.get("/api/matches/:id/balls", async (req, res) => {
    try {
        const since = Number(req.query.since || 0);

        if (!Number.isSafeInteger(since) || since < 0) {
            return res.status(400).json({
                message: "Invalid sequence number"
            });
        }

        const balls = await Ball.find({
            matchId: req.params.id,
            seq: { $gt: since }
        }).sort({ seq: 1 });

        res.status(200).json({
            balls
        });

    } catch (error) {
        console.error("Ball Error:", error.message);

        res.status(500).json({
            message: "Unable to fetch ball data"
        });
    }
});

// HTTP Server
const server = http.createServer(app);

// WebSocket
attachWebSocket(server);

// Start Application
const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, () => {
            console.log(`Krikbuzz Live Server running on port ${PORT}`);

            startBallSimulator();
        });

    } catch (error) {
        console.error("Server Startup Failed:", error.message);
        process.exit(1);
    }
};

startServer();