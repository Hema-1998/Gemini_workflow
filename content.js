// content.js
// Create a context menu item on install (some environments handle this in background.js)
// Here we implement an overlay renderer after summary result is returned via messaging.

try {
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "SHOW_OVERLAY" && msg.text) {
      const box = document.createElement("div");
      box.style.position = "fixed";
      box.style.right = "12px";
      box.style.bottom = "12px";
      box.style.maxWidth = "420px";
      box.style.background = "white";
      box.style.color = "black";
      box.style.padding = "12px";
      box.style.border = "1px solid #ccc";
      box.style.borderRadius = "8px";
      box.style.boxShadow = "0 4px 14px rgba(0,0,0,.2)";
      box.style.zIndex = 999999;
      box.style.fontSize = "14px";
      box.textContent = msg.text;
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 12000);
      sendResponse({ ok: true });
    }
  });
} catch (_) {}
