# Design Document: Emergency TTS Presenter

## Overview

The Emergency TTS Presenter is a desktop application that provides immediate text-to-speech capabilities for a presenter who has lost the ability to speak. The system prioritizes simplicity, reliability, and low latency to enable effective real-time communication with an audience.

The application uses a hybrid TTS approach: AWS Polly for high-quality voice synthesis when online, with automatic fallback to local open-source TTS engines (Festival, eSpeak-ng, or system TTS) for offline reliability. A clean, keyboard-driven interface allows the presenter to trigger speech with minimal interaction.

**Technology Stack:**
- **Frontend/UI**: Electron (cross-platform desktop app with web technologies)
- **Primary TTS**: AWS Polly (cloud-based, high-quality voices)
- **Fallback TTS**: 
  - macOS: NSSpeechSynthesizer (built-in)
  - Linux: eSpeak-ng or Festival
  - Windows: SAPI 5 (built-in)
- **Audio Caching**: Local file system with LRU cache
- **Configuration**: JSON file storage
- **Language**: TypeScript/Node.js

## Architecture

### System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Presentation UI Layer                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Text Input   │  │ Script View  │  │ Controls     │      │
│  │ Component    │  │ Component    │  │ Panel        │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Application Controller                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Keyboard Shortcut Manager                           │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Script Manager (load, save, segment, navigate)     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    TTS Service Layer                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  TTS Orchestrator (routing, fallback, caching)      │   │
│  └──────────────────────────────────────────────────────┘   │
│         │                                    │                │
│         ▼                                    ▼                │
│  ┌─────────────┐                    ┌─────────────┐         │
│  │ AWS Polly   │                    │ Local TTS   │         │
│  │ Adapter     │                    │ Adapter     │         │
│  └─────────────┘                    └─────────────┘         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Audio Playback Layer                      │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Audio Player (queue, volume, device selection)     │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Storage Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Audio Cache  │  │ Config Store │  │ Script Files │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

### Component Interaction Flow

1. **User Input → Controller**: User types text or selects script block, presses hotkey
2. **Controller → TTS Orchestrator**: Sends text with voice profile
3. **TTS Orchestrator**: Checks cache, routes to AWS Polly or local TTS
4. **TTS Engine → Audio Data**: Returns audio buffer (MP3, WAV, or PCM)
5. **Audio Player**: Plays audio through selected output device
6. **UI Update**: Visual feedback shows playback progress

## Components and Interfaces

### 1. TTS Orchestrator

**Responsibility**: Manages TTS engine selection, caching, and fallback logic.

**Interface**:
```typescript
interface TTSOrchestrator {
  synthesize(text: string, voiceProfile: VoiceProfile): Promise<AudioBuffer>;
  getAvailableVoices(): Promise<Voice[]>;
  setPreferredEngine(engine: 'aws' | 'local'): void;
  clearCache(): void;
}
```

**Key Methods**:
- `synthesize()`: Attempts AWS Polly first, falls back to local TTS on failure
- `getAvailableVoices()`: Aggregates voices from all available engines
- Cache lookup uses hash of (text + voice parameters) as key

### 2. AWS Polly Adapter

**Responsibility**: Interfaces with AWS Polly API for cloud-based TTS.

**Interface**:
```typescript
interface AWSPollyAdapter {
  synthesize(text: string, voiceId: string, options: PollyOptions): Promise<AudioBuffer>;
  listVoices(): Promise<PollyVoice[]>;
  testConnection(): Promise<boolean>;
}

interface PollyOptions {
  engine: 'standard' | 'neural';
  rate: string; // e.g., "100%", "150%"
  pitch: string; // e.g., "default", "+10%"
  outputFormat: 'mp3' | 'pcm';
}
```

### 3. Local TTS Adapter

**Responsibility**: Interfaces with platform-specific TTS engines.

