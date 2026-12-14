# LG webOS TV Home Screen — Bruno

A lightweight personal dashboard for an LG webOS TV: a static Mars wallpaper, a rounded dock, and shortcuts to your apps and websites. The app runs on the TV; a computer is needed for setup and updates, not everyday use.

![Bruno running on the test LG TV](docs/dashboard.jpg)

## What this fixes

Bruno provides a home screen without promotional rows or sponsored recommendations. It keeps YouTube, Netflix, Spotify, website shortcuts, casting, and HDMI inputs easy to reach. Focus rings follow each tile's rounded corners. There are no runtime frameworks, remote fonts, analytics, or animated backgrounds.

This is a **separate dashboard**, not an operating-system debloater. It does not delete or disable LG apps, remove ads from streaming services or websites, or replace the remote's Home button. Home still opens LG Home. Android launchers and Android `tv-detox` scripts do not work on LG webOS.

Tested on **LG 55UN7300PTC**, webOS **5.6.2-21**, firmware **04.64.00**. Automatic startup was confirmed by the TV owner after a power cycle. Other models and newer webOS versions need their own verification.

## 1. Prepare your computer and TV

These terminal commands target macOS or Linux. On Windows, use a suitable POSIX environment and check LG's platform-specific setup instructions; this workflow has not been verified there.

You need:

- Git, Node.js 20 or later with npm, and Python 3.
- An LG Developer account and the official **Developer Mode** TV app.
- The computer and TV on the same local network, with device-to-device traffic allowed.
- YouTube, Netflix, and Spotify installed on the TV if you want their shortcuts to work.

On the TV:

1. Install **Developer Mode** from LG Apps/Content Store.
2. Open it and sign in yourself with your LG Developer account.
3. Enable **Dev Mode Status**. LG restarts the TV as part of this setup.
4. Reopen Developer Mode and enable **Key Server** for pairing.
5. Note the TV's current IP address and temporary passphrase. Keep the passphrase and SSH key private; do not put them in this repository.

