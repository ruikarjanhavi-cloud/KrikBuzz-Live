const Prediction = require("../models/Prediction");

// Get Leaderboard
const getLeaderboard = async (req, res) => {
    try {
        const matchId = req.params.id;

        const leaderboard = await Prediction.aggregate([
            {
                $match: {
                    matchId,
                    status: "SCORED"
                }
            },
            {
                $group: {
                    _id: "$userId",
                    totalPoints: {
                        $sum: "$points"
                    },
                    totalPredictions: {
                        $sum: 1
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: "$user"
            },
            {
                $project: {
                    _id: 0,
                    userId: "$_id",
                    name: "$user.name",
                    totalPoints: 1,
                    totalPredictions: 1
                }
            },
            {
                $sort: {
                    totalPoints: -1
                }
            }
        ]);

        const rankedLeaderboard = leaderboard.map(
            (player, index) => ({
                rank: index + 1,
                ...player
            })
        );

        res.status(200).json({
            matchId,
            leaderboard: rankedLeaderboard
        });

    } catch (error) {
        console.error("Leaderboard Error:", error.message);

        res.status(500).json({
            message: "Unable to fetch leaderboard"
        });
    }
};

module.exports = {
    getLeaderboard
};