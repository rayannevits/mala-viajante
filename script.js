// =======================================================
// CONFIGURAÇÃO DO FIREBASE (OPCIONAL - PARA MODO GRUPO AO VIVO)
// Cole aqui os dados do seu projeto Firebase Realtime Database.
// Enquanto estiver vazio, o Modo Individual e a prévia do Modo Grupo
// já funcionam 100% no seu navegador!
// =======================================================
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDyZFgTZG9W7v6jVwQtrxFINlN9KDzHajw",
  authDomain: "mala-viajante-e7160.firebaseapp.com",
  databaseURL: "https://mala-viajante-e7160-default-rtdb.firebaseio.com",
  projectId: "mala-viajante-e7160",
  storageBucket: "mala-viajante-e7160.firebasestorage.app",
  messagingSenderId: "90783075267",
  appId: "1:90783075267:web:abbb4744ba99f8795854f6",
  measurementId: "G-TBN57X5MWD"
};


const STORAGE_PERSONAL_KEY = "mala_praia_personal_v2";
const STORAGE_GROUP_PREFIX = "mala_praia_group_";

const CATEGORIES = [
  { id: "roupas", name: "Roupas", icon: "👗", color: "#ff5d8f", soft: "#fff0f5" },
  { id: "maquiagem", name: "Maquiagem", icon: "💄", color: "#9b5de5", soft: "#f5efff" },
  { id: "cabelo", name: "Cabelo", icon: "🪮", color: "#f77f00", soft: "#fff4e6" },
  { id: "praia", name: "Praia & Sol", icon: "🏖️", color: "#00bbf9", soft: "#e8f8ff" },
  { id: "higiene", name: "Higiene & Skincare", icon: "🧴", color: "#06d6a0", soft: "#e6fbf5" },
  { id: "eletronicos", name: "Eletrônicos & Docs", icon: "🔌", color: "#3a86ff", soft: "#edf4ff" }
];

const ESSENTIALS = [
  { name: "Protetor solar corporal", keyword: "protetor solar", category: "praia", defaultBag: "bolsa-1" },
  { name: "Documento (RG/CNH)", keyword: "documento", category: "eletronicos", defaultBag: "bolsa-1" },
  { name: "Carregador de celular", keyword: "carregador", category: "eletronicos", defaultBag: "mala-1" },
  { name: "Chinelo", keyword: "chinelo", category: "roupas", defaultBag: "mala-1" },
  { name: "Biquíni / Maiô", keyword: "biquíni", category: "roupas", defaultBag: "mala-1" },
  { name: "Escova e pasta de dente", keyword: "dente", category: "higiene", defaultBag: "necessaire-1" },
  { name: "Creme para pentear / Óleo capilar", keyword: "creme", category: "cabelo", defaultBag: "necessaire-1" },
  { name: "Óculos de sol", keyword: "óculos", category: "praia", defaultBag: "bolsa-1" }
];

const DEFAULT_BAGS_CONFIG = { malas: 1, necessaires: 1, bolsas: 1 };

const DEFAULT_ITEMS = [
  { id: 1, name: "Biquínis (3 conjuntos)", category: "roupas", bagId: "mala-1", packed: false },
  { id: 2, name: "Saída de praia", category: "roupas", bagId: "mala-1", packed: false },
  { id: 3, name: "Chinelo", category: "roupas", bagId: "mala-1", packed: true },
  { id: 4, name: "Base / Corretivo", category: "maquiagem", bagId: "necessaire-1", packed: false },
  { id: 5, name: "Gloss / Protetor labial", category: "maquiagem", bagId: "necessaire-1", packed: false },
  { id: 6, name: "Escova de cabelo + piranha", category: "cabelo", bagId: "necessaire-1", packed: false },
  { id: 7, name: "Protetor solar corporal", category: "praia", bagId: "bolsa-1", packed: false },
  { id: 8, name: "Canga ou toalha de praia", category: "praia", bagId: "bolsa-1", packed: false },
  { id: 9, name: "Escova e pasta de dente", category: "higiene", bagId: "necessaire-1", packed: false },
  { id: 10, name: "Carregador de celular", category: "eletronicos", bagId: "mala-1", packed: false }
];

