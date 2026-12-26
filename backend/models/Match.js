const mongoose = require("mongoose");

const matchSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            unique: true,
            default: "demo"
        },

        title: {
            type: String,
            default: "India vs Australia"
        },

        teams: {
            teamA: {
                name: {
                    type: String,
                    default: "India"
                },
                shortName: {
                    type: String,
                    default: "IND"
                }
            },

            teamB: {
                name: {
                    type: String,
                    default: "Australia"
                },
                shortName: {
                    type: String,
                    default: "AUS"
                }
            }
        },

        status: {
            type: String,
            enum: ["LIVE", "UPCOMING", "COMPLETED"],
            default: "LIVE"
        },

        currentInnings: {
            type: Number,
            default: 1
        },

        score: {
            runs: {
                type: Number,
                default: 0
            },
            wickets: {
                type: Number,
                default: 0
            },
            legalBalls: {
                type: Number,
                default: 0
            }
        },

        lastSeq: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Match", matchSchema);