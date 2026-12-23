import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getDatabase, ref, set, get, remove, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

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

const app = initializeApp(FIREBASE_CONFIG);
const db = getDatabase(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

const STORAGE_PERSONAL_KEY = "mala_praia_personal_v2";
const STORAGE_TRIPS_KEY = "mala_praia_saved_trips_v1";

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
let currentUser = null;
let userProfile = { displayName: "", photoData: "", photoRemoved: false };
let pendingPhotoData = undefined;
let authModalMode = "login";
let mode = "personal";
let currentRoom = "";
let viewMode = "category";
let currentFilter = "all";
let selectedBagFilter = "all";
let state = loadLocalState(STORAGE_PERSONAL_KEY);
let unsubscribeDb = null;
let unsubscribeProfile = null;
let savedTrips = loadLocalSavedTrips();
let unsubscribeSavedTrips = null;

// Elementos da interface (Topo e Conta)
const authOpenBtn = document.getElementById("auth-open-btn");
const userChip = document.getElementById("user-chip");
const userAvatarImg = document.getElementById("user-avatar-img");
const userAvatarLetter = document.getElementById("user-avatar-letter");
const userNameEl = document.getElementById("user-name");
const logoutBtn = document.getElementById("logout-btn");
const personalSyncBadge = document.getElementById("personal-sync-badge");

// Elementos da aba lateral de Perfil
const profileBackdrop = document.getElementById("profile-drawer-backdrop");
const profileDrawer = document.getElementById("profile-drawer");
const profileCloseBtn = document.getElementById("profile-close-btn");
const drawerAvatarImg = document.getElementById("drawer-avatar-img");
const drawerAvatarLetter = document.getElementById("drawer-avatar-letter");
const profilePhotoInput = document.getElementById("profile-photo-input");
const profileRemovePhotoBtn = document.getElementById("profile-remove-photo-btn");
const profileForm = document.getElementById("profile-form");
const profileNameInput = document.getElementById("profile-name-input");
const profileEmailDisplay = document.getElementById("profile-email-display");
const profileSaveBtn = document.getElementById("profile-save-btn");
const profileFeedback = document.getElementById("profile-feedback");

// Elementos do modal de login
const authModal = document.getElementById("auth-modal");
const authCloseBtn = document.getElementById("auth-close-btn");
const authTabLogin = document.getElementById("auth-tab-login");
const authTabSignup = document.getElementById("auth-tab-signup");
const googleLoginBtn = document.getElementById("google-login-btn");
const authForm = document.getElementById("auth-form");
const authNameGroup = document.getElementById("auth-name-group");
const authNameInput = document.getElementById("auth-name");
const authEmailInput = document.getElementById("auth-email");
const authPasswordInput = document.getElementById("auth-password");
const authSubmitBtn = document.getElementById("auth-submit-btn");
const forgotPasswordBtn = document.getElementById("forgot-password-btn");
const authFeedback = document.getElementById("auth-feedback");

// Elementos do Modo Grupo
const modePersonalBtn = document.getElementById("mode-personal-btn");
const modeGroupBtn = document.getElementById("mode-group-btn");
const groupPanel = document.getElementById("group-panel");
const groupTabCreate = document.getElementById("group-tab-create");
const groupTabJoin = document.getElementById("group-tab-join");
const createRoomForm = document.getElementById("create-room-form");
const joinRoomForm = document.getElementById("join-room-form");
const tripNameInput = document.getElementById("trip-name-input");
const createRoomCodeInput = document.getElementById("create-room-code-input");
const joinRoomCodeInput = document.getElementById("join-room-code-input");
const activeRoomBar = document.getElementById("active-room-bar");
const currentTripNameEl = document.getElementById("current-trip-name");
const currentRoomLabel = document.getElementById("current-room-label");
const editTripNameBtn = document.getElementById("edit-trip-name-btn");
const copyLinkBtn = document.getElementById("copy-link-btn");
const deleteTripBtn = document.getElementById("delete-trip-btn");
const syncStatus = document.getElementById("sync-status");
const savedTripsBox = document.getElementById("saved-trips-box");
const savedTripsList = document.getElementById("saved-trips-list");

// Elementos das listas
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
// PERFIL E ABA LATERAL (NOME + FOTO)
// =======================================================
function getEffectiveName(user) {
  if (!user) return "";
  return (
    userProfile.displayName ||
    user.displayName ||
    (user.email ? user.email.split("@")[0] : "Viajante")
  );
}

function getEffectivePhoto(user) {
  if (!user) return "";
  if (userProfile.photoData) return userProfile.photoData;
  if (userProfile.photoRemoved) return "";
  return user.photoURL || "";
}

function applyAvatar(imgEl, letterEl, photoSrc, displayName) {
  const initial = (displayName || "V").trim().charAt(0).toUpperCase();
  letterEl.textContent = initial;

  if (photoSrc) {
    imgEl.src = photoSrc;
    imgEl.classList.remove("hidden");
    letterEl.classList.add("hidden");
  } else {
    imgEl.removeAttribute("src");
    imgEl.classList.add("hidden");
    letterEl.classList.remove("hidden");
  }
}

function setProfileFeedback(message, type = "") {
  profileFeedback.textContent = message;
  profileFeedback.className = `auth-feedback ${type}`;
}

function updateDrawerPreview(photoSrc, displayName) {
  applyAvatar(drawerAvatarImg, drawerAvatarLetter, photoSrc, displayName);
  profileRemovePhotoBtn.classList.toggle("hidden", !photoSrc);
}

function openProfileDrawer() {
  if (!currentUser) return;
  pendingPhotoData = undefined;
  const currentName = getEffectiveName(currentUser);
  const currentPhoto = getEffectivePhoto(currentUser);

  profileNameInput.value = currentName;
  profileEmailDisplay.textContent = currentUser.email || "";
  profilePhotoInput.value = "";
  setProfileFeedback("");
  updateDrawerPreview(currentPhoto, currentName);

  profileBackdrop.classList.remove("hidden");
  profileDrawer.classList.add("open");
  profileDrawer.setAttribute("aria-hidden", "false");
}

function closeProfileDrawer() {
  profileDrawer.classList.remove("open");
  profileDrawer.setAttribute("aria-hidden", "true");
  profileBackdrop.classList.add("hidden");
  pendingPhotoData = undefined;
  setProfileFeedback("");
}

function compressImageFile(file, size = 240) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function clearProfileListener() {
  if (unsubscribeProfile) {
    unsubscribeProfile();
    unsubscribeProfile = null;
  }
}

function connectUserProfile() {
  clearProfileListener();
  userProfile = { displayName: "", photoData: "", photoRemoved: false };

  if (!currentUser) {
    updateUserHeader(null);
    return;
  }

  const profileRef = ref(db, `usuarios/${currentUser.uid}/perfil`);
  unsubscribeProfile = onValue(profileRef, (snapshot) => {
    const data = snapshot.val();
    userProfile = {
      displayName: data?.displayName || "",
      photoData: data?.photoData || "",
      photoRemoved: Boolean(data?.photoRemoved)
    };
    updateUserHeader(currentUser);
  });
}

userChip.addEventListener("click", openProfileDrawer);
profileCloseBtn.addEventListener("click", closeProfileDrawer);
profileBackdrop.addEventListener("click", closeProfileDrawer);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && profileDrawer.classList.contains("open")) {
    closeProfileDrawer();
  }
});

