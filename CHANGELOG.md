# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Repository baseline alignment: `.gitattributes`, `CODEOWNERS`, `CHANGELOG.md`, and an expanded `README.md`.
- `package.json` exports a `./package.json` subpath and publishes with npm provenance.

## [1.0.1] - 2026-12-26

### Fixed

- Release build now uses explicit ESM `.js` extensions and adds a `dist` smoke check (`npm run smoke`) to `prepublishOnly`.

## [1.0.0] - 2026-12-26

### Added

- Initial release of `@epicscrum/offline-sync`: network-quality upload gate (`isConnectionUsable`, `withTimeout`), GPS pin capture (`captureCurrentPosition`, `gpsPlaceholderLabel`, `isGpsPlaceholderLabel`, `toGeoPoint`), and Service Worker Background Sync wake-up (`registerOfflineServiceWorker`, `notifyBackgroundSync`, `canRegisterServiceWorker`).
