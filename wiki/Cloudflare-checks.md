# Cloudflare checks

When the server needs a human to solve a Cloudflare check for a site, a banner at the bottom of the WebUI names the
site. It updates every minute.

- **Solve** opens the check in a new tab, in the server's own browser. If the tab asks you to log in, use your server
  login. Solve the check as you would anywhere else.
- **Done** tells the server you solved it. It checks for the clearance, clears the banner and retries the downloads
  that failed. It usually notices by itself.
- **Dismiss** hides the banner until the site asks again.

More detail is on the server wiki's
[Cloudflare checks](https://github.com/Amateur-God/Akatsuki-Reader-Server/wiki/Cloudflare-checks) page.
