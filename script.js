// ================================================================
// script.js — What Kind of Human Are You? (Game Logic)
// ================================================================
// Handles:
//   - Screen navigation (welcome → questions → loading → result)
//   - Question rendering & answer collection
//   - Progress bar updates
//   - Flask API call to get result
//   - Result rendering with animated stat bars
//   - Web Audio sound effects (no external files needed!)
//   - Share & Play Again functionality
// ================================================================

// ── Game State ──────────────────────────────────────────────────
let playerName    = "";
let currentQ      = 0;
let answers       = {};  // { food: "pizza", sleep: "after 2am", … }

// ── Question Definitions ─────────────────────────────────────────
// Each question has: id, emoji, text, type (choice|text), options?
const QUESTIONS = [
  {
    id: "food",
    emoji: "🍕",
    text: "What's your go-to comfort food at 11pm?",
    type: "choice",
    options: [
      { emoji: "🍕", label: "Pizza (always pizza)" },
      { emoji: "🍜", label: "Noodles / Maggi" },
      { emoji: "🍦", label: "Ice cream straight from tub" },
      { emoji: "🥗", label: "Salad (are you okay?)" },
      { emoji: "🍔", label: "Burger, no debate" },
      { emoji: "🌮", label: "Tacos / spicy chaos" },
    ],
  },
  {
    id: "sleep",
    emoji: "😴",
    text: "Honest answer — when do you actually go to sleep?",
    type: "choice",
    options: [
      { emoji: "🌅", label: "Before 10pm (grandparent mode)" },
      { emoji: "🌙", label: "10pm – 12am (somewhat human)" },
      { emoji: "🌃", label: "12am – 2am (night owl certified)" },
      { emoji: "🌅", label: "After 2am (you are the night)" },
    ],
  },
  {
    id: "superpower",
    emoji: "⚡",
    text: "You wake up with one superpower. You pick…",
    type: "choice",
    options: [
      { emoji: "✈️", label: "Fly (obvious choice)" },
      { emoji: "👻", label: "Turn invisible" },
      { emoji: "🧠", label: "Read minds" },
      { emoji: "⏰", label: "Time travel" },
      { emoji: "💪", label: "Super strength" },
      { emoji: "🌀", label: "Teleportation" },
    ],
  },
  {
    id: "animal",
    emoji: "🦊",
    text: "Which animal were you in a past life?",
    type: "choice",
    options: [
      { emoji: "🦥", label: "Sloth (no notes)" },
      { emoji: "🐉", label: "Dragon (obviously)" },
      { emoji: "🦊", label: "Fox (cunning chaos agent)" },
      { emoji: "🐬", label: "Dolphin (too happy)" },
      { emoji: "🦁", label: "Lion (main character energy)" },
      { emoji: "🐙", label: "Octopus (multitasker overlord)" },
    ],
  },
  {
    id: "weekend",
    emoji: "📅",
    text: "Perfect Saturday plan?",
    type: "text",
    placeholder: "Describe your ideal Saturday in a few words…",
  },
];

// ── Audio Engine (Web Audio API — no files needed) ───────────────
const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;

function getAudio() {
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

function playTone(freq, type = "sine", duration = 0.12, vol = 0.18) {
  try {
    const ctx  = getAudio();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  } catch (e) { /* Audio not supported — silent fail */ }
}

function playClick()   { playTone(440, "sine",     0.08, 0.15); }
function playSelect()  { playTone(600, "triangle", 0.1,  0.18); }
function playSuccess() {
  // Cheerful ascending chord
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => playTone(f, "sine", 0.2, 0.2), i * 80);
  });
}
function playError()   { playTone(220, "sawtooth", 0.2, 0.12); }
function playWhoosh()  { playTone(300, "sine",     0.3, 0.1);  }

// ── Utility: Show a screen ───────────────────────────────────────
function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => {
    s.classList.remove("active");
    s.style.display = "none";
  });
  const target = document.getElementById(id);
  target.style.display = "flex";
  // Force reflow before adding class for animation to re-trigger
  void target.offsetWidth;
  target.classList.add("active");
  playWhoosh();
}

// ── Utility: Toast notification ──────────────────────────────────
function showToast(msg) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}

