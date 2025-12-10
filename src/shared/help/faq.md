# Frequently Asked Questions (FAQ)

## General Questions

### What is Emergency TTS Presenter?

Emergency TTS Presenter is a desktop application that converts written text to spoken audio in real-time. It's designed for presenters who have lost the ability to speak and need to deliver a presentation quickly.

### What platforms does it support?

The application runs on:
- **macOS** (10.13 or later)
- **Windows** (10 or later)
- **Linux** (Ubuntu 18.04+, Debian 10+, or equivalent)

### Do I need internet access?

Not necessarily. The app supports two modes:
- **AWS Polly** (cloud-based): Requires internet, provides high-quality voices
- **Local TTS** (offline): Works without internet, uses built-in system voices

The app can automatically fall back to local TTS if internet is unavailable.

### Is it free?

The application itself is free. However:
- **Local TTS**: Completely free
- **AWS Polly**: Requires an AWS account; AWS charges apply (very affordable for typical use)

### How much does AWS Polly cost?

AWS Polly pricing (as of 2024):
- First 1 million characters per month: Free (first 12 months)
- After that: $4.00 per 1 million characters
- A typical 30-minute presentation (~4,500 words) costs less than $0.10

## Setup and Configuration

### How do I set up AWS Polly?

1. Create an AWS account at aws.amazon.com
2. Go to IAM and create an access key with Polly permissions
3. Run the quick-start wizard in the app
4. Enter your AWS Access Key ID and Secret Access Key
5. Test the connection

### Can I use the app without AWS?

Yes! The app includes local TTS engines:
- **macOS**: Uses built-in voices (no setup needed)
- **Windows**: Uses SAPI 5 voices (built-in)
- **Linux**: Uses espeak-ng or Festival (may need installation)

### How do I install local TTS on Linux?

Ubuntu/Debian:
```bash
sudo apt-get install espeak-ng
```

Or for Festival:
```bash
sudo apt-get install festival
```

### Can I use both AWS Polly and local TTS?

Yes! The app can use both. You can:
- Manually switch between them in Voice Settings
- Let the app automatically fall back to local TTS if AWS fails

## Using the Application

### How do I prepare my presentation script?

1. Write your script in any text editor
2. Save as a plain text file (.txt)
3. Use blank lines to separate sections (these become blocks)
4. Keep file size under 100KB
5. Save in UTF-8 encoding

Example:
```
Welcome everyone to today's presentation.

Today we'll discuss three main topics.

First, let's talk about...
```

### What's the difference between Quick Text and Script mode?

- **Quick Text**: Type short messages on the fly, good for Q&A or spontaneous remarks
- **Script Mode**: Load a prepared script, navigate between blocks, good for structured presentations

You can use both during the same presentation!

### How do I navigate my script during a presentation?

- **Keyboard**: Use Ctrl/Cmd+Up/Down to move between blocks
- **Mouse**: Click on any block to select it
- **Speak**: Press Ctrl/Cmd+Enter to speak the selected block

### Can I edit my script while presenting?

Yes, but it's not recommended during the presentation. You can:
- Edit the text in your text editor and reload the file
- Use Quick Text for unscripted remarks
- Prepare multiple script files for different scenarios

### How do I stop speaking mid-sentence?

Press **Ctrl+.** (Windows/Linux) or **Cmd+.** (macOS) to immediately stop playback.

### What is Presentation Mode?

Presentation Mode (F11):
- Hides controls and settings
- Maximizes the script view
- Increases font sizes
- Reduces distractions

It's designed for when you're actually presenting to an audience.

## Voice and Audio

### Which voice should I choose?

This is personal preference! Consider:
- **Gender**: Choose what feels right for you
- **Accent**: Match your audience's expectations
- **Quality**: AWS Polly voices generally sound more natural than local TTS
- **Speed**: Some voices handle fast speech better than others

Test several voices before your presentation.

### Can I adjust how fast the voice speaks?

Yes! In Voice Settings:
- **Speech Rate**: 50% to 200% of normal speed
- Start at 100% and adjust to your preference
- Slower (70-90%) may be clearer for complex topics
- Faster (110-130%) can sound more natural

### Can I change the pitch?