profilePhotoInput.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    setProfileFeedback("Escolha um arquivo de imagem (JPG, PNG ou WebP).", "error");
    return;
  }

  try {
    setProfileFeedback("Preparando foto...", "");
    pendingPhotoData = await compressImageFile(file, 240);
    updateDrawerPreview(pendingPhotoData, profileNameInput.value || getEffectiveName(currentUser));
    setProfileFeedback("Prévia atualizada — clique em Salvar alterações.", "ok");
  } catch {
    setProfileFeedback("Não foi possível carregar essa imagem.", "error");
  }
});

profileRemovePhotoBtn.addEventListener("click", () => {
  pendingPhotoData = "";
  profilePhotoInput.value = "";
  updateDrawerPreview("", profileNameInput.value || getEffectiveName(currentUser));
  setProfileFeedback("Foto removida — clique em Salvar alterações.", "");
});

profileNameInput.addEventListener("input", () => {
  const previewPhoto =
    pendingPhotoData !== undefined ? pendingPhotoData : getEffectivePhoto(currentUser);
  updateDrawerPreview(previewPhoto, profileNameInput.value || "V");
});

profileForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!currentUser) return;

  const newName = profileNameInput.value.trim();
  if (!newName) {
    setProfileFeedback("Digite um nome para o seu perfil.", "error");
    return;
  }

  const finalPhotoData =
    pendingPhotoData !== undefined ? pendingPhotoData : userProfile.photoData;
  const finalPhotoRemoved =
    pendingPhotoData === ""
      ? true
      : pendingPhotoData
      ? false
      : userProfile.photoRemoved;

  profileSaveBtn.disabled = true;
  setProfileFeedback("Salvando...", "");

  try {
    await updateProfile(currentUser, { displayName: newName });
    await set(ref(db, `usuarios/${currentUser.uid}/perfil`), {
      displayName: newName,
      photoData: finalPhotoData || "",
      photoRemoved: finalPhotoRemoved
    });

    userProfile = {
      displayName: newName,
      photoData: finalPhotoData || "",
      photoRemoved: finalPhotoRemoved
    };
    pendingPhotoData = undefined;
    updateUserHeader(currentUser);
    setProfileFeedback("✓ Perfil atualizado com sucesso!", "ok");
  } catch {
    setProfileFeedback("Erro ao salvar perfil. Tente novamente.", "error");
  } finally {
    profileSaveBtn.disabled = false;
  }
});