// Estado principal
let mode = "personal"; // "personal" | "group"
let currentRoom = "";
let viewMode = "category"; // "category" | "bag"
let currentFilter = "all"; // "all" | "missing" | "packed"
let selectedBagFilter = "all"; // "all" ou bagId

let state = loadLocalState(STORAGE_PERSONAL_KEY);

// Firebase runtime
let firebaseDb = null;
let firebaseModules = null;
let unsubscribeRoom = null;

// Elementos da tela
const modePersonalBtn = document.getElementById("mode-personal-btn");
const modeGroupBtn = document.getElementById("mode-group-btn");
const groupPanel = document.getElementById("group-panel");
const roomCodeInput = document.getElementById("room-code-input");
const joinRoomBtn = document.getElementById("join-room-btn");
const createRoomBtn = document.getElementById("create-room-btn");
const activeRoomBar = document.getElementById("active-room-bar");
const currentRoomLabel = document.getElementById("current-room-label");
const copyLinkBtn = document.getElementById("copy-link-btn");
const syncStatus = document.getElementById("sync-status");

const form = document.getElementById("item-form");
const input = document.getElementById("item-input");
const categorySelect = document.getElementById("category-select");
const bagSelect = document.getElementById("bag-select");
const grid = document.getElementById("cards-grid");
const statusBanner = document.getElementById("status-banner");
const essentialsBox = document.getElementById("essentials-box");
const essentialsChips = document.getElementById("essentials-chips");
const progressText = document.getElementById("progress-text");
const progressPercent = document.getElementById("progress-percent");
const progressBar = document.getElementById("progress-bar");
const resetChecksBtn = document.getElementById("reset-checks-btn");

const countMalas = document.getElementById("count-malas");
const countNecessaires = document.getElementById("count-necessaires");
const countBolsas = document.getElementById("count-bolsas");
const bagSummaryChips = document.getElementById("bag-summary-chips");

const filterButtons = document.querySelectorAll(".filter-btn");
const viewButtons = document.querySelectorAll(".view-btn");
const counterButtons = document.querySelectorAll(".counter-btn");

// =======================================================
// UTILITÁRIOS DE BOLSAS
// =======================================================
function getAllBags() {
  const bags = [];
  const cfg = state.bagsConfig || DEFAULT_BAGS_CONFIG;

  for (let i = 1; i <= cfg.malas; i++) {
    bags.push({
      id: `mala-${i}`,
      name: `Mala ${i}`,
      icon: "🧳",
      color: "#ff5d8f",
      soft: "#fff0f5"
    });
  }
  for (let i = 1; i <= cfg.necessaires; i++) {
    bags.push({
      id: `necessaire-${i}`,
      name: `Necessaire ${i}`,
      icon: "👝",
      color: "#9b5de5",
      soft: "#f5efff"
    });
  }
  for (let i = 1; i <= cfg.bolsas; i++) {
    bags.push({
      id: `bolsa-${i}`,
      name: `Bolsa de Praia ${i}`,
      icon: "🏖️",
      color: "#00bbf9",
      soft: "#e8f8ff"
    });
  }
  return bags;
}

function getValidBagId(preferredId) {
  const bags = getAllBags();
  if (bags.some((b) => b.id === preferredId)) return preferredId;
  return bags[0]?.id || "";
}

// =======================================================
// ARMAZENAMENTO LOCAL + FIREBASE EM TEMPO REAL
// =======================================================
function loadLocalState(key) {
  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return {
        bagsConfig: parsed.bagsConfig || { ...DEFAULT_BAGS_CONFIG },
        items: Array.isArray(parsed.items) ? parsed.items : []
      };
    } catch {
      // ignora json corrompido
    }
  }
  return {
    bagsConfig: { ...DEFAULT_BAGS_CONFIG },
    items: DEFAULT_ITEMS.map((item) => ({ ...item }))
  };
}

