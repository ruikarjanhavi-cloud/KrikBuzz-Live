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

// Score completed or interrupted over
const scoreCompletedOver = async (
    matchId,
    innings,
    overIndex,
    predictionOver
) => {
    try {
        const balls = await Ball.find({
            matchId,
            innings,
            over: overIndex
        });

        if (balls.length === 0) return;

        const totalRuns = balls.reduce(
            (total, ball) => total + ball.runs,
            0
        );

        const actualBucket = getBucket(totalRuns);

        const predictions = await Prediction.find({
            matchId,
            innings,
            over: predictionOver,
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
            `Over ${predictionOver} Scored | Runs: ${totalRuns} | Bucket: ${actualBucket}`
        );

    } catch (error) {
        console.error("Prediction Scoring Error:", error.message);
    }
};

// Start next innings without deleting old data
const startNextInnings = async (match) => {
    const legalBalls = match.score.legalBalls;

    // Score an unfinished over when innings ends due to 10 wickets
    if (legalBalls % 6 !== 0) {
        const overIndex = Math.floor(legalBalls / 6);
        const predictionOver = overIndex + 1;

        await scoreCompletedOver(
            "demo",
            match.currentInnings,
            overIndex,
            predictionOver
        );
    }

    console.log(
        `Innings ${match.currentInnings} Completed: ${match.score.runs}/${match.score.wickets}`
    );

    // Increase innings to keep prediction records unique
    match.currentInnings += 1;

    // Reset only current innings score
    match.score = {
        runs: 0,
        wickets: 0,
        legalBalls: 0
    };

    match.status = "LIVE";

    await match.save();

    console.log(`Innings ${match.currentInnings} Started!`);
};

// Generate Ball
const generateBall = async () => {
    try {
        const match = await Match.findOne({
            matchId: "demo"
        });

        if (!match) {
            console.log("Demo match not found!");
            return;
        }

        // Restart an already completed demo match
        if (match.status === "COMPLETED") {
            console.log("Restarting completed demo match...");
            await startNextInnings(match);
            return;
        }

        if (match.status !== "LIVE") return;

        // Start next innings after 10 wickets or 20 overs
        if (
            match.score.wickets >= 10 ||
            match.score.legalBalls >= 120
        ) {
            await startNextInnings(match);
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
            `Innings ${match.currentInnings} | Ball ${ball.seq}: ${ball.runs} run(s) | Score: ${match.score.runs}/${match.score.wickets}`
        );

        console.log("Commentary:", commentary);

        broadcastBall(ball);

        // Score prediction after every completed over
        if (match.score.legalBalls % 6 === 0) {
            const completedOver = match.score.legalBalls / 6;

            await scoreCompletedOver(
                "demo",
                match.currentInnings,
                completedOver - 1,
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