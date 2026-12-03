"use strict";
/* Belize Animal Bingo — family wildlife spotting game */

const STORE_KEY = "belize-animal-bingo-v1";
const byId = {};
ANIMALS.forEach(a => byId[a.id] = a);

let state = load() || { found: {}, cardType: "jungle", card: null, sound: true, bingoCelebrated: {} };
function load(){ try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch(e){ return null; } }
function save(){ try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch(e){} }

/* ---------- sound ---------- */
let audioCtx = null;
function beep(freq, dur, delay){
  if(!state.sound) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + (delay||0);
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  }catch(e){}
}
function pop(){ beep(520, .12); }
function chime(){ [523,659,784,1047].forEach((f,i)=>beep(f,.22,i*.09)); }

/* ---------- confetti ---------- */
const cvs = document.getElementById("confetti"), ctx = cvs.getContext("2d");
let confettiParts = [], confettiRunning = false;
function sizeConfetti(){ cvs.width = innerWidth; cvs.height = innerHeight; }
addEventListener("resize", sizeConfetti); sizeConfetti();
function confetti(n){
  const colors = ["#3e7c59","#e9c46a","#e07856","#7fb069","#f4efe2","#c9a227"];
  for(let i=0;i<(n||120);i++){
    confettiParts.push({ x: Math.random()*cvs.width, y: -20 - Math.random()*cvs.height*.3,
      w: 6+Math.random()*7, h: 8+Math.random()*8, vy: 2+Math.random()*3.2, vx: -1.4+Math.random()*2.8,
      rot: Math.random()*Math.PI, vr: -.1+Math.random()*.2, color: colors[i%colors.length] });
  }
  if(!confettiRunning){ confettiRunning = true; requestAnimationFrame(confettiStep); }
}
function confettiStep(){
  ctx.clearRect(0,0,cvs.width,cvs.height);
  confettiParts = confettiParts.filter(p => p.y < cvs.height + 30);
  confettiParts.forEach(p => {
    p.y += p.vy; p.x += p.vx; p.rot += p.vr;
    ctx.save(); ctx.translate(p.x,p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
    ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h); ctx.restore();
  });
  if(confettiParts.length){ requestAnimationFrame(confettiStep); }
  else { confettiRunning = false; ctx.clearRect(0,0,cvs.width,cvs.height); }
}