function hasFirebaseConfig() {
  return Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.databaseURL);
}

async function initFirebaseIfNeeded() {
  if (!hasFirebaseConfig() || firebaseDb) return;
  try {
    const appMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js");
    const dbMod = await import("https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js");
    const app = appMod.initializeApp(FIREBASE_CONFIG);
    firebaseDb = dbMod.getDatabase(app);
    firebaseModules = dbMod;
  } catch (err) {
    console.error("Erro ao iniciar Firebase:", err);
  }
}

function saveState() {
  if (mode === "personal") {
    localStorage.setItem(STORAGE_PERSONAL_KEY, JSON.stringify(state));
    return;
  }

  if (!currentRoom) return;

  if (firebaseDb && firebaseModules) {
    const roomRef = firebaseModules.ref(firebaseDb, `salas/${currentRoom}`);
    firebaseModules.set(roomRef, state);
  } else {
    localStorage.setItem(STORAGE_GROUP_PREFIX + currentRoom, JSON.stringify(state));
  }
}

async function enterRoom(rawCode, isNew = false) {
  const cleanCode = rawCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
  if (!cleanCode) return;

  if (unsubscribeRoom) {
    unsubscribeRoom();
    unsubscribeRoom = null;
  }

  currentRoom = cleanCode;
  roomCodeInput.value = cleanCode;
  currentRoomLabel.textContent = cleanCode;
  activeRoomBar.classList.remove("hidden");

  // Atualiza URL sem recarregar a página
  const url = new URL(window.location.href);
  url.searchParams.set("sala", cleanCode);
  window.history.replaceState({}, "", url);

  await initFirebaseIfNeeded();

  if (firebaseDb && firebaseModules) {
    syncStatus.textContent = "🟢 Sincronizado em tempo real com o grupo!";
    const roomRef = firebaseModules.ref(firebaseDb, `salas/${cleanCode}`);

    if (isNew) {
      state = {
        bagsConfig: { ...DEFAULT_BAGS_CONFIG },
        items: DEFAULT_ITEMS.map((i) => ({ ...i }))
      };
      await firebaseModules.set(roomRef, state);
    }

    unsubscribeRoom = firebaseModules.onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        state = {
          bagsConfig: data.bagsConfig || { ...DEFAULT_BAGS_CONFIG },
          items: Array.isArray(data.items) ? data.items : []
        };
      } else {
        state = {
          bagsConfig: { ...DEFAULT_BAGS_CONFIG },
          items: []
        };
      }
      render();
    });
  } else {
    syncStatus.textContent =
      "🟡 Prévia local: cole sua configuração do Firebase no script.js para sincronizar entre celulares.";
    state = loadLocalState(STORAGE_GROUP_PREFIX + cleanCode);
    saveState();
    render();
  }
}

function switchMode(newMode) {
  mode = newMode;
  selectedBagFilter = "all";

  modePersonalBtn.classList.toggle("active", mode === "personal");
  modeGroupBtn.classList.toggle("active", mode === "group");
  groupPanel.classList.toggle("hidden", mode === "personal");

  if (mode === "personal") {
    if (unsubscribeRoom) {
      unsubscribeRoom();
      unsubscribeRoom = null;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("sala");
    window.history.replaceState({}, "", url);

    state = loadLocalState(STORAGE_PERSONAL_KEY);
    render();
  } else {
    if (currentRoom) {
      enterRoom(currentRoom, false);
    } else {
      syncStatus.textContent = "Crie uma sala nova ou digite o código que alguém te enviou.";
      render();
    }
  }
}

// =======================================================
// AÇÕES DO USUÁRIO
// =======================================================
function updateBagCount(type, delta) {
  const limits = { malas: [0, 10], necessaires: [0, 10], bolsas: [0, 6] };
  const [min, max] = limits[type];
  const nextVal = Math.min(max, Math.max(min, (state.bagsConfig[type] || 0) + delta));

  state.bagsConfig[type] = nextVal;

  // Se uma bolsa removida tinha itens, move esses itens para "Sem bolsa definida"
  const validIds = new Set(getAllBags().map((b) => b.id));
  state.items = state.items.map((item) =>
    item.bagId && !validIds.has(item.bagId) ? { ...item, bagId: "" } : item
  );

  if (selectedBagFilter !== "all" && !validIds.has(selectedBagFilter)) {
    selectedBagFilter = "all";
  }

  saveState();
  render();
}

function addItem(name, category, bagId) {
  const cleanName = name.trim();
  if (!cleanName) return;

  state.items.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    name: cleanName,
    category,
    bagId: bagId || "",
    packed: false
  });

  saveState();
  render();
}

