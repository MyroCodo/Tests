# Emergency TTS Presenter - Debug Guide

## Debug Version Installed

I've added comprehensive debug logging to help identify where the application is freezing.

## Files on Your Desktop

1. **Emergency TTS Presenter (Debug).app** - The debug-enabled version
2. **run-debug.sh** - Script to run the app from terminal with full debug output

## How to Debug the Freezing Issue

### Option 1: Run from Terminal (RECOMMENDED)

This will show all debug output in real-time:

```bash
cd ~/Desktop
./run-debug.sh
```

Or run directly:

```bash
"~/Desktop/Emergency TTS Presenter (Debug).app/Contents/MacOS/Emergency TTS Presenter"
```

### Option 2: View Console Logs

1. Open **Console.app** (in /Applications/Utilities/)
2. Launch the app from Desktop
3. Filter for "Emergency TTS Presenter" or "DEBUG"
4. Watch for debug messages

## What the Debug Logs Show

The debug logging tracks:

- **Application Startup**: Window creation, HTML loading
- **Initialization**: Each component being created (ConfigStore, TTSOrchestrator, AudioPlayer, etc.)
- **IPC Communication**: All messages between UI and backend
- **TTS Operations**: When text-to-speech is triggered
- **State Changes**: Playback state transitions
- **Errors**: Any uncaught exceptions or promise rejections

## Debug Log Format

All debug messages follow this format:
```
[DEBUG] 2025-12-09T... <message>
```

## Common Freeze Points to Watch For

Look for where the logs stop to identify the freeze point:

1. **During Startup**:
   - "Creating main window..."
   - "Loading HTML..."
   - "Initializing application..."
   - "Creating TTSOrchestrator..."
   - "Creating AudioPlayer..."

2. **During TTS**:
   - "IPC: tts:speakText called..."
   - "Setting current text..."
   - "Speaking current text..."

3. **During Audio Playback**:
   - "State changed: PLAYING"

## What to Look For

When the app freezes, note:

1. **Last debug message** - This shows where it froze
2. **Any error messages** - Look for "ERROR" or "UNCAUGHT EXCEPTION"
3. **What you were doing** - Typing text? Clicking speak? Loading script?

## Reporting the Issue

Please share:
1. The last few debug messages before the freeze
2. What action triggered the freeze
3. Any error messages

## Quick Test

Try these actions and note when it freezes:

1. Launch app - does it freeze during startup?
2. Type "Hello world" - does it freeze?
3. Click Speak button - does it freeze here?
4. Wait for audio - does it freeze during playback?

## Disabling Debug Mode

To disable debug logging, edit `src/main/main.ts` and change:
```typescript
const DEBUG = true;
```
to:
```typescript
const DEBUG = false;
```

Then rebuild with `npm run dist:mac`
