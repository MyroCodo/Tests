# AWS Polly Setup Guide

This guide walks you through setting up AWS Polly for high-quality text-to-speech in Emergency TTS Presenter.

## Why AWS Polly?

AWS Polly provides:
- **Higher quality voices** than most local TTS engines
- **Neural voices** that sound more natural
- **Multiple languages** and accents
- **SSML support** for fine-grained control

## Cost

- **Free Tier**: 5 million characters per month for first 12 months
- **After Free Tier**: $4 per 1 million characters (standard voices)
- **Neural Voices**: $16 per 1 million characters

**Example**: A 30-minute presentation (~4,500 words = ~27,000 characters) costs less than $0.11 with standard voices.

## Prerequisites

- Credit card (required for AWS account, even for free tier)
- Email address
- Phone number for verification

## Step 1: Create AWS Account

1. Go to https://aws.amazon.com
2. Click "Create an AWS Account"
3. Enter your email and choose a password
4. Select "Personal" account type
5. Enter your contact information
6. Provide payment information (credit card)
7. Verify your phone number
8. Choose "Basic Support - Free" plan
9. Complete sign-up

**Note**: You won't be charged unless you exceed free tier limits.

## Step 2: Create IAM User

For security, don't use your root account credentials. Create an IAM user:

1. Sign in to AWS Console: https://console.aws.amazon.com
2. Search for "IAM" in the services search bar
3. Click "IAM" to open the IAM dashboard

### Create User

1. Click "Users" in the left sidebar
2. Click "Create user"
3. Enter username: `emergency-tts-presenter`
4. Click "Next"

### Set Permissions

1. Select "Attach policies directly"
2. Search for "Polly"
3. Check the box next to `AmazonPollyReadOnlyAccess`
4. Click "Next"
5. Review and click "Create user"

### Create Access Key

1. Click on the newly created user
2. Go to "Security credentials" tab
3. Scroll to "Access keys" section
4. Click "Create access key"
5. Select "Application running outside AWS"
6. Click "Next"
7. (Optional) Add description: "Emergency TTS Presenter"
8. Click "Create access key"

### Save Credentials

**IMPORTANT**: Save these credentials securely. You won't be able to see the secret key again.

- **Access Key ID**: Looks like `AKIAIOSFODNN7EXAMPLE`
- **Secret Access Key**: Looks like `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`

**Options to save**:
1. Click "Download .csv file" (recommended)
2. Copy to a password manager
3. Write them down securely

Click "Done" when finished.

## Step 3: Configure in Emergency TTS Presenter

### During First Launch

If you're setting up the app for the first time:

1. Launch Emergency TTS Presenter
2. In the setup wizard, select "Use AWS Polly"
3. Enter your Access Key ID
4. Enter your Secret Access Key
5. Click "Test Connection"
6. If successful, click "Next" to continue

### After Initial Setup

If you want to add AWS Polly later:

1. Open Emergency TTS Presenter
2. Go to Settings (Ctrl/Cmd+,)
3. Click "TTS Engine" tab
4. Select "AWS Polly"
5. Enter your Access Key ID
6. Enter your Secret Access Key
7. Click "Test Connection"
8. Click "Save"

## Step 4: Select Voice

1. Go to Settings → Voice
2. You'll now see AWS Polly voices in the dropdown
3. Try different voices:
   - **Joanna** (US English, female) - Popular, natural
   - **Matthew** (US English, male) - Clear, professional
   - **Amy** (British English, female) - Clear accent
   - **Brian** (British English, male) - Authoritative
4. Adjust rate and pitch as needed
5. Click "Test" to hear each voice
6. Click "Save" when satisfied

## Step 5: Test

1. Type some text in the input field
2. Press Ctrl/Cmd+Enter to speak
3. Verify the audio quality meets your needs
4. Try different voices if needed

## Troubleshooting

### "Invalid credentials" error

**Causes**:
- Incorrect Access Key ID or Secret Access Key
- Keys were copied with extra spaces
- Keys were regenerated or deleted in AWS

**Fix**:
1. Go to AWS IAM Console
2. Check if the access key is still active
3. If not, create a new access key
4. Re-enter credentials in the app (no spaces)

### "Access denied" error

**Causes**:
- IAM user doesn't have Polly permissions
- Policy was removed or changed

**Fix**:
1. Go to AWS IAM Console
2. Click on your user
3. Go to "Permissions" tab
4. Ensure `AmazonPollyReadOnlyAccess` is attached
5. If not, click "Add permissions" → "Attach policies directly"
6. Search for and attach `AmazonPollyReadOnlyAccess`

