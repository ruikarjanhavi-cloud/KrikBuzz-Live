const WebSocket = require("ws");
const Ball = require("../models/Ball");

const clients = new Set();

const attachWebSocket = (server) => {
    const wss = new WebSocket.Server({
        noServer: true
    });

    server.on("upgrade", (request, socket, head) => {
        const url = new URL(
            request.url,
            `http://${request.headers.host}`
        );

        if (url.pathname !== "/ws") {
            socket.destroy();
            return;
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
            wss.emit("connection", ws, request);
        });
    });

    wss.on("connection", async (ws, request) => {
        const url = new URL(
            request.url,
            `http://${request.headers.host}`
        );

        const matchId = url.searchParams.get("matchId") || "demo";
        const since = Number(url.searchParams.get("since") || 0);

        if (!Number.isSafeInteger(since) || since < 0) {
            ws.close(1008, "Invalid sequence number");
            return;
        }

        const client = {
            ws,
            matchId,
            replaying: true,
            pending: [],
            lastSentSeq: since
        };

        clients.add(client);

        ws.on("close", () => {
            clients.delete(client);
        });

        console.log(`Fan Connected: ${matchId}`);

        const sendBall = (ball) => {
            if (ws.readyState !== WebSocket.OPEN) return;

            if (ball.seq <= client.lastSentSeq) return;

            ws.send(JSON.stringify({
                type: "ball",
                seq: ball.seq,
                ball
            }));

            client.lastSentSeq = ball.seq;
        };

        try {
            const missedBalls = await Ball.find({
                matchId,
                seq: { $gt: since }
            })
                .sort({ seq: 1 })
                .lean();

            for (const ball of missedBalls) {
                sendBall(ball);
            }

            client.pending.sort((a, b) => a.seq - b.seq);

            for (const ball of client.pending) {
                sendBall(ball);
            }

            client.pending = [];
            client.replaying = false;

            console.log(`Replay Completed: ${matchId}`);

        } catch (error) {
            console.error("WebSocket Replay Error:", error.message);

            ws.close(1011, "Replay failed");
        }
    });

    console.log("WebSocket Server Ready!");
};

// Broadcast Ball Updates
const broadcastBall = (ball) => {
    const data = ball.toObject
        ? ball.toObject()
        : ball;

    for (const client of clients) {
        if (client.matchId !== data.matchId) continue;

        if (client.replaying) {
            client.pending.push(data);
        } else if (client.ws.readyState === WebSocket.OPEN) {
            if (data.seq > client.lastSentSeq) {
                client.ws.send(JSON.stringify({
                    type: "ball",
                    seq: data.seq,
                    ball: data
                }));

                client.lastSentSeq = data.seq;
            }
        }
    }
};

// Broadcast Chat Messages
const broadcastChat = (chat) => {
    const data = chat.toObject
        ? chat.toObject()
        : chat;

    for (const client of clients) {
        if (
            client.matchId === data.matchId &&
            client.ws.readyState === WebSocket.OPEN &&
            !client.replaying
        ) {
            client.ws.send(JSON.stringify({
                type: "chat",
                chat: data
            }));
        }
    }
};

module.exports = {
    attachWebSocket,
    broadcastBall,
    broadcastChat
};