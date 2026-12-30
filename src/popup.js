// Sub2AI Popup Controller (Bilingual: EN default, TH toggle)

const CHUNK_CHAR_LIMIT = 18000;
const I18N = window.SUB2AI_I18N;

const state = {
  lang: I18N.DEFAULT_LANG,
  tabId: null,
  platform: "unknown",
  videoId: "",
  title: "",
  url: "",
  tracks: [],
  segments: [],
  selectedTemplate: "summary",
  customPrompt: "",
  includeTimestamps: false,
  searchQuery: "",
  chunks: [],
  selectedChunkIndex: -1
};

// DOM Elements
const brandSubEl = document.getElementById("brandSub");
const platformBadge = document.getElementById("platformBadge");
const langBtn = document.getElementById("langBtn");
const refreshBtn = document.getElementById("refreshBtn");
const videoTitleEl = document.getElementById("videoTitle");
const statusMsgEl = document.getElementById("statusMsg");
const trackSelect = document.getElementById("trackSelect");
const timestampWrap = document.getElementById("timestampWrap");
const timestampToggle = document.getElementById("timestampToggle");
const timestampLabel = document.getElementById("timestampLabel");
const promptSectionTitle = document.getElementById("promptSectionTitle");
const templateListEl = document.getElementById("templateList");
const customPromptBox = document.getElementById("customPromptBox");
const customPromptInput = document.getElementById("customPromptInput");
const chunkSection = document.getElementById("chunkSection");
const chunkSectionTitle = document.getElementById("chunkSectionTitle");
const chunkInfo = document.getElementById("chunkInfo");
const chunkListEl = document.getElementById("chunkList");
const previewSectionTitle = document.getElementById("previewSectionTitle");
const searchInput = document.getElementById("searchInput");
const previewBox = document.getElementById("previewBox");
const statsBadge = document.getElementById("statsBadge");
const copyBtn = document.getElementById("copyBtn");
const copyBtnLabel = document.getElementById("copyBtnLabel");
const aiButtons = Array.from(document.querySelectorAll(".btn-ai"));
const supportLink = document.getElementById("supportLink");
const supportText = document.getElementById("supportText");
const toastEl = document.getElementById("toast");

let toastTimer = null;
let copyResetTimer = null;

function tr(key, vars) {
  return I18N.t(state.lang, key, vars);
}

function getTemplates() {
  return I18N.getStrings(state.lang).templates;
}

function normalizeTemplateId(id) {
  if (id === "summary_th") return "summary";
  if (id === "checklist_th") return "checklist";
  return id || "summary";
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2400);
}