// =======================================================
// AUTENTICAÇÃO (GOOGLE + E-MAIL E SENHA)
// =======================================================
function setAuthFeedback(message, type = "") {
  authFeedback.textContent = message;
  authFeedback.className = `auth-feedback ${type}`;
}

function setAuthModalTab(tab) {
  authModalMode = tab;
  authTabLogin.classList.toggle("active", tab === "login");
  authTabSignup.classList.toggle("active", tab === "signup");
  authNameGroup.classList.toggle("hidden", tab === "login");
  authSubmitBtn.textContent = tab === "login" ? "Entrar" : "Criar conta";
  forgotPasswordBtn.classList.toggle("hidden", tab === "signup");
  setAuthFeedback("");
}

function openAuthModal() {
  setAuthModalTab("login");
  authModal.classList.remove("hidden");
}

function closeAuthModal() {
  authModal.classList.add("hidden");
  authForm.reset();
  setAuthFeedback("");
}

function translateAuthError(code) {
  const map = {
    "auth/email-already-in-use": "Este e-mail já está cadastrado. Tente entrar.",
    "auth/invalid-email": "Digite um endereço de e-mail válido.",
    "auth/weak-password": "A senha precisa ter pelo menos 6 caracteres.",
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/wrong-password": "Senha incorreta.",
    "auth/user-not-found": "Nenhuma conta encontrada com este e-mail.",
    "auth/popup-closed-by-user": "Login com Google cancelado.",
    "auth/unauthorized-domain": "Adicione este domínio em Authentication > Domínios autorizados no Firebase."
  };
  return map[code] || "Não foi possível concluir agora. Tente novamente.";
}

authOpenBtn.addEventListener("click", openAuthModal);
authCloseBtn.addEventListener("click", closeAuthModal);
authModal.addEventListener("click", (e) => {
  if (e.target === authModal) closeAuthModal();
});
authTabLogin.addEventListener("click", () => setAuthModalTab("login"));
authTabSignup.addEventListener("click", () => setAuthModalTab("signup"));

