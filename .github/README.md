<div align="center">

<img src="branding/banner.png" alt="Akatsuki Reader" width="100%"/>

# Akatsuki Reader WebUI

**The web interface of Akatsuki Reader Server: read, manage your library and solve Cloudflare checks from any browser.**

[![Latest release](https://img.shields.io/github/v/release/Amateur-God/Akatsuki-Reader-WebUI?label=Release&labelColor=09090B&color=FF1018)](https://github.com/Amateur-God/Akatsuki-Reader-WebUI/releases/latest)
[![License](https://img.shields.io/github/license/Amateur-God/Akatsuki-Reader-WebUI?labelColor=09090B&color=1A1A20)](../LICENSE)

</div>

---

## What it is

A fork of [Suwayomi-WebUI](https://github.com/Suwayomi/Suwayomi-WebUI), bundled with
[Akatsuki Reader Server](https://github.com/Amateur-God/Akatsuki-Reader-Server). The server downloads and updates it by
itself, so there is nothing to install: open `http://<server-ip>:4567` in a browser.

It has everything Suwayomi's WebUI has (library, reader, downloads, sources, extensions and settings), plus:

- **Akatsuki Reader branding.**
- **A Cloudflare check banner.** When the server needs a human to solve a check, the WebUI shows which site.
  **Solve** opens the check in the server's own browser. **Done** confirms it, and the server retries the downloads
  that failed.

The [Akatsuki Reader](https://github.com/Amateur-God/Akatsuki-Reader) Android app talks to the same server.

## Releases

Each push to the `akatsuki` branch builds `Akatsuki-WebUI-r<N>.zip`. New Suwayomi-WebUI releases are merged in
daily. The server picks up the newest release on its next update.

To build it yourself, see [BUILDING.md](../BUILDING.md).

## Documentation

- [Wiki](https://github.com/Amateur-God/Akatsuki-Reader-WebUI/wiki)
- Upstream: [Suwayomi-WebUI README](../README.md)

## Credits

Built on [Suwayomi-WebUI](https://github.com/Suwayomi/Suwayomi-WebUI). Thanks to the Suwayomi contributors.

## License

[Mozilla Public License 2.0](../LICENSE), like Suwayomi-WebUI.
