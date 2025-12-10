#!/bin/bash

# Emergency TTS Presenter - Debug Capture Script
# This script runs the app and saves all debug output to a file

LOGFILE="$HOME/Desktop/emergency-tts-debug-$(date +%Y%m%d-%H%M%S).log"

echo "=========================================="
echo "Emergency TTS Presenter - Debug Capture"
echo "=========================================="
echo ""
echo "Starting application with debug logging..."
echo "Output will be saved to:"
echo "$LOGFILE"
echo ""
echo "The app will launch. Use it normally until it freezes."
echo "Then close this terminal or press Ctrl+C."
echo "Check the log file for debug information."
echo ""
echo "=========================================="
echo ""

# Run the app and capture all output
"./release/mac-arm64/Emergency TTS Presenter.app/Contents/MacOS/Emergency TTS Presenter" 2>&1 | tee "$LOGFILE"

echo ""
echo "=========================================="
echo "Debug log saved to:"
echo "$LOGFILE"
echo "=========================================="