googleLoginBtn.addEventListener("click", async () => {
  setAuthFeedback("");
  try {
    await signInWithPopup(auth, googleProvider);
    closeAuthModal();
  } catch (err) {
    setAuthFeedback(translateAuthError(err.code), "error");
  }
});

authForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;
  const name = authNameInput.value.trim();
  setAuthFeedback("");

  try {
    if (authModalMode === "signup") {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name) {
        await updateProfile(cred.user, { displayName: name });
        await set(ref(db, `usuarios/${cred.user.uid}/perfil`), {
          displayName: name,
          photoData: "",
          photoRemoved: false
        });
      }
    } else {
      await signInWithEmailAndPassword(auth, email, password);
    }
    closeAuthModal();
  } catch (err) {
    setAuthFeedback(translateAuthError(err.code), "error");
  }
});

forgotPasswordBtn.addEventListener("click", async () => {
  const email = authEmailInput.value.trim();
  if (!email) {
    setAuthFeedback("Digite seu e-mail acima e clique em Esqueci minha senha.", "error");
    return;
  }
  try {
    await sendPasswordResetEmail(auth, email);
    setAuthFeedback("Enviamos um link de redefinição para o seu e-mail!", "ok");
  } catch (err) {
    setAuthFeedback(translateAuthError(err.code), "error");
  }
});

logoutBtn.addEventListener("click", () => {
  closeProfileDrawer();
  signOut(auth);
});

function updateUserHeader(user) {
  if (user) {
    const label = getEffectiveName(user);
    const photo = getEffectivePhoto(user);
    userNameEl.textContent = label;
    applyAvatar(userAvatarImg, userAvatarLetter, photo, label);
    authOpenBtn.classList.add("hidden");
    userChip.classList.remove("hidden");
  } else {
    authOpenBtn.classList.remove("hidden");
    userChip.classList.add("hidden");
  }
  updatePersonalSyncBadge();
}

function updatePersonalSyncBadge() {
  if (mode !== "personal") {
    personalSyncBadge.classList.add("hidden");
    return;
  }
  personalSyncBadge.classList.remove("hidden");
  personalSyncBadge.textContent = currentUser
    ? "☁️ Sua mala está salva na sua conta e sincroniza no PC e no celular"
    : "💾 Salvando neste aparelho — entre na sua conta para sincronizar no celular e no PC";
}

// =======================================================
// VIAGENS EM GRUPO SALVAS (HISTÓRICO SINCRONIZADO)
// =======================================================
function loadLocalSavedTrips() {
  try {
    const raw = localStorage.getItem(STORAGE_TRIPS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTripsList() {
  localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(savedTrips));
  if (currentUser) {
    set(ref(db, `usuarios/${currentUser.uid}/viagensGrupo`), savedTrips);
  }
}

function rememberTrip(code, tripName) {
  if (!code) return;
  const cleanName = (tripName || `Viagem ${code}`).trim();
  const existing = savedTrips.find((t) => t.code === code);
  if (existing && existing.tripName === cleanName) {
    renderSavedTrips();
    return;
  }
  savedTrips = [
    { code, tripName: cleanName },
    ...savedTrips.filter((t) => t.code !== code)
  ].slice(0, 15);
  saveTripsList();
  renderSavedTrips();
}

function removeSavedTrip(code) {
  savedTrips = savedTrips.filter((t) => t.code !== code);
  saveTripsList();
  renderSavedTrips();
}

function renderSavedTrips() {
  savedTripsList.innerHTML = "";
  if (!savedTrips.length) {
    savedTripsBox.classList.add("hidden");
    return;
  }

  savedTripsBox.classList.remove("hidden");
  savedTrips.forEach((trip) => {
    const chip = document.createElement("div");
    chip.className = `saved-trip-chip ${currentRoom === trip.code ? "active" : ""}`;
    chip.role = "button";
    chip.tabIndex = 0;

    const label = document.createElement("span");
    label.textContent = `🌴 ${trip.tripName}`;

    const codeTag = document.createElement("span");
    codeTag.className = "saved-trip-code";
    codeTag.textContent = trip.code;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "saved-trip-remove";
    removeBtn.title = "Remover da lista";
    removeBtn.textContent = "×";
    removeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      removeSavedTrip(trip.code);
    });

    chip.addEventListener("click", () => subscribeToRoom(trip.code));
    chip.append(label, codeTag, removeBtn);
    savedTripsList.appendChild(chip);
  });
}

