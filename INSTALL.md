# Installation Guide

## Emergency TTS Presenter

This guide provides installation instructions for the Emergency TTS Presenter application across different platforms.

## System Requirements

### All Platforms
- **RAM**: Minimum 4GB, recommended 8GB
- **Disk Space**: 200MB for application, additional space for audio cache
- **Internet**: Optional (required for AWS Polly, not required for local TTS)

### macOS
- **OS Version**: macOS 10.13 (High Sierra) or later
- **Architecture**: Intel (x64) or Apple Silicon (arm64)
- **TTS Engine**: Built-in (NSSpeechSynthesizer)

### Windows
- **OS Version**: Windows 10 or later (64-bit or 32-bit)
- **TTS Engine**: Built-in (SAPI 5)

### Linux
- **OS Version**: Ubuntu 18.04+, Debian 10+, Fedora 30+, or equivalent
- **Architecture**: x64
- **TTS Engine**: Requires espeak-ng or Festival (see below)

## Installation Instructions

### macOS

#### Option 1: DMG Installer (Recommended)

1. Download `Emergency TTS Presenter-1.0.0.dmg` (Intel) or `Emergency TTS Presenter-1.0.0-arm64.dmg` (Apple Silicon)
2. Double-click the DMG file to mount it
3. Drag the "Emergency TTS Presenter" app to the Applications folder
4. Eject the DMG
5. Launch from Applications folder

**First Launch**: macOS may show a security warning. To bypass:
- Right-click the app and select "Open"
- Or go to System Preferences → Security & Privacy → General and click "Open Anyway"

#### Option 2: ZIP Archive

1. Download `Emergency TTS Presenter-1.0.0-mac.zip` (Intel) or `Emergency TTS Presenter-1.0.0-arm64-mac.zip` (Apple Silicon)
2. Extract the ZIP file
3. Move the app to Applications folder
4. Launch the application

### Windows

#### Option 1: NSIS Installer (Recommended)

1. Download `Emergency TTS Presenter Setup 1.0.0.exe`
2. Double-click the installer
3. Follow the installation wizard:
   - Choose installation directory (default: `C:\Program Files\Emergency TTS Presenter`)
   - Select whether to create desktop shortcut
   - Select whether to create Start Menu shortcut
4. Click "Install"
5. Launch from Start Menu or desktop shortcut

**First Launch**: Windows may show a SmartScreen warning. Click "More info" → "Run anyway"

#### Option 2: Portable Version

1. Download `Emergency TTS Presenter 1.0.0.exe` (portable)
2. Place the executable in any folder
3. Double-click to run (no installation required)
4. Settings and cache will be stored in the same folder

### Linux

#### Option 1: AppImage (Universal)

1. Download `Emergency TTS Presenter-1.0.0.AppImage`
2. Make it executable:
   ```bash
   chmod +x Emergency\ TTS\ Presenter-1.0.0.AppImage
   ```
3. Run the application:
   ```bash
   ./Emergency\ TTS\ Presenter-1.0.0.AppImage
   ```

**Optional**: Integrate with system:
```bash
# Move to /opt
sudo mv Emergency\ TTS\ Presenter-1.0.0.AppImage /opt/

# Create desktop entry
cat > ~/.local/share/applications/emergency-tts-presenter.desktop << EOF
[Desktop Entry]
Name=Emergency TTS Presenter
Exec=/opt/Emergency TTS Presenter-1.0.0.AppImage
Icon=emergency-tts-presenter
Type=Application
Categories=Utility;Accessibility;
EOF
```

#### Option 2: Debian/Ubuntu (.deb)

1. Download `emergency-tts-presenter_1.0.0_amd64.deb`
2. Install using dpkg:
   ```bash
   sudo dpkg -i emergency-tts-presenter_1.0.0_amd64.deb
   ```
3. If dependencies are missing:
   ```bash
   sudo apt-get install -f
   ```
4. Launch from application menu or run:
   ```bash
   emergency-tts-presenter
   ```

#### Option 3: Fedora/RHEL (.rpm)

1. Download `emergency-tts-presenter-1.0.0.x86_64.rpm`
2. Install using dnf:
   ```bash
   sudo dnf install emergency-tts-presenter-1.0.0.x86_64.rpm
   ```
3. Launch from application menu or run:
   ```bash
   emergency-tts-presenter
   ```

## TTS Engine Setup

### Local TTS Engines

#### macOS
No additional setup required. macOS includes built-in TTS voices.

**To add more voices**:
1. Open System Preferences → Accessibility → Spoken Content
2. Click "System Voice" → "Customize..."
3. Download additional voices

#### Windows
No additional setup required. Windows includes built-in SAPI 5 voices.

**To add more voices**:
1. Open Settings → Time & Language → Speech
2. Click "Manage voices"
3. Download additional voices from Microsoft Store