function toggleItem(id) {
  state.items = state.items.map((item) =>
    item.id === id ? { ...item, packed: !item.packed } : item
  );
  saveState();
  render();
}

function changeItemBag(id, newBagId) {
  state.items = state.items.map((item) =>
    item.id === id ? { ...item, bagId: newBagId } : item
  );
  saveState();
  render();
}

function deleteItem(id) {
  state.items = state.items.filter((item) => item.id !== id);
  saveState();
  render();
}

// =======================================================
// RENDERIZAÇÃO DA INTERFACE
// =======================================================
function renderBagControls() {
  const cfg = state.bagsConfig || DEFAULT_BAGS_CONFIG;
  countMalas.textContent = cfg.malas;
  countNecessaires.textContent = cfg.necessaires;
  countBolsas.textContent = cfg.bolsas;

  const bags = getAllBags();

  // Atualiza select do formulário
  const previousValue = bagSelect.value;
  bagSelect.innerHTML = "";

  const noneOpt = document.createElement("option");
  noneOpt.value = "";
  noneOpt.textContent = "📦 Escolher bolsa depois";
  bagSelect.appendChild(noneOpt);

  bags.forEach((bag) => {
    const opt = document.createElement("option");
    opt.value = bag.id;
    opt.textContent = `${bag.icon} ${bag.name}`;
    bagSelect.appendChild(opt);
  });

  if (bags.some((b) => b.id === previousValue)) {
    bagSelect.value = previousValue;
  } else if (bags[0]) {
    bagSelect.value = bags[0].id;
  }

  // Chips de resumo por bolsa
  bagSummaryChips.innerHTML = "";

  const allChip = document.createElement("button");
  allChip.type = "button";
  allChip.className = `bag-chip ${selectedBagFilter === "all" ? "active" : ""}`;
  allChip.style.background = "#f1f3f5";
  allChip.style.color = "#2b2d42";
  allChip.textContent = `Todas as bolsas (${state.items.length})`;
  allChip.addEventListener("click", () => {
    selectedBagFilter = "all";
    render();
  });
  bagSummaryChips.appendChild(allChip);

  bags.forEach((bag) => {
    const inBag = state.items.filter((i) => i.bagId === bag.id);
    const packedInBag = inBag.filter((i) => i.packed).length;

    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `bag-chip ${selectedBagFilter === bag.id ? "active" : ""}`;
    chip.style.background = bag.soft;
    chip.style.color = bag.color;
    chip.textContent = `${bag.icon} ${bag.name} (${packedInBag}/${inBag.length})`;
    chip.addEventListener("click", () => {
      selectedBagFilter = selectedBagFilter === bag.id ? "all" : bag.id;
      render();
    });
    bagSummaryChips.appendChild(chip);
  });
}

