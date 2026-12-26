const Match = require("../models/Match");
const Ball = require("../models/Ball");

const askQuestion = async (req, res) => {
    try {
        const matchId = req.params.id;
        const { question } = req.body;

        if (!question || typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                answer: "Please enter a valid question."
            });
        }

        const match = await Match.findOne({ matchId });

        if (!match) {
            return res.status(404).json({
                answer: "Match not found."
            });
        }

        const q = question.toLowerCase();

        const runs = match.score.runs;
        const wickets = match.score.wickets;
        const legalBalls = match.score.legalBalls;

        const overs = Math.floor(legalBalls / 6);
        const balls = legalBalls % 6;

        let answer;

        if (
            q.includes("score") ||
            q.includes("run") ||
            q.includes("total")
        ) {
            answer = `Current score: ${match.teams.teamA.shortName} ${runs}/${wickets} in ${overs}.${balls} overs.`;
        }

        else if (q.includes("wicket")) {
            answer = `Total wickets fallen: ${wickets}.`;
        }

        else if (q.includes("over")) {
            answer = `Overs completed: ${overs}.${balls}.`;
        }

        else if (
            q.includes("status") ||
            q.includes("live") ||
            q.includes("completed")
        ) {
            answer = `Current match status: ${match.status}.`;
        }

        else if (q.includes("last ball") || q.includes("latest ball")) {
            const lastBall = await Ball.findOne({ matchId })
                .sort({ seq: -1 });

            answer = lastBall
                ? `Last ball: ${lastBall.runs} run(s). Commentary: ${lastBall.commentary}`
                : "No ball data is available yet.";
        }

        else if (q.includes("team")) {
            answer = `Match: ${match.teams.teamA.name} vs ${match.teams.teamB.name}.`;
        }

        else {
            answer = "Sorry, I don't have enough match data to answer this question.";
        }

        return res.status(200).json({
            matchId,
            question,
            answer
        });

    } catch (error) {
        console.error("Ask Error:", error.message);

        return res.status(500).json({
            answer: "Unable to process your question."
        });
    }
};

module.exports = {
    askQuestion
};