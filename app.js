const STORAGE_KEY = "tiny-diary.entries.v1";
const BACKUP_NAME = "TinyDiary_Backup";
const WORD_LIMIT = 500;

const state = {
  entries: [],
  view: "timeline",
  editingId: null,
  draftPhotos: [],
  draftCoords: null,
  draftLocationSuggestion: null,
  currentMonth: startOfMonth(new Date()),
  selectedDateKey: toDateKey(new Date()),
  search: "",
};

const el = {
  todayLabel: document.querySelector("#todayLabel"),
  searchToggle: document.querySelector("#searchToggle"),
  searchPanel: document.querySelector("#searchPanel"),
  searchInput: document.querySelector("#searchInput"),
  entryCount: document.querySelector("#entryCount"),
  entryList: document.querySelector("#entryList"),
  views: {
    timeline: document.querySelector("#timelineView"),
    calendar: document.querySelector("#calendarView"),
    backup: document.querySelector("#backupView"),
  },
  navItems: document.querySelectorAll(".nav-item"),
  newEntry: document.querySelector("#newEntry"),
  dialog: document.querySelector("#entryDialog"),
  form: document.querySelector("#entryForm"),
  closeDialog: document.querySelector("#closeDialog"),
  dialogTitle: document.querySelector("#dialogTitle"),
  saveEntry: document.querySelector("#saveEntry"),
  entryTime: document.querySelector("#entryTime"),
  entryText: document.querySelector("#entryText"),
  counterText: document.querySelector("#counterText"),
  counterHint: document.querySelector("#counterHint"),
  counterRow: document.querySelector(".counter-row"),
  entryLocation: document.querySelector("#entryLocation"),
  useGps: document.querySelector("#useGps"),
  locationStatus: document.querySelector("#locationStatus"),
  locationSuggestion: document.querySelector("#locationSuggestion"),
  cameraInput: document.querySelector("#cameraInput"),
  photoInput: document.querySelector("#photoInput"),
  photoPreview: document.querySelector("#photoPreview"),
  monthLabel: document.querySelector("#monthLabel"),
  prevMonth: document.querySelector("#prevMonth"),
  nextMonth: document.querySelector("#nextMonth"),
  calendarGrid: document.querySelector("#calendarGrid"),
  dayEntries: document.querySelector("#dayEntries"),
  backupStatus: document.querySelector("#backupStatus"),
  exportBackup: document.querySelector("#exportBackup"),
  importBackup: document.querySelector("#importBackup"),
};

init();

function init() {
  el.todayLabel.textContent = formatToday(new Date());
  state.entries = loadEntries();
  if (state.entries.length === 0) {
    state.entries = createSampleEntries();
    saveEntries();
  }

  bindEvents();
  render();
}

function bindEvents() {
  el.searchToggle.addEventListener("click", () => {
    el.searchPanel.classList.toggle("is-hidden");
    if (!el.searchPanel.classList.contains("is-hidden")) el.searchInput.focus();
  });

  el.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value.trim().toLowerCase();
    renderTimeline();
  });

  el.navItems.forEach((item) => {
    item.addEventListener("click", () => setView(item.dataset.view));
  });

  el.newEntry.addEventListener("click", () => openEntryDialog());
  el.closeDialog.addEventListener("click", closeEntryDialog);
  el.form.addEventListener("submit", saveDraft);
  el.entryText.addEventListener("input", updateWordCounter);
  el.entryLocation.addEventListener("input", renderLocationSuggestion);
  el.useGps.addEventListener("click", handleUseGps);
  el.cameraInput.addEventListener("change", handlePhotoInput);
  el.photoInput.addEventListener("change", handlePhotoInput);

  el.prevMonth.addEventListener("click", () => {
    state.currentMonth = addMonths(state.currentMonth, -1);
    renderCalendar();
  });

  el.nextMonth.addEventListener("click", () => {
    state.currentMonth = addMonths(state.currentMonth, 1);
    renderCalendar();
  });

  el.exportBackup.addEventListener("click", exportBackup);
  el.importBackup.addEventListener("change", importBackup);

  el.dialog.addEventListener("click", (event) => {
    if (event.target === el.dialog) closeEntryDialog();
  });
}

function render() {
  renderTimeline();
  renderCalendar();
  renderBackup();
}