**Interface**:
```typescript
interface LocalTTSAdapter {
  synthesize(text: string, voice: string, options: LocalTTSOptions): Promise<AudioBuffer>;
  listVoices(): Promise<LocalVoice[]>;
  isAvailable(): boolean;
}

interface LocalTTSOptions {
  rate: number; // 0.5 to 2.0
  pitch: number; // 0.8 to 1.2
  volume: number; // 0.0 to 1.0
}
```

**Platform Implementations**:
- **macOS**: Uses `NSSpeechSynthesizer` via Node.js native bindings
- **Linux**: Spawns `espeak-ng` or `festival` process
- **Windows**: Uses SAPI 5 via COM interface

### 4. Script Manager

**Responsibility**: Handles script file operations and segmentation.

**Interface**:
```typescript
interface ScriptManager {
  loadScript(filePath: string): Promise<Script>;
  saveScript(script: Script, filePath: string): Promise<void>;
  segmentScript(content: string, delimiter: string): ScriptBlock[];
  navigateToBlock(script: Script, index: number): ScriptBlock;
}

interface Script {
  filePath: string;
  content: string;
  blocks: ScriptBlock[];
  currentBlockIndex: number;
}

interface ScriptBlock {
  id: string;
  text: string;
  startLine: number;
  endLine: number;
}
```

**Segmentation Logic**:
- Default delimiter: double newline (`\n\n`)
- Alternative: custom markers like `---` or `###`
- Maximum block size: 1000 characters (for TTS processing)

### 5. Audio Player

**Responsibility**: Manages audio playback queue and device output.

**Interface**:
```typescript
interface AudioPlayer {
  play(audioBuffer: AudioBuffer): Promise<void>;
  stop(): void;
  setVolume(level: number): void; // 0.0 to 1.0
  setOutputDevice(deviceId: string): void;
  getPlaybackState(): PlaybackState;
}

enum PlaybackState {
  IDLE,
  PLAYING,
  PAUSED,
  ERROR
}
```

### 6. Keyboard Shortcut Manager

**Responsibility**: Registers and handles global keyboard shortcuts.

**Interface**:
```typescript
interface KeyboardShortcutManager {
  register(action: string, shortcut: string, handler: () => void): void;
  unregister(action: string): void;
  updateShortcut(action: string, newShortcut: string): void;
}
```

**Default Shortcuts**:
- `Ctrl+Enter` / `Cmd+Enter`: Speak current text/block
- `Ctrl+.` / `Cmd+.`: Stop playback
- `Ctrl+Down` / `Cmd+Down`: Next script block
- `Ctrl+Up` / `Cmd+Up`: Previous script block
- `F11`: Toggle presentation mode

## Data Models

### VoiceProfile

```typescript
interface VoiceProfile {
  id: string;
  name: string;
  engine: 'aws' | 'local';
  voiceId: string;
  language: string;
  rate: number; // 0.5 to 2.0 (50% to 200%)
  pitch: number; // 0.8 to 1.2 (-20% to +20%)
}
```

### AudioCache Entry

```typescript
interface CacheEntry {
  key: string; // hash of text + voice parameters
  audioBuffer: Buffer;
  format: 'mp3' | 'wav' | 'pcm';
  timestamp: number;
  size: number; // bytes
}
```

**Cache Strategy**:
- LRU eviction when cache exceeds 100MB
- Cache location: `~/.emergency-tts-presenter/cache/`
- Cache persistence across sessions

### Configuration