function formatTime(ms) {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

function setStatus(msg) {
  if (!msg) {
    statusMsgEl.classList.add("hidden");
    statusMsgEl.textContent = "";
  } else {
    statusMsgEl.textContent = msg;
    statusMsgEl.classList.remove("hidden");
  }
}

function setPlatformBadge(platform) {
  platformBadge.className = "platform-badge";
  if (platform === "youtube") {
    platformBadge.classList.add("platform-youtube");
    platformBadge.textContent = "YouTube";
  } else if (platform === "facebook") {
    platformBadge.classList.add("platform-facebook");
    platformBadge.textContent = "Facebook";
  } else {
    platformBadge.classList.add("platform-unknown");
    platformBadge.textContent = tr("unsupported");
  }
}

function applyStaticLanguage() {
  document.documentElement.lang = state.lang;
  brandSubEl.textContent = tr("brandSubPopup");
  langBtn.textContent = state.lang === "en" ? "EN" : "ไทย";
  langBtn.title = tr("langToggleTitle");
  refreshBtn.title = tr("refreshTitle");
  timestampWrap.title = tr("timestampsTitle");
  timestampLabel.textContent = tr("timestamps");
  promptSectionTitle.textContent = tr("promptSectionTitle");
  customPromptInput.placeholder = tr("customPromptPlaceholder");
  chunkSectionTitle.textContent = tr("chunkSectionTitle");
  previewSectionTitle.textContent = tr("previewTitle");
  searchInput.placeholder = tr("searchPlaceholder");
  if (!copyBtn.classList.contains("copied")) {
    copyBtnLabel.textContent = tr("copyBtn");
  }
  supportLink.title = tr("supportTitle");
  supportText.textContent = tr("supportText");
  setPlatformBadge(state.platform);
  renderTemplates();
  updatePreviewAndStats();
}

function getFormattedTranscript(segments) {
  if (!segments || segments.length === 0) return "";
  if (state.includeTimestamps) {
    return segments.map((s) => `[${formatTime(s.startMs)}] ${s.text}`).join("\n");
  }
  return segments.map((s) => s.text).join(" ");
}

function computeChunks(fullText) {
  if (!fullText || fullText.length <= CHUNK_CHAR_LIMIT) {
    return [fullText];
  }
  const chunks = [];
  let start = 0;
  while (start < fullText.length) {
    let end = Math.min(start + CHUNK_CHAR_LIMIT, fullText.length);
    if (end < fullText.length) {
      const lastBreak = Math.max(
        fullText.lastIndexOf("\n", end),
        fullText.lastIndexOf(" ", end)
      );
      if (lastBreak > start + CHUNK_CHAR_LIMIT * 0.7) {
        end = lastBreak;
      }
    }
    chunks.push(fullText.slice(start, end).trim());
    start = end;
  }
  return chunks;
}

function getActivePromptHeader() {
  if (state.selectedTemplate === "raw_only") return "";
  if (state.selectedTemplate === "custom") {
    return (state.customPrompt || "").trim();
  }
  const tpl = getTemplates().find((t) => t.id === state.selectedTemplate);
  return tpl ? tpl.prompt : "";
}

function buildFinalOutput() {
  const fullTranscript = getFormattedTranscript(state.segments);
  if (!fullTranscript) return "";

  const isChunked = state.chunks.length > 1 && state.selectedChunkIndex >= 0;
  const body = isChunked ? state.chunks[state.selectedChunkIndex] : fullTranscript;
  const header = getActivePromptHeader();

  if (!header) {
    return body;
  }

  const partLabel = isChunked
    ? `\n${tr("partLabel", { i: state.selectedChunkIndex + 1, n: state.chunks.length })}`
    : "";

  return `${header}${partLabel}\n\n${tr("videoTitleLabel")}: ${state.title}\n${tr("videoLinkLabel")}: ${state.url}\n\n---\n${body}`;
}

function renderTemplates() {
  templateListEl.innerHTML = "";
  for (const tpl of getTemplates()) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `template-btn${state.selectedTemplate === tpl.id ? " active" : ""}`;
    btn.textContent = tpl.label;
    btn.addEventListener("click", () => {
      state.selectedTemplate = tpl.id;
      chrome.storage.local.set({ sub2ai_template: tpl.id });
      renderTemplates();
      updatePreviewAndStats();
    });
    templateListEl.appendChild(btn);
  }
  customPromptBox.classList.toggle("hidden", state.selectedTemplate !== "custom");
}

