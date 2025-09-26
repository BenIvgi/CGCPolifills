const SCOREBOARD_URL = window.location.href;
const POLL_INTERVAL_MS = 5000;

let lastScores = {};
let competitionOver = false;

// Confetti effect
const launchConfetti = () => {
  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.top = "0";
  canvas.style.left = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const confetti = Array.from({ length: 150 }).map(() => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height - canvas.height,
    r: Math.random() * 6 + 4,
    d: Math.random() * 0.5 + 1,
    color: `hsl(${Math.random() * 360}, 70%, 60%)`,
    tilt: Math.random() * 10 - 10
  }));

  let frame;
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    confetti.forEach(c => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2, false);
      ctx.fillStyle = c.color;
      ctx.fill();
    });
    update();
    frame = requestAnimationFrame(draw);
  };

  const update = () => {
    confetti.forEach(c => {
      c.y += c.d;
      c.x += Math.sin(c.tilt);
      if (c.y > canvas.height) {
        c.y = -10;
        c.x = Math.random() * canvas.width;
      }
    });
  };

  draw();
  setTimeout(() => {
    cancelAnimationFrame(frame);
    document.body.removeChild(canvas);
  }, 5000);
};

// Show announcement banner
const showAnnouncement = (text, color = "gold") => {
  const banner = document.getElementById("announcement");
  banner.textContent = text;
  banner.style.background = color;
  banner.style.display = "block";
  banner.classList.add("show");
  setTimeout(() => {
    banner.classList.remove("show");
  }, 4000);
};

// Build scoreboard layout
const buildLayout = () => {
  document.body.innerHTML = `
    <style>
      body {
        margin:0;
        font-family: Arial, sans-serif;
        background:#111;
        color:#eee;
        text-align:center;
      }
      h1 {
        margin:10px;
      }
      .scoreboard {
        display:grid;
        grid-template-columns: repeat(4, 1fr);
        gap:20px;
        padding:20px;
      }
      .team {
        background:#222;
        border-radius:10px;
        padding:5px;
        margin: 100px;
        transition: transform 0.3s;
      }
      .team.winner {
        background: #28a745;
        color: white;
        transform: scale(1.2);
        animation: pulse 1s infinite;
      }
      .points {
        font-size:2em;
        font-weight:bold;
      }
      #announcement {
        display:none;
        position:fixed;
        top:0;
        left:0;
        width:100%;
        padding:20px;
        font-size:2em;
        font-weight:bold;
        color:white;
        text-shadow:0 0 10px black;
        z-index:10000;
        opacity:0;
        transition: opacity 0.5s;
      }
      #announcement.show {
        opacity:1;
      }
      @keyframes pulse {
        0% { box-shadow:0 0 5px #28a745; }
        50% { box-shadow:0 0 20px #28a745; }
        100% { box-shadow:0 0 5px #28a745; }
      }
    </style>
    <div id="announcement"></div>
    <h1>🏆 Competition Scoreboard 🏆</h1>
    <div class="scoreboard"></div>
  `;
};

const parseScoreboard = (html) => {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const rows = [...doc.querySelectorAll("tbody tr")];
  return rows.slice(0, 8).map(row => {
    const cells = row.querySelectorAll("td");
    return {
      team: cells[0]?.innerText.trim() || "",
      score: parseInt(cells[4]?.innerText.trim() || "0", 10),
    };
  });
};

const updateUI = (teams) => {
  const container = document.querySelector(".scoreboard");
  container.innerHTML = "";
  teams.forEach(t => {
    const div = document.createElement("div");
    div.className = "team";
    if (t.score >= 2) div.classList.add("winner");
    div.innerHTML = `<div class="points">${t.score}</div><div>${t.team}</div>`;
    container.appendChild(div);
  });
};

const checkChanges = (teams) => {
  for (const t of teams) {
    const prev = lastScores[t.team] || 0;
    if (t.score === 1 && prev === 0 && !competitionOver) {
      showAnnouncement(`🎉 ${t.team} scored their first point! 🎉`, "purple");
      launchConfetti();
    }
    if (t.score >= 2 && prev < 2) {
      showAnnouncement(`🏆 ${t.team} WON the competition! 🏆`, "green");
      launchConfetti();
      competitionOver = true;
    }
    lastScores[t.team] = t.score;
  }
};

const poll = async () => {
  if (competitionOver) return;
  const res = await fetch(SCOREBOARD_URL);
  const html = await res.text();
  const teams = parseScoreboard(html);
  updateUI(teams);
  checkChanges(teams);
};

buildLayout();
poll();
const interval = setInterval(() => {
  if (competitionOver) {
    clearInterval(interval);
  } else {
    poll();
  }
}, POLL_INTERVAL_MS);