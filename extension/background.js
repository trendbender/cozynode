import { buildProxyConfig, getState, proxyConflict, purgeHistory, serverFor, siteOfUrl } from "./lib.js";

// Proxy auth: answer only challenges from our own proxies, and give up after
// two attempts per request so a wrong password cannot loop forever.
const attempts = new Map();

chrome.webRequest.onAuthRequired.addListener(
  (details, callback) => {
    if (!details.isProxy) return callback({});
    getState().then((state) => {
      const s = serverFor(state, details.challenger);
      if (!state.enabled || !s) return callback({});
      const n = (attempts.get(details.requestId) || 0) + 1;
      attempts.set(details.requestId, n);
      if (n > 2) {
        setError(chrome.i18n.getMessage("errAuth"));
        return callback({ cancel: true });
      }
      callback({ authCredentials: { username: s.username, password: s.password } });
    });
  },
  { urls: ["<all_urls>"] },
  ["asyncBlocking"]
);

const forget = (d) => attempts.delete(d.requestId);
chrome.webRequest.onCompleted.addListener(forget, { urls: ["<all_urls>"] });
chrome.webRequest.onErrorOccurred.addListener(forget, { urls: ["<all_urls>"] });

// Single failed requests (dead ad domains, closed ports) are normal behind a
// proxy, so they are only logged; the popup's connection check decides
// whether the server itself is down.
chrome.proxy.onProxyError.addListener((e) => console.debug("proxy error", e.error, e.details));

async function setError(msg) {
  await chrome.storage.local.set({ lastError: msg || "" });
  paint();
}

async function apply() {
  const state = await getState();
  const on = state.enabled && state.server;
  if (on) {
    await chrome.proxy.settings.set({ value: buildProxyConfig(state), scope: "regular" });
    // keep WebRTC from leaking the real IP while the proxy is on
    await chrome.privacy.network.webRTCIPHandlingPolicy.set({ value: "disable_non_proxied_udp" });
    if (await proxyConflict()) await chrome.storage.local.set({ lastError: chrome.i18n.getMessage("errConflict") });
  } else {
    await chrome.proxy.settings.clear({ scope: "regular" });
    await chrome.privacy.network.webRTCIPHandlingPolicy.clear({});
  }
  await paint();
}

async function paint() {
  const state = await getState();
  const on = state.enabled && state.server;
  const icon = on ? "on" : "off";
  await chrome.action.setIcon({ path: { 16: `icons/${icon}16.png`, 32: `icons/${icon}32.png` } });
  const badge = state.lastError && on ? "!" : on && state.mode === "sites" ? "·" : "";
  await chrome.action.setBadgeText({ text: badge });
  await chrome.action.setBadgeBackgroundColor({ color: state.lastError ? "#d33" : "#2b8a5a" });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.enabled || changes.servers || changes.activeId || changes.mode || changes.sites || changes.siteServer) apply();
  else if (changes.lastError) paint();
});

// "Keep out of history": each visit to such a site is deleted as soon as Chrome
// records it. chrome.history exists only after the user grants the optional
// permission in the popup, so the listener is added when it appears.
let historyListener = false;

function listenHistory() {
  if (historyListener || !chrome.history) return;
  historyListener = true;
  chrome.history.onVisited.addListener(async (item) => {
    const { noHistory } = await getState();
    if (siteOfUrl(item.url, noHistory)) await chrome.history.deleteUrl({ url: item.url });
  });
}

// Also sweeps what was recorded while the extension was off or on another device.
async function sweepHistory() {
  listenHistory();
  const { noHistory } = await getState();
  await purgeHistory(noHistory);
}

listenHistory();
chrome.permissions.onAdded.addListener(sweepHistory);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.noHistory) sweepHistory();
});

chrome.runtime.onStartup.addListener(() => {
  apply();
  sweepHistory();
});
chrome.runtime.onInstalled.addListener(() => {
  apply();
  sweepHistory();
});
