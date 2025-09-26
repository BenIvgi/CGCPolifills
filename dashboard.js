const SCOREBOARD_URL = "https://matches.islands.co.il/competitions/1/scoreboard";
const CHARTJS_CDN = "https://cdn.jsdelivr.net/npm/chart.js";
const CHARTJS_DATALABELS = "https://cdn.jsdelivr.net/npm/chartjs-plugin-datalabels";

let chartTop10 = null;
let chartPie = null;
const POLL_INTERVAL_MS = 30000;

// Load Chart.js and plugin
const loadChartJs = async () => {
  if (window.Chart) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHARTJS_CDN;
    script.onload = () => {
      const pluginScript = document.createElement("script");
      pluginScript.src = CHARTJS_DATALABELS;
      pluginScript.onload = resolve;
      pluginScript.onerror = reject;
      document.head.appendChild(pluginScript);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

// Parse scoreboard HTML
const parseScoreboard = (html) => {
  const doc = new DOMParser().parseFromString(html, "text/html");

  // Extract competition name using <h2> and regex
  const h2Text = doc.querySelector("header h2")?.innerText || "";
  const match = h2Text.match(/Scoreboard for (.+?) generated at:/);
  const competitionName = match ? match[1] : "Level 1";

  const rows = Array.from(doc.querySelectorAll("tbody tr"));
  const scoreboard = rows.map(row => {
    const cells = row.querySelectorAll("td");
    return {
      team: cells[0]?.innerText.trim() || "",
      members: parseInt(cells[1]?.innerText.trim() || "0", 10),
      solved: parseInt(cells[2]?.innerText.trim() || "0", 10),
      created: parseInt(cells[3]?.innerText.trim() || "0", 10),
      score: parseInt(cells[4]?.innerText.trim() || "0", 10),
    };
  });

  return { scoreboard, competitionName };
};

// Build layout
const buildLayout = () => {
  document.body.innerHTML = `
<style>
html, body {
  height: 100%;
  width: 100%;
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  transition: background 0.3s, color 0.3s;
}
body.light {
  background: #f8fafc;
  color: #1e293b;
}
body.dark {
  background: #1e1e2f;
  color: #f0f0f0;
}
body {
  font-family:"Alef","Arial",sans-serif;
  direction: rtl;
  display: flex;
  flex-direction: column;
}
header {
  display:flex;
  align-items:center;
  justify-content: space-between;
  padding: 10px 20px;
}
header img {
  height:48px;
  width:48px;
}
header h1 {
  flex:1;
  text-align:center;
  font-size:2em;
  margin:0;
}
header .level {
  font-size:1.1em;
  font-weight:bold;
}
header button {
  padding: 6px 12px;
  border:none;
  border-radius:6px;
  cursor:pointer;
  font-weight:bold;
}
.stats {
  display:flex;
  justify-content:center;
  gap:15px;
  flex-wrap:wrap;
  margin-bottom:10px;
}
.stat {
  flex:1 1 100px;
  background:white;
  padding:8px;
  border-radius:10px;
  box-shadow:0 2px 6px rgba(0,0,0,0.08);
  text-align:center;
  transition: background 0.3s, color 0.3s;
}
body.dark .stat {
  background:#2a2a3c;
  color:#f0f0f0;
}
.stat h3 { margin:0; font-size:1.1em; } 
.stat p { margin:3px 0 0; color:#555; font-size:0.9em; }
body.dark .stat p { color:#ccc; }

section.dashboard {
  display:flex;
  flex:1;
  min-height:0;
  width:100%;
  padding:10px;
  box-sizing:border-box;
  overflow:hidden;
}

section.dashboard .left {
  width:50%;
  padding-right:10px;
  box-sizing:border-box;
}

section.dashboard .right {
  width:50%;
  display:flex;
  flex-direction:column;
  gap:10px;
}

.right-top {
  flex:1;
  min-height: 75%;
  display:flex;
  justify-content:center;
  align-items:center;
}

.right-top canvas {
  width: 100%;
  height: auto;
  max-width: 600px;
  max-height: 600px;
}

.right-bottom {
  flex:1;
  min-height:0;
}

canvas, .placeholder {
  background:white;
  border-radius:10px;
  box-shadow:0 2px 6px rgba(0,0,0,0.1);
  padding:10px;
  box-sizing:border-box;
  transition: background 0.3s;
}
body.dark canvas, body.dark .placeholder {
  background:#2a2a3c;
}

div { margin: 5px; }

.placeholder {
  display:flex;
  min-height: 100%;
  align-items:center;
  justify-content:center;
  color:#aaa;
  font-size:1.2em;
}
body.dark .placeholder { color:#ccc; }
</style>

<header>
  <img src="https://matches.islands.co.il/logo48.png" alt="App Logo">
  <h1>CodeGuru ClassiX</h1>
  <div class="level">Level 1</div>
  <button id="toggleDark">🌙</button>
</header>

<div class="stats"></div>
<section class="dashboard">
  <div class="left"><canvas id="chartTop10"></canvas></div>
  <div class="right">
    <div class="right-top"><canvas id="chartPie"></canvas></div>
    <div class="right-bottom"><div class="placeholder">— ריק —</div></div>
  </div>
</section>
`;
};

// Render dashboard
const loadAndRenderDashboard = async () => {
  await loadChartJs();
  Chart.defaults.devicePixelRatio = window.devicePixelRatio;

  const res = await fetch(SCOREBOARD_URL);
  const html = await res.text();
  const { scoreboard, competitionName } = parseScoreboard(html);

  // Update level dynamically
  document.querySelector("header .level").innerText = competitionName;

  // Stats
  const totalTeams = scoreboard.length;
  const avgScore = (scoreboard.reduce((s, t) => s + t.score, 0) / totalTeams).toFixed(1);
  const topTeam = scoreboard.sort((a,b)=>b.score-a.score)[0];
  document.querySelector(".stats").innerHTML = `
    <div class="stat"><h3>${totalTeams}</h3><p>מספר צוותים</p></div>
    <div class="stat"><h3>${avgScore}</h3><p>ציון ממוצע</p></div>
    <div class="stat"><h3>${topTeam.team}</h3><p>הצוות המוביל</p></div>
    <div class="stat"><h3>${topTeam.score}</h3><p>ציון מוביל</p></div>
  `;

  // Recreate canvases
  if(chartTop10) chartTop10.destroy();
  if(chartPie) chartPie.destroy();

  document.querySelector(".left").innerHTML = `<canvas id="chartTop10"></canvas>`;
  document.querySelector(".right-top").innerHTML = `<canvas id="chartPie"></canvas>`;

  // Top 10 by score
  const topByScore = [...scoreboard].sort((a,b)=>b.score-a.score).slice(0,10);

  chartTop10 = new Chart(document.getElementById("chartTop10"), {
    type:"bar",
    data:{
      labels: topByScore.map(t=>t.team),
      datasets:[{
        label:"ציון",
        data: topByScore.map(t=>t.score),
        backgroundColor: topByScore.map((_,i)=>`hsl(${(i*50)%360},70%,60%)`)
      }]
    },
    options:{
      responsive:true,
      maintainAspectRatio:false,
      indexAxis:'y',
      plugins:{ legend:{ display:false } },
      scales:{ x:{ beginAtZero:true } }
    }
  });

  // Top 10 by created
  const topByCreated = [...scoreboard].sort((a,b)=>b.created-a.created).slice(0,10);

  chartPie = new Chart(document.getElementById("chartPie"), {
    type:"pie",
    data:{
      labels: topByCreated.map(t=>t.team),
      datasets:[{
        label:"אתגרים שפותחו",
        data: topByCreated.map(t=>t.created||0),
        backgroundColor: topByCreated.map((_,i)=>`hsl(${(i*50)%360},70%,60%)`)
      }]
    },
    options:{
      responsive:true,
      maintainAspectRatio:true,
      plugins:{
        legend:{ position:"right" },
        datalabels:{ color:"#fff", formatter:v=>v }
      }
    },
    plugins:[ChartDataLabels]
  });
};

// Dark mode toggle
const initDarkMode = () => {
  const btn = document.getElementById("toggleDark");
  btn.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    document.body.classList.toggle("light");
    btn.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
  });
  document.body.classList.add("light");
};

// Initialize
buildLayout();
loadAndRenderDashboard();
initDarkMode();
setInterval(loadAndRenderDashboard,POLL_INTERVAL_MS);
