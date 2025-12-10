# TTS Engine Guide

This guide covers the text-to-speech engines supported by Emergency TTS Presenter, including setup, configuration, and troubleshooting.

## Overview

Emergency TTS Presenter supports two types of TTS engines:

1. **Cloud TTS**: AWS Polly (requires internet)
2. **Local TTS**: Platform-native engines (offline)

The app automatically falls back to local TTS if AWS Polly is unavailable.

## AWS Polly (Cloud)

### Advantages
- Highest quality voices
- Neural voices available
- Multiple languages and accents
- Consistent across platforms
- SSML support for advanced control

### Disadvantages
- Requires internet connection
- Costs money after free tier
- Slight latency (network dependent)
- Requires AWS account setup

### Setup
See [AWS_SETUP.md](AWS_SETUP.md) for detailed instructions.

### Best For
- Final presentations
- When internet is reliable
- When voice quality is critical
- Professional settings

## Local TTS (Platform-Native)

### macOS - NSSpeechSynthesizer

**Advantages**:
- Built-in, no installation required
- Excellent voice quality
- Fast, no network latency
- Free
- Multiple voices available

**Disadvantages**:
- Limited to macOS voices
- No neural voices

**Setup**:
No setup required. Works out of the box.

**Available Voices**:
- Alex (US English, male) - Default, high quality
- Samantha (US English, female) - Natural sounding
- Victoria (US English, female) - Clear
- Daniel (British English, male)
- Kate (British English, female)
- And many more...

**Add More Voices**:
1. Open System Preferences
2. Go to Accessibility → Spoken Content
3. Click "System Voice" → "Customize..."
4. Download additional voices

**Troubleshooting**:
- If no audio: Check System Preferences → Sound → Output
- If voice not found: Re-download voice in System Preferences
- If poor quality: Try different voice or adjust rate/pitch

### Windows - SAPI 5

**Advantages**:
- Built-in, no installation required
- Good voice quality
- Fast, no network latency
- Free
- Multiple voices available

**Disadvantages**:
- Quality varies by Windows version
- Fewer voices than macOS
- Some voices sound robotic

**Setup**:
No setup required. Works out of the box.

**Available Voices**:
- David (US English, male) - Default
- Zira (US English, female) - Natural
- Mark (US English, male) - Clear
- Additional voices available from Microsoft Store

**Add More Voices**:
1. Open Settings
2. Go to Time & Language → Speech
3. Click "Manage voices"
4. Download additional voices from Microsoft Store

**Troubleshooting**:
- If no audio: Check Settings → System → Sound → Output device
- If voice not found: Re-download voice from Microsoft Store
- If poor quality: Try different voice or update Windows

### Linux - espeak-ng / Festival

**Advantages**:
- Free and open source
- Works offline
- Lightweight
- Multiple languages

**Disadvantages**:
- Lower quality than macOS/Windows
- More robotic sounding
- Requires installation
- Limited voice options

**Setup - espeak-ng (Recommended)**:

Ubuntu/Debian:
```bash
sudo apt-get update
sudo apt-get install espeak-ng
```

Fedora/RHEL:
```bash
sudo dnf install espeak-ng
```

Arch Linux:
```bash
sudo pacman -S espeak-ng
```

**Setup - Festival (Alternative)**:

Ubuntu/Debian:
```bash
sudo apt-get install festival festvox-kallpc16k
```

Fedora/RHEL:
```bash
sudo dnf install festival festvox-slt-arctic-hts
```

**Available Voices**:
- espeak-ng: Multiple languages, robotic but clear
- Festival: Fewer languages, slightly more natural

**Troubleshooting**:
- If not working: Verify installation with `espeak-ng --version`
- If no audio: Check PulseAudio/ALSA with `speaker-test -t wav`
- If poor quality: Adjust rate/pitch, or consider AWS Polly

## Comparison Table

| Feature | AWS Polly | macOS Native | Windows Native | Linux (espeak-ng) |
|---------|-----------|--------------|----------------|-------------------|
| Quality | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐ |
| Setup | Complex | None | None | Simple |
| Cost | Paid* | Free | Free | Free |
| Offline | ❌ | ✅ | ✅ | ✅ |
| Latency | ~1-2s | <0.5s | <0.5s | <0.5s |
| Voices | 50+ | 20+ | 10+ | 5+ |
| Languages | 30+ | 20+ | 10+ | 100+ |

*Free tier: 5M chars/month for 12 months

## Choosing the Right Engine

### Use AWS Polly When:
- Voice quality is most important
- You have reliable internet
- You're within free tier limits
- Presenting to large audience
- Professional/formal setting

### Use Local TTS When:
- No internet available
- Practicing/testing
- Cost is a concern
- Low latency is critical
- Privacy is important (no data sent externally)

## Voice Configuration

### Speech Rate

Controls how fast the text is spoken.

- **50%**: Very slow, good for complex content
- **100%**: Normal speed (default)
- **150%**: Faster, good for familiar content
- **200%**: Very fast, for experienced users

**Recommendation**: Start at 100%, adjust based on audience and content.

### Pitch

Controls the voice pitch/tone.

- **-20%**: Lower pitch, more authoritative
- **0%**: Normal pitch (default)
- **+20%**: Higher pitch, more energetic

