// ===============================
//  EXAMPLE PUZZLE
// ===============================
// Players can make their own with the "Create puzzle" button.
// Each group has 4 clues and a list of accepted answers.
// The first answer in the list is the one shown on screen.
const DEFAULT_GAME = {
  groups: {
    A: { clues: ["Sun", "Sand", "Towel", "Umbrella"], answers: ["Beach"] },
    B: { clues: ["Snow", "Ski", "Peak", "Climb"], answers: ["Mountain", "Mountains"] },
    C: { clues: ["Wave", "Salt", "Ship", "Fish"], answers: ["Sea", "Ocean"] },
    D: { clues: ["Tent", "Fire", "Backpack", "Sleeping bag"], answers: ["Camping", "Camp"] }
  },
  final: ["Vacation", "Holiday", "Holidays"]
};

const STORAGE_KEY = "association-game-puzzle";
let game = DEFAULT_GAME; // the real puzzle is loaded at the bottom, once everything is set up

// ===============================
//  GAME LOGIC
// ===============================
const board = document.getElementById("board");
const finalBox = document.getElementById("final");
const answerInput = document.getElementById("answer");
const checkBtn = document.getElementById("check");
const targetText = document.getElementById("target");
const message = document.getElementById("message");
const pointsText = document.getElementById("points");

let points = 0;
let selected = null; // "A", "B", "C", "D" or "final"
let solved = {};
let finalSolved = false;

// Makes "  BeAch " and "beach" count as the same answer
function clean(text) {
  return text.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function isCorrect(guess, answers) {
  return answers.some(a => clean(a) === clean(guess));
}

function buildBoard() {
  board.innerHTML = "";
  for (const letter of Object.keys(game.groups)) {
    const column = document.createElement("div");
    column.className = "column";

    game.groups[letter].clues.forEach((word, i) => {
      const clue = document.createElement("button");
      clue.className = "clue";
      clue.id = letter + (i + 1);
      clue.textContent = letter + (i + 1);
      clue.addEventListener("click", () => openClue(clue, word));
      column.appendChild(clue);
    });

    const solution = document.createElement("button");
    solution.className = "solution";
    solution.id = "sol-" + letter;
    solution.textContent = letter + " ?";
    solution.addEventListener("click", () => select(letter));
    column.appendChild(solution);

    board.appendChild(column);
  }
}

function openClue(clue, word) {
  if (clue.classList.contains("open") || finalSolved) return;
  clue.classList.add("open");
  clue.textContent = word;
}

function select(what) {
  if (finalSolved) return;
  if (what !== "final" && solved[what]) return;

  document.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));
  selected = what;

  const box = what === "final" ? finalBox : document.getElementById("sol-" + what);
  box.classList.add("selected");

  targetText.textContent = what === "final" ? "Answering: final solution" : "Answering: group " + what;
  answerInput.disabled = false;
  checkBtn.disabled = false;
  answerInput.value = "";
  answerInput.focus();
}

function countClosedClues(letter) {
  return [1, 2, 3, 4].filter(n => !document.getElementById(letter + n).classList.contains("open")).length;
}

function solveGroup(letter, givePoints) {
  if (solved[letter]) return;
  solved[letter] = true;

  if (givePoints) points += 5 + countClosedClues(letter);

  // Open all clues of this group
  game.groups[letter].clues.forEach((word, i) => {
    const clue = document.getElementById(letter + (i + 1));
    clue.classList.add("open");
    clue.textContent = word;
  });

  const box = document.getElementById("sol-" + letter);
  box.textContent = game.groups[letter].answers[0];
  box.classList.add("done");
  box.classList.remove("selected");
}

function solveFinal(givePoints) {
  if (givePoints) {
    points += 10;
    // Bonus for every group not solved yet
    for (const letter of Object.keys(game.groups)) {
      if (!solved[letter]) points += 5;
    }
  }
  for (const letter of Object.keys(game.groups)) solveGroup(letter, false);

  finalSolved = true;
  finalBox.textContent = game.final[0];
  finalBox.classList.add("done");
  finalBox.classList.remove("selected");
  endGame();
}

function check() {
  const guess = answerInput.value;
  const before = points;
  if (!selected || guess.trim() === "") {
    showMessage("Type an answer first", "bad");
    return;
  }

  if (selected === "final") {
    if (isCorrect(guess, game.final)) {
      solveFinal(true);
      showMessage("🎉 Correct! You solved the whole game!", "good");
      confetti();
    } else {
      wrong();
    }
  } else {
    if (isCorrect(guess, game.groups[selected].answers)) {
      solveGroup(selected, true);
      showMessage("✨ Correct! +" + (points - before) + " points", "good");
      resetInput();
    } else {
      wrong();
    }
  }

  if (points !== before) bump();
  pointsText.textContent = points;
  answerInput.value = "";
}

