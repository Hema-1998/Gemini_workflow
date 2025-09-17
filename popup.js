const noteEl = document.getElementById("note");
const outEl = document.getElementById("out");

document.getElementById("summarize").addEventListener("click", () => {
  const text = noteEl.value.trim();
  if (!text) return (outEl.textContent = "Type or paste something first.");
  chrome.runtime.sendMessage(
    { type: "GEMINI_SUMMARIZE_SELECTION", text },
    (res) => {
      if (!res?.ok) outEl.textContent = "Error: " + (res?.error || "Unknown");
      else outEl.textContent = res.text;
    }
  );
});

document.getElementById("digest").addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "GEMINI_DAILY_DIGEST" }, (res) => {
    if (!res?.ok) outEl.textContent = "Error: " + (res?.error || "Unknown");
    else outEl.textContent = res.text;
  });
});