```typescript
interface AppConfig {
  tts: {
    preferredEngine: 'aws' | 'local';
    awsRegion: string;
    awsCredentials?: {
      accessKeyId: string;
      secretAccessKey: string;
    };
    defaultVoiceProfile: VoiceProfile;
    cacheEnabled: boolean;
    maxCacheSize: number; // MB
  };
  audio: {
    defaultVolume: number;
    outputDeviceId?: string;
  };
  ui: {
    fontSize: number;
    theme: 'light' | 'dark';
    presentationMode: boolean;
  };
  shortcuts: Record<string, string>;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: TTS synthesis produces audio output

*For any* valid text input (non-empty, under 500 characters), when the TTS system is triggered, the system should produce an audio buffer and initiate playback through the audio output device.

**Validates: Requirements 1.1**

### Property 2: Error handling preserves input

*For any* text input, when the TTS engine fails to convert the text, the system should display an error message and the original input text should remain unchanged and available for retry.

**Validates: Requirements 1.3**

### Property 3: Script segmentation preserves content

*For any* valid text file content, when the script is segmented into blocks using any delimiter, the concatenation of all block texts should equal the original content (preserving all characters including whitespace).

**Validates: Requirements 2.2**

### Property 4: Block triggering sends correct text

*For any* script with multiple blocks, when a specific block is triggered by index, the text sent to the TTS engine should exactly match the text of that block.

**Validates: Requirements 2.3**

### Property 5: File size validation

*For any* text file, if the file size is less than or equal to 100KB and is valid UTF-8, the system should successfully load it; if the file size exceeds 100KB, the system should reject it with an appropriate error.

**Validates: Requirements 2.4**

### Property 6: Script save-load round trip

*For any* script content and modifications made in the editor, after saving to a file and reloading that file, the loaded content should exactly match the saved content.

**Validates: Requirements 2.5**

### Property 7: Voice selection persistence

*For any* voice selection, all subsequent TTS operations in the same session should use the selected voice until a different voice is explicitly selected.

**Validates: Requirements 3.2**

### Property 8: Voice parameter bounds validation

*For any* speech rate value between 50% and 200%, and any pitch value between -20% and +20%, when applied to the voice profile, the TTS engine should receive parameters within these bounds.

**Validates: Requirements 3.3, 3.4**

### Property 9: Configuration persistence across sessions

*For any* voice configuration changes (voice selection, rate, pitch), after saving and restarting the application, the loaded configuration should match the saved configuration.

**Validates: Requirements 3.5**

### Property 10: Hotkey triggers TTS

*For any* current text or script block, when the speak hotkey is pressed, the system should trigger speech synthesis for that text or block.

**Validates: Requirements 4.1**

### Property 11: Stop hotkey halts playback

*For any* active audio playback, when the stop hotkey is pressed, the audio output should immediately transition to a stopped state.

**Validates: Requirements 4.2**

### Property 12: Navigation hotkeys change block index

*For any* script with N blocks where N > 1, when navigation hotkeys are pressed, the current block index should increment (next) or decrement (previous) within the valid range [0, N-1].

**Validates: Requirements 4.3**

### Property 13: TTS engine fallback on failure

*For any* text input, when AWS Polly is unavailable or fails, and local TTS is configured, the system should automatically attempt synthesis using the local TTS engine.

**Validates: Requirements 5.3**

### Property 14: Audio caching for repeated text

*For any* text input that has been synthesized before with the same voice parameters, the second synthesis request should return cached audio without making a new TTS engine call.

**Validates: Requirements 5.4**

### Property 15: Font size minimum

*For any* text element in the user interface, the computed font size should be greater than or equal to 16pt.

**Validates: Requirements 6.2**

### Property 16: UI state synchronization

*For any* system state change (TTS processing, audio playback, script position), the UI should reflect the current state through appropriate visual indicators within one render cycle.

**Validates: Requirements 1.2, 1.5, 6.4**

### Property 17: Mode switching preserves context

*For any* cursor position and text selection in input mode, when switching to script mode and back to input mode, the cursor position and selection should be preserved.

**Validates: Requirements 6.5**

### Property 18: Volume adjustment bounds

*For any* volume adjustment value between 0% and 100%, when applied, the audio output level should be set to that value and subsequent playback should use the adjusted volume.

**Validates: Requirements 8.2**

### Property 19: Audio normalization

*For any* audio buffer generated by TTS, before playback begins, the system should apply normalization to ensure the peak amplitude is within a safe range (e.g., -3dB to 0dB).

**Validates: Requirements 8.3**

### Property 20: Audio test uses current settings

*For any* voice profile and volume setting, when the audio test is triggered, the sample phrase should be synthesized using the current voice profile and played at the current volume level.

**Validates: Requirements 8.5**

## Error Handling

### TTS Engine Errors

**AWS Polly Errors**:
- **Network timeout**: Retry once with exponential backoff (2s), then fall back to local TTS
- **Authentication failure**: Display error to user, prompt for credential re-entry
- **Rate limiting**: Queue request and retry after delay indicated by API
- **Invalid text**: Sanitize input (remove unsupported characters) and retry

**Local TTS Errors**:
- **Engine not found**: Display error with installation instructions for the platform
- **Synthesis failure**: Log error details, display user-friendly message
- **Audio format error**: Attempt conversion to supported format

### File Operation Errors

- **File not found**: Display error with file path, allow user to browse for file
- **Permission denied**: Display error, suggest checking file permissions
- **Invalid encoding**: Attempt to detect encoding and convert to UTF-8
- **File too large**: Display error with file size and limit, suggest splitting the file

### Audio Playback Errors

- **No audio device**: Display error, list available devices, allow selection
- **Device disconnected**: Pause playback, notify user, attempt to switch to default device
- **Buffer underrun**: Log warning, continue playback (may cause audio glitches)

### Configuration Errors

- **Corrupt config file**: Load default configuration, backup corrupt file
- **Invalid shortcut**: Reject shortcut, display error, keep previous shortcut
- **Missing required settings**: Use default values, prompt user to configure

## Testing Strategy

### Unit Testing

The system will use **Jest** as the primary unit testing framework for TypeScript/Node.js code.

**Unit Test Coverage**:
- **TTS Orchestrator**: Test engine selection logic, cache hit/miss scenarios, fallback behavior
- **Script Manager**: Test file parsing, segmentation with various delimiters, navigation edge cases
- **Audio Player**: Test playback state transitions, volume control, device selection
- **Configuration**: Test loading, saving, validation, default value handling
- **Keyboard Shortcuts**: Test registration, conflict detection, custom shortcut validation

**Example Unit Tests**:
- Test that empty text input is rejected
- Test that script segmentation handles edge cases (empty blocks, single block, no delimiters)
- Test that cache eviction works correctly when size limit is exceeded
- Test that invalid AWS credentials are detected and reported
- Test that audio normalization correctly scales amplitude

### Property-Based Testing

The system will use **fast-check** as the property-based testing library for TypeScript.

**Configuration**:
- Each property-based test will run a minimum of **100 iterations**
- Tests will use custom generators for domain-specific types (text, voice profiles, scripts)
- Each test will be tagged with a comment referencing the design document property

**Tag Format**: `// Feature: emergency-tts-presenter, Property {number}: {property_text}`