function updateProgressAndBanner() {
  const total = state.items.length;
  const packedCount = state.items.filter((i) => i.packed).length;
  const missingItems = state.items.filter((i) => !i.packed);
  const unassigned = state.items.filter((i) => !i.bagId).length;
  const percent = total === 0 ? 0 : Math.round((packedCount / total) * 100);

  progressText.textContent = `${packedCount} de ${total} itens nas bolsas`;
  progressPercent.textContent = `${percent}%`;
  progressBar.style.width = `${percent}%`;

  statusBanner.className = "banner";

  if (total === 0) {
    statusBanner.classList.add("empty");
    statusBanner.textContent = "🧳 Sua lista ainda está vazia. Adicione o que vai levar!";
    return;
  }

  if (missingItems.length === 0) {
    statusBanner.classList.add("success");
    statusBanner.textContent = `🎉 Tudo pronto! Todos os ${total} itens já estão nas bolsas. Boa viagem!`;
    return;
  }

  const pendingCategories = [
    ...new Set(
      missingItems.map((item) => CATEGORIES.find((c) => c.id === item.category)?.name)
    )
  ].filter(Boolean);

  const extraNote =
    unassigned > 0
      ? ` • ${unassigned} ${unassigned === 1 ? "item ainda está" : "itens ainda estão"} sem bolsa definida.`
      : "";

  statusBanner.classList.add("warning");
  statusBanner.textContent = `⚠️ Faltam ${missingItems.length} ${
    missingItems.length === 1 ? "item" : "itens"
  } para colocar nas bolsas (${pendingCategories.join(", ")})${extraNote}`;
}

function renderMissingEssentials() {
  const allNamesLower = state.items.map((i) => i.name.toLowerCase());
  const missingEssentials = ESSENTIALS.filter(
    (ess) => !allNamesLower.some((name) => name.includes(ess.keyword))
  );

  essentialsChips.innerHTML = "";
  if (missingEssentials.length === 0) {
    essentialsBox.classList.add("hidden");
    return;
  }

  essentialsBox.classList.remove("hidden");
  missingEssentials.forEach((ess) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = `+ ${ess.name}`;
    chip.addEventListener("click", () =>
      addItem(ess.name, ess.category, getValidBagId(ess.defaultBag))
    );
    essentialsChips.appendChild(chip);
  });
}

function buildItemRow(item, bags) {
  const li = document.createElement("li");
  li.className = `item-row ${item.packed ? "packed" : ""}`;

  const top = document.createElement("div");
  top.className = "item-top";

  const label = document.createElement("label");
  label.className = "item-label";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = item.packed;
  checkbox.addEventListener("change", () => toggleItem(item.id));

  const textSpan = document.createElement("span");
  textSpan.className = "item-text";
  textSpan.textContent = item.name;

  label.append(checkbox, textSpan);

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "btn-delete";
  delBtn.title = "Remover item";
  delBtn.textContent = "×";
  delBtn.addEventListener("click", () => deleteItem(item.id));

  top.append(label, delBtn);

  // Linha inferior: escolher/trocar a bolsa + selo "Na bolsa"
  const meta = document.createElement("div");
  meta.className = "item-meta";

  const bagPicker = document.createElement("select");
  bagPicker.className = "item-bag-select";
  bagPicker.title = "Escolher em qual bolsa vai";

  const optNone = document.createElement("option");
  optNone.value = "";
  optNone.textContent = "📦 Sem bolsa";
  bagPicker.appendChild(optNone);

  bags.forEach((b) => {
    const opt = document.createElement("option");
    opt.value = b.id;
    opt.textContent = `${b.icon} ${b.name}`;
    bagPicker.appendChild(opt);
  });

  bagPicker.value = item.bagId || "";
  bagPicker.addEventListener("change", (e) => changeItemBag(item.id, e.target.value));
  meta.appendChild(bagPicker);

  if (item.packed) {
    const tag = document.createElement("span");
    tag.className = "packed-tag";
    tag.textContent = "Na bolsa ✓";
    meta.appendChild(tag);
  }

  li.append(top, meta);
  return li;
}