#### Linux
Install espeak-ng (recommended) or Festival:

**Ubuntu/Debian**:
```bash
sudo apt-get install espeak-ng
```

**Fedora/RHEL**:
```bash
sudo dnf install espeak-ng
```

**Arch Linux**:
```bash
sudo pacman -S espeak-ng
```

**Alternative (Festival)**:
```bash
# Ubuntu/Debian
sudo apt-get install festival festvox-kallpc16k

# Fedora/RHEL
sudo dnf install festival festvox-slt-arctic-hts
```

### AWS Polly Setup (Optional)

For higher quality voices, you can configure AWS Polly:

1. Create an AWS account at https://aws.amazon.com
2. Create an IAM user with Polly permissions:
   - Go to IAM Console
   - Create user with programmatic access
   - Attach policy: `AmazonPollyReadOnlyAccess`
   - Save Access Key ID and Secret Access Key
3. Launch Emergency TTS Presenter
4. Complete the setup wizard and enter AWS credentials when prompted

**Pricing**: AWS Polly offers 5 million characters free per month for the first 12 months. After that, it's $4 per 1 million characters for standard voices.

## First Run Setup

When you first launch the application, a setup wizard will guide you through:

1. **Welcome**: Introduction to the application
2. **TTS Engine Selection**: Choose between AWS Polly and local TTS
3. **AWS Configuration** (if selected): Enter AWS credentials
4. **Audio Test**: Test that audio output is working
5. **Complete**: Start using the application

You can skip the wizard if you're experienced with the application.

## Configuration Files

The application stores configuration and cache in:

- **macOS**: `~/.emergency-tts-presenter/`
- **Windows**: `%USERPROFILE%\.emergency-tts-presenter\`
- **Linux**: `~/.emergency-tts-presenter/`

Contents:
- `config.json`: Application settings
- `cache/`: Cached audio files

## Troubleshooting

### Application won't start

**macOS**: Remove quarantine attribute:
```bash
xattr -cr /Applications/Emergency\ TTS\ Presenter.app
```

**Windows**: Run as administrator or check antivirus settings

**Linux**: Check permissions and dependencies:
```bash
ldd Emergency\ TTS\ Presenter-1.0.0.AppImage
```

### No audio output

1. Check system volume is not muted
2. Check correct audio device is selected in app settings
3. Run audio test in settings
4. On Linux, ensure PulseAudio or ALSA is working:
   ```bash
   speaker-test -t wav -c 2
   ```

### TTS not working

**Local TTS**:
- macOS/Windows: Should work out of the box
- Linux: Ensure espeak-ng or Festival is installed

**AWS Polly**:
- Check internet connection
- Verify AWS credentials are correct
- Check AWS account has Polly permissions
- Verify not exceeding AWS free tier limits

### Poor voice quality

- Try different voices in settings
- Adjust speech rate and pitch
- Consider using AWS Polly for higher quality
- On Linux, espeak-ng generally has better quality than Festival

### Application crashes

1. Check logs in `~/.emergency-tts-presenter/logs/`
2. Try deleting config: `rm -rf ~/.emergency-tts-presenter/`
3. Reinstall the application
4. Report issue with log files

## Uninstallation

### macOS
1. Drag app from Applications to Trash
2. Remove config: `rm -rf ~/.emergency-tts-presenter/`

### Windows
1. Use "Add or Remove Programs" in Windows Settings
2. Or run uninstaller from Start Menu
3. Remove config: Delete `%USERPROFILE%\.emergency-tts-presenter\`

### Linux

**AppImage**: Just delete the file

**Debian/Ubuntu**:
```bash
sudo apt-get remove emergency-tts-presenter
```

**Fedora/RHEL**:
```bash
sudo dnf remove emergency-tts-presenter
```

**Remove config**:
```bash
rm -rf ~/.emergency-tts-presenter/
```

## Getting Help

- **Documentation**: See HELP_IMPLEMENTATION.md
- **Keyboard Shortcuts**: Press F1 in the application
- **FAQ**: Available in Help menu
- **Issues**: Report bugs on GitHub (if applicable)

## Security and Privacy

- **Local TTS**: All processing happens on your device, no data sent externally
- **AWS Polly**: Text is sent to AWS for processing (see AWS Privacy Policy)
- **Credentials**: Stored encrypted in system keychain
- **Cache**: Audio files stored locally, can be cleared in settings
- **No telemetry**: Application does not collect usage data

## Updates

Check for updates:
- **macOS/Windows**: Application will notify when updates are available
- **Linux**: Check download page for new versions

To update:
- **macOS**: Download new DMG and replace app
- **Windows**: Run new installer (will upgrade existing installation)
- **Linux**: Download and install new package
