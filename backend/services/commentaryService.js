const generateCommentary = (ball) => {
    const runs = ball.runs;
    const wicket = ball.wicket;

    if (wicket) {
        return "OUT! A huge breakthrough! The batting side loses an important wicket.";
    }

    if (runs === 0) {
        return "Dot ball! Excellent delivery. The batter fails to score.";
    }

    if (runs === 1) {
        return "Quick single! The batters rotate the strike.";
    }

    if (runs === 2) {
        return "Good running between the wickets! Two runs added.";
    }

    if (runs === 3) {
        return "Excellent running! Three runs collected.";
    }

    if (runs === 4) {
        return "FOUR! Beautiful shot! The ball races to the boundary.";
    }

    if (runs === 6) {
        return "SIX! Massive hit! The ball goes over the boundary.";
    }

    return `${runs} runs scored!`;
};

module.exports = {
    generateCommentary
};