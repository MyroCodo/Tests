# Implementation Plan

- [x] 1. Set up project structure and dependencies
  - Initialize Electron + TypeScript project with proper build configuration
  - Install core dependencies: Electron, TypeScript, Jest, fast-check
  - Set up project directory structure (src/main, src/renderer, src/shared, tests)
  - Configure TypeScript compiler options for Node.js and browser targets
  - Set up Jest configuration for unit and property-based testing
  - _Requirements: All (foundational)_

- [x] 2. Implement core data models and types
  - Define TypeScript interfaces for VoiceProfile, Script, ScriptBlock, AudioBuffer, AppConfig
  - Create type definitions for TTS engine responses and audio formats
  - Implement validation functions for voice parameters (rate 0.5-2.0, pitch 0.8-1.2)
  - _Requirements: 3.3, 3.4, 2.2_

- [x] 3. Implement configuration management
  - [x] 3.1 Create configuration store with JSON file persistence
    - Implement AppConfig loading from ~/.emergency-tts-presenter/config.json
    - Implement AppConfig saving with atomic write operations
    - Set default configuration values (80% volume, preferred engine, default voice)
    - _Requirements: 3.5, 8.1_

  - [x] 3.2 Write property test for configuration persistence
    - **Property 9: Configuration persistence across sessions**
    - **Validates: Requirements 3.5**

  - [x] 3.3 Write unit tests for configuration validation
    - Test default value handling
    - Test invalid configuration rejection
    - Test configuration migration from older versions
    - _Requirements: 3.5_

- [x] 4. Implement local TTS adapter
  - [x] 4.1 Create LocalTTSAdapter interface and platform detection
    - Implement platform detection (macOS, Windows, Linux)
    - Create base LocalTTSAdapter interface with synthesize() and listVoices()
    - _Requirements: 5.2, 7.2_

  - [x] 4.2 Implement macOS TTS using NSSpeechSynthesizer
    - Use Node.js child_process to call 'say' command with parameters
    - Map voice parameters (rate, pitch) to 'say' command flags
    - Capture audio output to WAV file
    - _Requirements: 5.2_

  - [x] 4.3 Implement Linux TTS using espeak-ng
    - Use child_process to spawn espeak-ng with text input
    - Map voice parameters to espeak-ng flags (-s for speed, -p for pitch)
    - Capture audio output to WAV file
    - _Requirements: 5.2_

  - [x] 4.4 Implement Windows TTS using SAPI 5
    - Use PowerShell Add-Type to access System.Speech.Synthesis
    - Create PowerShell script that accepts text and parameters
    - Save audio output to WAV file
    - _Requirements: 5.2_

  - [x] 4.5 Write unit tests for local TTS adapters
    - Test voice listing on each platform
    - Test parameter mapping for rate and pitch
    - Test audio file generation
    - _Requirements: 5.2_

- [x] 5. Implement AWS Polly adapter
  - [x] 5.1 Create AWSPollyAdapter with AWS SDK integration
    - Install and configure AWS SDK for JavaScript v3
    - Implement synthesize() using PollyClient.synthesizeSpeech()
    - Implement listVoices() using PollyClient.describeVoices()
    - Handle AWS credential loading from config or environment
    - _Requirements: 5.1, 7.1_

  - [x] 5.2 Implement voice parameter mapping for Polly
    - Map rate (0.5-2.0) to Polly prosody rate percentage
    - Map pitch (0.8-1.2) to Polly prosody pitch percentage
    - Generate SSML tags for rate and pitch adjustments
    - _Requirements: 3.3, 3.4_

  - [x] 5.3 Write property test for voice parameter bounds
    - **Property 8: Voice parameter bounds validation**
    - **Validates: Requirements 3.3, 3.4**

  - [x] 5.4 Write unit tests for AWS Polly adapter
    - Test credential validation
    - Test SSML generation for voice parameters
    - Test error handling for network failures
    - Mock AWS SDK calls for deterministic testing
    - _Requirements: 5.1_

- [x] 6. Implement audio caching system
  - [x] 6.1 Create cache key generation and storage
    - Implement hash function for (text + voice parameters) to generate cache keys
    - Create cache directory structure at ~/.emergency-tts-presenter/cache/
    - Implement cache entry storage with metadata (timestamp, size, format)
    - _Requirements: 5.4_

  - [x] 6.2 Implement LRU cache eviction
    - Track cache entry access times
    - Implement eviction algorithm when cache exceeds 100MB
    - Remove oldest entries first until under limit
    - _Requirements: 5.4_

  - [x] 6.3 Write property test for audio caching
    - **Property 14: Audio caching for repeated text**
    - **Validates: Requirements 5.4**

  - [x] 6.4 Write unit tests for cache management
    - Test cache hit/miss scenarios
    - Test LRU eviction when size limit exceeded
    - Test cache persistence across application restarts
    - _Requirements: 5.4_