function resetInput() {
  selected = null;
  answerInput.disabled = true;
  checkBtn.disabled = true;
  targetText.textContent = "👆 Tap a coloured box or the ★ final to answer";
}

let messageTimer = null;

// Shows a message; if hideAfterMs is given, it disappears after that time
function showMessage(text, type, hideAfterMs) {
  clearTimeout(messageTimer);
  message.textContent = text;
  message.className = "message " + type;
  if (hideAfterMs) {
    messageTimer = setTimeout(() => {
      message.textContent = "";
      message.className = "message";
    }, hideAfterMs);
  }
}

function endGame() {
  resetInput();
}

function giveUp() {
  if (finalSolved) return;
  solveFinal(false);
  showMessage("Here are all the answers", "bad", 4000);
}

function newGame() {
  points = 0;
  solved = {};
  finalSolved = false;
  pointsText.textContent = 0;
  finalBox.textContent = "Final solution ?";
  finalBox.className = "final";
  showMessage("", "");
  resetInput();
  buildBoard();
}

// Buttons
finalBox.addEventListener("click", () => select("final"));
checkBtn.addEventListener("click", check);
answerInput.addEventListener("keydown", e => { if (e.key === "Enter") check(); });
document.getElementById("giveUp").addEventListener("click", giveUp);
document.getElementById("restart").addEventListener("click", newGame);

// ===============================
//  FUN EFFECTS
// ===============================
function restartAnimation(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth; // force reflow so the animation can replay
  el.classList.add(cls);
}

function wrong() {
  showMessage("❌ Nope, try again!", "bad");
  restartAnimation(message, "bad");
  const box = selected === "final" ? finalBox : document.getElementById("sol-" + selected);
  restartAnimation(box, "shake");
  setTimeout(() => box.classList.remove("shake"), 400);
}

function bump() {
  restartAnimation(pointsText, "bump");
}

function confetti() {
  const colors = ["#71bd26", "#3a9bdc", "#e9576f", "#6a5acd", "#fdc25b", "#4cf2ca"];
  for (let i = 0; i < 120; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = Math.random() * 100 + "vw";
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = 2 + Math.random() * 2 + "s";
    piece.style.animationDelay = Math.random() * 0.6 + "s";
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 5000);
  }
}

// ===============================
//  YOUR OWN PUZZLES
// ===============================
// File format (.txt) — one line per column, then the final answer:
//
//   A: Sun, Sand, Towel, Umbrella = Beach
//   B: Snow, Ski, Peak, Climb = Mountain / Mountains
//   C: Wave, Salt, Ship, Fish = Sea / Ocean
//   D: Tent, Fire, Backpack, Sleeping bag = Camping / Camp
//   Final = Vacation / Holiday
//
// Clues are separated by commas, extra accepted answers by "/".
// Lines starting with # are ignored. A .json file in the same
// shape as DEFAULT_GAME also works.

const LETTERS = ["A", "B", "C", "D"];
const editor = document.getElementById("editor");
const editorForm = document.getElementById("editorForm");
const editorGroups = document.getElementById("editorGroups");
const editorError = document.getElementById("editorError");
const edFinal = document.getElementById("edFinal");
const edName = document.getElementById("edName");
const fileInput = document.getElementById("fileInput");

function splitList(text, sep) {
  return String(text).split(sep).map(s => s.trim()).filter(Boolean);
}

// Turns a puzzle into the simple text format
function puzzleToText(p) {
  const lines = ["# Word Association puzzle", "# Column: clue 1, clue 2, clue 3, clue 4 = answer / other accepted answer"];
  if (p.name) lines.push(`Name = ${p.name}`);
  LETTERS.forEach(l => lines.push(`${l}: ${p.groups[l].clues.join(", ")} = ${p.groups[l].answers.join(" / ")}`));
  lines.push(`Final = ${p.final.join(" / ")}`);
  return lines.join("\n") + "\n";
}

