import { useEffect, useRef, useState } from "react";
import "./App.css";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const API = `${BASE_URL}/api`;

const WS = `${BASE_URL.replace(/^http/, "ws")}/ws?matchId=demo`;

function App() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [messages, setMessages] = useState([]);

  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [chatText, setChatText] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const [authMode, setAuthMode] = useState("login");
  const [showAuth, setShowAuth] = useState(false);

  const [bucket, setBucket] = useState("0-5");
  const [innings, setInnings] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const lastSeq = useRef(0);

  const fetchMatch = async () => {
    try {
      const response = await fetch(`${API}/matches`);

      if (!response.ok) {
        throw new Error("Unable to load matches");
      }

      const data = await response.json();
      const currentMatch = data.matches?.find(
        (item) => item.matchId === "demo"
      );

      if (currentMatch) {
        setMatch(currentMatch);
      }

      setError("");
    } catch (err) {
      setError("Backend connection failed. Please check your server.");
    } finally {
      setLoading(false);
    }
  };

  const fetchBalls = async () => {
    try {
      const response = await fetch(
        `${API}/matches/demo/balls?since=0`
      );

      const data = await response.json();

      if (response.ok) {
        setBalls(data.balls || []);

        if (data.balls?.length) {
          lastSeq.current = Math.max(
            ...data.balls.map((ball) => ball.seq)
          );
        }
      }
    } catch (err) {
      console.error("Ball Fetch Error:", err);
    }
  };

  const fetchLeaderboard = async () => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API}/matches/demo/leaderboard`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        setLeaderboard(
          Array.isArray(data)
            ? data
            : data.leaderboard || []
        );
      }
    } catch (err) {
      console.error("Leaderboard Error:", err);
    }
  };

  const fetchChat = async () => {
    if (!token) return;

    try {
      const response = await fetch(
        `${API}/matches/demo/chat`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error("Chat Error:", err);
    }
  };

  useEffect(() => {
    fetchMatch();
    fetchBalls();

    const timer = setInterval(fetchMatch, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const socket = new WebSocket(
      `${WS}&since=${lastSeq.current}`
    );

    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "ball") {
        if (data.seq <= lastSeq.current) return;

        lastSeq.current = data.seq;

        setBalls((previous) => [...previous, data.ball]);
        fetchMatch();
      }

      if (data.type === "chat") {
        setMessages((previous) => [...previous, data.chat]);
      }
    };

    socket.onerror = () => {
      console.log("WebSocket connection error");
    };

    return () => socket.close();
  }, []);

  useEffect(() => {
    fetchChat();
    fetchLeaderboard();
  }, [token]);

  const handleAuth = async (event) => {
    event.preventDefault();

    try {
      const endpoint =
        authMode === "signup" ? "signup" : "login";

      const body =
        authMode === "signup"
          ? { name, email, password }
          : { email, password };

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Authentication failed");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setShowAuth(false);

      setEmail("");
      setPassword("");
      setName("");

      alert("Login Successful!");
    } catch (err) {
      alert("Backend connection failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setLeaderboard([]);
    setMessages([]);
  };

  const submitPrediction = async () => {
    if (!token) {
      alert("Please login first");
      return;
    }

    const legalBalls = match?.score?.legalBalls || 0;

    if (legalBalls % 6 !== 0) {
      alert("Prediction is available only at the start of an over.");
      return;
    }

    const over = Math.floor(legalBalls / 6) + 1;

    try {
      const response = await fetch(
        `${API}/matches/demo/predictions`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            innings,
            over,
            bucket
          })
        }
      );

      const data = await response.json();

      alert(
        data.message ||
        (response.ok ? "Prediction submitted!" : "Prediction failed")
      );

      fetchLeaderboard();
    } catch (err) {
      alert("Unable to submit prediction");
    }
  };

  const sendChat = async (event) => {
    event.preventDefault();

    if (!token) {
      alert("Please login first");
      return;
    }

    if (!chatText.trim()) return;

    try {
      const response = await fetch(
        `${API}/matches/demo/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            text: chatText
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Message failed");
        return;
      }

      setChatText("");
      fetchChat();
    } catch (err) {
      alert("Unable to send message");
    }
  };

  const askQuestion = async (event) => {
    event.preventDefault();

    if (!question.trim()) return;

    try {
      const response = await fetch(
        `${API}/matches/demo/ask`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            question
          })
        }
      );

      const data = await response.json();

      setAnswer(data.answer || "No answer available");
    } catch (err) {
      setAnswer("Unable to connect to AI Ask.");
    }
  };

  const legalBalls = match?.score?.legalBalls || 0;

  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

  const latestBalls = [...balls].reverse().slice(0, 12);

  if (loading) {
    return <div className="loading">Loading KrikBuzz Live...</div>;
  }

  return (
    <div className="app">

      <header className="navbar">
        <a href="#home" className="brand">
          Krik<span>Buzz</span>
        </a>

        <nav>
          <a href="#home">Home</a>
          <a href="#live">Live Score</a>
          <a href="#predictions">Predictions</a>
          <a href="#chat">Live Chat</a>
          <a href="#ask">AI Ask</a>
        </nav>

        <div className="nav-right">
          {user ? (
            <>
              <span className="username">{user.name}</span>
              <button className="login-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button
              className="login-btn"
              onClick={() => setShowAuth(true)}
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main id="home">

        <section className="hero-section">
          <div>
            <span className="live-badge">● LIVE CRICKET</span>

            <h1>
              Every Ball.<br />
              Every <span>Moment.</span>
            </h1>

            <p>
              Experience cricket with real-time scores,
              predictions, commentary and AI-powered insights.
            </p>

            <a href="#live" className="primary-btn">
              Explore Live Match ↓
            </a>
          </div>

          <div className="hero-visual">
            🏏
            <h2>GAME ON!</h2>
          </div>
        </section>

        {error && <div className="error-box">{error}</div>}

        <section className="section" id="live">
          <div className="section-title">
            <span>MATCH CENTER</span>
            <h2>Live <b>Scoreboard</b></h2>
          </div>

          <div className="score-card">
            <div className="match-header">
              <span>INDIA VS AUSTRALIA</span>
              <span className="live-badge">● {match?.status || "LIVE"}</span>
            </div>

            <div className="score-main">
              <div>
                <span className="team-name">🇮🇳 INDIA</span>

                <h2>
                  {match?.score?.runs ?? 0}/
                  {match?.score?.wickets ?? 0}
                </h2>

                <p>{overs} Overs</p>
              </div>

              <div className="vs">VS</div>

              <div>
                <span className="team-name">🇦🇺 AUSTRALIA</span>
                <h2>Yet to Bat</h2>
                <p>Second Innings</p>
              </div>
            </div>

            <div className="score-footer">
              <span>Match: {match?.matchId || "demo"}</span>
              <span>Status: {match?.status || "LIVE"}</span>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-title">
            <span>BALL BY BALL</span>
            <h2>Live <b>Commentary</b></h2>
          </div>

          <div className="commentary-card">
            {latestBalls.length === 0 ? (
              <p>No ball data available.</p>
            ) : (
              latestBalls.map((ball) => (
                <div className="ball-item" key={ball.seq}>
                  <div className="ball-number">
                    {ball.over}.{ball.ballInOver}
                  </div>

                  <div className="ball-details">
                    <strong>
                      {ball.wicket
                        ? "WICKET"
                        : `${ball.runs} RUN(S)`}
                    </strong>

                    <p>{ball.commentary || "Ball completed"}</p>
                  </div>

                  <span className="ball-score">
                    {ball.wicket ? "W" : ball.runs}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="section" id="predictions">
          <div className="section-title">
            <span>FAN ZONE</span>
            <h2>Match <b>Prediction</b></h2>
          </div>

          <div className="feature-card">
            <p>Predict total runs in the current over.</p>

            <select
              value={bucket}
              onChange={(event) => setBucket(event.target.value)}
            >
              <option value="0-5">0 - 5 Runs</option>
              <option value="6-10">6 - 10 Runs</option>
              <option value="11+">11+ Runs</option>
            </select>

            <button className="primary-btn" onClick={submitPrediction}>
              Submit Prediction
            </button>

            <p className="hint">
              Prediction is accepted only at the beginning of an over.
            </p>
          </div>

          <div className="section-title leaderboard-heading">
            <span>TOP FANS</span>
            <h2>Live <b>Leaderboard</b></h2>
          </div>

          <div className="feature-card">
            {leaderboard.length === 0 ? (
              <p>Login to view the leaderboard.</p>
            ) : (
              leaderboard.map((item, index) => (
                <div className="leader-row" key={item._id || index}>
                  <strong>#{item.rank || index + 1}</strong>
                  <span>
                    {item.name || item.userId?.name || "Fan"}
                  </span>
                  <b>{item.totalPoints ?? 0} Points</b>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="section" id="chat">
          <div className="section-title">
            <span>FAN COMMUNITY</span>
            <h2>Live <b>Chat</b></h2>
          </div>

          <div className="feature-card">
            <div className="chat-messages">
              {messages.map((message, index) => (
                <div className="chat-message" key={message._id || index}>
                  <strong>
                    {message.name || message.userId?.name || "Fan"}
                  </strong>
                  <p>{message.text}</p>
                </div>
              ))}

              {messages.length === 0 && (
                <p>No messages yet. Start the conversation!</p>
              )}
            </div>

            <form onSubmit={sendChat} className="chat-form">
              <input
                value={chatText}
                onChange={(event) => setChatText(event.target.value)}
                placeholder="Write your message..."
                maxLength={500}
              />

              <button className="primary-btn">Send</button>
            </form>
          </div>
        </section>

        <section className="section" id="ask">
          <div className="section-title">
            <span>SMART CRICKET ASSISTANT</span>
            <h2>AI <b>Ask</b></h2>
          </div>

          <div className="feature-card ask-card">
            <div className="ask-icon">🤖</div>

            <h3>Ask Anything About The Match</h3>

            <form onSubmit={askQuestion} className="chat-form">
              <input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Example: What is the current score?"
              />

              <button className="primary-btn">Ask</button>
            </form>

            {answer && (
              <div className="answer-box">
                <strong>AI Assistant</strong>
                <p>{answer}</p>
              </div>
            )}
          </div>
        </section>

      </main>

      <footer className="footer">
        <h2>Krik<span>Buzz</span> Live</h2>
        <p>Every Ball. Every Moment. Every Fan.</p>
        <p>© 2026 KrikBuzz Live. All Rights Reserved.</p>
      </footer>

      {showAuth && (
        <div className="modal-overlay">
          <form className="auth-modal" onSubmit={handleAuth}>
            <button
              type="button"
              className="close-btn"
              onClick={() => setShowAuth(false)}
            >
              ×
            </button>

            <h2>
              {authMode === "signup" ? "Create Account" : "Welcome Back"}
            </h2>

            {authMode === "signup" && (
              <input
                placeholder="Full Name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            )}

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button className="primary-btn">
              {authMode === "signup" ? "Sign Up" : "Login"}
            </button>

            <p>
              {authMode === "signup"
                ? "Already have an account?"
                : "Don't have an account?"}

              <button
                type="button"
                className="switch-btn"
                onClick={() =>
                  setAuthMode(
                    authMode === "signup" ? "login" : "signup"
                  )
                }
              >
                {authMode === "signup" ? " Login" : " Sign Up"}
              </button>
            </p>
          </form>
        </div>
      )}

    </div>
  );
}

export default App;