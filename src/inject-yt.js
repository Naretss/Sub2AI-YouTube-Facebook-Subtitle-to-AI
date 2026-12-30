// Sub2AI YouTube Page-World Helper (MAIN world, runs at document_start)
// 1. Intercepts /api/timedtext responses loaded natively by the YouTube player (includes POT token).
// 2. Falls back to MAIN-world fetch (with captured POT) and YouTube's internal /youtubei/v1/get_transcript API.
(() => {
  if (window.__SUB2AI_YT_INSTALLED__) return;
  window.__SUB2AI_YT_INSTALLED__ = true;

  const capturedTimedText = new Map(); // key: `${v}|${lang}|${kind}` -> { text, url, ts }
  const capturedByVideo = new Map();   // key: `${v}` -> { pot, latestText, latestLang, latestUrl, ts }

  function parseUrlParams(urlStr) {
    try {
      const u = new URL(urlStr, window.location.origin);
      return {
        v: u.searchParams.get("v") || "",
        lang: u.searchParams.get("lang") || "",
        tlang: u.searchParams.get("tlang") || "",
        kind: u.searchParams.get("kind") || "",
        pot: u.searchParams.get("pot") || "",
        c: u.searchParams.get("c") || ""
      };
    } catch (_) {
      return { v: "", lang: "", tlang: "", kind: "", pot: "", c: "" };
    }
  }

  function recordTimedText(urlStr, bodyText) {
    if (!urlStr || !urlStr.includes("/api/timedtext")) return;
    if (!bodyText || bodyText.trim().length < 2) return;

    const p = parseUrlParams(urlStr);
    const effectiveLang = p.tlang || p.lang || "unknown";
    const key = `${p.v}|${effectiveLang}|${p.kind}`;
    capturedTimedText.set(key, {
      text: bodyText,
      url: urlStr,
      lang: effectiveLang,
      kind: p.kind,
      ts: Date.now()
    });
    if (p.v) {
      const prev = capturedByVideo.get(p.v) || {};
      capturedByVideo.set(p.v, {
        pot: p.pot || prev.pot || "",
        latestText: bodyText,
        latestLang: effectiveLang,
        latestUrl: urlStr,
        ts: Date.now()
      });
    }
  }

  // Hook window.fetch
  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (...args) {
      const response = await origFetch.apply(this, args);
      try {
        const reqUrl = typeof args[0] === "string" ? args[0] : args[0]?.url || response.url || "";
        if (reqUrl.includes("/api/timedtext") && response.ok) {
          response
            .clone()
            .text()
            .then((text) => recordTimedText(reqUrl, text))
            .catch(() => {});
        }
      } catch (_) {
        // ignore
      }
      return response;
    };
  }

  // Hook XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__sub2ai_yt_url = typeof url === "string" ? url : String(url || "");
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener("load", function () {
      try {
        const url = this.responseURL || this.__sub2ai_yt_url || "";
        if (url.includes("/api/timedtext") && (this.responseType === "" || this.responseType === "text")) {
          recordTimedText(url, this.responseText);
        }
      } catch (_) {
        // ignore
      }
    });
    return origSend.apply(this, args);
  };

  function getCurrentVideoId() {
    const v = new URLSearchParams(window.location.search).get("v");
    if (v) return v;
    if (window.location.pathname.startsWith("/shorts/")) {
      return window.location.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    }
    return "";
  }

  function extractYouTubeData() {
    let playerResponse = null;

    try {
      const player = document.getElementById("movie_player");
      if (player && typeof player.getPlayerResponse === "function") {
        playerResponse = player.getPlayerResponse();
      }
    } catch (_) {
      // ignore
    }

    if (!playerResponse && window.ytInitialPlayerResponse) {
      playerResponse = window.ytInitialPlayerResponse;
    }

    const currentVideoId = getCurrentVideoId();
    const respVideoId = playerResponse?.videoDetails?.videoId || null;
    const isMatched = !currentVideoId || !respVideoId || currentVideoId === respVideoId;

    const rawTracks = isMatched
      ? playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks || []
      : [];

    const tracks = rawTracks.map((t, index) => {
      const name =
        t?.name?.simpleText ||
        (Array.isArray(t?.name?.runs) ? t.name.runs.map((r) => r.text).join("") : "") ||
        t?.languageCode ||
        `Track ${index + 1}`;
      return {
        id: `${t.languageCode || "unk"}_${t.kind || "manual"}_${index}`,
        languageCode: t.languageCode || "",
        name,
        isAuto: t.kind === "asr",
        baseUrl: t.baseUrl || ""
      };
    });

    const title =
      (isMatched && playerResponse?.videoDetails?.title) ||
      document.querySelector("h1.ytd-watch-metadata yt-formatted-string")?.textContent?.trim() ||
      document.title.replace(/\s*-\s*YouTube$/, "").trim();

    return {
      videoId: currentVideoId || respVideoId || "",
      title,
      tracks,
      isMatched
    };
  }

  // Deep-search an object for getTranscriptEndpoint.params
  function findTranscriptParams(obj, maxDepth = 12) {
    if (!obj || typeof obj !== "object" || maxDepth <= 0) return null;
    if (obj.getTranscriptEndpoint?.params) {
      return obj.getTranscriptEndpoint.params;
    }
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const found = findTranscriptParams(item, maxDepth - 1);
        if (found) return found;
      }
      return null;
    }
    for (const key of Object.keys(obj)) {
      if (key === "getTranscriptEndpoint" && obj[key]?.params) {
        return obj[key].params;
      }
      const val = obj[key];
      if (val && typeof val === "object") {
        const found = findTranscriptParams(val, maxDepth - 1);
        if (found) return found;
      }
    }
    return null;
  }

  function extractSegmentsFromInnertube(data) {
    const segments = [];
    function walk(node, depth = 0) {
      if (!node || typeof node !== "object" || depth > 18) return;
      if (node.transcriptSegmentRenderer) {
        const seg = node.transcriptSegmentRenderer;
        const startMs = parseInt(seg.startMs || "0", 10) || 0;
        const text = (seg.snippet?.runs || []).map((r) => r.text || "").join("").trim();
        if (text) {
          segments.push({ startMs, text });
        }
        return;
      }
      if (Array.isArray(node)) {
        for (const item of node) walk(item, depth + 1);
      } else {
        for (const k of Object.keys(node)) walk(node[k], depth + 1);
      }
    }
    walk(data);
    return segments;
  }

  async function fetchViaInnertubeTranscript() {
    try {
      const appData =
        document.querySelector("ytd-app")?.data?.response ||
        window.ytInitialData ||
        null;
      const params = findTranscriptParams(appData);
      if (!params) return null;

      const ytcfgData = window.ytcfg?.data_ || {};
      const apiKey = ytcfgData.INNERTUBE_API_KEY;
      const context = ytcfgData.INNERTUBE_CONTEXT;
      if (!apiKey || !context) return null;

      const res = await origFetch(`/youtubei/v1/get_transcript?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context, params })
      });
      if (!res.ok) return null;
      const json = await res.json();
      const segments = extractSegmentsFromInnertube(json);
      return segments.length > 0 ? segments : null;
    } catch (_) {
      return null;
    }
  }

  async function tryMainWorldTimedTextFetch(baseUrl, videoId) {
    if (!baseUrl) return null;
    const vidInfo = capturedByVideo.get(videoId);
    const urlsToTry = [];

    const addFmt = (u, fmt) =>
      u.includes("fmt=") ? u.replace(/fmt=[^&]+/, `fmt=${fmt}`) : `${u}&fmt=${fmt}`;

    if (vidInfo?.pot && !baseUrl.includes("pot=")) {
      const withPot = `${baseUrl}&pot=${encodeURIComponent(vidInfo.pot)}&c=WEB`;
      urlsToTry.push(addFmt(withPot, "json3"), withPot);
    }
    urlsToTry.push(addFmt(baseUrl, "json3"), baseUrl);

    for (const u of urlsToTry) {
      try {
        const res = await origFetch(u, { credentials: "include" });
        if (!res.ok) continue;
        const text = await res.text();
        if (text && text.trim().length > 5) {
          return text;
        }
      } catch (_) {
        // try next
      }
    }
    return null;
  }

  function findCapturedTrack(videoId, languageCode, isAuto) {
    const kind = isAuto ? "asr" : "";
    const exact = capturedTimedText.get(`${videoId}|${languageCode}|${kind}`);
    if (exact?.text) return exact.text;

    for (const [key, entry] of capturedTimedText.entries()) {
      if (key.startsWith(`${videoId}|${languageCode}|`) && entry?.text) {
        return entry.text;
      }
    }
    // If only one language was captured for this video and matches base language prefix
    const vidEntry = capturedByVideo.get(videoId);
    if (vidEntry?.latestText && (!languageCode || vidEntry.latestLang === languageCode)) {
      return vidEntry.latestText;
    }
    return null;
  }

  async function triggerPlayerCaptionLoad(videoId, languageCode, isAuto) {
    try {
      const player = document.getElementById("movie_player");
      if (!player || typeof player.loadModule !== "function") return null;
      player.loadModule("captions");
      if (typeof player.setOption === "function" && languageCode) {
        player.setOption("captions", "track", { languageCode });
      }
      // Wait up to 2.4s for the player to fetch /api/timedtext
      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 200));
        const found = findCapturedTrack(videoId, languageCode, isAuto);
        if (found) return found;
      }
    } catch (_) {
      // ignore
    }
    return null;
  }

  window.addEventListener("message", async (event) => {
    if (event.source !== window) return;

    if (event.data?.type === "SUB2AI_YT_REQUEST") {
      const data = extractYouTubeData();
      window.postMessage(
        {
          type: "SUB2AI_YT_RESPONSE",
          requestId: event.data.requestId,
          payload: data
        },
        "*"
      );
      return;
    }

    if (event.data?.type === "SUB2AI_YT_FETCH_TRACK") {
      const { requestId, videoId, languageCode, isAuto, baseUrl } = event.data;
      const vid = videoId || getCurrentVideoId();

      // 1. Check already-captured /api/timedtext response from the player
      let rawText = findCapturedTrack(vid, languageCode, isAuto);
      if (rawText) {
        window.postMessage(
          { type: "SUB2AI_YT_FETCH_TRACK_RESPONSE", requestId, payload: { rawText } },
          "*"
        );
        return;
      }

      // 2. Try MAIN-world fetch (with captured POT if available)
      rawText = await tryMainWorldTimedTextFetch(baseUrl, vid);
      if (rawText) {
        window.postMessage(
          { type: "SUB2AI_YT_FETCH_TRACK_RESPONSE", requestId, payload: { rawText } },
          "*"
        );
        return;
      }

      // 3. Trigger YouTube player to load the caption track and capture its /api/timedtext response
      rawText = await triggerPlayerCaptionLoad(vid, languageCode, isAuto);
      if (rawText) {
        window.postMessage(
          { type: "SUB2AI_YT_FETCH_TRACK_RESPONSE", requestId, payload: { rawText } },
          "*"
        );
        return;
      }

      // 4. Fallback to YouTube Innertube /youtubei/v1/get_transcript API
      const segments = await fetchViaInnertubeTranscript();
      if (segments && segments.length > 0) {
        window.postMessage(
          { type: "SUB2AI_YT_FETCH_TRACK_RESPONSE", requestId, payload: { segments } },
          "*"
        );
        return;
      }

      // 5. Last resort: return any captured subtitle for this video
      const anyCaptured = capturedByVideo.get(vid)?.latestText || null;
      window.postMessage(
        {
          type: "SUB2AI_YT_FETCH_TRACK_RESPONSE",
          requestId,
          payload: anyCaptured ? { rawText: anyCaptured } : { error: "empty" }
        },
        "*"
      );
    }
  });
})();