function setView(view) {
  state.view = view;

  Object.entries(el.views).forEach(([key, node]) => {
    node.classList.toggle("is-active", key === view);
  });

  el.navItems.forEach((item) => {
    item.classList.toggle("is-active", item.dataset.view === view);
  });

  el.newEntry.classList.toggle("is-hidden", view === "backup");
}

function renderTimeline() {
  const entries = getFilteredEntries();
  el.entryCount.textContent = `${entries.length} รายการ`;
  el.entryList.innerHTML = "";

  if (entries.length === 0) {
    el.entryList.innerHTML = emptyState("ยังไม่มีบันทึก", "กด + เพื่อเริ่ม Tiny Diary");
    return;
  }

  const groups = groupByDate(entries);
  Object.entries(groups).forEach(([dateKey, dayEntries]) => {
    const group = document.createElement("section");
    group.className = "day-group";
    group.innerHTML = `<h3 class="day-title">${formatGroupDate(dateKey)}</h3>`;
    dayEntries.forEach((entry) => group.appendChild(createEntryCard(entry)));
    el.entryList.appendChild(group);
  });
}

function renderCalendar() {
  el.monthLabel.textContent = formatMonth(state.currentMonth);
  el.calendarGrid.innerHTML = "";

  const monthDays = buildCalendarDays(state.currentMonth);
  const entryDates = new Set(state.entries.map((entry) => toDateKey(new Date(entry.createdAt))));
  const todayKey = toDateKey(new Date());

  monthDays.forEach((day) => {
    const key = toDateKey(day.date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = day.date.getDate();
    button.classList.toggle("is-muted", !day.inMonth);
    button.classList.toggle("is-today", key === todayKey);
    button.classList.toggle("has-entry", entryDates.has(key));
    button.classList.toggle("is-selected", key === state.selectedDateKey);
    button.addEventListener("click", () => {
      state.selectedDateKey = key;
      renderCalendar();
    });
    el.calendarGrid.appendChild(button);
  });

  const selectedEntries = state.entries
    .filter((entry) => toDateKey(new Date(entry.createdAt)) === state.selectedDateKey)
    .sort(sortNewest);

  el.dayEntries.innerHTML = "";
  if (selectedEntries.length === 0) {
    el.dayEntries.innerHTML = emptyState("ไม่มีบันทึกในวันนี้", "");
    return;
  }
  selectedEntries.forEach((entry) => el.dayEntries.appendChild(createEntryCard(entry)));
}

function renderBackup() {
  const photoCount = state.entries.reduce((total, entry) => total + entry.photos.length, 0);
  const gpsCount = state.entries.filter((entry) => entry.coords).length;
  el.backupStatus.textContent = `${state.entries.length} บันทึก · ${photoCount} รูป · ${gpsCount} GPS`;
}

function createEntryCard(entry) {
  const card = document.createElement("article");
  card.className = "entry-card";

  const button = document.createElement("button");
  button.type = "button";
  button.addEventListener("click", () => openEntryDialog(entry.id));

  const content = document.createElement("div");
  content.className = "entry-content";

  const meta = document.createElement("div");
  meta.className = "entry-meta";
  const time = document.createElement("span");
  time.textContent = formatTime(new Date(entry.createdAt));
  meta.appendChild(time);
  const locationLabel = entry.location || formatCoordsShort(entry.coords);
  if (locationLabel) {
    const location = document.createElement("span");
    location.textContent = `· ${locationLabel}`;
    meta.appendChild(location);
  }

  const text = document.createElement("p");
  text.className = "entry-text";
  text.textContent = entry.text || "ไม่มีข้อความ";

  content.append(meta, text);
  button.appendChild(content);

  if (entry.photos.length > 0) {
    const strip = document.createElement("div");
    strip.className = "photo-strip";
    entry.photos.forEach((photo) => {
      const image = document.createElement("img");
      image.src = photo.dataUrl;
      image.alt = photo.name || "Diary photo";
      strip.appendChild(image);
    });
    button.appendChild(strip);
  }

  card.appendChild(button);
  return card;
}

function openEntryDialog(entryId = null) {
  const entry = state.entries.find((item) => item.id === entryId);
  state.editingId = entryId;
  state.draftPhotos = entry ? structuredClone(entry.photos) : [];
  state.draftCoords = entry?.coords ? structuredClone(entry.coords) : null;
  state.draftLocationSuggestion = null;

  el.dialogTitle.textContent = entry ? "Edit Entry" : "New Entry";
  el.entryTime.textContent = formatFullDate(entry ? new Date(entry.createdAt) : new Date());
  el.entryText.value = entry?.text || "";
  el.entryLocation.value = entry?.location || "";
  el.cameraInput.value = "";
  el.photoInput.value = "";
  renderPhotoPreview();
  renderLocationStatus();
  renderLocationSuggestion();
  updateWordCounter();
  el.dialog.showModal();
  requestAnimationFrame(() => el.entryText.focus());
}

function closeEntryDialog() {
  el.dialog.close();
  state.editingId = null;
  state.draftPhotos = [];
  state.draftCoords = null;
  state.draftLocationSuggestion = null;
}

function saveDraft(event) {
  event.preventDefault();

  const text = el.entryText.value.trim();
  const words = countWords(text);
  if (words > WORD_LIMIT) {
    updateWordCounter();
    return;
  }

  if (!text && state.draftPhotos.length === 0) {
    return;
  }

  const existing = state.entries.find((entry) => entry.id === state.editingId);
  const nextEntry = {
    id: existing?.id || crypto.randomUUID(),
    text,
    createdAt: existing?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    location: el.entryLocation.value.trim(),
    coords: state.draftCoords,
    photos: state.draftPhotos,
  };

  if (existing) {
    state.entries = state.entries.map((entry) => (entry.id === existing.id ? nextEntry : entry));
  } else {
    state.entries.unshift(nextEntry);
  }

  saveEntries();
  closeEntryDialog();
  render();
}

function updateWordCounter() {
  const words = countWords(el.entryText.value.trim());
  el.counterText.textContent = `${words} / ${WORD_LIMIT}`;
  el.counterRow.classList.toggle("is-warning", words > 300);
  el.counterHint.textContent = words > WORD_LIMIT ? "เกินขีดจำกัด" : words > 300 ? "ใกล้เต็มแล้ว" : "";
  el.saveEntry.disabled = words > WORD_LIMIT;
}

function handleUseGps() {
  if (!("geolocation" in navigator)) {
    el.locationStatus.textContent = "เครื่องนี้ไม่รองรับ GPS";
    return;
  }

  el.useGps.disabled = true;
  el.locationStatus.textContent = "กำลังอ่านตำแหน่ง...";

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.draftCoords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: Math.round(position.coords.accuracy),
        capturedAt: new Date().toISOString(),
      };
      state.draftLocationSuggestion = findNearbyNamedLocation(state.draftCoords);
      el.useGps.disabled = false;
      renderLocationStatus();
      renderLocationSuggestion();
    },
    (error) => {
      state.draftLocationSuggestion = null;
      el.useGps.disabled = false;
      el.locationStatus.textContent = gpsErrorMessage(error);
      renderLocationSuggestion();
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 60000,
    },
  );
}

