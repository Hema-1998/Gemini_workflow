// background.js (MV3 service worker)

const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

// Simple activity log (tab focus + URL)
const activityLog = [];
let currentActive = { tabId: null, url: null, since: Date.now() };

chrome.tabs.onActivated.addListener(async (info) => {
  try {
    const tab = await chrome.tabs.get(info.tabId);
    rotateActivity(tab.url);
  } catch (e) {
    // ignore
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.status === "complete") {
    rotateActivity(tab.url);
  }
});

chrome.idle.onStateChanged.addListener((state) => {
  if (state !== "active") rotateActivity(null); // stop timing when idle/locked
});

function rotateActivity(newUrl) {
  const now = Date.now();
  if (currentActive.url) {
    activityLog.push({
      url: currentActive.url,
      from: currentActive.since,
      to: now,
      ms: now - currentActive.since
    });
  }
  currentActive = { tabId: null, url: newUrl, since: now };
}

// Receive requests from popup/content
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "GEMINI_SUMMARIZE_SELECTION") {
      const text = msg.text?.trim();
      if (!text) return sendResponse({ ok: false, error: "No text" });
      const res = await callGemini([
        { text: "Summarize the following selection into 3 bullets with key takeaways:" },
        { text }
      ]);
      return sendResponse(res);
    }

    if (msg.type === "GEMINI_DAILY_DIGEST") {
      // Build a quick prompt from activity log
      const lastN = activityLog.slice(-50);
      const lines = lastN.map((e) => `• ${e.url} (${Math.round(e.ms/1000)}s)`).join("\n") || "No activity.";
      const res = await callGemini([
        { text: "Create a concise daily activity digest with themes and 3 next actions:" },
        { text: lines }
      ]);
      return sendResponse(res);
    }

    if (msg.type === "SET_API_KEY") {
      await chrome.storage.sync.set({ GEMINI_API_KEY: msg.key });
      return sendResponse({ ok: true });
    }

    if (msg.type === "GET_API_KEY") {
      const { GEMINI_API_KEY } = await chrome.storage.sync.get("GEMINI_API_KEY");
      return sendResponse({ ok: !!GEMINI_API_KEY, key: GEMINI_API_KEY || "" });
    }
  })();

  // Keep the channel open for async
  return true;
});

async function callGemini(parts) {
  const { GEMINI_API_KEY } = await chrome.storage.sync.get("GEMINI_API_KEY");
  if (!GEMINI_API_KEY) return { ok: false, error: "Missing API key. Set it in Options." };

  try {
    const body = {
      contents: [{ role: "user", parts: parts.map((p) => ({ text: p.text })) }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 512 }
    };

    const r = await fetch(`${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!r.ok) {
      const t = await r.text();
      return { ok: false, error: `HTTP ${r.status}: ${t}` };
    }

    const json = await r.json();
    const text =
      json.candidates?.[0]?.content?.parts?.map((p) => p.text).join("") || "(no response)";
    return { ok: true, text };
  } catch (e) {
    return { ok: false, error: e.message || String(e) };
  }
}