Developer Mode is temporary. Keep it enabled and use **EXTEND** before its session expires if you want to retain Bruno. Disabling Developer Mode removes developer-installed apps. See [LG's Developer Mode instructions](https://webostv.developer.lge.com/develop/getting-started/developer-mode-app).

### Remote renewal for this TV

The private repository's [renewal workflow](.github/workflows/renew-lg.yml) checks LG every Monday at 05:17 UTC. It renews when 680 hours or less remain (normally every other Monday), retries transient failures and verifies the new time with LG. **Run workflow** in GitHub Actions forces an immediate renewal. After December 14, 2027 UTC, runs exit without contacting LG. Disable the workflow and delete the Actions secret when done.

Only the session token belongs in the repository secret `LG_DEVMODE_TOKEN`. Never commit the token, personal renewal URL, SSH key or LG credentials. If the session changes, use webOS Dev Manager on the home network to get the new renewal URL and replace the secret with only the sessionToken value. Run the workflow and verify that LG reports a full session.

This uses the [community renewal method](https://github.com/webosbrew/dev-manager-desktop#scheduled-developer-mode-renewal). The TV's displayed timer can lag behind LG's server. Keep the TV online during startup. If Developer Mode turns off, remote renewal alone cannot restore it or reinstall Bruno. Re-enable Developer Mode on the TV, reinstall Bruno and check startup registration before adding an input.

## 2. Download the project and install the tools

```sh
git clone https://github.com/Samyam412/lg-webos-tv-home-screen.git
cd lg-webos-tv-home-screen
npm ci --ignore-scripts
```

The repository is private, so cloning requires GitHub access. The pinned development dependency is the official LG CLI, `@webos-tools/cli` 3.2.6. Dependency lifecycle scripts are skipped; the CLI is initialized when its commands run. The dashboard itself has no npm runtime dependencies.

## 3. Run the code locally

```sh
npm start
```

Open **http://127.0.0.1:8787/**. Stop the server with Ctrl+C.

Use Left/Right, Tab, and Enter to navigate the dock. Open **Casting & inputs** to see the secondary menu; Escape closes it. At narrow widths the dock wraps and Up/Down moves between rows.

The desktop preview deliberately shows `TV preview: …` when you choose an app or site. It cannot launch TV apps from your computer. The same files use LG's launch API when installed on the TV.

Serve only `clean-dashboard`, as `npm start` does. Do not serve the project root or your home directory: a local working folder may contain device credentials or diagnostic files.

## 4. Check the code and pair with your TV

```sh
npm run check
npx --no-install ares-setup-device
```

In LG's device setup menu:

1. Choose **add**.
2. Set the device name to **lg-cleanup**, matching this project's scripts.
3. Enter your TV's IP address, not a copied example address.
4. Set the port to **9922** and username to **prisoner**.
5. Leave the SSH password empty. Save the target without resetting other configured devices.

Retrieve the key and verify the model:

```sh
npx --no-install ares-novacom --device lg-cleanup --getkey
npx --no-install ares-device --system-info --device lg-cleanup
```

Enter the current temporary passphrase only at the CLI prompt. A timeout occurs before authentication: check network reachability before repeatedly changing the key. An authentication error is different; enable Key Server and retrieve the key again if necessary.

If you use a different device name, replace `lg-cleanup` in subsequent commands and the `tv:*` npm scripts.

## 5. Build, install, and open Bruno

```sh
npm run package
npm run tv:install
npm run tv:launch
```

The generated file is `dashboard-packages/tv.local.cleandashboard_1.0.3_all.ipk`. The app ID is **tv.local.cleandashboard**; its display name is **Bruno**. Generated packages are excluded from Git.

Verify the heading, eight tiles, and rounded focus ring on the actual TV. Then open the apps and websites you use and check playback and casting yourself. The desktop preview cannot verify streaming compatibility, DRM, login, or casting.

The dock contains YouTube, Netflix, Spotify, StreamXTV, Soccer, WatchDGO, Apne, and Casting & inputs. Website shortcuts open LG's native browser; the generic browser tile is intentionally absent. These destinations are personal shortcuts, not an endorsement or a guarantee that a site will remain available or work in this TV's older browser.

## 6. Optional: start Bruno when the TV powers on

This uses a **community-documented last-input mechanism**, not an LG-supported replacement for the system launcher. It may retain the app in idle memory and is not guaranteed on every firmware. No rooting or Mac startup helper is used.

First back up the existing input list locally:

```sh
npx --no-install ares-novacom --device lg-cleanup --run "/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/getAllInputStatus '{}'" > tv-inputs-before-dashboard.txt
```

The app metadata must keep `"supportGIP": true` and a valid `largeIcon` file. Missing icon metadata has been reported to crash the input service. Run `npm run check` before registration; it checks these requirements.

Register **only Bruno** as an additional input, then open it:

```sh
npx --no-install ares-novacom --device lg-cleanup --run "/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/addDevice '{\"appId\":\"tv.local.cleandashboard\",\"pigImage\":\"\",\"mvpdIcon\":\"\"}'"
npm run tv:launch
```

Read the input list again:

```sh
npx --no-install ares-novacom --device lg-cleanup --run "/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/getAllInputStatus '{}'" > tv-inputs-after-dashboard.txt
```

Check that the service returned `returnValue:true`, every original input remains, and the added `MVPD_IP-tv.local.cleandashboard` input is selected (`chosen:true`). Do not delete or alter real HDMI, AV, component, or tuner entries.

After the final change:

1. Leave Bruno showing and wait at least **30 seconds**.
2. Turn the TV off, unplug its power for **30 seconds**, reconnect, and turn it on once.
3. Check which screen appears before opening any app manually. Confirm normal startup, apps, HDMI, and casting.
4. If you finish on a different input later, the TV may restore that input instead. Open Bruno before turning the TV off when you want it selected next time.

Sources: [webOSBrew autostart instructions](https://github.com/webosbrew/youtube-webos#autostart) and [original input-registration notes](https://gist.github.com/Informatic/1983f2e501444cf1cbd182e50820d6c1#registering-an-app-as-an-input-can-be-used-to-autostart-an-app).

## 7. Optional: make a remote shortcut

Use LG **Quick Access** rather than trying to replace the Home button:

1. Hold **0** to open Quick Access editing.
2. Choose an unused number slot and select **Bruno**.
3. Hold that assigned number whenever you want to open Bruno.

Exact availability varies by TV/remote. [LG Quick Access guide](https://www.lg.com/us/simroom/tvs/user-guide/2024/set-up-quick-access-shortcuts).

An ordinary key listener in Bruno works only while Bruno is visible. It cannot capture triple-0 globally or make **3** close a tab in LG's separate browser. Back navigates history; holding Back exits to Home rather than closing only one browser tab. Use the browser's tab list and its close control for individual tabs. See [LG's background-key restriction](https://forum.webostv.developer.lge.com/t/how-to-catch-keypress-on-remote-control-in-the-background-app-or-in-the-service/5383).

## 8. Customize the dashboard

| File | What to edit |
|---|---|
| `clean-dashboard/index.html` | Visible heading, app IDs, website URLs, tile labels, casting/input destinations |
| `clean-dashboard/style.css` | Wallpaper, colors, sizes, spacing, responsive layout, rounded focus ring |
| `clean-dashboard/app.js` | Navigation, More menu, native app/site launching |
| `clean-dashboard/appinfo.json` | App title, version, ID, icons, TV resolution and input-registration metadata |
| `check-dashboard.cjs` / `check-undo.cjs` | Navigation, package assets, and undo safety checks using a fake CLI (no TV changes) |

For each website tile, set `data-app="com.webos.app.browser"`, an HTTPS `data-url`, a readable `data-label`, and an accessible `aria-label`. Keep the existing buttons and focus styling.

When updating:

1. Change the heading/document title and `appinfo.json` title together if renaming the app.
2. Keep the app ID stable to update the existing installation. Changing the ID creates another app and requires separate registration/undo changes.
3. Increment the app version; update `package.json`, the package filename in `tv:install`, and the `?v=` stylesheet/script suffixes in `index.html`.
4. Update the lockfile with `npm install --package-lock-only`, run `npm run check`, preview, package, install, and check the real TV again.
5. If the input label retains an old name, unregister **only this app's input** using the command below, register it again, and launch it. Do not remove physical inputs.

## 9. Troubleshoot and fix common problems

| Problem | What to do |
|---|---|
| TV connection times out | Confirm TV is on, IP is current, Developer Mode is enabled, and both devices use the exact same Wi-Fi/network. Check guest/client isolation or a VPN blocking LAN access. A timeout is not proof that the passphrase is wrong. Reconnect TV Wi-Fi and allow its services to return after startup. |
| Discovery works but a saved IP fails | Check the TV's current Developer Mode address or resolve its advertised local hostname. The test TV advertised `LGwebOSTV.local`; names vary. Do not assume another TV has that name. |
| CLI cannot find a target or key | Check `npx --no-install ares-setup-device --list`; use the right target and retrieve its key while Key Server is on. |
| Desktop tile only prints a preview message | Expected: native app launching works only inside the installed TV app. |
| App shortcut fails | Confirm the native app is installed and its ID matches this TV/region. Do not remove the original app. |
| Website fails or video will not play | Verify the URL, login, site availability, and TV browser support. webOS 5.x uses Chromium 68; changing the dashboard cannot upgrade the browser engine or fix every streaming/DRM issue. |
| Focus ring has square corners | Keep the rounded `box-shadow` focus style; a CSS outline may render square on older engines. |
| Preview shows old styling | Reload after changing the versioned CSS/JS URL suffixes. The same cache problem was fixed during this project's build. |
| Startup opens LG Home or HDMI | Recheck registration, original inputs, selected input, and Developer Mode session. Launch Bruno and repeat the one-cycle check. Firmware may behave differently. |
| Dashboard disappears after a restart | Check Developer Mode/session expiry. Re-enable Developer Mode and reinstall if LG has removed developer apps. |
| `requiredACG` warning while packaging | CLI 3.2.6 warns because this tested webOS 5.x app predates the newer ACG workflow. For newer TVs, determine the actual permissions needed by its Luna launch calls using [LG's ACG guide](https://webostv.developer.lge.com/develop/guides/acg-guide). Do not claim newer-model support or blindly use an empty permission list. |

Remaining limitations to fix only after testing: compatibility on newer webOS releases, native app IDs on other regions/models, website playback on the old engine, and firmware-specific last-input behavior. Protected OS cleanup settings, arbitrary browser key remapping, and permanent installation without Developer Mode are not implemented. There is no fallback that disables LG Home or startup/input services.

## 10. Check RAM without confusing it with storage

Run before changes and again after the final restart:

```sh
npx --no-install ares-novacom --device lg-cleanup --run "cat /proc/meminfo; df -h /media/developer"
```

`MemAvailable` is useful RAM headroom including reclaimable cache; `MemFree` counts unused RAM. Divide the reported KiB values by 1024 for MiB. `df` measures app **storage**, not RAM. Compare equivalent workloads; a post-restart increase does not prove the dashboard made the OS faster.

## 11. Undo and finish safely

Before disabling Developer Mode, unregister the added input and remove Bruno if you no longer want it:

```sh
npm run undo
# Or, on macOS/Linux:
sh undo.sh
```

The script defaults to device `lg-cleanup` and expected model `55UN7300PTC`. It checks the model, unregisters only `tv.local.cleandashboard` if present, and removes only that app. It stops if it cannot read the inputs or unregister the dashboard. It never disables or removes native TV apps.

For a different target/model, first verify its model with `ares-device --system-info`, then pass the exact values:

```sh
node undo-dashboard.cjs your-device-name YOUR_EXACT_MODEL
```

To remove just automatic input registration while keeping the app:

```sh
npx --no-install ares-novacom --device lg-cleanup --run "/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/deleteDevice '{\"appId\":\"tv.local.cleandashboard\"}'"
```

After setup, turn **Key Server off** and disable unrelated debugging you enabled. Developer Mode must remain active for Bruno; it is not a permanent store installation. Re-enable Key Server only if key setup is needed again. Keep private keys, pairing tokens, passphrases, TV inventories, local input backups, and diagnostic captures out of Git. The repository's allowlist-style `.gitignore` deliberately excludes those local files, installed tools, and generated packages.

Keep the TV's screensaver enabled unless you intentionally decide otherwise, especially on OLED models. This project does not alter screensaver, system animation, sleep timer, tuner, Bluetooth, keyboard, or other startup-critical settings.

## Assets and references

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for LG library licensing, Phosphor icon attribution, app-logo ownership, and wallpaper provenance.