function renderChunks() {
  if (state.chunks.length <= 1) {
    chunkSection.classList.add("hidden");
    state.selectedChunkIndex = -1;
    return;
  }

  chunkSection.classList.remove("hidden");
  chunkInfo.textContent = tr("chunkPartsInfo", { n: state.chunks.length });
  chunkListEl.innerHTML = "";

  const allBtn = document.createElement("button");
  allBtn.type = "button";
  allBtn.className = `chunk-btn${state.selectedChunkIndex === -1 ? " active" : ""}`;
  allBtn.textContent = tr("chunkAll");
  allBtn.addEventListener("click", () => {
    state.selectedChunkIndex = -1;
    renderChunks();
    updatePreviewAndStats();
  });
  chunkListEl.appendChild(allBtn);

  state.chunks.forEach((_chunk, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chunk-btn${state.selectedChunkIndex === idx ? " active" : ""}`;
    btn.textContent = tr("chunkPart", { n: idx + 1 });
    btn.addEventListener("click", () => {
      state.selectedChunkIndex = idx;
      renderChunks();
      updatePreviewAndStats();
    });
    chunkListEl.appendChild(btn);
  });
}

function updatePreviewAndStats() {
  const hasSegments = state.segments.length > 0;
  copyBtn.disabled = !hasSegments;
  aiButtons.forEach((b) => (b.disabled = !hasSegments));
  searchInput.disabled = !hasSegments;

  if (!hasSegments) {
    statsBadge.textContent = tr("zeroChars");
    chunkSection.classList.add("hidden");
    previewBox.innerHTML = `<div class="preview-empty">${tr("emptySubs")}</div>`;
    return;
  }

  const fullTranscript = getFormattedTranscript(state.segments);
  state.chunks = computeChunks(fullTranscript);
  if (state.selectedChunkIndex >= state.chunks.length) {
    state.selectedChunkIndex = -1;
  }
  renderChunks();

  let previewSegments = state.segments;
  const q = state.searchQuery.trim().toLowerCase();
  if (q) {
    previewSegments = state.segments.filter((s) => s.text.toLowerCase().includes(q));
  }

  const previewText = q
    ? getFormattedTranscript(previewSegments)
    : state.selectedChunkIndex >= 0
    ? state.chunks[state.selectedChunkIndex]
    : fullTranscript;

  previewBox.textContent = previewText || tr("searchNoMatch");

  const finalText = buildFinalOutput();
  const estTokens = Math.ceil(finalText.length / 3.5);
  statsBadge.textContent = tr("charsCount", {
    chars: finalText.length.toLocaleString(),
    tokens: estTokens.toLocaleString()
  });
}

async function loadSelectedTrack() {
  const selectedId = trackSelect.value;
  const track = state.tracks.find((t) => t.id === selectedId);
  if (!track || !state.tabId) {
    state.segments = [];
    updatePreviewAndStats();
    return;
  }

  previewBox.innerHTML = `<div class="skeleton-wrap"><div class="skeleton-line w-90"></div><div class="skeleton-line w-75"></div><div class="skeleton-line w-85"></div></div>`;
  try {
    const res = await chrome.tabs.sendMessage(state.tabId, {
      type: "FETCH_TRACK",
      trackId: track.id,
      videoId: state.videoId || "",
      languageCode: track.languageCode || "",
      isAuto: Boolean(track.isAuto),
      baseUrl: track.baseUrl || ""
    });
    if (res?.ok && Array.isArray(res.segments) && res.segments.length > 0) {
      state.segments = res.segments;
      setStatus("");
    } else {
      state.segments = [];
      setStatus(tr("hintLoadFailed"));
    }
  } catch (_) {
    state.segments = [];
    setStatus(tr("hintConnectionFailed"));
  }
  updatePreviewAndStats();
}

async function loadActiveTabInfo() {
  setStatus("");
  state.segments = [];
  state.tracks = [];
  trackSelect.innerHTML = `<option value="">${tr("searchingSubs")}</option>`;
  trackSelect.disabled = true;
  updatePreviewAndStats();

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      videoTitleEl.textContent = tr("unsupported");
      setPlatformBadge("unknown");
      return;
    }

    state.tabId = tab.id;
    const url = tab.url || "";
    const isSupported = url.includes("youtube.com") || url.includes("facebook.com");

    if (!isSupported) {
      state.platform = "unknown";
      setPlatformBadge("unknown");
      videoTitleEl.textContent = tab.title || tr("unsupported");
      setStatus(tr("hintOpenVideo"));
      trackSelect.innerHTML = `<option value="">${tr("unsupportedPageOpt")}</option>`;
      return;
    }

    const res = await chrome.tabs.sendMessage(tab.id, { type: "GET_SUBTITLE_INFO" });
    if (!res?.ok || !res.data) {
      throw new Error("No response from content script");
    }

    const info = res.data;
    state.platform = info.platform;
    state.videoId = info.videoId || "";
    state.title = info.title || tab.title || "";
    state.url = info.url || url;
    state.tracks = info.tracks || [];

    setPlatformBadge(info.platform);
    videoTitleEl.textContent = state.title;

    if (state.tracks.length === 0) {
      trackSelect.innerHTML = `<option value="">${tr("noSubsFoundOpt")}</option>`;
      trackSelect.disabled = true;
      const hintKey =
        info.platform === "facebook"
          ? "hintFbNoSubs"
          : info.hasVideo
          ? "hintYtNoSubs"
          : "hintYtNoVideo";
      setStatus(tr(hintKey));
      updatePreviewAndStats();
      return;
    }

    trackSelect.innerHTML = "";
    state.tracks.forEach((t) => {
      const opt = document.createElement("option");
      opt.value = t.id;
      opt.textContent = t.name;
      trackSelect.appendChild(opt);
    });
    trackSelect.disabled = false;

    const preferred =
      state.tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith(state.lang)) ||
      state.tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith("en")) ||
      state.tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith("th")) ||
      state.tracks[0];
    if (preferred) {
      trackSelect.value = preferred.id;
    }

    await loadSelectedTrack();
  } catch (_) {
    state.platform = "unknown";
    setPlatformBadge("unknown");
    videoTitleEl.textContent = tr("refreshPageOpt");
    setStatus(tr("hintConnectionFailed"));
    trackSelect.innerHTML = `<option value="">${tr("refreshPageOpt")}</option>`;
  }
}

async function copyFinalText() {
  const output = buildFinalOutput();
  if (!output) return false;
  await navigator.clipboard.writeText(output);
  return true;
}

// Event Listeners
langBtn.addEventListener("click", () => {
  state.lang = state.lang === "en" ? "th" : "en";
  chrome.storage.local.set({ sub2ai_lang: state.lang });
  applyStaticLanguage();
});

refreshBtn.addEventListener("click", loadActiveTabInfo);
trackSelect.addEventListener("change", loadSelectedTrack);

timestampToggle.addEventListener("change", () => {
  state.includeTimestamps = timestampToggle.checked;
  chrome.storage.local.set({ sub2ai_timestamps: state.includeTimestamps });
  updatePreviewAndStats();
});

customPromptInput.addEventListener("input", () => {
  state.customPrompt = customPromptInput.value;
  chrome.storage.local.set({ sub2ai_custom_prompt: state.customPrompt });
  updatePreviewAndStats();
});

searchInput.addEventListener("input", () => {
  state.searchQuery = searchInput.value;
  updatePreviewAndStats();
});

copyBtn.addEventListener("click", async () => {
  try {
    const ok = await copyFinalText();
    if (ok) {
      copyBtn.classList.add("copied");
      copyBtnLabel.textContent = tr("copiedBtn");
      clearTimeout(copyResetTimer);
      copyResetTimer = setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtnLabel.textContent = tr("copyBtn");
      }, 1800);
      showToast(tr("toastCopied"));
    }
  } catch (_) {
    showToast(tr("toastCopyFailed"));
  }
});

aiButtons.forEach((btn) => {
  btn.addEventListener("click", async () => {
    const target = btn.getAttribute("data-ai");
    const output = buildFinalOutput();
    if (!output || !target) return;

    try {
      await navigator.clipboard.writeText(output);
      await chrome.runtime.sendMessage({
        type: "OPEN_AI_WITH_PROMPT",
        target,
        text: output
      });
      showToast(tr("toastOpeningAi", { ai: target.toUpperCase() }));
    } catch (_) {
      showToast(tr("toastAiFallback"));
    }
  });
});

// Initialize saved preferences & load active tab
(async function init() {
  const saved = await chrome.storage.local.get([
    "sub2ai_lang",
    "sub2ai_template",
    "sub2ai_custom_prompt",
    "sub2ai_timestamps"
  ]);
  state.lang = I18N.normalizeLang(saved.sub2ai_lang);
  if (saved.sub2ai_template) state.selectedTemplate = normalizeTemplateId(saved.sub2ai_template);
  if (typeof saved.sub2ai_custom_prompt === "string") {
    state.customPrompt = saved.sub2ai_custom_prompt;
    customPromptInput.value = state.customPrompt;
  }
  if (typeof saved.sub2ai_timestamps === "boolean") {
    state.includeTimestamps = saved.sub2ai_timestamps;
    timestampToggle.checked = state.includeTimestamps;
  }

  applyStaticLanguage();
  await loadActiveTabInfo();
})();