/* ---------- helpers ---------- */
function shuffle(arr){ const a = arr.slice(); for(let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function foundCount(){ return Object.keys(state.found).length; }
function isFound(id){ return !!state.found[id]; }
function fmtDate(iso){ const d = new Date(iso); return d.toLocaleDateString(undefined,{month:"short",day:"numeric"}); }
function imgHTML(a, cls){
  if(a.img) return `<img class="${cls||""}" src="${a.img}" alt="${a.name}" loading="lazy">`;
  return `<div class="cell-emoji" aria-hidden="true">🦟</div>`;
}

/* ---------- progress ---------- */
function renderProgress(){
  const n = foundCount();
  document.getElementById("starCount").textContent = "⭐ " + n;
  document.getElementById("progressFill").style.width = (n/ANIMALS.length*100) + "%";
  document.getElementById("progressLabel").textContent = `${n} of ${ANIMALS.length} animals found`;
}

/* ---------- bingo ---------- */
const CARD_SPECS = {
  jungle:     { size: 5, pool: () => shuffle(ANIMALS.filter(a => a.zone === "Jungle" || a.zone === "Everywhere")) },
  sea:        { size: 3, pool: () => shuffle(ANIMALS.filter(a => a.zone === "Sea" || a.zone === "Everywhere")) }
};
function makeCard(type){
  const spec = CARD_SPECS[type];
  const size = spec.size;
  const picks = spec.pool().slice(0, size*size - 1);
  const cells = [];
  const center = Math.floor(size*size/2); /* true center on odd-sized grids */
  let p = 0;
  for(let i=0;i<size*size;i++){ cells.push(i === center ? "FREE" : picks[p++].id); }
  return { type, size, cells };
}
function currentCard(){
  if(!CARD_SPECS[state.cardType]) state.cardType = "jungle";
  if(!state.card || state.card.type !== state.cardType || state.card.size !== CARD_SPECS[state.cardType].size){
    state.card = makeCard(state.cardType);
    state.bingoCelebrated = {};
    save();
  }
  return state.card;
}
function linesFor(size){
  const lines = [];
  for(let r=0;r<size;r++){ const L=[]; for(let c=0;c<size;c++) L.push(r*size+c); lines.push(L); }
  for(let c=0;c<size;c++){ const L=[]; for(let r=0;r<size;r++) L.push(r*size+c); lines.push(L); }
  const d1=[], d2=[];
  for(let i=0;i<size;i++){ d1.push(i*size+i); d2.push(i*size+(size-1-i)); }
  lines.push(d1, d2);
  return lines;
}
function cellMarked(card, idx){
  const id = card.cells[idx];
  return id === "FREE" || isFound(id);
}
function completedLines(card){
  return linesFor(card.size).filter(L => L.every(i => cellMarked(card,i)));
}
function renderBingo(){
  const card = currentCard();
  const grid = document.getElementById("bingoGrid");
  grid.className = "bingo-grid g" + card.size;
  const doneLines = completedLines(card);
  const inLine = new Set(doneLines.flat());
  grid.innerHTML = card.cells.map((id, i) => {
    if(id === "FREE") return `<div class="cell free ${inLine.has(i)?"in-line":""}"><span class="free-star">⭐</span><span class="free-label">FREE</span></div>`;
    const a = byId[id];
    return `<button class="cell ${isFound(id)?"found":""} ${inLine.has(i)?"in-line":""}" data-id="${id}" aria-label="${a.name}">
      ${imgHTML(a)}<span class="cell-name">${a.name}</span>
      ${isFound(id) ? '<span class="found-star">⭐</span>' : ""}
    </button>`;
  }).join("");
  grid.querySelectorAll(".cell[data-id]").forEach(el =>
    el.addEventListener("click", () => openModal(el.dataset.id)));
  const banner = document.getElementById("bingoBanner");
  const allMarked = card.cells.every((id,i) => cellMarked(card,i));
  if(allMarked){
    document.getElementById("bingoBannerText").textContent = "BLACKOUT! Every square! 🏆";
    banner.hidden = false;
    if(!state.bingoCelebrated.blackout){ state.bingoCelebrated.blackout = true; save(); confetti(220); chime(); }
  } else if(doneLines.length){
    document.getElementById("bingoBannerText").textContent = doneLines.length > 1 ? `BINGO × ${doneLines.length}! 🎉` : "BINGO! 🎉";
    banner.hidden = false;
    const key = doneLines.map(L => L.join("-")).join("|");
    if(state.bingoCelebrated.key !== key){ state.bingoCelebrated.key = key; save(); confetti(140); chime(); }
  } else {
    banner.hidden = true;
    if(state.bingoCelebrated.key){ state.bingoCelebrated.key = null; save(); }
  }
  document.querySelectorAll("#cardPicker .pick").forEach(b =>
    b.classList.toggle("active", b.dataset.card === state.cardType));
}

/* ---------- checklist ---------- */
let zoneFilter = "all";
const CAT_ICONS = { "Rainforest Mammals":"🐒", "Birds":"🦜", "Reptiles & Amphibians":"🦎", "Sea Life":"🐢", "Insects & Small Creatures":"🦋" };
function renderChecklist(){
  const root = document.getElementById("checklistRoot");
  const cats = [...new Set(ANIMALS.map(a => a.category))];
  root.innerHTML = cats.map(cat => {
    let list = ANIMALS.filter(a => a.category === cat);
    if(zoneFilter === "todo") list = list.filter(a => !isFound(a.id));
    else if(zoneFilter !== "all") list = list.filter(a => a.zone === zoneFilter || a.zone === "Everywhere");
    if(!list.length) return "";
    const total = ANIMALS.filter(a => a.category === cat).length;
    const got = ANIMALS.filter(a => a.category === cat && isFound(a.id)).length;
    return `<div class="cat-head"><h2>${CAT_ICONS[cat]||""} ${cat}</h2><span class="cat-count">${got} of ${total} found</span></div>
    <div class="animal-grid">${list.map(a => `
      <button class="acard ${isFound(a.id)?"found":""}" data-id="${a.id}">
        ${a.img ? `<img src="${a.img}" alt="${a.name}" loading="lazy">` : `<div class="card-emoji">🦟</div>`}
        ${isFound(a.id) ? '<span class="ribbon">⭐ Found!</span>' : ""}
        <div class="acard-body">
          <h3>${a.name}</h3>
          <div class="meta">${a.zone === "Jungle" ? "🌿 Jungle" : a.zone === "Sea" ? "🌊 Sea" : "✨ Everywhere"} · ${a.likelihood}</div>
          <span class="safety-chip ${a.safetyClass}">${a.safetyIcon} ${a.safety}</span>
        </div>
      </button>`).join("")}</div>`;
  }).join("") || `<p class="empty-note">Nothing here — try another filter.</p>`;
  root.querySelectorAll(".acard").forEach(el =>
    el.addEventListener("click", () => openModal(el.dataset.id)));
}

/* ---------- stars ---------- */
const BADGES = [
  { n: 1,  icon: "👀", name: "First Spot" },
  { n: 5,  icon: "🔭", name: "Animal Spotter" },
  { n: 10, icon: "🌿", name: "Jungle Explorer" },
  { n: 20, icon: "🦜", name: "Wildlife Ranger" },
  { n: 30, icon: "🐆", name: "Animal Expert" },
  { n: 38, icon: "🏆", name: "Belize Wildlife Champion" }
];
function renderStars(){
  const n = foundCount();
  document.getElementById("badges").innerHTML = BADGES.map(b => `
    <div class="badge ${n >= b.n ? "earned" : ""}">
      <span class="b-icon">${b.icon}</span>
      <div class="b-name">${b.name}</div>
      <div class="b-req">${n >= b.n ? "Earned! 🎉" : `Find ${b.n} animals`}</div>
    </div>`).join("");
  const found = ANIMALS.filter(a => isFound(a.id))
    .sort((x,y) => state.found[x.id] < state.found[y.id] ? -1 : 1);
  document.getElementById("foundList").innerHTML = found.length ? found.map(a => `
    <div class="found-item">
      ${a.img ? `<img src="${a.img}" alt="">` : `<div class="fi-emoji">🦟</div>`}
      <span class="fi-name">${a.name}</span>
      <span class="fi-date">⭐ ${fmtDate(state.found[a.id])}</span>
    </div>`).join("")
    : `<p class="empty-note">No animals yet — your first star is waiting out there! 🌴</p>`;
}

/* ---------- modal ---------- */
let modalId = null;
function openModal(id){
  const a = byId[id]; modalId = id;
  document.getElementById("modalPhoto").innerHTML =
    a.img ? `<img src="${a.img}" alt="${a.name}">` : `<div class="photo-emoji">🦟</div>`;
  document.getElementById("modalName").textContent = a.name;
  document.getElementById("modalLatin").textContent = a.latin || "";
  document.getElementById("modalChips").innerHTML = `
    <span class="chip">${a.zone === "Jungle" ? "🌿 Jungle" : a.zone === "Sea" ? "🌊 Sea & Beach" : "✨ Everywhere"}</span>
    <span class="chip">👀 ${a.likelihood}</span>
    <span class="chip ${a.safetyClass}">${a.safetyIcon} ${a.safety}</span>`;
  document.getElementById("modalFun").textContent = a.funFact;
  document.getElementById("modalLook").textContent = a.lookHint;
  document.getElementById("modalGrown").textContent = a.grownup;
  const btn = document.getElementById("foundBtn");
  const dateEl = document.getElementById("foundDate");
  if(isFound(id)){
    btn.textContent = "⭐ Found it! Tap to undo";
    btn.classList.add("done");
    dateEl.hidden = false;
    dateEl.textContent = "Found on " + fmtDate(state.found[id]) + " 🎉";
  } else {
    btn.textContent = "We found it! 🎉";
    btn.classList.remove("done");
    dateEl.hidden = true;
  }
  document.getElementById("modalBackdrop").hidden = false;
  document.body.style.overflow = "hidden";
}
function closeModal(){
  document.getElementById("modalBackdrop").hidden = true;
  document.body.style.overflow = "";
  modalId = null;
}
document.getElementById("modalClose").addEventListener("click", closeModal);
document.getElementById("modalBackdrop").addEventListener("click", e => {
  if(e.target.id === "modalBackdrop") closeModal();
});
document.addEventListener("keydown", e => { if(e.key === "Escape") closeModal(); });

document.getElementById("foundBtn").addEventListener("click", () => {
  if(!modalId) return;
  if(isFound(modalId)){
    delete state.found[modalId];
    save(); pop();
  } else {
    state.found[modalId] = new Date().toISOString();
    save(); confetti(90); chime();
    const n = foundCount();
    const badge = BADGES.find(b => b.n === n);
    if(badge) setTimeout(() => confetti(160), 350);
  }
  renderAll();
  openModal(modalId); /* refresh button state */
});

/* ---------- wiring ---------- */
function renderAll(){ renderProgress(); renderBingo(); renderChecklist(); renderStars(); }

document.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.remove("active"));
  t.classList.add("active");
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + t.dataset.tab).classList.add("active");
  pop();
}));
document.querySelectorAll("#cardPicker .pick").forEach(b => b.addEventListener("click", () => {
  state.cardType = b.dataset.card;
  state.card = null;
  save(); renderBingo(); pop();
}));
document.getElementById("newCardBtn").addEventListener("click", () => {
  state.card = makeCard(state.cardType);
  state.bingoCelebrated = {};
  save(); renderBingo(); pop();
});
document.getElementById("printBtn").addEventListener("click", () => window.print());
document.querySelectorAll("#zoneFilter .chip-btn").forEach(b => b.addEventListener("click", () => {
  zoneFilter = b.dataset.zone;
  document.querySelectorAll("#zoneFilter .chip-btn").forEach(x => x.classList.remove("active"));
  b.classList.add("active");
  renderChecklist(); pop();
}));
const soundBtn = document.getElementById("soundBtn");
function renderSound(){ soundBtn.textContent = state.sound ? "🔊" : "🔇"; }
soundBtn.addEventListener("click", () => { state.sound = !state.sound; save(); renderSound(); pop(); });

/* ---------- light / dark theme ---------- */
const themeBtn = document.getElementById("themeBtn");
function renderTheme(){
  const dark = document.documentElement.dataset.theme === "dark";
  themeBtn.textContent = dark ? "☀️" : "🌙";
  themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  const meta = document.querySelector('meta[name="theme-color"]');
  if(meta) meta.setAttribute("content", dark ? "#121f17" : "#1e4634");
}
themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try{ localStorage.setItem("bingo-theme", next); }catch(e){}
  renderTheme(); pop();
});
document.getElementById("resetBtn").addEventListener("click", () => {
  if(confirm("Reset all progress? Found animals and stars will be cleared.")){
    state = { found: {}, cardType: state.cardType, card: null, sound: state.sound, bingoCelebrated: {} };
    save(); renderAll();
  }
});

renderTheme();
renderSound();
renderAll();

/* ---------- offline ---------- */
if("serviceWorker" in navigator){
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
