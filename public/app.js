import { questions } from "./questions.js";

const screens = {
  intro: document.getElementById("screen-intro"),
  quiz: document.getElementById("screen-quiz"),
  loading: document.getElementById("screen-loading"),
  result: document.getElementById("screen-result"),
  error: document.getElementById("screen-error"),
};

const els = {
  questionText: document.getElementById("question-text"),
  choices: document.getElementById("choices"),
  progressBar: document.getElementById("progress-bar"),
  progressText: document.getElementById("progress-text"),
  resultCards: document.getElementById("result-cards"),
  errorText: document.getElementById("error-text"),
};

let current = 0;
let answers = [];

function show(name) {
  for (const key in screens) screens[key].classList.remove("active");
  screens[name].classList.add("active");
}

function renderQuestion() {
  const q = questions[current];
  els.questionText.textContent = q.q;
  els.choices.innerHTML = "";
  q.choices.forEach((choice) => {
    const btn = document.createElement("button");
    btn.className = "choice";
    btn.textContent = choice;
    btn.addEventListener("click", () => selectChoice(choice));
    els.choices.appendChild(btn);
  });
  const pct = ((current) / questions.length) * 100;
  els.progressBar.style.width = `${pct}%`;
  els.progressText.textContent = `${current + 1} / ${questions.length}`;
}

function selectChoice(choice) {
  answers.push({ question: questions[current].q, choice });
  current++;
  if (current < questions.length) {
    renderQuestion();
  } else {
    els.progressBar.style.width = "100%";
    fetchFortune();
  }
}

async function fetchFortune() {
  show("loading");
  try {
    const res = await fetch("/api/fortune", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "운세를 가져오지 못했습니다.");
    }
    const fortune = await res.json();
    renderResult(fortune);
    show("result");
  } catch (e) {
    els.errorText.textContent = e.message;
    show("error");
  }
}

const sections = [
  { key: "personality", title: "🌟 당신의 본질" },
  { key: "love",        title: "💕 연애운" },
  { key: "career",      title: "💼 직업·학업운" },
  { key: "wealth",      title: "💰 재물운" },
  { key: "health",      title: "🌿 건강운" },
  { key: "relationships", title: "🤝 인간관계운" },
];

function renderResult(f) {
  els.resultCards.innerHTML = "";
  sections.forEach(({ key, title }) => {
    if (!f[key]) return;
    const card = document.createElement("div");
    card.className = "result-card";
    card.innerHTML = `<h3>${title}</h3><p>${escapeHtml(f[key])}</p>`;
    els.resultCards.appendChild(card);
  });

  if (f.lucky_item || f.lucky_color) {
    const lucky = document.createElement("div");
    lucky.className = "result-card highlight";
    lucky.innerHTML = `<h3>🎁 행운의 부적</h3><p>${
      f.lucky_item ? `<strong>아이템:</strong> ${escapeHtml(f.lucky_item)}<br/>` : ""
    }${f.lucky_color ? `<strong>색상:</strong> ${escapeHtml(f.lucky_color)}` : ""}</p>`;
    els.resultCards.appendChild(lucky);
  }

  if (f.advice) {
    const advice = document.createElement("div");
    advice.className = "result-card highlight";
    advice.innerHTML = `<h3>📜 한 달의 조언</h3><p>${escapeHtml(f.advice)}</p>`;
    els.resultCards.appendChild(advice);
  }
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function reset() {
  current = 0;
  answers = [];
  show("intro");
}

document.getElementById("btn-start").addEventListener("click", () => {
  current = 0;
  answers = [];
  show("quiz");
  renderQuestion();
});

document.getElementById("btn-restart").addEventListener("click", reset);
document.getElementById("btn-retry").addEventListener("click", reset);