// Reads the text format (or JSON) into a puzzle. Throws a friendly error if something is missing.
function parsePuzzle(text) {
  text = text.replace(/^\uFEFF/, "").trim();
  if (text.startsWith("{")) return validatePuzzle(JSON.parse(text));

  const groups = [];
  let final = null;
  let name = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;

    const nameMatch = line.match(/^(name|title)\s*[:=]\s*(.+)$/i);
    if (nameMatch) {
      name = nameMatch[2].trim();
      continue;
    }

    const finalMatch = line.match(/^(final|solution|★)\s*[:=]\s*(.+)$/i);
    if (finalMatch) {
      final = splitList(finalMatch[2], "/");
      continue;
    }

    const eq = line.lastIndexOf("=");
    if (eq === -1) throw new Error(`This line has no "= answer": ${line}`);
    const left = line.slice(0, eq).replace(/^[A-Da-d]\s*[:.)-]\s*/, "");
    groups.push({ clues: splitList(left, ","), answers: splitList(line.slice(eq + 1), "/") });
  }

  if (groups.length !== 4) throw new Error(`The file needs 4 column lines, but it has ${groups.length}.`);
  const p = { name, groups: {}, final: final || [] };
  LETTERS.forEach((l, i) => (p.groups[l] = groups[i]));
  return validatePuzzle(p);
}

function validatePuzzle(p) {
  if (!p || !p.groups) throw new Error("That doesn't look like a puzzle.");
  for (const l of LETTERS) {
    const g = p.groups[l];
    if (!g || !Array.isArray(g.clues) || g.clues.filter(c => String(c).trim()).length !== 4)
      throw new Error(`Column ${l} needs exactly 4 clues.`);
    if (!Array.isArray(g.answers) || !g.answers.some(a => String(a).trim()))
      throw new Error(`Column ${l} needs an answer.`);
  }
  if (!Array.isArray(p.final) || !p.final.some(a => String(a).trim()))
    throw new Error("The puzzle needs a final answer.");

  const tidy = list => list.map(s => String(s).trim()).filter(Boolean);
  const out = { groups: {}, final: tidy(p.final) };
  const name = String(p.name || "").trim().slice(0, 60);
  if (name) out.name = name;
  LETTERS.forEach(l => (out.groups[l] = { clues: tidy(p.groups[l].clues), answers: tidy(p.groups[l].answers) }));
  return out;
}

// --- Share links: the puzzle is packed into the URL after #p= ---
function encodePuzzle(p) {
  const bytes = new TextEncoder().encode(JSON.stringify(p));
  let bin = "";
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodePuzzle(code) {
  const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return validatePuzzle(JSON.parse(new TextDecoder().decode(bytes)));
}

// Order: shared link > last saved puzzle > example puzzle
// --- Short links (#g=): the compact text format, base64-encoded so answers aren't readable ---
function compactText(p) {
  const lines = [];
  if (p.name) lines.push("Name=" + p.name);
  LETTERS.forEach(l => lines.push(l + ":" + p.groups[l].clues.join(",") + "=" + p.groups[l].answers.join("/")));
  lines.push("Final=" + p.final.join("/"));
  return lines.join("\n");
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code) {
  const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

function linkHash(p) {
  return "#g=" + toBase64Url(compactText(p));
}

// Reads #g= (short) and #p= (older, longer) links. Throws if the link is cut off or broken.
function puzzleFromHash(hash) {
  const m = hash.match(/^#([gp])=([A-Za-z0-9_-]+)/);
  if (!m) throw new Error("not a puzzle link");
  return m[1] === "g" ? parsePuzzle(fromBase64Url(m[2])) : decodePuzzle(m[2]);
}

let linkBroken = false;

function loadPuzzle() {
  if (/^#[gp]=/.test(location.hash)) {
    try { return puzzleFromHash(location.hash); } catch (e) { linkBroken = true; }
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return validatePuzzle(JSON.parse(saved));
  } catch (e) { /* storage blocked or broken, ignore */ }
  return DEFAULT_GAME;
}

function savePuzzle(p) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
}

// Link that opens the game straight into this puzzle
function shareUrl(p) {
  return location.href.split("#")[0] + linkHash(p);
}

// Links made on Live Server or from a file only work on this computer
function isLocalOnly() {
  return location.protocol === "file:" || /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
}

const LOCAL_WARNING = "⚠️ Copied, but this link only works on this computer. Copy it from the Vercel site to use it on your phone.";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    prompt("Copy this link:", text);
    return false;
  }
}

// Switch the game to a puzzle; the address bar becomes its link (bookmarkable)
function playPuzzle(p) {
  game = p;
  savePuzzle(p);
  history.replaceState(null, "", linkHash(p));
  newGame();
}

// --- My puzzles: every saved puzzle is kept in this browser ---
const LIBRARY_KEY = "association-game-library";