function renderLocationStatus() {
  el.locationStatus.textContent = state.draftCoords ? formatCoordsDetail(state.draftCoords) : "ยังไม่ได้ใช้ GPS";
}

function renderLocationSuggestion() {
  const suggestion = state.draftLocationSuggestion;
  const hasTypedLocation = el.entryLocation.value.trim().length > 0;

  el.locationSuggestion.innerHTML = "";
  if (!suggestion || hasTypedLocation) {
    el.locationSuggestion.classList.add("is-hidden");
    return;
  }

  const label = document.createElement("span");
  label.textContent = `ใกล้กับ ${suggestion.name} · ${Math.round(suggestion.distance)}m`;

  const button = document.createElement("button");
  button.className = "secondary-action compact-action";
  button.type = "button";
  button.textContent = "ใช้ชื่อนี้";
  button.addEventListener("click", () => {
    el.entryLocation.value = suggestion.name;
    renderLocationSuggestion();
  });

  el.locationSuggestion.append(label, button);
  el.locationSuggestion.classList.remove("is-hidden");
}

async function handlePhotoInput(event) {
  const files = Array.from(event.target.files || []);
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    const dataUrl = await resizeImage(file);
    state.draftPhotos.push({
      id: crypto.randomUUID(),
      name: file.name,
      dataUrl,
    });
  }
  event.target.value = "";
  renderPhotoPreview();
}

