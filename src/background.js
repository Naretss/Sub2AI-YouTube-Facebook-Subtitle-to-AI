// Sub2AI Background Service Worker (Manifest V3)

const AI_URLS = {
  chatgpt: "https://chatgpt.com/",
  gemini: "https://gemini.google.com/app",
  claude: "https://claude.ai/new"
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "OPEN_AI_WITH_PROMPT") {
    const { target, text } = message;
    const url = AI_URLS[target];
    if (!url || !text) {
      sendResponse({ ok: false, error: "Invalid AI target or empty prompt" });
      return false;
    }

    chrome.storage.local
      .set({
        sub2ai_pending_prompt: {
          target,
          text,
          createdAt: Date.now()
        }
      })
      .then(() => chrome.tabs.create({ url }))
      .then((tab) => {
        sendResponse({ ok: true, tabId: tab?.id });
      })
      .catch((err) => {
        sendResponse({ ok: false, error: String(err) });
      });

    return true;
  }

  return false;
});