- [x] 7. Implement TTS orchestrator with fallback logic
  - [x] 7.1 Create TTSOrchestrator with engine routing
    - Implement synthesize() that checks cache first
    - Route to AWS Polly or local TTS based on configuration
    - Aggregate voices from all available engines in getAvailableVoices()
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 7.2 Implement fallback mechanism
    - Detect AWS Polly failures (network timeout, auth error, rate limit)
    - Automatically fall back to local TTS on AWS failure
    - Log fallback events for debugging
    - _Requirements: 5.3_

  - [x] 7.3 Write property test for TTS engine fallback
    - **Property 13: TTS engine fallback on failure**
    - **Validates: Requirements 5.3**

  - [x] 7.4 Write property test for error handling
    - **Property 2: Error handling preserves input**
    - **Validates: Requirements 1.3**

  - [x] 7.5 Write unit tests for TTS orchestrator
    - Test engine selection logic
    - Test cache integration
    - Test fallback behavior with mocked engine failures
    - _Requirements: 5.1, 5.2, 5.3_

- [x] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement audio player
  - [x] 9.1 Create AudioPlayer with playback control
    - Use Web Audio API (in renderer process) or node-speaker (in main process)
    - Implement play() to decode and play audio buffers
    - Implement stop() to halt playback immediately
    - Track playback state (IDLE, PLAYING, STOPPED, ERROR)
    - _Requirements: 1.1, 4.2_

  - [x] 9.2 Implement volume control and device selection
    - Implement setVolume() to adjust gain node (0.0 to 1.0)
    - Implement getOutputDevices() to list available audio devices
    - Implement setOutputDevice() to route audio to selected device
    - _Requirements: 8.2, 8.4_

  - [x] 9.3 Implement audio normalization
    - Analyze audio buffer peak amplitude before playback
    - Apply gain adjustment to normalize to -3dB to 0dB range
    - Prevent clipping by limiting maximum amplitude
    - _Requirements: 8.3_

  - [x] 9.4 Write property test for volume adjustment
    - **Property 18: Volume adjustment bounds**
    - **Validates: Requirements 8.2**

  - [x] 9.5 Write property test for audio normalization
    - **Property 19: Audio normalization**
    - **Validates: Requirements 8.3**

  - [x] 9.6 Write property test for stop hotkey
    - **Property 11: Stop hotkey halts playback**
    - **Validates: Requirements 4.2**

  - [x] 9.7 Write unit tests for audio player
    - Test playback state transitions
    - Test volume control edge cases (0%, 100%)
    - Test device selection with invalid device IDs
    - _Requirements: 1.1, 8.2, 8.4_

- [x] 10. Implement script manager
  - [x] 10.1 Create script file operations
    - Implement loadScript() to read UTF-8 text files
    - Validate file size (max 100KB) before loading
    - Implement saveScript() to write files with atomic operations
    - Handle file system errors (not found, permission denied)
    - _Requirements: 2.1, 2.4, 2.5_

  - [x] 10.2 Implement script segmentation
    - Implement segmentScript() with configurable delimiter (default: \n\n)
    - Create ScriptBlock objects with id, text, startLine, endLine
    - Handle edge cases (empty blocks, single block, no delimiters)
    - _Requirements: 2.2_

  - [x] 10.3 Implement script navigation
    - Implement navigateToBlock() to move between blocks by index
    - Implement next/previous navigation with boundary checking
    - Track current block index in Script object
    - _Requirements: 2.3, 4.3_

  - [x] 10.4 Write property test for script segmentation
    - **Property 3: Script segmentation preserves content**
    - **Validates: Requirements 2.2**

  - [x] 10.5 Write property test for file size validation
    - **Property 5: File size validation**
    - **Validates: Requirements 2.4**

  - [x] 10.6 Write property test for save-load round trip
    - **Property 6: Script save-load round trip**
    - **Validates: Requirements 2.5**

  - [x] 10.7 Write property test for block triggering
    - **Property 4: Block triggering sends correct text**
    - **Validates: Requirements 2.3**

  - [x] 10.8 Write property test for navigation
    - **Property 12: Navigation hotkeys change block index**
    - **Validates: Requirements 4.3**

  - [x] 10.9 Write unit tests for script manager
    - Test file loading with various encodings
    - Test segmentation with different delimiters
    - Test navigation boundary conditions (first/last block)
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

