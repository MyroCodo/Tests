# Build Instructions

This document describes how to build and package the Emergency TTS Presenter application for distribution.

## Prerequisites

- Node.js 18+ and npm
- Platform-specific build tools:
  - **macOS**: Xcode Command Line Tools
  - **Windows**: Windows SDK, Visual Studio Build Tools
  - **Linux**: Standard build tools (gcc, make, etc.)

## Building the Application

### Development Build

```bash
npm install
npm run build
npm run dev
```

### Production Packages

#### Build for Current Platform

```bash
npm run dist
```

This will create installers in the `release/` directory.

#### Build for Specific Platforms

```bash
# macOS (.dmg and .zip)
npm run dist:mac

# Windows (.exe installer and portable)
npm run dist:win

# Linux (.AppImage, .deb, .rpm)
npm run dist:linux
```

#### Test Package Without Distribution

```bash
npm run pack
```

This creates an unpacked directory for testing without creating installers.

## Code Signing

### macOS

To sign the macOS build, you need:

1. Apple Developer account
2. Developer ID Application certificate installed in Keychain
3. Set environment variables:

```bash
export CSC_LINK=/path/to/certificate.p12
export CSC_KEY_PASSWORD=your_certificate_password
export APPLE_ID=your@apple.id
export APPLE_ID_PASSWORD=app-specific-password
```

Then run:

```bash
npm run dist:mac
```

The build will be automatically signed and notarized.

### Windows

To sign the Windows build, you need:

1. Code signing certificate (.pfx file)
2. Set environment variables:

```bash
export CSC_LINK=/path/to/certificate.pfx
export CSC_KEY_PASSWORD=your_certificate_password
```

Then run:

```bash
npm run dist:win
```

### Linux

Linux builds do not require code signing, but you can optionally sign the packages:

```bash
# For .deb packages
dpkg-sig --sign builder release/*.deb

# For .rpm packages
rpm --addsign release/*.rpm
```

## Build Configuration

The build configuration is defined in `package.json` under the `build` key. Key settings:

- **appId**: `com.emergency-tts-presenter.app`
- **productName**: Emergency TTS Presenter
- **Output directory**: `release/`
- **Icon**: `assets/icon.svg` (automatically converted to platform formats)

## Troubleshooting

### macOS: "App is damaged and can't be opened"

This happens when the app is not properly signed. Either:
- Sign the app with a Developer ID certificate
- Users can bypass by running: `xattr -cr /Applications/Emergency\ TTS\ Presenter.app`

### Windows: "Windows protected your PC"

This happens with unsigned apps. Either:
- Sign the app with a code signing certificate
- Users can click "More info" → "Run anyway"

### Linux: Missing dependencies

Install required system libraries:

```bash
# Debian/Ubuntu
sudo apt-get install libgconf-2-4 libnotify4 libappindicator1 libxtst6 libnss3

# Fedora/RHEL
sudo dnf install GConf2 libnotify libappindicator-gtk3 libXtst nss
```

## CI/CD Integration

For automated builds in CI/CD pipelines:

```bash
# Install dependencies
npm ci

# Run tests
npm test

# Build for all platforms (requires appropriate runners)
npm run dist
```

### GitHub Actions Example

```yaml
name: Build and Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      matrix:
        os: [macos-latest, windows-latest, ubuntu-latest]
    
    runs-on: ${{ matrix.os }}
    
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm ci
      - run: npm test
      - run: npm run dist
      
      - uses: actions/upload-artifact@v3
        with:
          name: release-${{ matrix.os }}
          path: release/*
```

## File Size Optimization

The default build includes all dependencies. To reduce size:

1. Use `asar` packing (enabled by default)
2. Exclude unnecessary files in `package.json` `build.files`
3. Use `electron-builder`'s compression options

Current approximate sizes:
- macOS .dmg: ~150-200 MB
- Windows installer: ~120-180 MB
- Linux AppImage: ~140-190 MB

## Distribution

After building:

1. Test installers on clean systems
2. Upload to distribution channels:
   - GitHub Releases
   - Company website
   - App stores (if applicable)
3. Provide checksums for verification:

```bash
# Generate SHA256 checksums
shasum -a 256 release/* > release/checksums.txt
```
