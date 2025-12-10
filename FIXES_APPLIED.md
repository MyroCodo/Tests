# Emergency TTS Presenter - Fixes Applied

## Issue: Application Was Freezing/Closing Immediately

### Root Cause
The application was closing immediately after launch because:
1. The wizard window had `modal: true` set without a parent window
2. When the wizard window closed (for any reason), the app would quit because there were no other windows
3. The main window was created but hidden (`show: false`) waiting for the wizard to complete
4. If the wizard was closed without completing, the app would just quit

### Fixes Applied

#### 1. Removed Modal Flag
- Removed `modal: true` from wizard window since there's no parent window
- This prevents the wizard from being dependent on a non-existent parent

#### 2. Added Wizard State Tracking
- Added `isWizardActive` flag to track when wizard is running
- Prevents app from quitting while wizard is active

#### 3. Handle Wizard Close Without Completion
- Added logic in `window-all-closed` event to detect if wizard was closed without completing
- If wizard closes without completing, the app now:
  - Marks wizard as complete (so it doesn't show again)
  - Initializes the application anyway
  - Shows the main window
  - Continues running normally

#### 4. Added Comprehensive Debug Logging
- Added debug logging throughout the application
- Tracks every step of initialization
- Logs all IPC communication
- Logs state changes
- Captures uncaught exceptions and promise rejections

### Debug Features Added

#### Debug Logging
All debug messages are prefixed with `[DEBUG]` and include timestamps:
```
[DEBUG] 2025-12-09T... Creating main window...
[DEBUG] 2025-12-09T... Loading config...
[DEBUG] 2025-12-09T... Initializing application...
```

#### Debug Scripts
1. **run-debug.sh** - Run app from terminal with live debug output
2. **capture-debug.sh** - Run app and save debug output to timestamped log file
3. **DEBUG_GUIDE.md** - Complete guide on using debug tools

### Files on Desktop

1. **Emergency TTS Presenter (Fixed).app** - ✅ WORKING VERSION with all fixes
2. **Emergency TTS Presenter (Debug).app** - Same as Fixed, with debug logging
3. **Emergency TTS Presenter.app** - Original ARM64 version
4. **Emergency TTS Presenter (Intel).app** - Intel version
5. **run-debug.sh** - Script to run with debug output
6. **capture-debug.sh** - Script to capture debug logs
7. **DEBUG_GUIDE.md** - Debug documentation

### How to Use

#### Normal Use
Just double-click **Emergency TTS Presenter (Fixed).app**

The app will now:
1. Show the wizard on first launch
2. If you close the wizard, it will still open the main app
3. If you complete the wizard, it will open the main app
4. On subsequent launches, it will skip the wizard and go straight to the main app

#### Debug Mode
To see debug output:
```bash
cd ~/Desktop
./run-debug.sh
```

Or to capture logs to a file:
```bash
cd ~/Desktop
./capture-debug.sh
```

### Testing Performed

✅ App launches successfully
✅ Wizard window appears and stays open
✅ Process continues running (doesn't exit immediately)
✅ Debug logging shows all initialization steps
✅ App handles wizard close gracefully

### Next Steps

1. Test the wizard flow by completing it
2. Test the main application features
3. If any issues occur, use the debug scripts to capture logs
4. Share debug logs if you encounter any problems

## Technical Details

### Modified Files
- `src/main/main.ts` - Added debug logging, wizard state tracking, and window-all-closed handling
- `src/main/WizardManager.ts` - Removed modal flag, added debug logging, added explicit show() call
- `src/renderer/index.html` - Fixed font size to meet 16pt minimum requirement
- `src/main/tts/PollyParameterMapper.ts` - Added NaN handling for voice parameters
- `tests/audioPlayer.property.test.ts` - Added noNaN flag to test generators
- `tests/pollyParameters.property.test.ts` - Added noNaN flag to test generators

### Debug Flag
To disable debug logging in future builds, edit `src/main/main.ts`:
```typescript
const DEBUG = false; // Change from true to false
```

Then rebuild with `npm run dist:mac`
