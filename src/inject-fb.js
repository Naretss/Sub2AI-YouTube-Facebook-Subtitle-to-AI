// Sub2AI Facebook Page-World Helper (MAIN world, runs at document_start)
// Intercepts WebVTT / SRT / XML subtitle payloads loaded by Facebook video players.
(() => {
  if (window.__SUB2AI_FB_INSTALLED__) return;
  window.__SUB2AI_FB_INSTALLED__ = true;

  const capturedTracks = new Map();

  function looksLikeSubtitleContent(text) {
    if (!text || typeof text !== "string" || text.length < 15) return false;
    const trimmed = text.trimStart();
    if (trimmed.startsWith("WEBVTT")) return true;
    // SRT pattern: 00:00:01,000 --> 00:00:04,000 or 00:00:01.000 --> 00:00:04.000
    if (/\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[,.]\d{3}/.test(trimmed.slice(0, 1200))) {
      return true;
    }
    // TTML / XML captions
    if ((trimmed.startsWith("<?xml") || trimmed.startsWith("<tt") || trimmed.startsWith("<transcript")) &&
        (/<p\s[^>]*begin=/.test(trimmed) || /<text\s[^>]*start=/.test(trimmed))) {
      return true;
    }
    return false;
  }

  function looksLikeSubtitleUrl(url) {
    if (!url || typeof url !== "string") return false;
    const lower = url.toLowerCase();
    return (
      lower.includes(".vtt") ||
      lower.includes(".srt") ||
      lower.includes("captions") ||
      lower.includes("subtitle") ||
      lower.includes("timedtext") ||
      lower.includes("vtt")
    );
  }

  function guessLangFromUrl(url) {
    try {
      const u = new URL(url, window.location.href);
      const langParam =
        u.searchParams.get("lang") ||
        u.searchParams.get("locale") ||
        u.searchParams.get("language");
      if (langParam) return langParam;
      const match = u.pathname.match(/[_-]([a-z]{2}(?:_[A-Z]{2})?)\.(?:vtt|srt|xml)/i);
      if (match) return match[1];
    } catch (_) {
      // ignore
    }
    return "auto";
  }

  function recordSubtitle(url, content, source) {
    if (!looksLikeSubtitleContent(content)) return;
    const key = url || `${source}_${content.length}_${content.slice(0, 60)}`;
    const lang = guessLangFromUrl(url);
    const entry = {
      id: key,
      url: url || "",
      languageCode: lang,
      name: lang === "auto" ? `Facebook Captions (${capturedTracks.size + 1})` : `Facebook (${lang})`,
      content,
      capturedAt: Date.now()
    };
    capturedTracks.set(key, entry);

    window.postMessage(
      {
        type: "SUB2AI_FB_SUBTITLE_CAPTURED",
        payload: entry
      },
      "*"
    );
  }

  // 1. Hook window.fetch
  const origFetch = window.fetch;
  if (typeof origFetch === "function") {
    window.fetch = async function (...args) {
      const response = await origFetch.apply(this, args);
      try {
        const reqUrl = typeof args[0] === "string" ? args[0] : args[0]?.url || response.url || "";
        const contentType = (response.headers?.get("content-type") || "").toLowerCase();
        const shouldInspect =
          looksLikeSubtitleUrl(reqUrl) ||
          contentType.includes("vtt") ||
          contentType.includes("subrip") ||
          contentType.includes("srt") ||
          contentType.includes("ttml");

        if (shouldInspect && response.ok) {
          response
            .clone()
            .text()
            .then((text) => recordSubtitle(reqUrl, text, "fetch"))
            .catch(() => {});
        }
      } catch (_) {
        // ignore
      }
      return response;
    };
  }

  // 2. Hook XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__sub2ai_url = typeof url === "string" ? url : String(url || "");
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener("load", function () {
      try {
        const url = this.responseURL || this.__sub2ai_url || "";
        const ct = (this.getResponseHeader("content-type") || "").toLowerCase();
        if (
          this.responseType === "" ||
          this.responseType === "text"
        ) {
          const text = this.responseText;
          if (
            looksLikeSubtitleUrl(url) ||
            ct.includes("vtt") ||
            ct.includes("srt") ||
            ct.includes("subrip") ||
            ct.includes("ttml") ||
            (text && text.length < 600000 && looksLikeSubtitleContent(text))
          ) {
            recordSubtitle(url, text, "xhr");
          }
        }
      } catch (_) {
        // ignore
      }
    });
    return origSend.apply(this, args);
  };

  // 3. Respond to requests from content script
  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    if (event.data?.type !== "SUB2AI_FB_REQUEST") return;

    // Also inspect active <video> textTracks
    const domTracks = [];
    try {
      const videos = Array.from(document.querySelectorAll("video"));
      videos.forEach((video, vIdx) => {
        if (!video.textTracks) return;
        for (let i = 0; i < video.textTracks.length; i++) {
          const tt = video.textTracks[i];
          if (tt.cues && tt.cues.length > 0) {
            const cues = Array.from(tt.cues).map((c) => ({
              startMs: Math.round((c.startTime || 0) * 1000),
              text: String(c.text || "").replace(/<[^>]+>/g, " ").trim()
            })).filter((c) => c.text);

            if (cues.length > 0) {
              domTracks.push({
                id: `fb_texttrack_${vIdx}_${i}`,
                languageCode: tt.language || "auto",
                name: tt.label || `Video Track (${tt.language || i + 1})`,
                cues,
                capturedAt: Date.now()
              });
            }
          }
        }
      });
    } catch (_) {
      // ignore
    }

    window.postMessage(
      {
        type: "SUB2AI_FB_RESPONSE",
        requestId: event.data.requestId,
        payload: {
          tracks: Array.from(capturedTracks.values()),
          domTracks
        }
      },
      "*"
    );
  });
})();