Yes! In Voice Settings:
- **Pitch**: -20% to +20% adjustment
- Subtle changes (±5%) can make voices sound more natural
- Larger changes can make voices sound unnatural

### Why does the voice sound robotic?

Local TTS voices (especially on Linux) can sound robotic. Solutions:
- **Use AWS Polly**: Much more natural-sounding
- **Adjust rate and pitch**: Small tweaks can help
- **Choose a different voice**: Some voices sound better than others
- **Accept it**: Your audience will understand the situation

### Can I use my own voice?

Not currently. Voice cloning is a potential future feature but not available in the current version.

## Performance and Caching

### Why is there a delay the first time I speak text?

The first time you speak text:
1. The app sends it to the TTS engine
2. The engine generates audio (takes 1-2 seconds)
3. The audio is cached for future use

Subsequent times are instant (played from cache).

### How do I pre-cache my entire script?

Before your presentation:
1. Load your script
2. Go through each block and speak it once
3. All audio is now cached
4. During your presentation, playback will be instant

### How much disk space does the cache use?

The cache is limited to 100MB. Older entries are automatically deleted when the limit is reached.

### Where is the cache stored?

`~/.emergency-tts-presenter/cache/`

You can safely delete this folder to clear the cache.

### Can I disable caching?

Not currently. Caching is essential for good performance and offline reliability.

## Troubleshooting

### The app won't start. What do I do?

1. Check system requirements (OS version)
2. Try reinstalling the application
3. Check for error messages
4. Look in `~/.emergency-tts-presenter/logs/` for details

### I get an AWS authentication error. What's wrong?

Common causes:
- Incorrect Access Key ID or Secret Access Key
- AWS credentials don't have Polly permissions
- AWS region is incorrect
- Internet connection issues

Solution: Re-run the setup wizard and double-check your credentials.

### The audio is too quiet/loud. How do I fix it?

1. **App volume**: Adjust the volume slider in the app (0-100%)
2. **System volume**: Adjust your computer's master volume
3. **Audio normalization**: The app automatically normalizes audio, but some voices may still be quieter/louder

### Can I use this with a microphone for remote presentations?

Yes! The audio output can be routed to virtual audio devices:
- **macOS**: Use BlackHole or Loopback
- **Windows**: Use VB-Audio Virtual Cable
- **Linux**: Use PulseAudio loopback

This lets you use the app with Zoom, Teams, etc.

## Privacy and Security

### Is my text sent to the cloud?

Only if you use AWS Polly. When using local TTS, everything stays on your computer.

### What data does AWS Polly store?

According to AWS documentation:
- Text is processed to generate audio
- Text is not stored long-term by AWS
- Audio is not stored by AWS
- See AWS Polly privacy policy for details

### Where are my scripts stored?

Scripts are stored wherever you save them on your computer. The app doesn't upload or store your scripts anywhere else.

### Where is my configuration stored?

`~/.emergency-tts-presenter/config.json`

This includes:
- Voice preferences
- AWS credentials (if provided)
- Volume settings
- Recent files list

## Advanced Usage

### Can I use this for languages other than English?

Yes! Both AWS Polly and local TTS support multiple languages. Choose a voice in your target language from Voice Settings.

### Can I use SSML tags for advanced control?

Not currently. This is a potential future feature.

### Can I export the audio to a file?

Not currently. The app is designed for real-time presentation, not audio file creation.

### Can I use this programmatically or via API?

Not currently. The app is designed as a desktop application with a GUI.

### Can I customize the keyboard shortcuts?

Not currently. This is a potential future feature.

## Getting Help

### Where can I find more documentation?

- **Quick Start Guide**: Help → Quick Start Guide
- **Keyboard Shortcuts**: Help → Keyboard Shortcuts
- **Troubleshooting**: Help → Troubleshooting

### How do I report a bug?

Include:
- Description of the problem
- Steps to reproduce
- Error messages (click "Copy Error Details" in error dialogs)
- Your OS and version
- Whether you're using AWS Polly or local TTS

### How do I request a feature?

Feature requests are welcome! Describe:
- What you want to do
- Why it would be useful
- How you envision it working

### Is there a user community?

Check the project repository for community forums, discussions, and user groups.
