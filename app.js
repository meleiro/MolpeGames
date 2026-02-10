/* ===========================
   CRUD Videojuegos + XML
   - Almacén: localStorage
   - Export XML: descarga archivo
   - Import XML: leer archivo y fusionar
   =========================== */

const STORAGE_KEY = "crud_videojuegos_v1";

/** DOM */
const form = document.querySelector("#gameForm");
const gameId = document.querySelector("#gameId");
const titleEl = document.querySelector("#title");
const platformEl = document.querySelector("#platform");
const genreEl = document.querySelector("#genre");
const yearEl = document.querySelector("#year");
const ratingEl = document.querySelector("#rating");

const tbody = document.querySelector("#tbody");
const emptyEl = document.querySelector("#empty");
const countEl = document.querySelector("#count");

const searchEl = document.querySelector("#search");
const sortEl = document.querySelector("#sort");

const btnClear = document.querySelector("#btnClear");
const btnDeleteAll = document.querySelector("#btnDeleteAll");
const btnExportXml = document.querySelector("#btnExportXml");
const fileImportXml = document.querySelector("#fileImportXml");

/** Utils */
function uid() {
  // id simple: timestamp + random
  return "g_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
}

function nowISO() {
  return new Date().toISOString();
}

function sanitizeText(s) {
  return String(s ?? "").trim();
}

function toNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Storage */
function loadGames() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveGames(games) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(games));
}

/** State */
let games = loadGames();

/** CRUD core */
function addGame(game) {
  games.push(game);
  saveGames(games);
}

function updateGame(id, patch) {
  const idx = games.findIndex(g => g.id === id);
  if (idx === -1) return false;

  games[idx] = { ...games[idx], ...patch, updatedAt: nowISO() };
  saveGames(games);
  return true;
}

function deleteGame(id) {
  games = games.filter(g => g.id !== id);
  saveGames(games);
}

function clearAll() {
  games = [];
  saveGames(games);
}

/** UI */
function resetForm() {
  gameId.value = "";
  form.reset();
  titleEl.focus();
}

function fillForm(game) {
  gameId.value = game.id;
  titleEl.value = game.title;
  platformEl.value = game.platform;
  genreEl.value = game.genre;
  yearEl.value = game.year;
  ratingEl.value = game.rating;
  titleEl.focus();
}

function applySearchSort(list) {
  const q = sanitizeText(searchEl.value).toLowerCase();
  let filtered = list;

  if (q) {
    filtered = list.filter(g => {
      const hay = `${g.title} ${g.platform} ${g.genre}`.toLowerCase();
      return hay.includes(q);
    });
  }

  const sortMode = sortEl.value;

  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === "updatedDesc") return (b.updatedAt || "").localeCompare(a.updatedAt || "");
    if (sortMode === "titleAsc") return a.title.localeCompare(b.title, "es");
    if (sortMode === "yearDesc") return (b.year ?? 0) - (a.year ?? 0);
    if (sortMode === "ratingDesc") return (b.rating ?? 0) - (a.rating ?? 0);
    return 0;
  });

  return sorted;
}

function render() {
  const view = applySearchSort(games);

  tbody.innerHTML = "";

  emptyEl.style.display = games.length === 0 ? "block" : "none";
  countEl.textContent = `${games.length} videojuego(s) guardado(s)`;

  for (const g of view) {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${escapeHtml(g.title)}</td>
      <td>${escapeHtml(g.platform)}</td>
      <td>${escapeHtml(g.genre)}</td>
      <td>${escapeHtml(String(g.year))}</td>
      <td>${escapeHtml(String(g.rating))}</td>
      <td>
        <div class="row-actions">
          <button class="mini" data-action="edit" data-id="${g.id}">Editar</button>
          <button class="mini danger" data-action="delete" data-id="${g.id}">Borrar</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  }
}

/** Escape HTML para evitar inyectar tags en la tabla */
function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/** Validación */
function readFormData() {
  const title = sanitizeText(titleEl.value);
  const platform = sanitizeText(platformEl.value);
  const genre = sanitizeText(genreEl.value);
  const year = toNumber(yearEl.value, NaN);
  const rating = toNumber(ratingEl.value, NaN);

  if (!title || !platform || !genre) {
    alert("Completa título, plataforma y género.");
    return null;
  }
  if (!Number.isFinite(year) || year < 1970 || year > 2100) {
    alert("Año inválido (1970 - 2100).");
    return null;
  }
  if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
    alert("Nota inválida (0 - 10).");
    return null;
  }

  return { title, platform, genre, year, rating };
}

/** Eventos CRUD */
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const data = readFormData();
  if (!data) return;

  const id = sanitizeText(gameId.value);

  if (!id) {
    const newGame = {
      id: uid(),
      ...data,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    addGame(newGame);
  } else {
    updateGame(id, data);
  }

  resetForm();
  render();
});

btnClear.addEventListener("click", () => resetForm());

btnDeleteAll.addEventListener("click", () => {
  if (games.length === 0) return;
  if (!confirm("¿Seguro que quieres borrar TODOS los videojuegos?")) return;
  clearAll();
  resetForm();
  render();
});

tbody.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.dataset.action;
  const id = btn.dataset.id;

  const game = games.find(g => g.id === id);
  if (!game) return;

  if (action === "edit") {
    fillForm(game);
  } else if (action === "delete") {
    if (!confirm(`¿Borrar "${game.title}"?`)) return;
    deleteGame(id);
    resetForm();
    render();
  }
});

