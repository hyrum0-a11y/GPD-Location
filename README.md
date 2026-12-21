# GPD Location

An Android-first Expo app that reads raw location signals from your phone. Built the same way as RussianSpeak: Expo Router, a GitHub Actions APK build, and in-app updates from GitHub Releases.

## Features

- **Satellites.** Every GNSS satellite the phone's chip reports: GPS, GLONASS, Galileo, BeiDou, QZSS, NavIC and SBAS. For each one: satellite ID, band (L1, L5, E1, E5a, B1I…), signal strength (C/N0 in dB-Hz), elevation, azimuth, distance (estimated from orbit height and elevation), and whether it's used in the current fix. A sky plot shows where they are overhead, and a card shows the position fix, accuracy, altitude, speed and time to first fix.
- **Cell towers.** Every cell the modem hears, serving cell first and then by signal: 5G NR, 4G LTE, 3G WCDMA, 2G GSM and CDMA. Shows MCC-MNC, TAC/LAC, cell ID (with LTE eNodeB/sector), PCI, channel, band, RSRP/RSRQ/SINR and a rough distance from timing advance when the network reports it. Refreshes every 3 seconds.
- **Tower locations.** With a free [OpenCelliD](https://opencellid.org/) token (Settings, ⚙️ on the home screen), each cell is looked up once and shown as distance and direction from you, on a north-up radar, and in your maps app. Lookups are cached on the phone; only the cell ID and token are sent.
- **Updates.** The bottom of the home screen shows your build and a **Check** button. It also checks by itself each time you open the app. When a newer build is on GitHub Releases, the card moves to the top with an **Install** button. Preview builds count as older than any release.

Android only for now. iPhones don't let apps read individual satellites or cell tower info.

## Install on your phone

1. Open the repo's **Releases** page on your phone and download the newest `GpdLocation-N.apk`.
2. Open it. Android asks you to allow installs from your browser or the GitHub app. Allow it, then tap Install.
3. Allow **precise** location when the app asks. Go outside or near a window for satellites.

Each push to `main` builds a new APK automatically (Actions → "Build Android APK"). You can also run it by hand from the Actions tab.

## Development

```bash
npm install
npm run typecheck   # TypeScript
npm test            # unit tests for band names, sky plot, tower sorting, distance
npx expo run:android  # development build on a plugged-in phone
```

- Screens live in `src/app/` (Expo Router): home, `satellites`, `towers`.
- The native code is a local Expo module in `modules/gnss-cell/` (Kotlin). It sends two events, `onGnss` and `onCells`, and only runs the GPS and modem polling while a screen listens.
- Pure logic (band names, sorting, distance estimates) is in `src/lib/` with tests next to it.

## Ideas for later

- Put towers on a map by looking up their IDs in OpenCelliD (the phone knows tower IDs, not their positions).
- Raw GNSS measurements (pseudoranges, carrier phase) through `GnssMeasurement`.
- Logging a session to a file.