function connectSavedTrips() {
  if (unsubscribeSavedTrips) {
    unsubscribeSavedTrips();
    unsubscribeSavedTrips = null;
  }

  if (!currentUser) {
    savedTrips = loadLocalSavedTrips();
    renderSavedTrips();
    return;
  }

  const tripsRef = ref(db, `usuarios/${currentUser.uid}/viagensGrupo`);
  unsubscribeSavedTrips = onValue(tripsRef, (snapshot) => {
    const data = snapshot.val();
    if (Array.isArray(data)) {
      savedTrips = data;
      localStorage.setItem(STORAGE_TRIPS_KEY, JSON.stringify(savedTrips));
      renderSavedTrips();
    } else if (savedTrips.length > 0) {
      set(tripsRef, savedTrips);
      renderSavedTrips();
    } else {
      renderSavedTrips();
    }
  });
}

// =======================================================
// UTILITÁRIOS DE BOLSAS, VIAGENS EM GRUPO E BANCO DE DADOS
// =======================================================
function sanitizeRoomCode(raw) {
  return raw
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function setGroupTab(tab) {
  const isCreate = tab === "create";
  groupTabCreate.classList.toggle("active", isCreate);
  groupTabJoin.classList.toggle("active", !isCreate);
  createRoomForm.classList.toggle("hidden", !isCreate);
  joinRoomForm.classList.toggle("hidden", isCreate);
}

function getAllBags() {
  const bags = [];
  const cfg = state.bagsConfig || DEFAULT_BAGS_CONFIG;

  for (let i = 1; i <= cfg.malas; i++) {
    bags.push({ id: `mala-${i}`, name: `Mala ${i}`, icon: "🧳", color: "#ff5d8f", soft: "#fff0f5" });
  }
  for (let i = 1; i <= cfg.necessaires; i++) {
    bags.push({ id: `necessaire-${i}`, name: `Necessaire ${i}`, icon: "👝", color: "#9b5de5", soft: "#f5efff" });
  }
  for (let i = 1; i <= cfg.bolsas; i++) {
    bags.push({ id: `bolsa-${i}`, name: `Bolsa de Praia ${i}`, icon: "🏖️", color: "#00bbf9", soft: "#e8f8ff" });
  }
  return bags;
}

function getValidBagId(preferredId) {
  const bags = getAllBags();
  if (bags.some((b) => b.id === preferredId)) return preferredId;
  return bags[0]?.id || "";
}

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
      // ignora json inválido
    }
  }
  return {
    bagsConfig: { ...DEFAULT_BAGS_CONFIG },
    items: DEFAULT_ITEMS.map((item) => ({ ...item }))
  };
}

function clearDbListener() {
  if (unsubscribeDb) {
    unsubscribeDb();
    unsubscribeDb = null;
  }
}

function saveState() {
  if (mode === "personal") {
    const personalPayload = {
      bagsConfig: state.bagsConfig,
      items: state.items
    };
    localStorage.setItem(STORAGE_PERSONAL_KEY, JSON.stringify(personalPayload));
    if (currentUser) {
      set(ref(db, `usuarios/${currentUser.uid}/mala`), personalPayload);
    }
    return;
  }

  if (currentRoom) {
    set(ref(db, `salas/${currentRoom}`), {
      tripName: state.tripName || `Viagem ${currentRoom}`,
      bagsConfig: state.bagsConfig,
      items: state.items
    });
  }
}