**Property Test Coverage**:
- Each of the 20 correctness properties defined above will be implemented as a single property-based test
- Tests will generate random valid inputs within specified constraints
- Tests will verify that the stated property holds across all generated inputs

**Custom Generators**:
- `arbitraryText()`: Generates random text strings (1-500 chars, various Unicode characters)
- `arbitraryVoiceProfile()`: Generates random voice profiles with valid parameters
- `arbitraryScript()`: Generates random scripts with multiple blocks
- `arbitraryAudioBuffer()`: Generates random audio buffers for testing playback

**Example Property Test**:
```typescript
// Feature: emergency-tts-presenter, Property 6: Script save-load round trip
it('should preserve script content through save-load cycle', () => {
  fc.assert(
    fc.property(arbitraryScript(), async (script) => {
      const tempFile = await saveScript(script);
      const loaded = await loadScript(tempFile);
      expect(loaded.content).toBe(script.content);
    }),
    { numRuns: 100 }
  );
});
```

### Integration Testing

**End-to-End Scenarios**:
- Complete workflow: Launch app → Configure AWS → Load script → Navigate blocks → Speak → Stop
- Offline mode: Disable network → Verify local TTS works → Re-enable network → Verify AWS Polly works
- Error recovery: Simulate AWS failure → Verify fallback → Restore AWS → Verify primary engine resumes

