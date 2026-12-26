const mongoose = require("mongoose");

const predictionSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            default: "demo"
        },

        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        innings: {
            type: Number,
            required: true
        },

        over: {
            type: Number,
            required: true
        },

        bucket: {
            type: String,
            enum: ["0-5", "6-10", "11+"],
            required: true
        },

        points: {
            type: Number,
            default: 0
        },

        status: {
            type: String,
            enum: ["PENDING", "SCORED"],
            default: "PENDING"
        }
    },
    {
        timestamps: true
    }
);

// One prediction per user for each over
predictionSchema.index(
    {
        matchId: 1,
        userId: 1,
        innings: 1,
        over: 1
    },
    {
        unique: true
    }
);

module.exports = mongoose.model(
    "Prediction",
    predictionSchema
);