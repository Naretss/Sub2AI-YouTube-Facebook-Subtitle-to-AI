// Sub2AI Content Script (YouTube & Facebook)
(() => {
  if (window.__SUB2AI_CONTENT_INSTALLED__) return;
  window.__SUB2AI_CONTENT_INSTALLED__ = true;

  const HOST = window.location.hostname;
  const PLATFORM = HOST.includes("youtube.com")
    ? "youtube"
    : HOST.includes("facebook.com")
    ? "facebook"
    : "unknown";

  // Store captured Facebook subtitles in this tab
  const fbCapturedMap = new Map();
  let lastUrl = window.location.href;

  // Listen for live Facebook subtitle captures from MAIN world
  if (PLATFORM === "facebook") {
    window.addEventListener("message", (event) => {
      if (event.source !== window) return;
      if (event.data?.type === "SUB2AI_FB_SUBTITLE_CAPTURED" && event.data.payload) {
        const entry = event.data.payload;
        fbCapturedMap.set(entry.id, entry);
        updateFloatingBadge();
      }
    });
  }

  // ---------- Utility Parsers ----------

  function decodeHtmlEntities(str) {
    if (!str) return "";
    const txt = document.createElement("textarea");
    txt.innerHTML = str;
    return txt.value;
  }

  function cleanCaptionText(text) {
    return decodeHtmlEntities(String(text || ""))
      .replace(/<[^>]+>/g, " ")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseTimestampToMs(ts) {
    const clean = ts.trim().replace(",", ".");
    const parts = clean.split(":").map(Number);
    if (parts.some((n) => Number.isNaN(n))) return 0;
    if (parts.length === 3) {
      return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000);
    }
    if (parts.length === 2) {
      return Math.round((parts[0] * 60 + parts[1]) * 1000);
    }
    return Math.round(parts[0] * 1000);
  }

  function parseVttOrSrt(raw) {
    const lines = String(raw || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
    const segments = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i].trim();
      const tsMatch = line.match(
        /(\d{1,2}:)?\d{2}:\d{2}[,.]\d{3}\s*-->\s*(\d{1,2}:)?\d{2}:\d{2}[,.]\d{3}/
      );
      if (tsMatch) {
        const startStr = line.split("-->")[0].trim();
        const startMs = parseTimestampToMs(startStr);
        i++;
        const textLines = [];
        while (i < lines.length && lines[i].trim() !== "") {
          textLines.push(lines[i].trim());
          i++;
        }
        const text = cleanCaptionText(textLines.join(" "));
        if (text) {
          // Deduplicate consecutive identical cues (common in rolling captions)
          if (segments.length === 0 || segments[segments.length - 1].text !== text) {
            segments.push({ startMs, text });
          }
        }
      } else {
        i++;
      }
    }
    return segments;
  }

  function parseXmlCaptions(raw) {
    const segments = [];
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(raw, "text/xml");

      // YouTube XML (<text start="1.23" dur="2.0">)
      const textNodes = doc.querySelectorAll("text");
      if (textNodes.length > 0) {
        textNodes.forEach((node) => {
          const startSec = parseFloat(node.getAttribute("start") || "0");
          const text = cleanCaptionText(node.textContent || "");
          if (text) {
            segments.push({ startMs: Math.round(startSec * 1000), text });
          }
        });
        return segments;
      }

      // TTML (<p begin="00:00:01.000">)
      const pNodes = doc.querySelectorAll("p");
      pNodes.forEach((node) => {
        const begin = node.getAttribute("begin") || "0";
        const startMs = begin.includes(":")
          ? parseTimestampToMs(begin)
          : Math.round(parseFloat(begin) * 1000);
        const text = cleanCaptionText(node.textContent || "");
        if (text) {
          segments.push({ startMs: Number.isNaN(startMs) ? 0 : startMs, text });
        }
      });
    } catch (_) {
      // ignore
    }
    return segments;
  }

  function parseYouTubeJson3(json) {
    const segments = [];
    const events = json?.events || [];
    for (const ev of events) {
      if (!Array.isArray(ev.segs)) continue;
      const rawText = ev.segs.map((s) => s.utf8 || "").join("");
      const text = cleanCaptionText(rawText);
      if (!text || text === "\n") continue;
      const startMs = typeof ev.tStartMs === "number" ? ev.tStartMs : 0;
      if (segments.length === 0 || segments[segments.length - 1].text !== text) {
        segments.push({ startMs, text });
      }
    }
    return segments;
  }

  // ---------- YouTube Extraction ----------

  function requestYouTubePageData() {
    return new Promise((resolve) => {
      const requestId = `yt_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        resolve(null);
      }, 1500);

      function onMsg(event) {
        if (event.source !== window) return;
        if (event.data?.type === "SUB2AI_YT_RESPONSE" && event.data.requestId === requestId) {
          clearTimeout(timer);
          window.removeEventListener("message", onMsg);
          resolve(event.data.payload);
        }
      }

      window.addEventListener("message", onMsg);
      window.postMessage({ type: "SUB2AI_YT_REQUEST", requestId }, "*");
    });
  }

  async function fetchYouTubeFallbackTracks(videoId) {
    if (!videoId) return { title: document.title, tracks: [] };
    try {
      const res = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
        credentials: "include"
      });
      const html = await res.text();
      const marker = "ytInitialPlayerResponse = ";
      const idx = html.indexOf(marker);
      if (idx === -1) return { title: document.title, tracks: [] };

      // Extract balanced JSON object
      let start = html.indexOf("{", idx + marker.length);
      if (start === -1) return { title: document.title, tracks: [] };
      let depth = 0;
      let inStr = false;
      let escaped = false;
      let end = -1;
      for (let i = start; i < html.length; i++) {
        const ch = html[i];
        if (inStr) {
          if (escaped) {
            escaped = false;
          } else if (ch === "\\") {
            escaped = true;
          } else if (ch === '"') {
            inStr = false;
          }
        } else {
          if (ch === '"') inStr = true;
          else if (ch === "{") depth++;
          else if (ch === "}") {
            depth--;
            if (depth === 0) {
              end = i + 1;
              break;
            }
          }
        }
      }
      if (end === -1) return { title: document.title, tracks: [] };
      const parsed = JSON.parse(html.slice(start, end));
      const rawTracks = parsed?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
      const tracks = rawTracks.map((t, index) => ({
        id: `${t.languageCode || "unk"}_${t.kind || "manual"}_${index}`,
        languageCode: t.languageCode || "",
        name:
          t?.name?.simpleText ||
          (Array.isArray(t?.name?.runs) ? t.name.runs.map((r) => r.text).join("") : "") ||
          t?.languageCode ||
          `Track ${index + 1}`,
        isAuto: t.kind === "asr",
        baseUrl: t.baseUrl || ""
      }));
      return {
        title: parsed?.videoDetails?.title || document.title.replace(/\s*-\s*YouTube$/, "").trim(),
        tracks
      };
    } catch (_) {
      return { title: document.title, tracks: [] };
    }
  }

  async function getYouTubeInfo() {
    const pageData = await requestYouTubePageData();
    const urlParams = new URLSearchParams(window.location.search);
    const videoId =
      urlParams.get("v") ||
      (window.location.pathname.startsWith("/shorts/")
        ? window.location.pathname.split("/shorts/")[1]?.split("/")[0]
        : "") ||
      pageData?.videoId ||
      "";

    if (!videoId) {
      return {
        platform: "youtube",
        hasVideo: false,
        title: document.title,
        url: window.location.href,
        tracks: [],
        hint: "กรุณาเปิดหน้าวิดีโอ YouTube (Watch หรือ Shorts) ก่อนใช้งาน"
      };
    }

    let title = pageData?.title || document.title.replace(/\s*-\s*YouTube$/, "").trim();
    let tracks = pageData?.tracks || [];

    if (tracks.length === 0) {
      const fb = await fetchYouTubeFallbackTracks(videoId);
      if (fb.tracks.length > 0) {
        tracks = fb.tracks;
        title = fb.title || title;
      }
    }

    return {
      platform: "youtube",
      hasVideo: true,
      videoId,
      title,
      url: window.location.href,
      tracks: tracks.map((t) => {
        const alreadyAutoLabel = /auto-generated|อัตโนมัติ/i.test(t.name || "");
        return {
          id: t.id,
          languageCode: t.languageCode,
          name: t.isAuto && !alreadyAutoLabel ? `${t.name} (อัตโนมัติ)` : t.name,
          isAuto: t.isAuto,
          baseUrl: t.baseUrl
        };
      }),
      hint: tracks.length === 0 ? "ไม่พบซับไตเติลในคลิปนี้ (เจ้าของคลิปอาจปิดซับไว้)" : ""
    };
  }

  function parseRawCaptionPayload(rawText) {
    if (!rawText || typeof rawText !== "string") return [];
    const trimmed = rawText.trimStart();
    if (trimmed.startsWith("{")) {
      try {
        return parseYouTubeJson3(JSON.parse(trimmed));
      } catch (_) {
        return [];
      }
    }
    if (trimmed.startsWith("<")) {
      return parseXmlCaptions(trimmed);
    }
    return parseVttOrSrt(trimmed);
  }

  function requestYouTubeTrackFromMainWorld(trackMeta) {
    return new Promise((resolve) => {
      const requestId = `yt_fetch_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        resolve(null);
      }, 6500);

      function onMsg(event) {
        if (event.source !== window) return;
        if (
          event.data?.type === "SUB2AI_YT_FETCH_TRACK_RESPONSE" &&
          event.data.requestId === requestId
        ) {
          clearTimeout(timer);
          window.removeEventListener("message", onMsg);
          resolve(event.data.payload || null);
        }
      }

      window.addEventListener("message", onMsg);
      window.postMessage(
        {
          type: "SUB2AI_YT_FETCH_TRACK",
          requestId,
          videoId: trackMeta.videoId || "",
          languageCode: trackMeta.languageCode || "",
          isAuto: Boolean(trackMeta.isAuto),
          baseUrl: trackMeta.baseUrl || ""
        },
        "*"
      );
    });
  }

  async function fetchYouTubeSegments(trackMeta) {
    // 1. Ask MAIN-world helper (uses intercepted player timedtext, POT-signed fetch, player trigger, or Innertube get_transcript)
    const mainResult = await requestYouTubeTrackFromMainWorld(trackMeta);
    if (mainResult?.segments && mainResult.segments.length > 0) {
      return mainResult.segments;
    }
    if (mainResult?.rawText) {
      const segs = parseRawCaptionPayload(mainResult.rawText);
      if (segs.length > 0) return segs;
    }

    // 2. Fallback direct fetch from content script
    const baseUrl = trackMeta?.baseUrl;
    if (!baseUrl) return [];
    try {
      const jsonUrl = baseUrl.includes("fmt=")
        ? baseUrl.replace(/fmt=[^&]+/, "fmt=json3")
        : `${baseUrl}&fmt=json3`;
      const res = await fetch(jsonUrl, { credentials: "include" });
      if (res.ok) {
        const text = await res.text();
        const segs = parseRawCaptionPayload(text);
        if (segs.length > 0) return segs;
      }
    } catch (_) {
      // ignore
    }

    try {
      const res = await fetch(baseUrl, { credentials: "include" });
      if (res.ok) {
        const text = await res.text();
        const segs = parseRawCaptionPayload(text);
        if (segs.length > 0) return segs;
      }
    } catch (_) {
      // ignore
    }

    return [];
  }

  // ---------- Facebook Extraction ----------

  function requestFacebookPageData() {
    return new Promise((resolve) => {
      const requestId = `fb_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        resolve({ tracks: [], domTracks: [] });
      }, 1500);

      function onMsg(event) {
        if (event.source !== window) return;
        if (event.data?.type === "SUB2AI_FB_RESPONSE" && event.data.requestId === requestId) {
          clearTimeout(timer);
          window.removeEventListener("message", onMsg);
          resolve(event.data.payload || { tracks: [], domTracks: [] });
        }
      }

      window.addEventListener("message", onMsg);
      window.postMessage({ type: "SUB2AI_FB_REQUEST", requestId }, "*");
    });
  }

  async function getFacebookInfo() {
    const pageData = await requestFacebookPageData();
    const merged = new Map(fbCapturedMap);
    for (const t of pageData.tracks || []) {
      merged.set(t.id, t);
    }

    const tracks = [];
    // Newest captured first (most likely the video currently playing)
    const sortedNet = Array.from(merged.values()).sort((a, b) => (b.capturedAt || 0) - (a.capturedAt || 0));
    sortedNet.forEach((t, idx) => {
      tracks.push({
        id: t.id,
        languageCode: t.languageCode || "auto",
        name: idx === 0 ? `${t.name} (ล่าสุด)` : t.name,
        source: "network",
        content: t.content
      });
    });

    for (const dt of pageData.domTracks || []) {
      tracks.push({
        id: dt.id,
        languageCode: dt.languageCode || "auto",
        name: `${dt.name} (Player)`,
        source: "dom",
        cues: dt.cues
      });
    }

    const hasVideo = Boolean(document.querySelector("video"));
    const title =
      document.querySelector('meta[property="og:title"]')?.getAttribute("content") ||
      document.title.replace(/^\(\d+\)\s*/, "").replace(/\s*\|\s*Facebook$/, "").trim() ||
      "Facebook Video";

    return {
      platform: "facebook",
      hasVideo,
      title,
      url: window.location.href,
      tracks: tracks.map((t) => ({
        id: t.id,
        languageCode: t.languageCode,
        name: t.name,
        source: t.source
      })),
      _rawTracks: tracks,
      hint:
        tracks.length === 0
          ? "ยังจับซับไม่พบ — ลองกดเล่นวิดีโอและเปิดปุ่ม CC (คำบรรยาย) บนคลิป Facebook แล้วกดรีเฟรชในหน้าต่างนี้อีกครั้ง"
          : ""
    };
  }

  async function fetchFacebookSegments(trackId) {
    const info = await getFacebookInfo();
    const track = (info._rawTracks || []).find((t) => t.id === trackId);
    if (!track) return [];
    if (track.source === "dom" && Array.isArray(track.cues)) {
      return track.cues;
    }
    if (track.content) {
      const trimmed = track.content.trimStart();
      if (trimmed.startsWith("<")) {
        return parseXmlCaptions(track.content);
      }
      return parseVttOrSrt(track.content);
    }
    return [];
  }

  // ---------- Floating Quick Button on Video Pages ----------

  let floatingBtn = null;

  function showToast(msg) {
    const existing = document.getElementById("sub2ai-toast");
    if (existing) existing.remove();
    const el = document.createElement("div");
    el.id = "sub2ai-toast";
    el.className = "sub2ai-toast";
    el.textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("sub2ai-toast-show"));
    setTimeout(() => {
      el.classList.remove("sub2ai-toast-show");
      setTimeout(() => el.remove(), 300);
    }, 2600);
  }

  function isVideoPage() {
    // Sync language changes live between Popup and Right Sidebar Panel
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.sub2ai_lang && I18N) {
      panelState.lang = I18N.normalizeLang(changes.sub2ai_lang.newValue);
      const panel = document.getElementById("sub2ai-yt-panel");
      if (panel) applyPanelLanguage(panel);
    }
  });

  if (PLATFORM === "youtube") {
      return window.location.pathname === "/watch" || window.location.pathname.startsWith("/shorts/");
    }
    if (PLATFORM === "facebook") {
      return Boolean(document.querySelector("video"));
    }
    return false;
  }

  function updateFloatingBadge() {
    if (!floatingBtn) return;
    const badge = floatingBtn.querySelector(".sub2ai-fab-badge");
    if (!badge) return;
    if (PLATFORM === "facebook") {
      const count = fbCapturedMap.size;
      badge.textContent = count > 0 ? String(count) : "";
      badge.style.display = count > 0 ? "inline-flex" : "none";
    } else {
      badge.style.display = "none";
    }
  }

  async function quickCopyAction() {
    try {
      let segments = [];
      let title = document.title;

      // Sync language changes live between Popup and Right Sidebar Panel
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.sub2ai_lang && I18N) {
      panelState.lang = I18N.normalizeLang(changes.sub2ai_lang.newValue);
      const panel = document.getElementById("sub2ai-yt-panel");
      if (panel) applyPanelLanguage(panel);
    }
  });

  if (PLATFORM === "youtube") {
        const info = await getYouTubeInfo();
        title = info.title;
        if (!info.tracks.length) {
          showToast("ไม่พบซับไตเติลในคลิปนี้");
          return;
        }
        // Prefer Thai, then English, then first track
        const preferred =
          info.tracks.find((t) => t.languageCode.startsWith("th")) ||
          info.tracks.find((t) => t.languageCode.startsWith("en")) ||
          info.tracks[0];
        segments = await fetchYouTubeSegments({
          videoId: info.videoId,
          languageCode: preferred.languageCode,
          isAuto: preferred.isAuto,
          baseUrl: preferred.baseUrl
        });
      } else if (PLATFORM === "facebook") {
        const info = await getFacebookInfo();
        title = info.title;
        if (!info.tracks.length) {
          showToast("ยังจับซับไม่พบ ลองเปิดปุ่ม CC บนคลิปก่อนครับ");
          return;
        }
        segments = await fetchFacebookSegments(info.tracks[0].id);
      }

      if (!segments.length) {
        showToast("ดึงข้อความซับไม่สำเร็จ ลองเปิดเมนู Sub2AI ด้านบน");
        return;
      }

      const transcript = segments.map((s) => s.text).join(" ");
      const output = `ช่วยสรุปใจความสำคัญจากคลิปนี้เป็นภาษาไทยให้หน่อย ขอเป็นหัวข้อสั้นๆ อ่านง่าย พร้อมประเด็นสำคัญที่นำไปใช้ได้จริง\n\nชื่อคลิป: ${title}\nลิงก์: ${window.location.href}\n\n---\n${transcript}`;

      await navigator.clipboard.writeText(output);
      showToast(`คัดลอกซับ + Prompt แล้ว (${segments.length} ท่อน) วางใน AI ได้เลย!`);
    } catch (err) {
      showToast("คัดลอกไม่สำเร็จ ลองคลิกไอคอน Sub2AI บนแถบเครื่องมือแทน");
    }
  }

  function ensureFloatingButton() {
    // On YouTube /watch pages, we show the full right-sidebar panel instead of the floating button
    const hasRightPanel =
      PLATFORM === "youtube" &&
      window.location.pathname === "/watch" &&
      Boolean(document.getElementById("sub2ai-yt-panel"));
    const shouldShow = isVideoPage() && !hasRightPanel;

    if (!shouldShow) {
      if (floatingBtn) {
        floatingBtn.remove();
        floatingBtn = null;
      }
      return;
    }

    if (floatingBtn && document.body.contains(floatingBtn)) {
      updateFloatingBadge();
      return;
    }

    const btn = document.createElement("button");
    btn.id = "sub2ai-fab";
    btn.className = "sub2ai-fab";
    btn.type = "button";
    btn.title = "Sub2AI: กดเพื่อคัดลอกซับ + Prompt ไปวางใน AI ทันที (หรือคลิกไอคอนด้านบนเพื่อเลือกตัวเลือกเพิ่ม)";
    btn.innerHTML = `<span class="sub2ai-fab-icon">CC</span><span class="sub2ai-fab-text">Copy to AI</span><span class="sub2ai-fab-badge" style="display:none"></span>`;
    btn.addEventListener("click", quickCopyAction);
    document.body.appendChild(btn);
    floatingBtn = btn;
    updateFloatingBadge();
  }

  // ---------- YouTube Right Sidebar Embedded Panel ----------

  const I18N = window.SUB2AI_I18N;
  const PANEL_CHUNK_LIMIT = 18000;

  const panelState = {
    lang: I18N ? I18N.DEFAULT_LANG : "en",
    mountedVideoId: "",
    videoId: "",
    title: "",
    url: "",
    tracks: [],
    segments: [],
    selectedTemplate: "summary",
    customPrompt: "",
    includeTimestamps: false,
    collapsed: false,
    searchQuery: "",
    chunks: [],
    selectedChunkIndex: -1,
    loading: false,
    prefsLoaded: false
  };

  function pTr(key, vars) {
    return I18N ? I18N.t(panelState.lang, key, vars) : key;
  }

  function pTemplates() {
    return I18N ? I18N.getStrings(panelState.lang).templates : [];
  }

  function pNormalizeTemplate(id) {
    if (id === "summary_th") return "summary";
    if (id === "checklist_th") return "checklist";
    return id || "summary";
  }

  function panelFormatTime(ms) {
    const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function panelGetFormattedText(segments) {
    if (!segments || !segments.length) return "";
    if (panelState.includeTimestamps) {
      return segments.map((s) => `[${panelFormatTime(s.startMs)}] ${s.text}`).join("\n");
    }
    return segments.map((s) => s.text).join(" ");
  }

  function panelComputeChunks(fullText) {
    if (!fullText || fullText.length <= PANEL_CHUNK_LIMIT) return [fullText];
    const chunks = [];
    let start = 0;
    while (start < fullText.length) {
      let end = Math.min(start + PANEL_CHUNK_LIMIT, fullText.length);
      if (end < fullText.length) {
        const lastBreak = Math.max(
          fullText.lastIndexOf("\n", end),
          fullText.lastIndexOf(" ", end)
        );
        if (lastBreak > start + PANEL_CHUNK_LIMIT * 0.7) {
          end = lastBreak;
        }
      }
      chunks.push(fullText.slice(start, end).trim());
      start = end;
    }
    return chunks;
  }

  function panelBuildFinalOutput() {
    const fullText = panelGetFormattedText(panelState.segments);
    if (!fullText) return "";

    const isChunked = panelState.chunks.length > 1 && panelState.selectedChunkIndex >= 0;
    const body = isChunked ? panelState.chunks[panelState.selectedChunkIndex] : fullText;

    let header = "";
    if (panelState.selectedTemplate === "custom") {
      header = (panelState.customPrompt || "").trim();
    } else if (panelState.selectedTemplate !== "raw_only") {
      const tpl = pTemplates().find((t) => t.id === panelState.selectedTemplate);
      header = tpl ? tpl.prompt : "";
    }

    if (!header) return body;
    const partLabel = isChunked
      ? `\n${pTr("partLabel", { i: panelState.selectedChunkIndex + 1, n: panelState.chunks.length })}`
      : "";
    return `${header}${partLabel}\n\n${pTr("videoTitleLabel")}: ${panelState.title}\n${pTr("videoLinkLabel")}: ${panelState.url}\n\n---\n${body}`;
  }

  async function loadPanelPrefs() {
    if (panelState.prefsLoaded) return;
    panelState.prefsLoaded = true;
    try {
      const saved = await chrome.storage.local.get([
        "sub2ai_lang",
        "sub2ai_template",
        "sub2ai_custom_prompt",
        "sub2ai_timestamps",
        "sub2ai_panel_collapsed"
      ]);
      if (I18N) panelState.lang = I18N.normalizeLang(saved.sub2ai_lang);
      if (saved.sub2ai_template) panelState.selectedTemplate = pNormalizeTemplate(saved.sub2ai_template);
      if (typeof saved.sub2ai_custom_prompt === "string") panelState.customPrompt = saved.sub2ai_custom_prompt;
      if (typeof saved.sub2ai_timestamps === "boolean") panelState.includeTimestamps = saved.sub2ai_timestamps;
      if (typeof saved.sub2ai_panel_collapsed === "boolean") panelState.collapsed = saved.sub2ai_panel_collapsed;
    } catch (_) {
      // ignore
    }
  }

  function seekYouTubeVideo(ms) {
    const video = document.querySelector("video.html5-main-video") || document.querySelector("video");
    if (video) {
      video.currentTime = Math.max(0, (ms || 0) / 1000);
      video.play().catch(() => {});
    }
  }

  function createYouTubeSidebarPanel() {
    const panel = document.createElement("aside");
    panel.id = "sub2ai-yt-panel";
    panel.className = "sub2ai-panel";
    panel.innerHTML = `
      <div class="sub2ai-p-header">
        <div class="sub2ai-p-brand">
          <span class="sub2ai-p-badge" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="3"/>
              <path d="M10 9.5a2.5 2.5 0 0 0-3.5 0 2.5 2.5 0 0 0 0 5 2.5 2.5 0 0 0 3.5 0"/>
              <path d="M17.5 9.5a2.5 2.5 0 0 0-3.5 0 2.5 2.5 0 0 0 0 5 2.5 2.5 0 0 0 3.5 0"/>
            </svg>
          </span>
          <div>
            <div class="sub2ai-p-title">Sub2AI</div>
            <div class="sub2ai-p-sub" data-role="brandSub">YouTube Subtitle to AI</div>
          </div>
        </div>
        <div class="sub2ai-p-hactions">
          <button type="button" class="sub2ai-p-langbtn" data-role="langBtn" title="Switch language (EN / TH)">EN</button>
          <button type="button" class="sub2ai-p-iconbtn" data-role="refresh" title="Refresh subtitles" aria-label="Refresh subtitles">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 1 1-2.64-6.36"/>
              <path d="M21 3v6h-6"/>
            </svg>
          </button>
          <button type="button" class="sub2ai-p-iconbtn" data-role="toggle" title="พับ/กางกล่อง" aria-label="พับหรือกางกล่อง">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="sub2ai-p-body" data-role="body">
        <div class="sub2ai-p-status sub2ai-p-hidden" data-role="status"></div>

        <div class="sub2ai-p-row">
          <div class="sub2ai-p-selwrap">
            <select class="sub2ai-p-select" data-role="track" aria-label="เลือกภาษาซับไตเติล" disabled>
              <option value="">กำลังค้นหาซับไตเติล...</option>
            </select>
            <svg class="sub2ai-p-selchev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6"/>
            </svg>
          </div>
          <label class="sub2ai-p-switch" data-role="tsWrap" title="Include [mm:ss] timestamps before each line">
            <input type="checkbox" data-role="ts" />
            <span class="sub2ai-p-swtrack" aria-hidden="true"><span class="sub2ai-p-swthumb"></span></span>
            <span class="sub2ai-p-swlabel" data-role="tsLabel">Timestamps</span>
          </label>
        </div>

        <div class="sub2ai-p-sec">
          <div class="sub2ai-p-sechead">
            <span data-role="promptTitle">AI Prompt</span>
            <span class="sub2ai-p-stats" data-role="stats">0 chars</span>
          </div>
          <div class="sub2ai-p-tplgrid" data-role="templates"></div>
          <textarea class="sub2ai-p-textarea sub2ai-p-hidden" data-role="customPrompt" rows="2" placeholder="Enter your custom prompt..."></textarea>
        </div>

        <div class="sub2ai-p-sec sub2ai-p-hidden" data-role="chunkSec">
          <div class="sub2ai-p-sechead">
            <span data-role="chunkTitle">Long video — Split parts</span>
            <span class="sub2ai-p-stats" data-role="chunkInfo"></span>
          </div>
          <div class="sub2ai-p-chunks" data-role="chunkList"></div>
        </div>

        <div class="sub2ai-p-sec">
          <div class="sub2ai-p-sechead">
            <span data-role="transcriptTitle">Transcript (click to seek)</span>
            <div class="sub2ai-p-searchwrap">
              <svg class="sub2ai-p-searchicon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8"/>
                <path d="m21 21-4.3-4.3"/>
              </svg>
              <input type="text" class="sub2ai-p-search" data-role="search" placeholder="Search..." disabled />
            </div>
          </div>
          <div class="sub2ai-p-transcript" data-role="transcript">
            <div class="sub2ai-p-empty">Loading subtitles...</div>
          </div>
        </div>

        <div class="sub2ai-p-actions">
          <button type="button" class="sub2ai-p-btnprimary" data-role="copy" disabled>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2"/>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            <span data-role="copyLabel">Copy Prompt + Subtitles</span>
          </button>
          <div class="sub2ai-p-airow">
            <button type="button" class="sub2ai-p-btnai" data-ai="chatgpt" disabled>
              <span class="sub2ai-p-dot sub2ai-dot-chatgpt" aria-hidden="true"></span>
              <span>ChatGPT</span>
            </button>
            <button type="button" class="sub2ai-p-btnai" data-ai="gemini" disabled>
              <span class="sub2ai-p-dot sub2ai-dot-gemini" aria-hidden="true"></span>
              <span>Gemini</span>
            </button>
            <button type="button" class="sub2ai-p-btnai" data-ai="claude" disabled>
              <span class="sub2ai-p-dot sub2ai-dot-claude" aria-hidden="true"></span>
              <span>Claude</span>
            </button>
          </div>
          <a
            class="sub2ai-p-support"
            data-role="supportLink"
            href="https://buymeacoffee.com/ceozeroday/membership"
            target="_blank"
            rel="noopener noreferrer"
            title="Support the developer on Buy Me a Coffee"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17 8h1a4 4 0 1 1 0 8h-1"/>
              <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/>
              <line x1="6" y1="2" x2="6" y2="4"/>
              <line x1="10" y1="2" x2="10" y2="4"/>
              <line x1="14" y1="2" x2="14" y2="4"/>
            </svg>
            <span data-role="supportText">Buy me a coffee</span>
          </a>
        </div>
      </div>
    `;

    // Wire up events
    const elLangBtn = panel.querySelector('[data-role="langBtn"]');
    const elRefresh = panel.querySelector('[data-role="refresh"]');
    const elToggle = panel.querySelector('[data-role="toggle"]');
    const elTrack = panel.querySelector('[data-role="track"]');
    const elTs = panel.querySelector('[data-role="ts"]');
    const elCustom = panel.querySelector('[data-role="customPrompt"]');
    const elSearch = panel.querySelector('[data-role="search"]');
    const elCopy = panel.querySelector('[data-role="copy"]');
    const aiBtns = panel.querySelectorAll("[data-ai]");

    elLangBtn.addEventListener("click", () => {
      panelState.lang = panelState.lang === "en" ? "th" : "en";
      chrome.storage.local.set({ sub2ai_lang: panelState.lang });
      applyPanelLanguage(panel);
    });

    elRefresh.addEventListener("click", () => loadYouTubePanelData(panel, true));

    elToggle.addEventListener("click", () => {
      panelState.collapsed = !panelState.collapsed;
      chrome.storage.local.set({ sub2ai_panel_collapsed: panelState.collapsed });
      syncPanelCollapsedUI(panel);
    });

    elTrack.addEventListener("change", () => loadYouTubePanelSelectedTrack(panel));

    elTs.addEventListener("change", () => {
      panelState.includeTimestamps = elTs.checked;
      chrome.storage.local.set({ sub2ai_timestamps: panelState.includeTimestamps });
      renderYouTubePanelContent(panel);
    });

    elCustom.addEventListener("input", () => {
      panelState.customPrompt = elCustom.value;
      chrome.storage.local.set({ sub2ai_custom_prompt: panelState.customPrompt });
      renderYouTubePanelStats(panel);
    });

    elSearch.addEventListener("input", () => {
      panelState.searchQuery = elSearch.value;
      renderYouTubePanelTranscript(panel);
    });

    let panelCopyTimer = null;
    elCopy.addEventListener("click", async () => {
      const output = panelBuildFinalOutput();
      if (!output) return;
      try {
        await navigator.clipboard.writeText(output);
        const lbl = panel.querySelector('[data-role="copyLabel"]');
        elCopy.classList.add("copied");
        if (lbl) lbl.textContent = pTr("copiedBtn");
        clearTimeout(panelCopyTimer);
        panelCopyTimer = setTimeout(() => {
          elCopy.classList.remove("copied");
          if (lbl) lbl.textContent = pTr("copyBtn");
        }, 1800);
        showToast(pTr("toastCopied"));
      } catch (_) {
        showToast(pTr("toastCopyFailed"));
      }
    });

    aiBtns.forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = btn.getAttribute("data-ai");
        const output = panelBuildFinalOutput();
        if (!output || !target) return;
        try {
          await navigator.clipboard.writeText(output);
          await chrome.runtime.sendMessage({
            type: "OPEN_AI_WITH_PROMPT",
            target,
            text: output
          });
          showToast(pTr("toastOpeningAi", { ai: target.toUpperCase() }));
        } catch (_) {
          showToast(pTr("toastAiFallback"));
        }
      });
    });

    return panel;
  }

  function applyPanelLanguage(panel) {
    if (!panel) return;
    const setTxt = (role, key) => {
      const el = panel.querySelector(`[data-role="${role}"]`);
      if (el) el.textContent = pTr(key);
    };
    const langBtn = panel.querySelector('[data-role="langBtn"]');
    if (langBtn) {
      langBtn.textContent = panelState.lang === "en" ? "EN" : "ไทย";
      langBtn.title = pTr("langToggleTitle");
    }
    setTxt("brandSub", "brandSubSidebar");
    setTxt("tsLabel", "timestamps");
    setTxt("promptTitle", "promptSectionTitle");
    setTxt("chunkTitle", "chunkSectionTitle");
    setTxt("transcriptTitle", "sidebarTranscriptTitle");
    setTxt("supportText", "supportText");
    const copyBtn = panel.querySelector('[data-role="copy"]');
    if (copyBtn && !copyBtn.classList.contains("copied")) {
      setTxt("copyLabel", "copyBtn");
    }
    const refreshBtn = panel.querySelector('[data-role="refresh"]');
    if (refreshBtn) refreshBtn.title = pTr("refreshTitle");
    const toggleBtn = panel.querySelector('[data-role="toggle"]');
    if (toggleBtn) toggleBtn.title = pTr("togglePanelTitle");
    const tsWrap = panel.querySelector('[data-role="tsWrap"]');
    if (tsWrap) tsWrap.title = pTr("timestampsTitle");
    const customEl = panel.querySelector('[data-role="customPrompt"]');
    if (customEl) customEl.placeholder = pTr("customPromptPlaceholder");
    const searchEl = panel.querySelector('[data-role="search"]');
    if (searchEl) searchEl.placeholder = pTr("searchPlaceholder");
    const supLink = panel.querySelector('[data-role="supportLink"]');
    if (supLink) supLink.title = pTr("supportTitle");

    renderYouTubePanelTemplates(panel);
    renderYouTubePanelContent(panel);
  }

  function syncPanelCollapsedUI(panel) {
    const body = panel.querySelector('[data-role="body"]');
    const toggleBtn = panel.querySelector('[data-role="toggle"]');
    body.classList.toggle("sub2ai-p-hidden", panelState.collapsed);
    const svg = toggleBtn.querySelector("svg");
    if (svg) {
      svg.style.transform = panelState.collapsed ? "rotate(-90deg)" : "rotate(0deg)";
      svg.style.transition = "transform 160ms ease";
    }
  }

  function setPanelStatus(panel, msg) {
    const el = panel.querySelector('[data-role="status"]');
    if (!msg) {
      el.classList.add("sub2ai-p-hidden");
      el.textContent = "";
    } else {
      el.textContent = msg;
      el.classList.remove("sub2ai-p-hidden");
    }
  }

  function renderYouTubePanelTemplates(panel) {
    const container = panel.querySelector('[data-role="templates"]');
    const customEl = panel.querySelector('[data-role="customPrompt"]');
    container.innerHTML = "";
    for (const tpl of pTemplates()) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `sub2ai-p-tplbtn${panelState.selectedTemplate === tpl.id ? " active" : ""}`;
      btn.textContent = tpl.label;
      btn.addEventListener("click", () => {
        panelState.selectedTemplate = tpl.id;
        chrome.storage.local.set({ sub2ai_template: tpl.id });
        renderYouTubePanelTemplates(panel);
        renderYouTubePanelStats(panel);
      });
      container.appendChild(btn);
    }
    customEl.value = panelState.customPrompt;
    customEl.classList.toggle("sub2ai-p-hidden", panelState.selectedTemplate !== "custom");
  }

  function renderYouTubePanelChunks(panel) {
    const chunkSec = panel.querySelector('[data-role="chunkSec"]');
    const chunkInfo = panel.querySelector('[data-role="chunkInfo"]');
    const chunkList = panel.querySelector('[data-role="chunkList"]');

    if (panelState.chunks.length <= 1) {
      chunkSec.classList.add("sub2ai-p-hidden");
      panelState.selectedChunkIndex = -1;
      return;
    }

    chunkSec.classList.remove("sub2ai-p-hidden");
    chunkInfo.textContent = pTr("chunkPartsInfo", { n: panelState.chunks.length });
    chunkList.innerHTML = "";

    const makeBtn = (label, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `sub2ai-p-chunkbtn${panelState.selectedChunkIndex === idx ? " active" : ""}`;
      b.textContent = label;
      b.addEventListener("click", () => {
        panelState.selectedChunkIndex = idx;
        renderYouTubePanelChunks(panel);
        renderYouTubePanelStats(panel);
      });
      return b;
    };

    chunkList.appendChild(makeBtn(pTr("chunkAll"), -1));
    panelState.chunks.forEach((_c, idx) => {
      chunkList.appendChild(makeBtn(pTr("chunkPart", { n: idx + 1 }), idx));
    });
  }

  function renderYouTubePanelTranscript(panel) {
    const box = panel.querySelector('[data-role="transcript"]');
    if (!panelState.segments.length) {
      box.innerHTML = `<div class="sub2ai-p-empty">${pTr("emptySubs")}</div>`;
      return;
    }

    const q = panelState.searchQuery.trim().toLowerCase();
    const list = q
      ? panelState.segments.filter((s) => s.text.toLowerCase().includes(q))
      : panelState.segments;

    if (!list.length) {
      box.innerHTML = `<div class="sub2ai-p-empty">${pTr("searchNoMatch")}</div>`;
      return;
    }

    const frag = document.createDocumentFragment();
    // Limit DOM nodes for very long videos while keeping copy full
    const maxRender = 500;
    const slice = list.slice(0, maxRender);
    for (const seg of slice) {
      const row = document.createElement("div");
      row.className = "sub2ai-p-line";
      row.addEventListener("click", () => seekYouTubeVideo(seg.startMs));

      const ts = document.createElement("span");
      ts.className = "sub2ai-p-ts";
      ts.textContent = panelFormatTime(seg.startMs);

      const txt = document.createElement("span");
      txt.className = "sub2ai-p-txt";
      txt.textContent = seg.text;

      row.appendChild(ts);
      row.appendChild(txt);
      frag.appendChild(row);
    }

    if (list.length > maxRender) {
      const more = document.createElement("div");
      more.className = "sub2ai-p-more";
      more.textContent = pTr("moreLinesHint", { shown: maxRender, total: list.length });
      frag.appendChild(more);
    }

    box.innerHTML = "";
    box.appendChild(frag);
  }

  function renderYouTubePanelStats(panel) {
    const statsEl = panel.querySelector('[data-role="stats"]');
    const finalText = panelBuildFinalOutput();
    if (!finalText) {
      statsEl.textContent = pTr("zeroChars");
      return;
    }
    const estTokens = Math.ceil(finalText.length / 3.5);
    statsEl.textContent = pTr("charsCount", {
      chars: finalText.length.toLocaleString(),
      tokens: estTokens.toLocaleString()
    });
  }

  function renderYouTubePanelContent(panel) {
    const hasSegs = panelState.segments.length > 0;
    panel.querySelector('[data-role="copy"]').disabled = !hasSegs;
    panel.querySelector('[data-role="search"]').disabled = !hasSegs;
    panel.querySelectorAll("[data-ai]").forEach((b) => (b.disabled = !hasSegs));

    const fullText = panelGetFormattedText(panelState.segments);
    panelState.chunks = panelComputeChunks(fullText);
    if (panelState.selectedChunkIndex >= panelState.chunks.length) {
      panelState.selectedChunkIndex = -1;
    }
    renderYouTubePanelChunks(panel);
    renderYouTubePanelTranscript(panel);
    renderYouTubePanelStats(panel);
  }

  async function loadYouTubePanelSelectedTrack(panel) {
    const select = panel.querySelector('[data-role="track"]');
    const track = panelState.tracks.find((t) => t.id === select.value);
    const box = panel.querySelector('[data-role="transcript"]');

    if (!track) {
      panelState.segments = [];
      renderYouTubePanelContent(panel);
      return;
    }

    box.innerHTML = `<div class="sub2ai-p-empty">กำลังโหลดซับไตเติล...</div>`;
    setPanelStatus(panel, "");

    const segs = await fetchYouTubeSegments({
      videoId: panelState.videoId,
      languageCode: track.languageCode,
      isAuto: track.isAuto,
      baseUrl: track.baseUrl
    });

    if (segs.length > 0) {
      panelState.segments = segs;
      setPanelStatus(panel, "");
    } else {
      panelState.segments = [];
      setPanelStatus(panel, "โหลดซับไตเติลไม่สำเร็จ ลองกดรีเฟรช (↻) หรือเปิดปุ่ม CC บนคลิป");
    }
    renderYouTubePanelContent(panel);
  }

  async function loadYouTubePanelData(panel, force = false) {
    const currentVid = new URLSearchParams(window.location.search).get("v") || "";
    if (!currentVid) return;
    if (!force && panelState.mountedVideoId === currentVid) return;
    if (panelState.loading) return;

    panelState.loading = true;
    panelState.mountedVideoId = currentVid;
    panelState.segments = [];
    panelState.tracks = [];

    const select = panel.querySelector('[data-role="track"]');
    const box = panel.querySelector('[data-role="transcript"]');
    select.innerHTML = `<option value="">กำลังค้นหาซับไตเติล...</option>`;
    select.disabled = true;
    box.innerHTML = `<div class="sub2ai-p-empty">กำลังโหลดซับไตเติล...</div>`;
    setPanelStatus(panel, "");

    try {
      await loadPanelPrefs();
      panel.querySelector('[data-role="ts"]').checked = panelState.includeTimestamps;
      syncPanelCollapsedUI(panel);
      applyPanelLanguage(panel);

      const info = await getYouTubeInfo();
      panelState.videoId = info.videoId || currentVid;
      panelState.title = info.title || document.title.replace(/\s*-\s*YouTube$/, "").trim();
      panelState.url = info.url || window.location.href;
      panelState.tracks = info.tracks || [];

      if (panelState.tracks.length === 0) {
        select.innerHTML = `<option value="">ไม่พบซับไตเติล</option>`;
        select.disabled = true;
        setPanelStatus(panel, info.hint || "ไม่พบซับไตเติลในคลิปนี้");
        renderYouTubePanelContent(panel);
        return;
      }

      select.innerHTML = "";
      for (const t of panelState.tracks) {
        const opt = document.createElement("option");
        opt.value = t.id;
        opt.textContent = t.name;
        select.appendChild(opt);
      }
      select.disabled = false;

      const preferred =
        panelState.tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith("th")) ||
        panelState.tracks.find((t) => (t.languageCode || "").toLowerCase().startsWith("en")) ||
        panelState.tracks[0];
      if (preferred) select.value = preferred.id;

      await loadYouTubePanelSelectedTrack(panel);
    } catch (_) {
      setPanelStatus(panel, "เกิดข้อผิดพลาดในการโหลดซับ ลองกดรีเฟรช (↻)");
    } finally {
      panelState.loading = false;
    }
  }

  function ensureYouTubeSidebarPanel() {
    if (PLATFORM !== "youtube") return;
    const isWatch = window.location.pathname === "/watch";
    const existing = document.getElementById("sub2ai-yt-panel");

    if (!isWatch) {
      if (existing) existing.remove();
      panelState.mountedVideoId = "";
      return;
    }

    const secondary =
      document.querySelector("#secondary-inner") ||
      document.querySelector("#secondary");
    if (!secondary) return;

    let panel = existing;
    if (!panel) {
      panel = createYouTubeSidebarPanel();
      secondary.prepend(panel);
      loadYouTubePanelData(panel, true);
    } else {
      if (!secondary.contains(panel)) {
        secondary.prepend(panel);
      }
      const currentVid = new URLSearchParams(window.location.search).get("v") || "";
      if (currentVid && currentVid !== panelState.mountedVideoId) {
        setTimeout(() => loadYouTubePanelData(panel, true), 500);
      }
    }
  }

  // Sync language changes live between Popup and Right Sidebar Panel
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.sub2ai_lang && I18N) {
      panelState.lang = I18N.normalizeLang(changes.sub2ai_lang.newValue);
      const panel = document.getElementById("sub2ai-yt-panel");
      if (panel) applyPanelLanguage(panel);
    }
  });

  if (PLATFORM === "youtube") {
    window.addEventListener("yt-navigate-finish", () => {
      setTimeout(() => {
        ensureYouTubeSidebarPanel();
        ensureFloatingButton();
      }, 600);
    });
  }

  // Watch SPA navigation / dynamic video mounts
  setInterval(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
    }
    ensureYouTubeSidebarPanel();
    ensureFloatingButton();
  }, 1500);
  ensureYouTubeSidebarPanel();
  ensureFloatingButton();

  // ---------- Message Handler for Popup ----------

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "GET_SUBTITLE_INFO") {
      (async () => {
        try {
          // Sync language changes live between Popup and Right Sidebar Panel
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.sub2ai_lang && I18N) {
      panelState.lang = I18N.normalizeLang(changes.sub2ai_lang.newValue);
      const panel = document.getElementById("sub2ai-yt-panel");
      if (panel) applyPanelLanguage(panel);
    }
  });

  if (PLATFORM === "youtube") {
            const info = await getYouTubeInfo();
            sendResponse({ ok: true, data: info });
          } else if (PLATFORM === "facebook") {
            const info = await getFacebookInfo();
            const { _rawTracks, ...cleanInfo } = info;
            sendResponse({ ok: true, data: cleanInfo });
          } else {
            sendResponse({
              ok: true,
              data: {
                platform: "unknown",
                hasVideo: false,
                title: document.title,
                url: window.location.href,
                tracks: [],
                hint: "รองรับเฉพาะหน้าวิดีโอ YouTube และ Facebook"
              }
            });
          }
        } catch (err) {
          sendResponse({ ok: false, error: String(err) });
        }
      })();
      return true;
    }

    if (message?.type === "FETCH_TRACK") {
      (async () => {
        try {
          let segments = [];
          // Sync language changes live between Popup and Right Sidebar Panel
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.sub2ai_lang && I18N) {
      panelState.lang = I18N.normalizeLang(changes.sub2ai_lang.newValue);
      const panel = document.getElementById("sub2ai-yt-panel");
      if (panel) applyPanelLanguage(panel);
    }
  });

  if (PLATFORM === "youtube") {
            segments = await fetchYouTubeSegments({
              videoId: message.videoId || "",
              languageCode: message.languageCode || "",
              isAuto: Boolean(message.isAuto),
              baseUrl: message.baseUrl || ""
            });
          } else if (PLATFORM === "facebook") {
            segments = await fetchFacebookSegments(message.trackId);
          }
          sendResponse({ ok: true, segments });
        } catch (err) {
          sendResponse({ ok: false, error: String(err) });
        }
      })();
      return true;
    }

    return false;
  });
})();