**Recommendation**: Use default (0%) unless you have specific preference.

### Volume

Controls audio output level.

- **0%**: Muted
- **80%**: Default, good starting point
- **100%**: Maximum

**Recommendation**: Set to 80%, adjust based on venue and speakers.

## Audio Quality Tips

### For Best Quality:

1. **Use AWS Polly neural voices** (if available)
2. **On macOS**: Use Alex, Samantha, or downloaded premium voices
3. **On Windows**: Use Zira or download additional voices
4. **On Linux**: Use espeak-ng with adjusted rate/pitch

### Improve Local TTS:

1. **Adjust rate**: Slower often sounds better
2. **Adjust pitch**: Slight adjustments can help
3. **Use punctuation**: Helps with pacing and intonation
4. **Break into sentences**: Shorter blocks sound more natural
5. **Test different voices**: Quality varies significantly

### Audio Normalization

The app automatically normalizes audio to prevent:
- Sudden loud sounds
- Inconsistent volume between blocks
- Clipping/distortion

This is enabled by default and recommended to keep on.

## Caching

The app caches generated audio to improve performance:

- **Cache location**: `~/.emergency-tts-presenter/cache/`
- **Max size**: 100MB (configurable)
- **Eviction**: LRU (least recently used)

**Benefits**:
- Faster playback for repeated text
- Reduced AWS Polly costs
- Works offline for cached content

**Clear cache**:
1. Go to Settings → Advanced
2. Click "Clear Audio Cache"
3. Confirm

## Fallback Behavior

If AWS Polly fails, the app automatically falls back to local TTS:

**Fallback triggers**:
- No internet connection
- AWS credentials invalid
- AWS rate limit exceeded
- AWS service outage
- Network timeout

**Indicator**: Status bar shows "Using Local TTS (Fallback)"

**To disable fallback**:
1. Go to Settings → TTS Engine
2. Uncheck "Enable automatic fallback"
3. App will show error instead of falling back

## Platform-Specific Issues

### macOS

**Issue**: "Voice not available"
**Fix**: Download voice in System Preferences → Accessibility → Spoken Content

**Issue**: Audio cuts out
**Fix**: Check System Preferences → Sound → Output device

**Issue**: Poor quality on older Macs
**Fix**: Use AWS Polly or download better voices

### Windows

**Issue**: Robotic voice
**Fix**: Download better voices from Microsoft Store or use AWS Polly

**Issue**: Voice not found
**Fix**: Settings → Time & Language → Speech → Manage voices

**Issue**: No audio
**Fix**: Settings → System → Sound → Choose output device

### Linux

**Issue**: espeak-ng not found
**Fix**: Install with package manager (see setup above)

**Issue**: No audio output
**Fix**: Check PulseAudio/ALSA configuration
```bash
# Test audio
speaker-test -t wav -c 2

# Check PulseAudio
pactl list sinks

# Restart PulseAudio if needed
pulseaudio -k && pulseaudio --start
```

**Issue**: Poor quality
**Fix**: Adjust rate/pitch or use AWS Polly

## Advanced Configuration

### Custom Voice Parameters

For AWS Polly, you can use SSML for advanced control:

1. Go to Settings → Advanced
2. Enable "SSML Support"
3. Use SSML tags in your text:
   ```xml
   <speak>
     <prosody rate="slow" pitch="+10%">
       This is spoken slowly with higher pitch.
     </prosody>
     <break time="1s"/>
     This is normal.
   </speak>
   ```

### Multiple TTS Engines

You can switch between engines on the fly:

1. Go to Settings → TTS Engine
2. Select preferred engine
3. Changes apply immediately

### Custom Voice Profiles

Save different voice configurations:

1. Configure voice, rate, pitch
2. Click "Save as Profile"
3. Name the profile (e.g., "Presentation", "Practice")
4. Switch between profiles in Settings

## Performance Optimization

### Reduce Latency:

1. **Use local TTS** for fastest response
2. **Pre-cache content**: Speak through script once before presentation
3. **Use faster internet**: For AWS Polly
4. **Reduce rate**: Gives more processing time

### Reduce Bandwidth (AWS Polly):

1. **Use caching**: Enabled by default
2. **Use standard voices**: Neural voices use more data
3. **Compress audio**: Settings → Advanced → Audio format → MP3

## Testing Your Setup

Before your presentation:

1. **Test each engine**:
   - Try AWS Polly
   - Try local TTS
   - Verify fallback works

2. **Test audio output**:
   - Check volume level
   - Test with actual speakers/system
   - Verify no distortion

3. **Test with your script**:
   - Speak through entire script
   - Check pronunciation
   - Adjust rate/pitch as needed

4. **Test offline**:
   - Disconnect internet
   - Verify local TTS works
   - Reconnect and verify AWS Polly works

## Getting Help

- **In-app help**: Press F1
- **AWS Polly issues**: See [AWS_SETUP.md](AWS_SETUP.md)
- **Installation issues**: See [INSTALL.md](../INSTALL.md)
- **General troubleshooting**: See Help → Troubleshooting

---

**Remember**: The best TTS engine is the one that works reliably for your situation. Test thoroughly before your presentation!
