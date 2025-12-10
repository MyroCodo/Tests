# Troubleshooting Guide

This guide helps you resolve common issues with Emergency TTS Presenter.

## Audio Issues

### No Sound / Audio Not Playing

**Symptoms**: You press speak but hear nothing.

**Solutions**:
1. **Check system volume**: Ensure your computer's volume is not muted or too low
2. **Check app volume**: Look at the volume slider in the left panel - it should be above 0%
3. **Check audio device**: 
   - Go to Voice Settings
   - Verify the correct audio output device is selected
   - Try switching to a different device if available
4. **Test with system audio**: Play a video or music to confirm your speakers/headphones work
5. **Restart the application**: Sometimes a fresh start resolves audio issues

### Audio Cuts Out or Stutters

**Symptoms**: Audio plays but is choppy or stops unexpectedly.

**Solutions**:
1. **Check CPU usage**: Close other applications to free up resources
2. **Check network connection**: If using AWS Polly, poor internet can cause issues
3. **Switch to local TTS**: Go to Voice Settings and select a local voice
4. **Reduce speech rate**: Slower speech may play more smoothly
5. **Clear audio cache**: Delete `~/.emergency-tts-presenter/cache/` folder

### Wrong Audio Device

**Symptoms**: Audio plays on the wrong speakers/headphones.

**Solutions**:
1. **Change output device**:
   - Go to Voice Settings
   - Select the correct audio output device from the dropdown
2. **Set system default**: Change your system's default audio device
3. **Reconnect device**: Unplug and replug your headphones/speakers

## TTS Engine Issues

### AWS Polly Not Working

**Symptoms**: Error messages about AWS connection or authentication.

**Solutions**:
1. **Check internet connection**: AWS Polly requires internet access
2. **Verify AWS credentials**:
   - Ensure your AWS Access Key ID and Secret Access Key are correct
   - Check that your AWS account has Polly permissions
   - Verify your AWS region is correct (e.g., us-east-1)
3. **Check AWS service status**: Visit AWS status page to see if Polly is down
4. **Use local TTS as fallback**: The app should automatically switch, but you can manually select a local voice
5. **Re-run wizard**: Go to Help → Run Setup Wizard to reconfigure AWS

### Local TTS Not Available

**Symptoms**: No local voices appear in voice selection.

**Solutions**:

**macOS**:
- Local TTS should work out of the box
- Try running: `say "test"` in Terminal to verify
- If it doesn't work, check System Preferences → Accessibility → Speech

**Windows**:
- Windows TTS (SAPI 5) should be built-in
- Go to Settings → Time & Language → Speech to verify voices are installed
- Install additional voices from Microsoft Store if needed

**Linux**:
- Install espeak-ng: `sudo apt-get install espeak-ng` (Ubuntu/Debian)
- Or install festival: `sudo apt-get install festival`
- Test with: `espeak-ng "test"` or `echo "test" | festival --tts`

### TTS Engine Fallback Not Working

**Symptoms**: App shows error instead of falling back to local TTS.

**Solutions**:
1. **Ensure local TTS is installed**: See "Local TTS Not Available" above
2. **Check error logs**: Look in `~/.emergency-tts-presenter/logs/` for details
3. **Restart application**: Fresh start may resolve the issue
4. **Manually switch engines**: Go to Voice Settings and select a local voice

## Script Issues

### Script Won't Load

**Symptoms**: Error when trying to open a script file.

**Solutions**:
1. **Check file size**: Files must be under 100KB
   - Split large files into smaller ones
   - Remove unnecessary content
2. **Check file encoding**: File must be UTF-8 encoded
   - Open in a text editor and save as UTF-8
   - On Windows, use Notepad and "Save As" → Encoding: UTF-8
3. **Check file permissions**: Ensure you have read access to the file
4. **Check file path**: Ensure the file exists and path is correct

### Script Blocks Not Appearing

**Symptoms**: Script loads but shows as one big block or no blocks.

**Solutions**:
1. **Add blank lines**: Blocks are separated by double newlines (`\n\n`)
   - Add empty lines between sections of your script
   - Each block should be separated by at least one blank line
2. **Check formatting**: Ensure your text file has proper line breaks
3. **Reload script**: Try closing and reopening the script file

### Can't Save Script

**Symptoms**: Error when trying to save script changes.

**Solutions**:
1. **Check file permissions**: Ensure you have write access to the file
2. **Check disk space**: Ensure you have enough free disk space
3. **Use "Save As"**: Try saving to a different location
4. **Check file path**: Ensure the directory exists

## Performance Issues

### Slow TTS Response

**Symptoms**: Long delay between pressing speak and hearing audio.

**Solutions**:
1. **Use cache**: Repeated text should be instant (cached)
2. **Switch to local TTS**: Local engines are faster than AWS Polly
3. **Check internet speed**: AWS Polly requires good internet connection
4. **Reduce text length**: Shorter text converts faster
5. **Pre-generate audio**: Speak through your script once before presenting to cache everything

### Application Freezes or Crashes

**Symptoms**: App becomes unresponsive or closes unexpectedly.

**Solutions**:
1. **Check system resources**: Close other applications
2. **Update application**: Ensure you're running the latest version
3. **Clear cache**: Delete `~/.emergency-tts-presenter/cache/` folder
4. **Reset configuration**: Delete `~/.emergency-tts-presenter/config.json` (will reset settings)
5. **Check error logs**: Look in `~/.emergency-tts-presenter/logs/` for crash details
6. **Reinstall application**: Uninstall and reinstall as last resort

## Configuration Issues

### Settings Not Saving

**Symptoms**: Changes to voice settings or preferences don't persist.

**Solutions**:
1. **Check file permissions**: Ensure write access to `~/.emergency-tts-presenter/`
2. **Check disk space**: Ensure you have free disk space
3. **Close properly**: Don't force-quit the app; use File → Quit
4. **Reset configuration**: Delete config file and reconfigure

### Keyboard Shortcuts Not Working

**Symptoms**: Pressing shortcuts does nothing.

**Solutions**:
1. **Check focus**: Ensure the application window is focused
2. **Check for conflicts**: Other apps may be capturing the same shortcuts
3. **Try alternative shortcuts**: Some shortcuts have alternatives (e.g., Ctrl+Y vs Ctrl+Shift+Z for redo)
4. **Restart application**: Fresh start may resolve the issue
5. **Check OS shortcuts**: System shortcuts may override app shortcuts

## Getting More Help

If you're still experiencing issues:

1. **Check error details**: Click "Show Details" in error dialogs and copy the information
2. **Check logs**: Look in `~/.emergency-tts-presenter/logs/` for detailed error logs
3. **Report the issue**: Include:
   - What you were trying to do
   - What happened instead
   - Error messages and logs
   - Your operating system and version
   - Whether you're using AWS Polly or local TTS

## Emergency Workarounds

If you need to present RIGHT NOW and something isn't working:

1. **Use quick text mode**: Type directly in the text input instead of loading a script
2. **Use local TTS**: Switch to a local voice to avoid network issues
3. **Lower your expectations**: Local TTS may not sound as good as AWS Polly, but it works
4. **Have a backup**: Keep your script printed or on another device just in case
5. **Test beforehand**: Always test your setup before the actual presentation