function renderCards() {
  grid.innerHTML = "";
  const bags = getAllBags();

  // Aplica filtro de bolsa selecionada no topo
  const baseItems =
    selectedBagFilter === "all"
      ? state.items
      : state.items.filter((i) => i.bagId === selectedBagFilter);

  const groups =
    viewMode === "category"
      ? CATEGORIES.map((cat) => ({
          id: cat.id,
          title: `${cat.icon} ${cat.name}`,
          color: cat.color,
          soft: cat.soft,
          allGroupItems: baseItems.filter((i) => i.category === cat.id)
        }))
      : [
          ...bags.map((bag) => ({
            id: bag.id,
            title: `${bag.icon} ${bag.name}`,
            color: bag.color,
            soft: bag.soft,
            allGroupItems: baseItems.filter((i) => i.bagId === bag.id)
          })),
          {
            id: "sem-bolsa",
            title: "📦 Sem bolsa definida",
            color: "#6c757d",
            soft: "#f1f3f5",
            allGroupItems: baseItems.filter((i) => !i.bagId)
          }
        ];

  groups.forEach((group) => {
    // Oculta "Sem bolsa definida" se estiver vazia
    if (group.id === "sem-bolsa" && group.allGroupItems.length === 0) return;

    const packedCount = group.allGroupItems.filter((i) => i.packed).length;
    const visibleItems = group.allGroupItems.filter((item) => {
      if (currentFilter === "missing") return !item.packed;
      if (currentFilter === "packed") return item.packed;
      return true;
    });

    const card = document.createElement("article");
    card.className = "category-card";
    card.style.setProperty("--cat-color", group.color);
    card.style.setProperty("--cat-soft", group.soft);

    const header = document.createElement("div");
    header.className = "category-header";

    const title = document.createElement("h2");
    title.className = "category-title";
    title.textContent = group.title;

    const badge = document.createElement("span");
    badge.className = "category-badge";
    badge.textContent = `${packedCount}/${group.allGroupItems.length} na bolsa`;

    header.append(title, badge);
    card.appendChild(header);

    if (visibleItems.length === 0) {
      const emptyMsg = document.createElement("p");
      emptyMsg.className = "empty-cat";
      emptyMsg.textContent =
        group.allGroupItems.length === 0
          ? "Nenhum item aqui ainda."
          : "Nada para mostrar neste filtro.";
      card.appendChild(emptyMsg);
    } else {
      const list = document.createElement("ul");
      list.className = "item-list";
      visibleItems.forEach((item) => list.appendChild(buildItemRow(item, bags)));
      card.appendChild(list);
    }

    grid.appendChild(card);
  });
}

function render() {
  renderBagControls();
  updateProgressAndBanner();
  renderMissingEssentials();
  renderCards();
}

// =======================================================
// EVENTOS
// =======================================================
form.addEventListener("submit", (e) => {
  e.preventDefault();
  addItem(input.value, categorySelect.value, bagSelect.value);
  input.value = "";
  input.focus();
});

counterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    updateBagCount(btn.dataset.bagType, Number(btn.dataset.delta));
  });
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderCards();
  });
});

viewButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    viewButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    viewMode = btn.dataset.view;
    renderCards();
  });
});

resetChecksBtn.addEventListener("click", () => {
  state.items = state.items.map((item) => ({ ...item, packed: false }));
  saveState();
  render();
});

modePersonalBtn.addEventListener("click", () => switchMode("personal"));
modeGroupBtn.addEventListener("click", () => switchMode("group"));

createRoomBtn.addEventListener("click", () => {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  enterRoom(`PRAIA-${randomNum}`, true);
});

joinRoomBtn.addEventListener("click", () => {
  enterRoom(roomCodeInput.value, false);
});

copyLinkBtn.addEventListener("click", async () => {
  const link = `${window.location.origin}${window.location.pathname}?sala=${currentRoom}`;
  try {
    await navigator.clipboard.writeText(link);
    copyLinkBtn.textContent = "✓ Link copiado!";
    setTimeout(() => (copyLinkBtn.textContent = "🔗 Copiar link"), 2000);
  } catch {
    prompt("Copie o link da sala:", link);
  }
});

// Registra Service Worker para permitir instalar como App (PWA)
if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// Se alguém abriu um link de sala (?sala=PRAIA-1234), entra direto no Modo Grupo
const initialRoom = new URLSearchParams(window.location.search).get("sala");
if (initialRoom) {
  mode = "group";
  modePersonalBtn.classList.remove("active");
  modeGroupBtn.classList.add("active");
  groupPanel.classList.remove("hidden");
  enterRoom(initialRoom, false);
} else {
  render();
}
