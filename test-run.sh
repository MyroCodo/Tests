#!/bin/bash

echo "Starting Emergency TTS Presenter with debug output..."
echo "Press Ctrl+C to stop"
echo "================================"

"./release/mac-arm64/Emergency TTS Presenter.app/Contents/MacOS/Emergency TTS Presenter" 2>&1 | tee /tmp/emergency-tts-debug.log
