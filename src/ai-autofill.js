// Sub2AI AI Autofill Script (ChatGPT, Gemini, Claude)
// Automatically pastes the prepared subtitle prompt into the chat input box.
(() => {
  const HOST = window.location.hostname;
  const CURRENT_TARGET = HOST.includes("chatgpt.com")
    ? "chatgpt"
    : HOST.includes("gemini.google.com")
    ? "gemini"
    : HOST.includes("claude.ai")
    ? "claude"
    : null;

  if (!CURRENT_TARGET) return;

  function showNotice(msg) {
    const el = document.createElement("div");
    el.textContent = msg;
    Object.assign(el.style, {
      position: "fixed",
      right: "20px",
      bottom: "20px",
      zIndex: "2147483647",
      padding: "10px 16px",
      borderRadius: "10px",
      background: "linear-gradient(135deg, #4f46e5, #9333ea)",
      color: "#ffffff",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: "13px",
      fontWeight: "600",
      boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
    });
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function findInputElement() {
    if (CURRENT_TARGET === "chatgpt") {
      return (
        document.querySelector("#prompt-textarea") ||
        document.querySelector('div[contenteditable="true"][id*="prompt"]') ||
        document.querySelector("textarea")
      );
    }
    if (CURRENT_TARGET === "gemini") {
      return (
        document.querySelector('div.ql-editor[contenteditable="true"]') ||
        document.querySelector('rich-textarea div[contenteditable="true"]') ||
        document.querySelector('div[contenteditable="true"][role="textbox"]')
      );
    }
    if (CURRENT_TARGET === "claude") {
      return (
        document.querySelector('div.ProseMirror[contenteditable="true"]') ||
        document.querySelector('div[contenteditable="true"][role="textbox"]')
      );
    }
    return null;
  }

  function insertText(el, text) {
    el.focus();
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        "value"
      )?.set;
      if (setter) setter.call(el, text);
      else el.value = text;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return true;
    }

    if (el.isContentEditable) {
      // Clear placeholder and insert text cleanly
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);

      const ok = document.execCommand("insertText", false, text);
      if (!ok) {
        el.textContent = text;
        el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      }
      return true;
    }
    return false;
  }

  async function tryAutofill() {
    try {
      const result = await chrome.storage.local.get("sub2ai_pending_prompt");
      const pending = result?.sub2ai_pending_prompt;
      if (!pending || pending.target !== CURRENT_TARGET) return;
      if (Date.now() - pending.createdAt > 60000) {
        await chrome.storage.local.remove("sub2ai_pending_prompt");
        return;
      }

      // Poll up to 12 seconds for the AI editor to mount
      const started = Date.now();
      const interval = setInterval(async () => {
        const input = findInputElement();
        if (input) {
          clearInterval(interval);
          await chrome.storage.local.remove("sub2ai_pending_prompt");
          const ok = insertText(input, pending.text);
          if (ok) {
            showNotice("Sub2AI: วางซับไตเติล + Prompt เรียบร้อย กด Enter เพื่อส่งได้เลย!");
          }
        } else if (Date.now() - started > 12000) {
          clearInterval(interval);
          showNotice("Sub2AI: ก๊อปไว้ใน Clipboard แล้ว กด Ctrl+V เพื่อวางได้เลย");
        }
      }, 400);
    } catch (_) {
      // ignore
    }
  }

  tryAutofill();
})();
