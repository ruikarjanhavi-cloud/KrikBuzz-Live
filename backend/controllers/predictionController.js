const Prediction = require("../models/Prediction");
const Match = require("../models/Match");

const createPrediction = async (req, res) => {
    try {
        const { innings, over, bucket } = req.body;
        const matchId = req.params.id;

        if (!req.user || !req.user._id) {
            return res.status(401).json({
                message: "User authentication required"
            });
        }

        if (
            !Number.isInteger(innings) ||
            innings < 1 ||
            !Number.isInteger(over) ||
            over < 1 ||
            !["0-5", "6-10", "11+"].includes(bucket)
        ) {
            return res.status(400).json({
                message: "Invalid prediction details"
            });
        }

        const match = await Match.findOne({ matchId });

        if (!match) {
            return res.status(404).json({
                message: "Match not found"
            });
        }

        if (match.status !== "LIVE") {
            return res.status(400).json({
                message: "Match is not live"
            });
        }

        if (innings !== match.currentInnings) {
            return res.status(400).json({
                message: "Invalid innings"
            });
        }

        const legalBalls = match.score.legalBalls;

        // Prediction allowed only at the beginning of an over
        if (legalBalls % 6 !== 0) {
            return res.status(400).json({
                message: "Prediction is locked. Wait for the next over."
            });
        }

        const currentOver = Math.floor(legalBalls / 6) + 1;

        if (over !== currentOver) {
            return res.status(400).json({
                message: `Prediction is allowed only for over ${currentOver}`
            });
        }

        const prediction = await Prediction.create({
            matchId,
            userId: req.user._id,
            innings,
            over,
            bucket
        });

        return res.status(201).json({
            message: "Prediction submitted successfully!",
            prediction
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "You have already predicted for this over"
            });
        }

        console.error("Prediction Error:", error.message);

        return res.status(500).json({
            message: "Unable to submit prediction"
        });
    }
};

module.exports = {
    createPrediction
};