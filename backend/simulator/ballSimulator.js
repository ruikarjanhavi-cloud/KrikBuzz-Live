const Match = require("../models/Match");
const Ball = require("../models/Ball");
const Prediction = require("../models/Prediction");

const { broadcastBall } = require("../websocket/liveSocket");

const {
    generateCommentary
} = require("../services/commentaryService");

let isRunning = false;

const getBucket = (runs) => {
    if (runs <= 5) return "0-5";
    if (runs <= 10) return "6-10";
    return "11+";
};

const calculatePoints = (predicted, actual) => {
    const buckets = ["0-5", "6-10", "11+"];

    if (predicted === actual) return 10;

    const difference = Math.abs(
        buckets.indexOf(predicted) - buckets.indexOf(actual)
    );

    return difference === 1 ? 3 : 0;
};

// Score Completed Over
const scoreCompletedOver = async (matchId, innings, completedOver) => {
    try {
        const balls = await Ball.find({
            matchId,
            innings,
            over: completedOver - 1
        });

        const totalRuns = balls.reduce(
            (total, ball) => total + ball.runs,
            0
        );

        const actualBucket = getBucket(totalRuns);

        const predictions = await Prediction.find({
            matchId,
            innings,
            over: completedOver,
            status: "PENDING"
        });

        for (const prediction of predictions) {
            prediction.points = calculatePoints(
                prediction.bucket,
                actualBucket
            );

            prediction.status = "SCORED";

            await prediction.save();

            console.log(
                `Prediction Scored: ${prediction.points} points`
            );
        }

        console.log(
            `Over ${completedOver} Completed | Runs: ${totalRuns} | Bucket: ${actualBucket}`
        );

    } catch (error) {
        console.error("Prediction Scoring Error:", error.message);
    }
};

// Generate Ball
const generateBall = async () => {
    try {
        const match = await Match.findOne({
            matchId: "demo"
        });

        if (!match || match.status !== "LIVE") return;

        if (
            match.score.wickets >= 10 ||
            match.score.legalBalls >= 120
        ) {
            match.status = "COMPLETED";
            await match.save();

            console.log("Match Completed!");
            return;
        }

        const random = Math.random();

        let outcome;

        if (random < 0.03) {
            outcome = { runs: 0, wicket: true };
        } else if (random < 0.18) {
            outcome = { runs: 0, wicket: false };
        } else if (random < 0.48) {
            outcome = { runs: 1, wicket: false };
        } else if (random < 0.63) {
            outcome = { runs: 2, wicket: false };
        } else if (random < 0.68) {
            outcome = { runs: 3, wicket: false };
        } else if (random < 0.88) {
            outcome = { runs: 4, wicket: false };
        } else {
            outcome = { runs: 6, wicket: false };
        }

        const currentLegalBalls = match.score.legalBalls;

        const over = Math.floor(currentLegalBalls / 6);
        const ballInOver = (currentLegalBalls % 6) + 1;

        const nextSeq = match.lastSeq + 1;

        // Generate Commentary
        const commentary = generateCommentary({
            runs: outcome.runs,
            wicket: outcome.wicket
        });

        const ball = await Ball.create({
            matchId: "demo",
            seq: nextSeq,
            innings: match.currentInnings,
            over,
            ballInOver,
            runs: outcome.runs,
            batsmanRuns: outcome.runs,
            extras: 0,
            isLegal: true,
            wicket: outcome.wicket,
            commentary
        });

        match.score.runs += outcome.runs;

        if (outcome.wicket) {
            match.score.wickets += 1;
        }

        match.score.legalBalls += 1;
        match.lastSeq = nextSeq;

        await match.save();

        console.log(
            `Ball ${ball.seq}: ${ball.runs} run(s) | Score: ${match.score.runs}/${match.score.wickets}`
        );

        console.log("AI Commentary:", commentary);

        broadcastBall(ball);

        if (match.score.legalBalls % 6 === 0) {
            const completedOver = match.score.legalBalls / 6;

            await scoreCompletedOver(
                "demo",
                match.currentInnings,
                completedOver
            );
        }

    } catch (error) {
        console.error("Ball Simulator Error:", error.message);
    }
};

// Start Simulator
const startBallSimulator = () => {
    if (isRunning) return;

    isRunning = true;

    console.log("Live Ball Simulator Started!");

    const run = async () => {
        await generateBall();
        setTimeout(run, 3000);
    };

    run();
};

module.exports = startBallSimulator;