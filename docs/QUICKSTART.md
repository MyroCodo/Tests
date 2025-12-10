# Quick Start Guide

Get up and running with Emergency TTS Presenter in under 5 minutes.

## Installation

### macOS

1. Download the appropriate installer:
   - Intel Mac: `Emergency TTS Presenter-1.0.0.dmg`
   - Apple Silicon: `Emergency TTS Presenter-1.0.0-arm64.dmg`

2. Open the DMG file and drag the app to Applications

3. Launch from Applications folder
   - If you see a security warning, right-click → Open

### Windows

1. Download `Emergency TTS Presenter Setup 1.0.0.exe`

2. Run the installer and follow the wizard

3. Launch from Start Menu or desktop shortcut
   - If you see SmartScreen warning, click "More info" → "Run anyway"

### Linux

1. Download `Emergency TTS Presenter-1.0.0.AppImage`

2. Make it executable and run:
   ```bash
   chmod +x Emergency\ TTS\ Presenter-1.0.0.AppImage
   ./Emergency\ TTS\ Presenter-1.0.0.AppImage
   ```

3. **Important**: Install TTS engine:
   ```bash
   sudo apt-get install espeak-ng  # Ubuntu/Debian
   sudo dnf install espeak-ng      # Fedora/RHEL
   ```

## First Launch Setup

When you first open the app, a setup wizard will guide you:

### Step 1: Welcome
Click "Next" to begin setup.

### Step 2: Choose TTS Engine

**Option A: Local TTS (Recommended for Quick Start)**
- Select "Use Local TTS"
- No internet required
- Works immediately
- Good quality on macOS/Windows
- Click "Next"

**Option B: AWS Polly (Higher Quality)**
- Select "Use AWS Polly"
- Requires AWS account and credentials
- Best voice quality
- Requires internet connection
- Enter your AWS Access Key ID and Secret Access Key
- Click "Test Connection" to verify
- Click "Next"

### Step 3: Audio Test
- Click "Test Audio" to hear a sample
- Adjust volume if needed
- Ensure you can hear the audio clearly
- Click "Next"

### Step 4: Complete
- Click "Finish" to start using the app

## Basic Usage

### Speak Text Immediately

1. Type text in the input field at the top
2. Press `Ctrl+Enter` (Windows/Linux) or `Cmd+Enter` (macOS)
3. The text will be spoken aloud
4. Press `Ctrl+.` or `Cmd+.` to stop

### Load a Script

1. Click "File" → "Open Script" (or press `Ctrl/Cmd+O`)
2. Select a text file (.txt)
3. The script will be divided into blocks (separated by blank lines)
4. Click a block or use arrow keys to navigate
5. Press `Ctrl/Cmd+Enter` to speak the current block

### Navigate Script Blocks

- `Ctrl/Cmd + Down Arrow` - Next block
- `Ctrl/Cmd + Up Arrow` - Previous block
- Click any block to jump to it

### Adjust Voice Settings

1. Click the settings icon or press `Ctrl/Cmd+,`
2. Select a voice from the dropdown
3. Adjust speech rate (50% - 200%)
4. Adjust pitch (-20% to +20%)
5. Click "Test" to hear the changes
6. Click "Save"

### Presentation Mode

Press `F11` to enter presentation mode:
- Hides menus and controls
- Maximizes script view
- Larger text for readability
- Press `F11` again to exit

## Essential Keyboard Shortcuts

| Action | Windows/Linux | macOS |
|--------|---------------|-------|
| Speak | `Ctrl+Enter` | `Cmd+Enter` |
| Stop | `Ctrl+.` | `Cmd+.` |
| Next Block | `Ctrl+Down` | `Cmd+Down` |
| Previous Block | `Ctrl+Up` | `Cmd+Up` |
| Open Script | `Ctrl+O` | `Cmd+O` |
| Save Script | `Ctrl+S` | `Cmd+S` |
| Settings | `Ctrl+,` | `Cmd+,` |
| Presentation Mode | `F11` | `F11` |
| Help | `F1` | `F1` |

## Tips for Best Results

### Script Preparation

1. **Use blank lines** to separate speaking blocks
2. **Keep blocks short** (1-3 sentences) for easier navigation
3. **Save frequently** to preserve your work
4. **Test your script** before the actual presentation

### Voice Quality

1. **AWS Polly** provides the best quality but requires internet
2. **Local TTS** works offline but quality varies by platform:
   - macOS: Excellent quality
   - Windows: Good quality
   - Linux: Adequate quality (espeak-ng)

### Audio Setup

1. **Test audio** before your presentation
2. **Use external speakers** for larger audiences
3. **Set volume to 80%** as a starting point
4. **Normalize audio** (enabled by default) prevents volume spikes

### During Presentation

1. **Use presentation mode** (F11) for cleaner display
2. **Keep keyboard nearby** for quick control
3. **Have a backup** of your script file
4. **Test internet connection** if using AWS Polly

## Common Issues

### No Audio Output

**Check:**
1. System volume is not muted
2. Correct audio device selected in settings
3. Audio test works in settings
4. Speakers/headphones are connected

**Fix:**
- Go to Settings → Audio → Select correct output device
- Run audio test to verify

### TTS Not Working

**Local TTS:**
- macOS/Windows: Should work automatically
- Linux: Install espeak-ng: `sudo apt-get install espeak-ng`

**AWS Polly:**
- Check internet connection
- Verify AWS credentials in settings
- Ensure AWS account is active
- Check AWS free tier limits

### Script Won't Load

**Check:**
1. File is plain text (.txt)
2. File is UTF-8 encoded
3. File is under 100KB
4. File path doesn't contain special characters

**Fix:**
- Re-save file as UTF-8 text
- Split large files into smaller ones
- Use simple file names without special characters

### Keyboard Shortcuts Not Working

**Check:**
1. Another app isn't using the same shortcuts
2. Keyboard layout is correct
3. App has focus (is the active window)

**Fix:**
- Customize shortcuts in Settings → Keyboard
- Close conflicting applications
- Click the app window to give it focus

## Getting More Help

- **In-app Help**: Press `F1` for detailed documentation
- **Keyboard Shortcuts**: Help → Keyboard Shortcuts Reference
- **FAQ**: Help → Frequently Asked Questions
- **Troubleshooting**: See [INSTALL.md](../INSTALL.md#troubleshooting)

## Next Steps

Now that you're set up:

1. **Practice** with sample text to get comfortable
2. **Prepare your script** for your presentation
3. **Test everything** before the actual event
4. **Customize** voice and shortcuts to your preference
5. **Explore** advanced features in the Help menu

## Emergency Checklist

Before your presentation:

- [ ] Application installed and tested
- [ ] Script loaded and segmented properly
- [ ] Voice settings adjusted to preference
- [ ] Audio output tested and working
- [ ] Keyboard shortcuts memorized
- [ ] Backup script file saved
- [ ] Internet connection verified (if using AWS Polly)
- [ ] Presentation mode tested
- [ ] Volume level appropriate for venue
- [ ] Backup plan ready (printed notes, etc.)

---

**You're ready to present!** Remember: The app is designed to be simple and reliable. If you encounter any issues, press `F1` for help or refer to the troubleshooting section.