**Testing Tools**:
- **Electron testing**: Use Spectron or Playwright for Electron app testing
- **Mock TTS engines**: Create mock implementations for deterministic testing
- **Audio verification**: Use audio analysis libraries to verify output characteristics

### Manual Testing Checklist

- [ ] Test on all target platforms (macOS, Windows, Linux)
- [ ] Verify audio quality with different voices and parameters
- [ ] Test with real presentation scripts (various lengths and content)
- [ ] Verify keyboard shortcuts work in all contexts
- [ ] Test with different audio output devices (speakers, headphones, external)
- [ ] Verify UI is readable in different lighting conditions
- [ ] Test quick-start wizard with fresh installation
- [ ] Verify offline mode works without any network access

## Performance Considerations

### Latency Targets

- **TTS synthesis**: < 2 seconds for 500 character input (AWS Polly)
- **Cache lookup**: < 50ms
- **Audio playback start**: < 100ms after audio buffer is ready
- **Hotkey response**: < 200ms from key press to action
- **UI update**: < 16ms (60 FPS) for smooth visual feedback

### Optimization Strategies

1. **Preload common phrases**: Cache frequently used phrases on startup
2. **Parallel processing**: Start audio playback while caching in background
3. **Streaming**: For long text, consider streaming synthesis (AWS Polly supports this)
4. **Lazy loading**: Load voices list only when settings are opened
5. **Debouncing**: Debounce rapid hotkey presses to prevent queue buildup

### Resource Limits

- **Cache size**: Maximum 100MB, LRU eviction
- **Script file size**: Maximum 100KB
- **Concurrent TTS requests**: Maximum 3 (queue additional requests)
- **Audio buffer memory**: Maximum 50MB total in memory

## Security Considerations

### AWS Credentials

- Store credentials encrypted using platform keychain (macOS Keychain, Windows Credential Manager, Linux Secret Service)
- Never log credentials or include in error messages
- Support IAM roles for EC2/ECS deployments (no hardcoded credentials)
- Validate credentials before saving

### File System Access

- Restrict file operations to user-selected directories
- Validate file paths to prevent directory traversal
- Sanitize file names before saving
- Use secure temporary directory for cache

### Input Validation

- Sanitize text input to prevent injection attacks (though TTS engines are generally safe)
- Validate all configuration values before applying
- Limit input lengths to prevent resource exhaustion
- Validate audio device IDs before selection

## Deployment and Distribution

### Packaging

- **Electron Builder**: Package for macOS (.dmg), Windows (.exe installer), Linux (.AppImage, .deb)
- **Code signing**: Sign macOS and Windows builds for security
- **Auto-update**: Implement auto-update mechanism for bug fixes

### Installation

- **Size**: Target < 100MB installer (excluding TTS engine dependencies)
- **Dependencies**: Bundle Node.js runtime, include instructions for platform TTS engines
- **First run**: Quick-start wizard guides AWS setup or local TTS configuration

### Documentation

- **User guide**: Step-by-step setup instructions with screenshots
- **Troubleshooting**: Common issues and solutions (audio not working, AWS connection failed)
- **Keyboard shortcuts**: Reference card for all shortcuts
- **FAQ**: Answers to common questions about voice quality, offline mode, etc.

## Future Enhancements (Out of Scope for MVP)

- **Multi-language support**: UI localization and multi-language TTS
- **Voice cloning**: Custom voice training using user's pre-recorded audio
- **Remote control**: Mobile app to control presentation from phone
- **Slide integration**: Sync with PowerPoint/Keynote slides
- **Recording**: Save presentation audio to file for later playback
- **Collaboration**: Share scripts with other presenters
- **Analytics**: Track speaking pace, pauses, and timing