function connectPersonalData() {
  clearDbListener();
  updatePersonalSyncBadge();

  if (!currentUser) {
    state = loadLocalState(STORAGE_PERSONAL_KEY);
    render();
    return;
  }

  const userRef = ref(db, `usuarios/${currentUser.uid}/mala`);
  unsubscribeDb = onValue(userRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      state = {
        bagsConfig: data.bagsConfig || { ...DEFAULT_BAGS_CONFIG },
        items: Array.isArray(data.items) ? data.items : []
      };
      localStorage.setItem(STORAGE_PERSONAL_KEY, JSON.stringify(state));
      render();
    } else {
      const initial = loadLocalState(STORAGE_PERSONAL_KEY);
      state = initial;
      set(userRef, initial);
      render();
    }
  });
}

function subscribeToRoom(cleanCode) {
  clearDbListener();

  currentRoom = cleanCode;
  joinRoomCodeInput.value = cleanCode;
  currentRoomLabel.textContent = cleanCode;
  activeRoomBar.classList.remove("hidden");

  const url = new URL(window.location.href);
  url.searchParams.set("sala", cleanCode);
  window.history.replaceState({}, "", url);

  syncStatus.textContent = "🟢 Sincronizado em tempo real com o grupo!";
  const roomRef = ref(db, `salas/${cleanCode}`);

  unsubscribeDb = onValue(roomRef, (snapshot) => {
    const data = snapshot.val();
    if (data) {
      state = {
        tripName: data.tripName || `Viagem ${cleanCode}`,
        bagsConfig: data.bagsConfig || { ...DEFAULT_BAGS_CONFIG },
        items: Array.isArray(data.items) ? data.items : []
      };
    } else {
      state = {
        tripName: `Viagem ${cleanCode}`,
        bagsConfig: { ...DEFAULT_BAGS_CONFIG },
        items: []
      };
    }
    currentTripNameEl.textContent = `🌴 ${state.tripName}`;
    rememberTrip(cleanCode, state.tripName);
    render();
  });
}

async function createCustomRoom(rawTripName, rawCode) {
  const tripName = rawTripName.trim();
  const cleanCode = sanitizeRoomCode(rawCode);

  if (!tripName) {
    syncStatus.textContent = "⚠️ Digite um nome para a viagem.";
    return;
  }
  if (cleanCode.length < 3) {
    syncStatus.textContent = "⚠️ O código precisa ter pelo menos 3 letras ou números.";
    return;
  }

  syncStatus.textContent = "Criando sala...";
  const roomRef = ref(db, `salas/${cleanCode}`);

  try {
    const existing = await get(roomRef);
    if (existing.exists()) {
      syncStatus.textContent = `⚠️ O código "${cleanCode}" já existe! Escolha outro ou entre nele na aba "Entrar com código".`;
      return;
    }

    const newRoomState = {
      tripName,
      bagsConfig: { ...DEFAULT_BAGS_CONFIG },
      items: DEFAULT_ITEMS.map((i) => ({ ...i }))
    };

    await set(roomRef, newRoomState);
    createRoomForm.reset();
    subscribeToRoom(cleanCode);
  } catch {
    syncStatus.textContent = "⚠️ Não foi possível criar a sala agora. Tente novamente.";
  }
}

async function joinExistingRoom(rawCode, allowDirectOpen = false) {
  const cleanCode = sanitizeRoomCode(rawCode);
  if (!cleanCode) {
    syncStatus.textContent = "⚠️ Digite o código da sala para entrar.";
    return;
  }

  if (allowDirectOpen) {
    setGroupTab("join");
    subscribeToRoom(cleanCode);
    return;
  }

  syncStatus.textContent = "Procurando sala...";
  try {
    const snap = await get(ref(db, `salas/${cleanCode}`));
    if (!snap.exists()) {
      syncStatus.textContent = `⚠️ Nenhuma viagem encontrada com o código "${cleanCode}". Confira o código ou crie na aba "Criar viagem".`;
      return;
    }
    subscribeToRoom(cleanCode);
  } catch {
    syncStatus.textContent = "⚠️ Erro ao entrar na sala. Tente novamente.";
  }
}