- [x] 11. Implement keyboard shortcut manager
  - [x] 11.1 Create global shortcut registration
    - Use Electron globalShortcut API for system-wide shortcuts
    - Implement register() to bind actions to shortcuts
    - Implement unregister() to remove shortcuts
    - Handle shortcut conflicts and validation
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 11.2 Implement default shortcuts
    - Register Ctrl/Cmd+Enter for speak action
    - Register Ctrl/Cmd+. for stop action
    - Register Ctrl/Cmd+Up/Down for navigation
    - Register F11 for presentation mode toggle
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 11.3 Write property test for hotkey triggers TTS
    - **Property 10: Hotkey triggers TTS**
    - **Validates: Requirements 4.1**

  - [x] 11.4 Write unit tests for keyboard shortcuts
    - Test shortcut registration and unregistration
    - Test conflict detection
    - Test custom shortcut validation
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

- [x] 12. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Implement main application controller
  - [x] 13.1 Create application state management
    - Implement central state store for current script, voice profile, playback state
    - Create event emitter for state changes to update UI
    - Handle state transitions (idle → processing → playing → idle)
    - _Requirements: 1.2, 1.5, 6.4_

  - [x] 13.2 Wire up TTS synthesis flow
    - Connect text input to TTS orchestrator
    - Connect script block selection to TTS orchestrator
    - Handle synthesis completion and audio playback
    - Update UI with visual feedback during processing
    - _Requirements: 1.1, 1.2, 2.3_

  - [x] 13.3 Implement voice profile management
    - Load voice profile from configuration on startup
    - Apply voice selection to all TTS operations
    - Persist voice profile changes to configuration
    - _Requirements: 3.2, 3.5_

  - [x] 13.4 Write property test for TTS synthesis
    - **Property 1: TTS synthesis produces audio output**
    - **Validates: Requirements 1.1**

  - [x] 13.5 Write property test for voice selection persistence
    - **Property 7: Voice selection persistence**
    - **Validates: Requirements 3.2**

  - [x] 13.6 Write property test for UI state synchronization
    - **Property 16: UI state synchronization**
    - **Validates: Requirements 1.2, 1.5, 6.4**

  - [x] 13.7 Write unit tests for application controller
    - Test state transitions
    - Test event emission for UI updates
    - Test error handling and recovery
    - _Requirements: 1.1, 1.2, 3.2_

- [x] 14. Implement renderer UI components
  - [x] 14.1 Create text input component
    - Build text input field with Enter key binding
    - Display character count (max 500)
    - Show visual feedback during TTS processing
    - Clear input after successful synthesis
    - _Requirements: 1.1, 1.2_

  - [x] 14.2 Create script view component
    - Display script blocks with navigation controls
    - Highlight current block
    - Show block numbers and line ranges
    - Support click-to-select block
    - _Requirements: 2.2, 2.3, 6.4_

  - [x] 14.3 Create controls panel
    - Add speak, stop, next, previous buttons
    - Display current voice profile
    - Show playback state indicator
    - Add volume slider
    - _Requirements: 4.1, 4.2, 4.3, 8.2_

  - [x] 14.4 Create voice settings dialog
    - List available voices from TTS orchestrator
    - Add rate slider (50% to 200%)
    - Add pitch slider (-20% to +20%)
    - Add audio test button
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 8.5_

  - [x] 14.5 Implement presentation mode
    - Hide non-essential UI elements (settings, file menu)
    - Maximize script view area
    - Increase font sizes for readability
    - Add toggle button or F11 shortcut
    - _Requirements: 6.3_

  - [x] 14.6 Apply UI styling and accessibility
    - Set minimum font size to 16pt for all text
    - Implement clean, distraction-free design
    - Add visual status indicators (TTS state, playback, position)
    - Ensure keyboard navigation works throughout UI
    - _Requirements: 6.1, 6.2, 6.4_

  - [x] 14.7 Write property test for font size minimum
    - **Property 15: Font size minimum**
    - **Validates: Requirements 6.2**

  - [x] 14.8 Write property test for mode switching
    - **Property 17: Mode switching preserves context**
    - **Validates: Requirements 6.5**

  - [x] 14.9 Write property test for audio test
    - **Property 20: Audio test uses current settings**
    - **Validates: Requirements 8.5**

  - [x] 14.10 Write unit tests for UI components
    - Test input validation and character limits
    - Test script block selection and navigation
    - Test control button states
    - Test voice settings validation
    - _Requirements: 1.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4_