function renderPhotoPreview() {
  el.photoPreview.innerHTML = "";

  if (state.draftPhotos.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<span>ยังไม่มีรูป</span>";
    el.photoPreview.appendChild(empty);
    return;
  }

  state.draftPhotos.forEach((photo) => {
    const item = document.createElement("div");
    item.className = "preview-item";

    const image = document.createElement("img");
    image.src = photo.dataUrl;
    image.alt = photo.name || "Diary photo";

    const remove = document.createElement("button");
    remove.className = "remove-photo";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "ลบรูป");
    remove.addEventListener("click", () => {
      state.draftPhotos = state.draftPhotos.filter((itemPhoto) => itemPhoto.id !== photo.id);
      renderPhotoPreview();
    });

    item.append(image, remove);
    el.photoPreview.appendChild(item);
  });
}

function exportBackup() {
  const payload = {
    app: "Tiny Diary",
    version: 1,
    exportedAt: new Date().toISOString(),
    entries: state.entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateKey = toDateKey(new Date());
  const link = document.createElement("a");
  link.href = url;
  link.download = `${BACKUP_NAME}_${dateKey}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const payload = JSON.parse(String(reader.result || "{}"));
      if (!Array.isArray(payload.entries)) throw new Error("Invalid backup");
      state.entries = payload.entries.map(normalizeEntry).sort(sortNewest);
      saveEntries();
      render();
    } catch {
      alert("Import ไม่สำเร็จ");
    } finally {
      el.importBackup.value = "";
    }
  };
  reader.readAsText(file);
}

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw).map(normalizeEntry).sort(sortNewest);
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
}

function normalizeEntry(entry) {
  return {
    id: entry.id || crypto.randomUUID(),
    text: entry.text || "",
    createdAt: entry.createdAt || new Date().toISOString(),
    updatedAt: entry.updatedAt || entry.createdAt || new Date().toISOString(),
    location: entry.location || "",
    coords: normalizeCoords(entry.coords),
    photos: Array.isArray(entry.photos) ? entry.photos : [],
  };
}

function getFilteredEntries() {
  const query = state.search;
  const entries = [...state.entries].sort(sortNewest);
  if (!query) return entries;
  return entries.filter((entry) => {
    return `${entry.text} ${entry.location} ${formatCoordsShort(entry.coords)}`.toLowerCase().includes(query);
  });
}

function normalizeCoords(coords) {
  if (!coords || typeof coords !== "object") return null;
  const latitude = Number(coords.latitude);
  const longitude = Number(coords.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    latitude,
    longitude,
    accuracy: Number.isFinite(Number(coords.accuracy)) ? Number(coords.accuracy) : null,
    capturedAt: coords.capturedAt || null,
  };
}

function findNearbyNamedLocation(coords) {
  if (!coords) return null;

  return state.entries
    .filter((entry) => entry.id !== state.editingId)
    .filter((entry) => entry.coords && entry.location.trim())
    .map((entry) => ({
      name: entry.location.trim(),
      distance: distanceInMeters(coords, entry.coords),
      createdAt: entry.createdAt,
    }))
    .filter((match) => match.distance <= 100)
    .sort((a, b) => a.distance - b.distance || new Date(b.createdAt) - new Date(a.createdAt))[0] || null;
}

function distanceInMeters(a, b) {
  const radius = 6371000;
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);
  const deltaLat = toRadians(b.latitude - a.latitude);
  const deltaLng = toRadians(b.longitude - a.longitude);
  const haversine =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function toRadians(value) {
  return (value * Math.PI) / 180;
}

function groupByDate(entries) {
  return entries.reduce((groups, entry) => {
    const key = toDateKey(new Date(entry.createdAt));
    groups[key] ||= [];
    groups[key].push(entry);
    return groups;
  }, {});
}

function buildCalendarDays(month) {
  const first = startOfMonth(month);
  const firstWeekday = (first.getDay() + 6) % 7;
  const start = new Date(first);
  start.setDate(first.getDate() - firstWeekday);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return {
      date,
      inMonth: date.getMonth() === month.getMonth(),
    };
  });
}

function createSampleEntries() {
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  yesterday.setHours(18, 20, 0, 0);

  const morning = new Date(now);
  morning.setHours(8, 12, 0, 0);

  return [
    {
      id: crypto.randomUUID(),
      text: "เริ่ม Tiny Diary วันนี้ ลองเก็บเรื่องสั้นๆ ที่อยากจำไว้ พร้อมรูปหนึ่งใบก็พอแล้ว",
      createdAt: morning.toISOString(),
      updatedAt: morning.toISOString(),
      location: "บ้าน",
      photos: [{ id: crypto.randomUUID(), name: "sample-morning.jpg", dataUrl: makeSamplePhoto("morning") }],
    },
    {
      id: crypto.randomUUID(),
      text: "กาแฟแก้วเดิมกับโต๊ะริมหน้าต่าง บางวันเรื่องเล็กๆ ก็น่าจำกว่าที่คิด",
      createdAt: yesterday.toISOString(),
      updatedAt: yesterday.toISOString(),
      location: "คาเฟ่",
      photos: [{ id: crypto.randomUUID(), name: "sample-cafe.jpg", dataUrl: makeSamplePhoto("cafe") }],
    },
  ];
}

function makeSamplePhoto(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 540;
  const ctx = canvas.getContext("2d");
  const colors =
    kind === "cafe"
      ? ["#d8b16f", "#365f7f", "#f4f0e8", "#b76555"]
      : ["#7aa0a8", "#f2d388", "#fbfaf7", "#5c7457"];

  ctx.fillStyle = colors[2];
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = colors[0];
  ctx.fillRect(0, 0, canvas.width, canvas.height * 0.56);
  ctx.fillStyle = colors[1];
  ctx.fillRect(0, canvas.height * 0.56, canvas.width, canvas.height * 0.44);
  ctx.fillStyle = colors[3];
  ctx.beginPath();
  ctx.arc(540, 170, 96, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.fillRect(80, 92, 210, 310);
  ctx.fillStyle = "rgba(37,33,28,0.18)";
  ctx.fillRect(106, 120, 158, 242);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(340, 350, 260, 36);
  ctx.fillRect(300, 410, 180, 24);
  return canvas.toDataURL("image/jpeg", 0.82);
}

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const maxWidth = 1000;
        const scale = Math.min(1, maxWidth / image.width);
        const width = Math.round(image.width * scale);
        const height = Math.round(image.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function countWords(text) {
  if (!text) return 0;
  if ("Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter("th", { granularity: "word" });
    return Array.from(segmenter.segment(text)).filter((segment) => segment.isWordLike).length;
  }

  const thaiChars = (text.match(/[\u0E00-\u0E7F]/g) || []).length;
  const otherWords = (text.replace(/[\u0E00-\u0E7F]/g, " ").match(/[\p{L}\p{N}]+/gu) || []).length;
  return Math.ceil(thaiChars / 4) + otherWords;
}

function emptyState(title, detail) {
  return `
    <div class="empty-state">
      <div>
        <strong>${title}</strong>
        ${detail ? `<span>${detail}</span>` : ""}
      </div>
    </div>
  `;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, value) {
  return new Date(date.getFullYear(), date.getMonth() + value, 1);
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sortNewest(a, b) {
  return new Date(b.createdAt) - new Date(a.createdAt);
}

function formatCoordsShort(coords) {
  if (!coords) return "";
  return `GPS ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`;
}

function formatCoordsDetail(coords) {
  if (!coords) return "";
  const accuracy = coords.accuracy ? ` · ±${coords.accuracy}m` : "";
  return `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}${accuracy}`;
}

function gpsErrorMessage(error) {
  if (error.code === error.PERMISSION_DENIED) return "ไม่ได้รับอนุญาตใช้ตำแหน่ง";
  if (error.code === error.POSITION_UNAVAILABLE) return "อ่านตำแหน่งไม่ได้";
  if (error.code === error.TIMEOUT) return "GPS ใช้เวลานานเกินไป";
  return "GPS ไม่สำเร็จ";
}

function formatToday(date) {
  return new Intl.DateTimeFormat("th-TH", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatGroupDate(dateKey) {
  const today = toDateKey(new Date());
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);
  if (dateKey === today) return "วันนี้";
  if (dateKey === yesterdayKey) return "เมื่อวาน";
  return new Intl.DateTimeFormat("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateKey}T00:00:00`));
}

function formatTime(date) {
  return new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatFullDate(date) {
  return new Intl.DateTimeFormat("th-TH", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatMonth(date) {
  return new Intl.DateTimeFormat("th-TH", {
    month: "long",
    year: "numeric",
  }).format(date);
}
