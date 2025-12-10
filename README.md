# Emergency TTS Presenter

An emergency text-to-speech presentation solution for presenters who have lost the ability to speak. This desktop application provides immediate text-to-speech capabilities with a simple, keyboard-driven interface optimized for presentation scenarios.

## Features

- **Real-time TTS**: Convert text to speech instantly with < 2 second latency
- **Dual TTS Engines**: AWS Polly for high-quality voices with automatic fallback to local TTS
- **Script Management**: Load, edit, and navigate through pre-written presentation scripts
- **Keyboard Shortcuts**: Control everything with customizable hotkeys for hands-free operation
- **Offline Capable**: Works without internet using platform-native TTS engines
- **Audio Caching**: Reduces latency by caching frequently used phrases
- **Presentation Mode**: Distraction-free interface with large, readable text
- **Voice Customization**: Adjust speech rate, pitch, and select from multiple voices

## Quick Start

### For End Users

Download the installer for your platform:
- **macOS**: `Emergency TTS Presenter-1.0.0.dmg` or `Emergency TTS Presenter-1.0.0-arm64.dmg`
- **Windows**: `Emergency TTS Presenter Setup 1.0.0.exe`
- **Linux**: `Emergency TTS Presenter-1.0.0.AppImage` or `.deb`/`.rpm` packages

See [INSTALL.md](INSTALL.md) for detailed installation instructions.

### For Developers

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build the project:
   ```bash
   npm run build
   ```
4. Run in development mode:
   ```bash
   npm run dev
   ```

## System Requirements

- **macOS**: 10.13+ (Intel or Apple Silicon)
- **Windows**: 10+ (64-bit or 32-bit)
- **Linux**: Ubuntu 18.04+, Debian 10+, Fedora 30+, or equivalent
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 200MB for application + cache space
- **Internet**: Optional (required for AWS Polly only)

## Project Structure

```
emergency-tts-presenter/
├── src/
│   ├── main/              # Electron main process (Node.js)
│   │   ├── tts/           # TTS engine adapters
│   │   ├── audio/         # Audio playback and processing
│   │   ├── keyboard/      # Keyboard shortcut management
│   │   └── script/        # Script file operations
│   ├── renderer/          # Electron renderer process (Browser)
│   └── shared/            # Shared types and utilities
├── tests/                 # Unit and property-based tests
├── assets/                # Icons and resources
├── dist/                  # Compiled output
└── release/               # Distribution packages
```

## Development

### Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run dev` - Build and run in development mode
- `npm start` - Run the compiled application
- `npm test` - Run all tests
- `npm run test:watch` - Run tests in watch mode
- `npm run pack` - Create unpacked distribution (for testing)
- `npm run dist` - Create distribution packages for current platform
- `npm run dist:mac` - Build macOS installers (.dmg, .zip)
- `npm run dist:win` - Build Windows installers (.exe, portable)
- `npm run dist:linux` - Build Linux packages (.AppImage, .deb, .rpm)

### Building for Distribution

See [BUILD.md](BUILD.md) for detailed build instructions including:
- Cross-platform building
- Code signing setup
- CI/CD integration
- Troubleshooting build issues

## Testing

This project uses comprehensive testing with both unit and property-based tests:

- **Jest**: Unit testing framework
- **fast-check**: Property-based testing library (minimum 100 iterations per property)

All property-based tests are tagged with:
```typescript
// Feature: emergency-tts-presenter, Property {number}: {property_text}
```

Run tests:
```bash
npm test                    # Run all tests
npm run test:watch          # Watch mode
npm test -- --coverage      # With coverage report
```

## TTS Engine Setup

### Local TTS (Offline)

- **macOS**: Built-in NSSpeechSynthesizer (no setup required)
- **Windows**: Built-in SAPI 5 (no setup required)
- **Linux**: Install espeak-ng or Festival:
  ```bash
  # Ubuntu/Debian
  sudo apt-get install espeak-ng
  
  # Fedora/RHEL
  sudo dnf install espeak-ng
  ```

### AWS Polly (Online, Higher Quality)

1. Create AWS account at https://aws.amazon.com
2. Create IAM user with `AmazonPollyReadOnlyAccess` policy
3. Configure credentials in the application setup wizard

**Free Tier**: 5 million characters/month for first 12 months

## Usage

### Basic Workflow

1. **Launch** the application
2. **Type** text in the input field or **load** a script file
3. **Press** Ctrl/Cmd+Enter to speak
4. **Navigate** through script blocks with Ctrl/Cmd+Up/Down
5. **Stop** playback with Ctrl/Cmd+.

### Keyboard Shortcuts

- `Ctrl/Cmd + Enter` - Speak current text/block
- `Ctrl/Cmd + .` - Stop playback
- `Ctrl/Cmd + Up` - Previous script block
- `Ctrl/Cmd + Down` - Next script block
- `F11` - Toggle presentation mode
- `F1` - Show help

See in-app help (F1) for complete shortcut reference.

## Configuration

Configuration is stored in:
- **macOS**: `~/.emergency-tts-presenter/config.json`
- **Windows**: `%USERPROFILE%\.emergency-tts-presenter\config.json`
- **Linux**: `~/.emergency-tts-presenter/config.json`

Settings include:
- Preferred TTS engine (AWS Polly or local)
- Default voice profile (voice, rate, pitch)
- Audio settings (volume, output device)
- Keyboard shortcuts
- Cache settings

## Documentation

- [INSTALL.md](INSTALL.md) - Installation guide for all platforms
- [BUILD.md](BUILD.md) - Build and packaging instructions
- [HELP_IMPLEMENTATION.md](HELP_IMPLEMENTATION.md) - In-app help content
- `.kiro/specs/emergency-tts-presenter/` - Requirements, design, and implementation plan

## Architecture

The application uses a hybrid TTS approach:

1. **Primary**: AWS Polly (cloud-based, high-quality voices)
2. **Fallback**: Platform-native TTS (offline capability)
3. **Caching**: LRU cache (100MB limit) for repeated phrases

Key components:
- **TTS Orchestrator**: Routes requests, manages fallback, handles caching
- **Audio Player**: Playback control, volume management, device selection
- **Script Manager**: File operations, segmentation, navigation
- **Keyboard Manager**: Global shortcuts, customization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass: `npm test`
6. Submit a pull request

## License

MIT License - See LICENSE file for details

## Support

- **In-app Help**: Press F1 or use Help menu
- **Troubleshooting**: See [INSTALL.md](INSTALL.md#troubleshooting)
- **Issues**: Report bugs on GitHub (if applicable)

## Acknowledgments

- Built with [Electron](https://www.electronjs.org/)
- TTS powered by [AWS Polly](https://aws.amazon.com/polly/) and platform-native engines
- Testing with [Jest](https://jestjs.io/) and [fast-check](https://fast-check.dev/)

---

**Emergency TTS Presenter** - Enabling communication when it matters most.
