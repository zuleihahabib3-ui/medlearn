/* MedLearn — app logic: library, search, filters, progress, quiz */

const STORE_KEY = "medlearn.studied.v1";
let studied = new Set(JSON.parse(localStorage.getItem(STORE_KEY) || "[]"));
let activeCat = "All";
let query = "";

/* ---------- views ---------- */
function showView(name){
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + name).classList.add("active");
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.view === name));
  window.scrollTo({top:0, behavior:"smooth"});
}
document.querySelectorAll(".tab").forEach(t => {
  t.addEventListener("click", () => showView(t.dataset.view));
});

/* ---------- progress ---------- */
function saveProgress(){
  localStorage.setItem(STORE_KEY, JSON.stringify([...studied]));
  renderProgress();
}
function renderProgress(){
  const pct = MEDICINES.length ? Math.round(studied.size / MEDICINES.length * 100) : 0;
  document.getElementById("studied-count").textContent = studied.size;
  document.getElementById("total-count").textContent = MEDICINES.length;
  document.getElementById("progress-bar").style.width = pct + "%";
  document.getElementById("foot-count").textContent = studied.size + " of " + MEDICINES.length + " studied";
}
function toggleStudied(id, ev){
  if (ev) ev.stopPropagation();
  studied.has(id) ? studied.delete(id) : studied.add(id);
  saveProgress();
  renderCards();
  const open = document.getElementById("modal");
  if (!open.hidden) openCard(id);
}
function resetProgress(){
  studied.clear();
  saveProgress();
  renderCards();
}