- [x] 15. Implement quick-start wizard
  - [x] 15.1 Create wizard UI flow
    - Build multi-step wizard dialog (welcome, TTS setup, audio test, done)
    - Add skip option for experienced users
    - Show progress indicator
    - _Requirements: 7.3_

  - [x] 15.2 Implement TTS engine setup step
    - Detect available local TTS engines automatically
    - Provide AWS credentials input form (optional)
    - Test AWS connection if credentials provided
    - Select default engine based on availability
    - _Requirements: 7.1, 7.2_

  - [x] 15.3 Implement audio test step
    - Play sample phrase using selected TTS engine
    - Allow voice selection and volume adjustment
    - Confirm audio output is working
    - Provide troubleshooting tips if test fails
    - _Requirements: 7.4, 8.5_

  - [x] 15.4 Write unit tests for wizard
    - Test wizard flow completion
    - Test TTS engine detection
    - Test AWS credential validation
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 16. Implement file menu and script loading
  - [x] 16.1 Create file menu with Electron
    - Add "Open Script" menu item with file dialog
    - Add "Save Script" and "Save As" menu items
    - Add "New Script" to clear current script
    - Add "Recent Files" submenu
    - _Requirements: 2.1, 2.5_

  - [x] 16.2 Wire up file operations to script manager
    - Connect "Open Script" to loadScript()
    - Connect "Save Script" to saveScript()
    - Handle file operation errors with user-friendly dialogs
    - Update window title with current file name
    - _Requirements: 2.1, 2.5_

  - [x] 16.3 Write unit tests for file menu
    - Test file dialog integration
    - Test recent files tracking
    - Test error handling for file operations
    - _Requirements: 2.1, 2.5_

- [-] 17. Implement IPC communication between main and renderer
  - [x] 17.1 Set up Electron IPC channels
    - Create IPC handlers in main process for TTS, file ops, config
    - Create IPC invoke methods in renderer preload script
    - Implement secure context isolation
    - _Requirements: All (infrastructure)_

  - [x] 17.2 Implement TTS IPC handlers
    - Handle synthesize requests from renderer
    - Handle voice list requests
    - Handle audio test requests
    - Stream audio data back to renderer
    - _Requirements: 1.1, 3.1, 8.5_

  - [x] 17.3 Write unit tests for IPC communication
    - Test message serialization/deserialization
    - Test error propagation from main to renderer
    - Test audio data streaming
    - _Requirements: 1.1_

- [x] 18. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 19. Implement error handling and user feedback
  - [x] 19.1 Create error dialog component
    - Display user-friendly error messages
    - Provide actionable suggestions (e.g., check network, install TTS engine)
    - Add "Copy Error Details" button for troubleshooting
    - _Requirements: 1.3_

  - [x] 19.2 Implement error handling throughout application
    - Catch and handle TTS engine errors
    - Catch and handle file operation errors
    - Catch and handle audio playback errors
    - Log errors to file for debugging
    - _Requirements: 1.3_

  - [x] 19.3 Write unit tests for error handling
    - Test error message generation
    - Test error recovery flows
    - Test error logging
    - _Requirements: 1.3_

- [x] 20. Add documentation and help
  - [x] 20.1 Create in-app help documentation
    - Write quick start guide
    - Document keyboard shortcuts
    - Add troubleshooting section
    - Create FAQ
    - _Requirements: 7.5_

  - [x] 20.2 Add help menu and documentation access
    - Add "Help" menu with documentation link
    - Add "Keyboard Shortcuts" reference dialog
    - Add "About" dialog with version info
    - _Requirements: 7.5_

- [x] 21. Package application for distribution
  - [x] 21.1 Configure Electron Builder
    - Set up build configuration for macOS, Windows, Linux
    - Configure app icons and metadata
    - Set up code signing (if certificates available)
    - _Requirements: All (deployment)_

  - [x] 21.2 Create installers
    - Build .dmg for macOS
    - Build .exe installer for Windows
    - Build .AppImage and .deb for Linux
    - Test installers on each platform
    - _Requirements: All (deployment)_

  - [x] 21.3 Write installation documentation
    - Document system requirements
    - Document TTS engine installation (for local TTS)
    - Document AWS setup (for Polly)
    - Create platform-specific installation guides
    - _Requirements: 7.1, 7.2, 7.5_

- [x] 22. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