function getLibrary() {
  try {
    const list = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]");
    return Array.isArray(list) ? list.filter(e => e && e.puzzle) : [];
  } catch (e) {
    return [];
  }
}

function setLibrary(list) {
  try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
}

// Same clues + answers, ignoring the name
function samePuzzle(a, b) {
  const strip = p => JSON.stringify({ groups: p.groups, final: p.final });
  return strip(a) === strip(b);
}

// Adds or updates a puzzle (matched by name, or by identical content). Returns the stored puzzle.
function addToLibrary(p) {
  const list = getLibrary();
  if (!p.name) p = { ...p, name: "Puzzle " + (list.length + 1) };
  const key = p.name.toLowerCase();
  const i = list.findIndex(e => e.puzzle.name.toLowerCase() === key || samePuzzle(e.puzzle, p));
  const entry = { puzzle: p, saved: Date.now() };
  if (i === -1) list.unshift(entry);
  else list[i] = entry;
  setLibrary(list);
  return p;
}

// --- Editor form ---
function buildEditor() {
  editorGroups.innerHTML = "";
  LETTERS.forEach(l => {
    const box = document.createElement("fieldset");
    box.className = "editor-group";
    box.innerHTML =
      `<legend>Column ${l}</legend>` +
      [1, 2, 3, 4].map(n => `<input type="text" id="ed${l}${n}" placeholder="${l}${n} clue">`).join("") +
      `<input type="text" class="editor-answer" id="ed${l}ans" placeholder="${l} answer">`;
    editorGroups.appendChild(box);
  });
}

function fillEditor(p) {
  edName.value = p.name || "";
  LETTERS.forEach(l => {
    p.groups[l].clues.forEach((c, i) => (document.getElementById(`ed${l}${i + 1}`).value = c));
    document.getElementById(`ed${l}ans`).value = p.groups[l].answers.join(" / ");
  });
  edFinal.value = p.final.join(" / ");
  editorForm.querySelectorAll(".missing").forEach(el => el.classList.remove("missing"));
  editorError.textContent = "";
}

// Reads the form; marks empty boxes in red
function readEditor() {
  const p = { name: edName.value.trim(), groups: {}, final: splitList(edFinal.value, "/") };
  let ok = true;
  const need = (input, filled) => {
    input.classList.toggle("missing", !filled);
    if (!filled) ok = false;
  };

  LETTERS.forEach(l => {
    const clues = [1, 2, 3, 4].map(n => {
      const input = document.getElementById(`ed${l}${n}`);
      need(input, input.value.trim() !== "");
      return input.value.trim();
    });
    const ansInput = document.getElementById(`ed${l}ans`);
    const answers = splitList(ansInput.value, "/");
    need(ansInput, answers.length > 0);
    p.groups[l] = { clues, answers };
  });
  need(edFinal, p.final.length > 0);

  if (!ok) throw new Error("Fill in the boxes marked in red.");
  return validatePuzzle(p);
}

function openEditor(p) {
  fillEditor(p || game);
  editor.showModal();
}

const BLANK_PUZZLE = {
  name: "",
  groups: Object.fromEntries(["A", "B", "C", "D"].map(l => [l, { clues: ["", "", "", ""], answers: [] }])),
  final: []
};

function showEditorError(text, good) {
  editorError.textContent = text;
  editorError.classList.toggle("good", !!good);
}

editorForm.addEventListener("submit", e => {
  e.preventDefault();
  try {
    const p = addToLibrary(readEditor());
    editor.close();
    playPuzzle(p);
    showMessage("🧩 Saved to My puzzles — copy its link with 🔗", "good", 4000);
  } catch (err) {
    showEditorError(err.message);
  }
});

document.getElementById("openEditor").addEventListener("click", () => openEditor());
document.getElementById("cancelBtn").addEventListener("click", () => editor.close());
document.getElementById("defaultBtn").addEventListener("click", () => fillEditor(DEFAULT_GAME));
document.getElementById("uploadBtn").addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  fileInput.value = "";
  if (!file) return;
  try {
    fillEditor(parsePuzzle(await file.text()));
    showEditorError("✓ Loaded " + file.name + " — check it, then press Save & play.", true);
  } catch (err) {
    showEditorError("Couldn't read that file: " + err.message);
  }
});

