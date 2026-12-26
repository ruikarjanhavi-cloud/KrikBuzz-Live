const mongoose = require("mongoose");

const ballSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true
        },

        seq: {
            type: Number,
            required: true
        },

        innings: {
            type: Number,
            default: 1
        },

        over: {
            type: Number,
            required: true
        },

        ballInOver: {
            type: Number,
            required: true
        },

        runs: {
            type: Number,
            default: 0
        },

        batsmanRuns: {
            type: Number,
            default: 0
        },

        extras: {
            type: Number,
            default: 0
        },

        isLegal: {
            type: Boolean,
            default: true
        },

        wicket: {
            type: Boolean,
            default: false
        },

        commentary: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

module.exports = mongoose.model("Ball", ballSchema);