async function deleteCurrentRoom() {
  if (!currentRoom) return;

  const tripLabel = state.tripName || currentRoom;
  const confirmed = confirm(
    `Tem certeza que deseja excluir a viagem "${tripLabel}" (código ${currentRoom})?\n\nIsso vai apagar a lista para todo o grupo.`
  );
  if (!confirmed) return;

  const codeToDelete = currentRoom;
  clearDbListener();

  try {
    await remove(ref(db, `salas/${codeToDelete}`));
    removeSavedTrip(codeToDelete);

    currentRoom = "";
    activeRoomBar.classList.add("hidden");
    joinRoomCodeInput.value = "";

    const url = new URL(window.location.href);
    url.searchParams.delete("sala");
    window.history.replaceState({}, "", url);

    state = {
      bagsConfig: { ...DEFAULT_BAGS_CONFIG },
      items: []
    };

    syncStatus.textContent = `🗑️ Viagem "${tripLabel}" excluída com sucesso.`;
    render();
  } catch {
    syncStatus.textContent = "⚠️ Não foi possível excluir a viagem agora. Tente novamente.";
    subscribeToRoom(codeToDelete);
  }
}

function switchMode(newMode) {
  mode = newMode;
  selectedBagFilter = "all";

  modePersonalBtn.classList.toggle("active", mode === "personal");
  modeGroupBtn.classList.toggle("active", mode === "group");
  groupPanel.classList.toggle("hidden", mode === "personal");

  if (mode === "personal") {
    const url = new URL(window.location.href);
    url.searchParams.delete("sala");
    window.history.replaceState({}, "", url);
    connectPersonalData();
  } else {
    updatePersonalSyncBadge();
    renderSavedTrips();
    if (currentRoom) {
      subscribeToRoom(currentRoom);
    } else {
      clearDbListener();
      activeRoomBar.classList.add("hidden");
      syncStatus.textContent = "Crie uma viagem com nome e código próprio ou entre com o código que alguém te enviou.";
      render();
    }
  }
}

// =======================================================
// AÇÕES DE ITENS E BOLSAS
// =======================================================
function updateBagCount(type, delta) {
  const limits = { malas: [0, 10], necessaires: [0, 10], bolsas: [0, 6] };
  const [min, max] = limits[type];
  state.bagsConfig[type] = Math.min(max, Math.max(min, (state.bagsConfig[type] || 0) + delta));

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
// EVENTOS GERAIS E INICIALIZAÇÃO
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

groupTabCreate.addEventListener("click", () => setGroupTab("create"));
groupTabJoin.addEventListener("click", () => setGroupTab("join"));

createRoomForm.addEventListener("submit", (e) => {
  e.preventDefault();
  createCustomRoom(tripNameInput.value, createRoomCodeInput.value);
});

joinRoomForm.addEventListener("submit", (e) => {
  e.preventDefault();
  joinExistingRoom(joinRoomCodeInput.value, false);
});

editTripNameBtn.addEventListener("click", () => {
  if (!currentRoom) return;
  const updated = prompt("Novo nome da viagem:", state.tripName || "");
  if (updated && updated.trim()) {
    state.tripName = updated.trim();
    currentTripNameEl.textContent = `🌴 ${state.tripName}`;
    rememberTrip(currentRoom, state.tripName);
    saveState();
  }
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

deleteTripBtn.addEventListener("click", deleteCurrentRoom);

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// Observa se o usuário está logado ou saiu da conta
const initialRoom = new URLSearchParams(window.location.search).get("sala");
if (initialRoom) {
  mode = "group";
  modePersonalBtn.classList.remove("active");
  modeGroupBtn.classList.add("active");
  groupPanel.classList.remove("hidden");
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  connectUserProfile();
  connectSavedTrips();

  if (mode === "group" && (currentRoom || initialRoom)) {
    if (!unsubscribeDb) joinExistingRoom(currentRoom || initialRoom, true);
  } else {
    connectPersonalData();
  }
});