document.getElementById("downloadBtn").addEventListener("click", () => {
  let p;
  try { p = readEditor(); } catch (err) { return showEditorError(err.message); }
  const blob = new Blob([puzzleToText(p)], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "puzzle.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

document.getElementById("shareBtn").addEventListener("click", async () => {
  let p;
  try { p = readEditor(); } catch (err) { return showEditorError(err.message); }
  if (await copyText(shareUrl(p)))
    showEditorError(isLocalOnly() ? LOCAL_WARNING : "✓ Link copied! Anyone who opens it plays this puzzle.", !isLocalOnly());
});

// --- Paste text: same format as the file ---
const pasteBox = document.getElementById("pasteBox");
const pasteText = document.getElementById("pasteText");

document.getElementById("pasteBtn").addEventListener("click", () => {
  pasteBox.hidden = !pasteBox.hidden;
  editorForm.classList.toggle("pasting", !pasteBox.hidden);
  if (!pasteBox.hidden) {
    // Start with the current puzzle so it's easy to edit as text
    try { pasteText.value = puzzleToText(readEditor()).replace(/^#.*\n/gm, ""); } catch (e) { /* leave as is */ }
    editorForm.querySelectorAll(".missing").forEach(el => el.classList.remove("missing"));
    editorError.textContent = "";
    pasteText.focus();
  }
});

document.getElementById("fillFromText").addEventListener("click", () => {
  if (!pasteText.value.trim()) return showEditorError("Paste or type your puzzle text first.");
  try {
    fillEditor(parsePuzzle(pasteText.value));
    showEditorError("✓ Boxes filled from your text, press Save & play.", true);
  } catch (err) {
    showEditorError("Couldn't read that text: " + err.message);
  }
});

// --- Copy link for the puzzle being played ---
document.getElementById("copyLink").addEventListener("click", async () => {
  if (await copyText(shareUrl(game))) {
    if (isLocalOnly()) showMessage(LOCAL_WARNING, "bad", 9000);
    else showMessage("🔗 Link copied! Open it anytime to play this puzzle.", "good", 4000);
  }
});

// --- My puzzles window ---
const library = document.getElementById("library");
const libraryList = document.getElementById("libraryList");
const libraryMsg = document.getElementById("libraryMsg");

function renderLibrary() {
  const list = getLibrary();
  libraryList.innerHTML = "";
  libraryMsg.textContent = "";

  if (list.length === 0) {
    const empty = document.createElement("li");
    empty.className = "lib-empty";
    empty.textContent = "No saved puzzles yet. Make one with ✏️ New puzzle and it will show up here.";
    libraryList.appendChild(empty);
    return;
  }

  list.forEach((entry, i) => {
    const p = entry.puzzle;
    const li = document.createElement("li");
    li.className = "lib-item";

    const info = document.createElement("div");
    info.className = "lib-info";
    const title = document.createElement("strong");
    title.textContent = p.name;
    const meta = document.createElement("span");
    meta.textContent = "Saved " + new Date(entry.saved).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    info.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "lib-actions";
    const btn = (label, cls, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.className = cls;
      b.addEventListener("click", fn);
      actions.appendChild(b);
    };

    btn("▶ Play", "lib-play", () => {
      library.close();
      playPuzzle(p);
      showMessage("▶ Playing: " + p.name, "good");
    });
    btn("🔗 Copy link", "", async () => {
      if (await copyText(shareUrl(p))) {
        libraryMsg.textContent = isLocalOnly() ? LOCAL_WARNING : "✓ Link for \"" + p.name + "\" copied!";
      }
    });
    btn("✏️", "lib-icon", () => {
      library.close();
      openEditor(p);
    });
    btn("🗑", "lib-icon", () => {
      if (!confirm('Delete "' + p.name + '"?')) return;
      const all = getLibrary();
      all.splice(i, 1);
      setLibrary(all);
      renderLibrary();
    });

    li.append(info, actions);
    libraryList.appendChild(li);
  });
}

document.getElementById("openLibrary").addEventListener("click", () => {
  renderLibrary();
  library.showModal();
});
document.getElementById("libraryClose").addEventListener("click", () => library.close());
document.getElementById("libraryNew").addEventListener("click", () => {
  library.close();
  openEditor(BLANK_PUZZLE);
});

// A puzzle opened from someone's link is added to My puzzles too
game = loadPuzzle();

if (/^#[gp]=/.test(location.hash) && !linkBroken) {
  game = addToLibrary(game);
  savePuzzle(game);
  history.replaceState(null, "", linkHash(game)); // upgrade old long links to short ones
}

buildEditor();
newGame();

if (linkBroken) {
  showMessage("⚠️ That puzzle link was cut off or broken. Ask for it again.", "bad");
}
