const input = document.getElementById("key");
const status = document.getElementById("status");
document.getElementById("save").addEventListener("click", () => {
  const key = input.value.trim();
  chrome.runtime.sendMessage({ type: "SET_API_KEY", key }, (res) => {
    status.textContent = res?.ok ? "Saved ✅" : "Failed to save";
    setTimeout(() => (status.textContent = ""), 1500);
  });
});

// Prefill if present
chrome.runtime.sendMessage({ type: "GET_API_KEY" }, (res) => {
  if (res?.ok && res.key) input.value = res.key;
});