searchEl.addEventListener("input", render);
sortEl.addEventListener("change", render);

/* ===========================
   XML Export / Import
   =========================== */

/**
 * Estructura XML generada:
 * <videojuegos>
 *   <videojuego id="...">
 *     <titulo>...</titulo>
 *     <plataforma>...</plataforma>
 *     <genero>...</genero>
 *     <anio>...</anio>
 *     <nota>...</nota>
 *     <createdAt>...</createdAt>
 *     <updatedAt>...</updatedAt>
 *   </videojuego>
 * </videojuegos>
 */

function gamesToXml(gamesList) {
  const doc = document.implementation.createDocument("", "", null);
  const root = doc.createElement("videojuegos");
  doc.appendChild(root);

  for (const g of gamesList) {
    const node = doc.createElement("videojuego");
    node.setAttribute("id", g.id);

    appendTextNode(doc, node, "titulo", g.title);
    appendTextNode(doc, node, "plataforma", g.platform);
    appendTextNode(doc, node, "genero", g.genre);
    appendTextNode(doc, node, "anio", String(g.year));
    appendTextNode(doc, node, "nota", String(g.rating));
    appendTextNode(doc, node, "createdAt", g.createdAt || "");
    appendTextNode(doc, node, "updatedAt", g.updatedAt || "");

    root.appendChild(node);
  }

  const serializer = new XMLSerializer();
  const xmlString = serializer.serializeToString(doc);

  // Pretty print básico (opcional)
  return formatXml(xmlString);
}

function appendTextNode(doc, parent, tag, text) {
  const el = doc.createElement(tag);
  el.appendChild(doc.createTextNode(String(text ?? "")));
  parent.appendChild(el);
}

function downloadText(filename, content, mime = "text/plain") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

btnExportXml.addEventListener("click", () => {
  const xml = gamesToXml(games);
  const filename = `videojuegos_${new Date().toISOString().slice(0,10)}.xml`;
  downloadText(filename, xml, "application/xml");
});

/** Import */
fileImportXml.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;

  try {
    const text = await file.text();
    const imported = xmlToGames(text);

    if (imported.length === 0) {
      alert("No se encontraron videojuegos válidos en el XML.");
      e.target.value = "";
      return;
    }

    // Fusionar: evitar IDs duplicados
    const existingIds = new Set(games.map(g => g.id));
    const merged = [];

    for (const g of imported) {
      let newId = g.id || uid();
      if (existingIds.has(newId)) newId = uid(); // conflicto -> nuevo id

      merged.push({
        id: newId,
        title: g.title,
        platform: g.platform,
        genre: g.genre,
        year: g.year,
        rating: g.rating,
        createdAt: g.createdAt || nowISO(),
        updatedAt: g.updatedAt || nowISO()
      });

      existingIds.add(newId);
    }

    games = [...games, ...merged];
    saveGames(games);
    resetForm();
    render();

    alert(`Importados ${merged.length} videojuego(s) desde XML.`);
  } catch (err) {
    console.error(err);
    alert("Error al importar XML. Revisa que el archivo tenga el formato correcto.");
  } finally {
    e.target.value = "";
  }
});

function xmlToGames(xmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, "application/xml");

  // detectar error de parseo
  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    throw new Error("XML inválido");
  }

  const nodes = [...doc.querySelectorAll("videojuego")];

  const out = [];
  for (const n of nodes) {
    const id = n.getAttribute("id") || "";

    const title = getText(n, "titulo");
    const platform = getText(n, "plataforma");
    const genre = getText(n, "genero");
    const year = toNumber(getText(n, "anio"), NaN);
    const rating = toNumber(getText(n, "nota"), NaN);
    const createdAt = getText(n, "createdAt");
    const updatedAt = getText(n, "updatedAt");

    // mínimos obligatorios
    if (!title || !platform || !genre) continue;
    if (!Number.isFinite(year) || year < 1970 || year > 2100) continue;
    if (!Number.isFinite(rating) || rating < 0 || rating > 10) continue;

    out.push({ id, title, platform, genre, year, rating, createdAt, updatedAt });
  }

  return out;
}

function getText(parent, tag) {
  const el = parent.querySelector(tag);
  return sanitizeText(el?.textContent ?? "");
}

/** pretty print XML (simple) */
function formatXml(xml) {
  const PADDING = "  ";
  xml = xml.replace(/>(\s*)</g, "><").trim();

  const tokens = xml.split(/(?=<)|(?<=>)/g).filter(Boolean);

  let indent = 0;
  let out = "";

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (t.startsWith("</")) indent = Math.max(indent - 1, 0);

    if (t.startsWith("<") && !t.startsWith("</") && !t.endsWith("/>") && !t.startsWith("<?")) {
      out += PADDING.repeat(indent) + t + "\n";
      indent++;
    } else if (t.startsWith("</")) {
      out += PADDING.repeat(indent) + t + "\n";
    } else if (t.startsWith("<?")) {
      out += PADDING.repeat(indent) + t + "\n";
    } else if (t.startsWith("<") && t.endsWith("/>")) {
      out += PADDING.repeat(indent) + t + "\n";
    } else {
      // texto
      const text = t.trim();
      if (text) out += PADDING.repeat(indent) + text + "\n";
    }
  }

  return out.trim() + "\n";
}

/** Init */
render();
