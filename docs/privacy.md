# CozyNode Privacy Policy

Last updated: 1 December 2026

CozyNode is a browser extension that routes Chrome traffic through a proxy server **that you own and run yourself**.

## What the extension stores

- The connection link you paste (server address, port, login and password), the on/off state, the mode, your list of selected sites and which of them you chose to keep out of browser history.
- All of it is kept in `chrome.storage.local` on your device only. It is never sent to the developer or to any third party.

## Where your traffic goes

- While the proxy is on, Chrome sends web traffic (all sites, or only the sites you selected) to **your own server**. The developer does not operate these servers and has no access to them or to your traffic.
- The "Check connection" button requests `https://www.cloudflare.com/cdn-cgi/trace` through your server to show the IP address and country that websites see. Cloudflare's own privacy policy applies to that request.

## Browser history (optional)

- Only if you turn on "keep out of history" (the clock icon) for a site in your list, CozyNode asks Chrome for access to history.
- With that access the extension looks only for history entries of the sites you marked and deletes them, on your device. It does not read, store, copy or send any other history, and nothing from history leaves your device.
- When no site is marked any more, the extension gives the access back to Chrome.

## What the extension does not do

- No analytics, telemetry, advertising, tracking or remote code.
- No accounts, no data collection, no sale or transfer of data.

## Permissions

- `proxy`: set Chrome's proxy to your server.
- `webRequest`, `webRequestAuthProvider`, host access `<all_urls>`: answer your server's login request (HTTP 407) with the credentials you saved; requests are not read or modified otherwise.
- `privacy`: limit WebRTC to the proxy while it is on so your real IP does not leak.
- `storage`: keep your settings on the device.
- `history` (optional, asked only when you turn on "keep out of history"): delete the history entries of the sites you marked.

## Contact

Questions: open an issue at https://github.com/trendbender/cozynode.