// ── SCREEN 1: Start Game ─────────────────────────────────────────
function startGame() {
  playClick();
  const input = document.getElementById("playerName");
  const error = document.getElementById("nameError");
  const name  = input.value.trim();

  if (!name) {
    error.hidden = false;
    input.focus();
    playError();
    // Shake the input
    input.closest(".name-input-wrap").animate(
      [{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
       { transform: "translateX(-4px)" }, { transform: "translateX(4px)" },
       { transform: "translateX(0)" }],
      { duration: 300 }
    );
    return;
  }

  error.hidden = true;
  playerName   = name;
  currentQ     = 0;
  answers      = {};

  showScreen("screen-questions");
  renderQuestion();
}

// ── SCREEN 2: Render current question ────────────────────────────
function renderQuestion() {
  const q         = QUESTIONS[currentQ];
  const container = document.getElementById("questionContainer");
  const btnBack   = document.getElementById("btnBack");
  const btnNext   = document.getElementById("btnNext");

  // Update progress bar
  const pct = ((currentQ + 1) / QUESTIONS.length) * 100;
  document.getElementById("progressFill").style.width = pct + "%";
  document.getElementById("progressLabel").textContent =
    `Question ${currentQ + 1} of ${QUESTIONS.length}`;

  // Show/hide Back button
  btnBack.hidden = (currentQ === 0);

  // Last question: change Next to "Analyse Me!"
  btnNext.innerHTML = (currentQ === QUESTIONS.length - 1)
    ? "<span>Analyse Me! 🧬</span>"
    : "<span>Next →</span>";

  // Build question HTML
  let html = `
    <div class="q-emoji">${q.emoji}</div>
    <p class="q-text">${q.text}</p>
  `;

  if (q.type === "choice") {
    html += `<div class="options-grid">`;
    q.options.forEach((opt, i) => {
      const isSelected = answers[q.id] === opt.label;
      html += `
        <button
          class="option-btn ${isSelected ? "selected" : ""}"
          onclick="selectOption(this, '${q.id}', ${JSON.stringify(opt.label)})"
        >
          <span class="opt-emoji">${opt.emoji}</span>
          <span>${opt.label}</span>
        </button>
      `;
    });
    html += `</div>`;
  } else {
    // Free text
    const saved = answers[q.id] || "";
    html += `
      <input
        type="text"
        class="q-text-input"
        id="freeText_${q.id}"
        placeholder="${q.placeholder}"
        value="${saved}"
        maxlength="80"
      />
    `;
  }

  container.innerHTML = html;
}

// ── Select a multiple-choice option ─────────────────────────────
function selectOption(btn, questionId, value) {
  playSelect();
  // Deselect all in this grid
  btn.closest(".options-grid").querySelectorAll(".option-btn")
    .forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  answers[questionId] = value;

  // Bounce animation on the button
  btn.animate(
    [{ transform: "scale(0.95)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }],
    { duration: 250, easing: "ease" }
  );
}

// ── Next question ────────────────────────────────────────────────
function nextQuestion() {
  playClick();
  const q = QUESTIONS[currentQ];

  // Validate
  if (q.type === "choice" && !answers[q.id]) {
    playError();
    showToast("👆 Pick an option first!");
    return;
  }
  if (q.type === "text") {
    const input = document.getElementById(`freeText_${q.id}`);
    const val   = input ? input.value.trim() : "";
    if (!val) {
      playError();
      showToast("✍️ Type something!");
      input && input.focus();
      return;
    }
    answers[q.id] = val;
  }

  if (currentQ < QUESTIONS.length - 1) {
    currentQ++;
    renderQuestion();
  } else {
    // All questions answered — submit!
    submitAnswers();
  }
}

// ── Previous question ────────────────────────────────────────────
function prevQuestion() {
  playClick();
  if (currentQ > 0) {
    currentQ--;
    renderQuestion();
  }
}

// ── Submit to Flask & show loading ───────────────────────────────
async function submitAnswers() {
  playSuccess();
  showScreen("screen-loading");
  animateLoadingSteps();

  try {
    const payload = {
      name:       playerName,
      food:       answers.food       || "something mysterious",
      sleep:      answers.sleep      || "unknown hours",
      superpower: answers.superpower || "vibes",
      animal:     answers.animal     || "a cryptid",
      weekend:    answers.weekend    || "existing",
    };

    const response = await fetch("/api/result", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
    });

    const data = await response.json();

    if (!data.success) throw new Error(data.error || "Server error");

    // Wait for loading animation to finish (at least 3.2s)
    await sleep(3400);
    displayResult(data);

  } catch (err) {
    await sleep(3400);
    // Fallback result if server fails
    displayResult(buildFallbackResult());
    showToast("⚠️ Server hiccup — here's your result anyway!");
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── Animate loading steps one by one ────────────────────────────
function animateLoadingSteps() {
  const steps = document.querySelectorAll(".load-step");
  steps.forEach((s, i) => {
    s.classList.remove("active", "done");
    setTimeout(() => {
      // Mark previous as done
      if (i > 0) steps[i - 1].classList.replace("active", "done");
      s.classList.add("active");
    }, i * 800 + 200);
  });
}

// ── Display result ───────────────────────────────────────────────
function displayResult(data) {
  playSuccess();

  document.getElementById("resultEmoji").textContent    = data.emoji;
  document.getElementById("resultTitle").textContent    = data.title;
  document.getElementById("resultHeadline").textContent = data.headline;
  document.getElementById("resultVerdict").textContent  = data.verdict;

  // Stats bars
  const barsContainer = document.getElementById("statsBars");
  barsContainer.innerHTML = "";
  data.stats.forEach((stat, i) => {
    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `
      <div class="stat-meta">
        <span class="stat-name">${stat.label}</span>
        <span class="stat-pct">${stat.value}%</span>
      </div>
      <div class="stat-track">
        <div class="stat-fill c${i}" id="statFill_${i}"></div>
      </div>
    `;
    barsContainer.appendChild(row);
  });

  // Analysis bullets
  const list = document.getElementById("analysisList");
  list.innerHTML = "";
  data.analysis.forEach(line => {
    const li = document.createElement("li");
    li.textContent = line;
    list.appendChild(li);
  });

  showScreen("screen-result");

  // Animate stat bars after screen is shown
  data.stats.forEach((stat, i) => {
    setTimeout(() => {
      const fill = document.getElementById(`statFill_${i}`);
      if (fill) fill.style.width = stat.value + "%";
    }, 200 + i * 150);
  });
}

// ── Fallback result if API is unreachable ────────────────────────
function buildFallbackResult() {
  const titles  = ["Certified Chaos Agent", "Legendary Vibe Curator", "Accidental Icon"];
  const emojis  = ["🦊", "🐉", "🌙", "🧠"];
  const pct     = Math.floor(Math.random() * 30) + 55;
  return {
    emoji:    emojis[Math.floor(Math.random() * emojis.length)],
    title:    titles[Math.floor(Math.random() * titles.length)],
    headline: `${playerName}, you are ${pct}% chaotic genius and ${100 - pct}% sleepy potato 🥔`,
    verdict:  "Science cannot explain you. Neither can we. Godspeed.",
    stats: [
      { label: "pure vibes",       value: pct },
      { label: "snack dependency", value: Math.floor((100 - pct) / 2) },
      { label: "nap potential",    value: 100 - pct - Math.floor((100 - pct) / 2) },
    ],
    analysis: [
      "Your food choices suggest you are operating on instinct.",
      "Your sleep schedule is a creative work of fiction.",
      "You would absolutely misuse your superpower.",
      "That past-life animal explains everything.",
      "Your Saturday plan is chronically you.",
    ],
  };
}

// ── Play Again ───────────────────────────────────────────────────
function playAgain() {
  playClick();
  // Reset state
  playerName = "";
  currentQ   = 0;
  answers    = {};
  document.getElementById("playerName").value = "";

  showScreen("screen-welcome");
}

// ── Share Result ─────────────────────────────────────────────────
function shareResult() {
  playClick();
  const headline = document.getElementById("resultHeadline").textContent;
  const text = `🧬 I just found out: "${headline}" — What kind of human are YOU? Try the Human Analyser 3000!`;

  if (navigator.share) {
    navigator.share({ title: "What Kind of Human Are You?", text })
      .catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  navigator.clipboard.writeText(text)
    .then(() => showToast("📋 Copied to clipboard!"))
    .catch(() => showToast("🔗 Share this with your friends!"));
}

// ── Init ─────────────────────────────────────────────────────────
// Allow pressing Enter on the name field
document.addEventListener("DOMContentLoaded", () => {
  const nameInput = document.getElementById("playerName");
  if (nameInput) {
    nameInput.addEventListener("keydown", e => {
      if (e.key === "Enter") startGame();
    });
  }
});