/* ---------- categories ---------- */
function renderCats(){
  const box = document.getElementById("cats");
  const cats = ["All", ...CATEGORIES];
  box.innerHTML = cats.map(c =>
    `<button class="cat ${c === activeCat ? "on" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
  box.querySelectorAll(".cat").forEach(b => {
    b.addEventListener("click", () => { activeCat = b.dataset.cat; renderCats(); renderCards(); });
  });
}

/* ---------- cards ---------- */
function matches(m){
  const q = query.trim().toLowerCase();
  const inCat = activeCat === "All" || m.cat === activeCat;
  if (!q) return inCat;
  const hay = [m.name, m.brand, m.cat, ...m.treats, ...m.warn].join(" ").toLowerCase();
  return inCat && hay.includes(q);
}

function renderCards(){
  const list = MEDICINES.filter(matches);
  const cards = document.getElementById("cards");
  const empty = document.getElementById("empty");
  const note = document.getElementById("result-note");

  note.textContent = list.length
    ? list.length + (list.length === 1 ? " medicine" : " medicines") + (activeCat !== "All" ? " in " + activeCat : "")
    : "";
  empty.hidden = list.length > 0;

  cards.innerHTML = list.map(m => `
    <article class="card ${studied.has(m.id) ? "done" : ""}" onclick="openCard('${m.id}')" tabindex="0"
      onkeydown="if(event.key==='Enter')openCard('${m.id}')">
      <div class="card-top">
        <span class="cat-tag">${m.cat}</span>
        ${studied.has(m.id) ? '<span class="tick" title="Studied">&#10003;</span>' : ""}
      </div>
      <h3>${m.name}</h3>
      <p class="brand">${m.brand}</p>
      <p class="treats">${m.treats.slice(0,3).join(" &middot; ")}</p>
      <span class="open-hint">Read the card</span>
    </article>
  `).join("");
}

/* ---------- modal ---------- */
function openCard(id){
  const m = MEDICINES.find(x => x.id === id);
  if (!m) return;
  const body = document.getElementById("modal-body");
  body.innerHTML = `
    <p class="cat-tag">${m.cat}</p>
    <h2 class="serif modal-title">${m.name}</h2>
    <p class="brand">Sold as ${m.brand}</p>

    <div class="sec">
      <h4>What it treats</h4>
      <ul class="pills">${m.treats.map(t => `<li>${t}</li>`).join("")}</ul>
    </div>

    <div class="sec">
      <h4>How it works</h4>
      <p>${m.how}</p>
    </div>

    <div class="sec">
      <h4>Typical adult dose</h4>
      <p class="dose">${m.dose}</p>
    </div>

    <div class="sec">
      <h4>Important warnings</h4>
      <ul class="warn">${m.warn.map(w => `<li>${w}</li>`).join("")}</ul>
    </div>

    <div class="sec">
      <h4>Common side effects</h4>
      <p>${m.side.join(", ")}.</p>
    </div>

    <div class="sec counsel">
      <h4>What to say at the counter</h4>
      <p>${m.counsel}</p>
    </div>

    <button class="btn ${studied.has(m.id) ? "btn-ghost" : ""}" onclick="toggleStudied('${m.id}', event)">
      ${studied.has(m.id) ? "Mark as not studied" : "Mark as studied"}
    </button>
    <p class="modal-note">Educational only. Check the prescriber, the label, pregnancy, allergies and other medicines.</p>
  `;
  document.getElementById("modal").hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal(){
  document.getElementById("modal").hidden = true;
  document.body.style.overflow = "";
}
document.getElementById("modal").addEventListener("click", e => {
  if (e.target.id === "modal") closeModal();
});
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

/* ---------- quiz ---------- */
let quiz = { items: [], i: 0, score: 0 };

function shuffle(a){ return a.map(v => [Math.random(), v]).sort((x,y) => x[0]-y[0]).map(v => v[1]); }

function makeQuestion(m){
  const type = Math.random() < 0.55 ? "treats" : "which";
  if (type === "treats"){
    const right = m.treats[0];
    const pool = shuffle(MEDICINES.filter(x => x.id !== m.id))
      .flatMap(x => x.treats)
      .filter(t => !m.treats.includes(t));
    const options = shuffle([right, ...shuffle(pool).slice(0,3)]);
    return {
      q: `What is ${m.name} mainly used to treat?`,
      options,
      answer: right,
      why: `${m.name} treats ${m.treats.join(", ").toLowerCase()}. ${m.how}`
    };
  }
  const right = m.name;
  const pool = shuffle(MEDICINES.filter(x => x.id !== m.id)).slice(0,3).map(x => x.name);
  const options = shuffle([right, ...pool]);
  return {
    q: `Which medicine is used for ${m.treats[0].toLowerCase()}?`,
    options,
    answer: right,
    why: `${m.name} (${m.brand}) is used for ${m.treats.join(", ").toLowerCase()}. Watch for: ${m.warn[0].toLowerCase()}.`
  };
}

function startQuiz(){
  quiz.items = shuffle(MEDICINES).slice(0,10).map(makeQuestion);
  quiz.i = 0; quiz.score = 0;
  document.getElementById("quiz-start").hidden = true;
  document.getElementById("quiz-end").hidden = true;
  document.getElementById("quiz-body").hidden = false;
  renderQuestion();
}

function renderQuestion(){
  const item = quiz.items[quiz.i];
  document.getElementById("q-count").textContent = `Question ${quiz.i + 1} of ${quiz.items.length}`;
  document.getElementById("q-score").textContent = `Score ${quiz.score}`;
  document.getElementById("quiz-bar").style.width = ((quiz.i) / quiz.items.length * 100) + "%";
  document.getElementById("q-text").textContent = item.q;
  document.getElementById("q-feedback").hidden = true;
  document.getElementById("q-next").hidden = true;

  const box = document.getElementById("q-options");
  box.innerHTML = item.options.map(o => `<button class="option">${o}</button>`).join("");
  box.querySelectorAll(".option").forEach(btn => {
    btn.addEventListener("click", () => answer(btn, item));
  });
}

function answer(btn, item){
  const box = document.getElementById("q-options");
  box.querySelectorAll(".option").forEach(b => {
    b.disabled = true;
    if (b.textContent === item.answer) b.classList.add("right");
  });
  const correct = btn.textContent === item.answer;
  if (!correct) btn.classList.add("wrong");
  else quiz.score++;

  const fb = document.getElementById("q-feedback");
  fb.hidden = false;
  fb.className = "feedback " + (correct ? "good" : "bad");
  fb.innerHTML = `<strong>${correct ? "Correct" : "Not quite"}</strong><br>${item.why}`;

  document.getElementById("q-score").textContent = `Score ${quiz.score}`;
  const next = document.getElementById("q-next");
  next.hidden = false;
  next.textContent = quiz.i === quiz.items.length - 1 ? "See result" : "Next";
}

function nextQuestion(){
  quiz.i++;
  if (quiz.i >= quiz.items.length){
    document.getElementById("quiz-body").hidden = true;
    const end = document.getElementById("quiz-end");
    end.hidden = false;
    const pct = Math.round(quiz.score / quiz.items.length * 100);
    document.getElementById("end-score").textContent = `${quiz.score} out of ${quiz.items.length}`;
    document.getElementById("end-note").textContent =
      pct >= 80 ? "Strong. Go back and read the cards you were unsure of, then try again tomorrow."
      : pct >= 50 ? "Getting there. Open the cards for everything you missed, then run it again."
      : "Start with one category, read every card in it, and quiz again. Ten minutes a day works.";
  } else {
    renderQuestion();
  }
}

/* ---------- init ---------- */
document.getElementById("search").addEventListener("input", e => {
  query = e.target.value;
  renderCards();
});
renderCats();
renderCards();
renderProgress();


/* ---------- installable app ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

let installEvent = null;
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  installEvent = e;
  const btn = document.getElementById("install-btn");
  if (btn) btn.hidden = false;
});

document.addEventListener("click", e => {
  if (e.target && e.target.id === "install-btn" && installEvent) {
    installEvent.prompt();
    installEvent = null;
    e.target.hidden = true;
  }
});

/* open a tab directly, e.g. index.html?view=quiz from a shortcut */
(function () {
  const v = new URLSearchParams(location.search).get("view");
  if (v && document.getElementById("view-" + v)) showView(v);
})();


/* ---------- text size control ---------- */
const ZOOM_KEY = "medlearn.zoom";
const ZOOM_STEPS = [1, 1.15, 1.3, 1.5];
let zoomIndex = Number(localStorage.getItem(ZOOM_KEY) || 0);

function applyZoom(){
  if (!ZOOM_STEPS[zoomIndex]) zoomIndex = 0;
  document.documentElement.style.zoom = ZOOM_STEPS[zoomIndex];
  localStorage.setItem(ZOOM_KEY, String(zoomIndex));
}
document.addEventListener("click", e => {
  if (e.target.id === "zoom-in"){
    zoomIndex = Math.min(zoomIndex + 1, ZOOM_STEPS.length - 1); applyZoom();
  }
  if (e.target.id === "zoom-out"){
    zoomIndex = Math.max(zoomIndex - 1, 0); applyZoom();
  }
});
applyZoom();