### "Network error" or "Connection timeout"

**Causes**:
- No internet connection
- Firewall blocking AWS
- AWS service outage (rare)

**Fix**:
1. Check your internet connection
2. Try accessing https://aws.amazon.com in a browser
3. Check firewall settings
4. Try again in a few minutes
5. Use local TTS as fallback

### "Rate limit exceeded"

**Causes**:
- Too many requests in short time
- Exceeded free tier limits

**Fix**:
1. Wait a few minutes and try again
2. Check AWS billing dashboard for usage
3. Consider using local TTS for practice/testing
4. Use caching (enabled by default) to reduce requests

### Poor audio quality

**Causes**:
- Using standard voices instead of neural
- Network issues causing audio artifacts
- Incorrect rate/pitch settings

**Fix**:
1. Try neural voices (if available in your region)
2. Check internet connection speed
3. Reset rate to 100% and pitch to default
4. Clear audio cache in settings

## Security Best Practices

### Protect Your Credentials

1. **Never share** your access keys
2. **Never commit** keys to version control
3. **Use separate keys** for different applications
4. **Rotate keys** periodically (every 90 days)
5. **Delete unused keys** in IAM console

### Monitor Usage

1. Go to AWS Billing Dashboard
2. Check "Free Tier" usage
3. Set up billing alerts:
   - Go to CloudWatch
   - Create alarm for billing
   - Set threshold (e.g., $1)
   - Enter email for notifications

### Least Privilege

The `AmazonPollyReadOnlyAccess` policy only allows:
- Listing available voices
- Synthesizing speech
- Describing voices

It does NOT allow:
- Modifying AWS resources
- Accessing other AWS services
- Incurring charges beyond Polly usage

## Advanced Configuration

### Using IAM Roles (EC2/ECS)

If running on AWS infrastructure:

1. Create IAM role with Polly permissions
2. Attach role to EC2 instance or ECS task
3. In the app, leave credentials blank
4. App will automatically use instance role

### Using AWS CLI Credentials

If you have AWS CLI configured:

1. The app can read from `~/.aws/credentials`
2. Leave credentials blank in the app
3. App will use default profile

### Multiple AWS Accounts

To use different AWS accounts:

1. Create separate IAM users in each account
2. Switch credentials in app settings
3. Or use AWS CLI profiles

## Cost Management

### Minimize Costs

1. **Use caching**: Enabled by default, reduces repeat requests
2. **Practice with local TTS**: Save AWS for actual presentations
3. **Monitor usage**: Check AWS billing dashboard regularly
4. **Set billing alerts**: Get notified before charges occur
5. **Use standard voices**: Neural voices cost 4x more

### Estimate Costs

**Formula**: (Total characters / 1,000,000) × $4 (standard) or $16 (neural)

**Examples**:
- 10-minute presentation (~1,500 words = ~9,000 chars): $0.04
- 30-minute presentation (~4,500 words = ~27,000 chars): $0.11
- 1-hour presentation (~9,000 words = ~54,000 chars): $0.22

**Free tier covers**: ~185 hours of presentation content per month (standard voices)

## Regions and Availability

AWS Polly is available in most regions. The app uses your default region or `us-east-1`.

**To change region**:
1. Go to Settings → Advanced
2. Select AWS region
3. Note: Different regions may have different voices available

## Alternatives to AWS Polly

If AWS Polly doesn't work for you:

1. **Local TTS**: Built-in, free, offline
   - macOS: Excellent quality
   - Windows: Good quality
   - Linux: Adequate quality

2. **Google Cloud TTS**: Similar to AWS Polly
   - Requires different setup
   - Not currently supported by the app

3. **Microsoft Azure TTS**: Another cloud option
   - Requires different setup
   - Not currently supported by the app

## Getting Help

- **AWS Support**: https://aws.amazon.com/support
- **AWS Polly Documentation**: https://docs.aws.amazon.com/polly
- **App Support**: Press F1 in the application
- **Billing Questions**: AWS Billing Dashboard

## Cleanup (Uninstall)

If you no longer need AWS Polly:

1. Go to AWS IAM Console
2. Click on your user
3. Delete access keys
4. (Optional) Delete the IAM user
5. (Optional) Close AWS account

**Note**: Closing your AWS account is permanent and cannot be undone.

---

**You're all set!** AWS Polly will provide high-quality voices for your presentations. Remember to monitor your usage and enjoy the free tier benefits.
