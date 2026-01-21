# Testing Guide

## Quick Start Testing

### Option 1: Expo Go (Quick Testing - Limited Features)

Expo Go is the fastest way to test, but **@rnmapbox/maps won't work** (requires native code).

1. **Install Expo Go on your phone:**
   - iOS: Download from App Store
   - Android: Download from Google Play Store

2. **Set up environment variables:**
   Create a `.env` file in the `mobile` directory:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Start the development server:**
   ```bash
   cd mobile
   npm start
   ```

4. **Connect your phone:**
   - Scan the QR code with:
     - iOS: Camera app (opens Expo Go)
     - Android: Expo Go app (scan QR code)
   - Or press `i` for iOS simulator or `a` for Android emulator

5. **Test basic features:**
   - Supabase connection
   - Navigation
   - Basic screens
   - Note: Maps won't work in Expo Go (needs native code)

### Option 2: Development Build (Full Features - Recommended)

For full features including 3D maps, you need a development build.

#### Prerequisites

1. **Install dependencies:**
   ```bash
   cd mobile
   npm install
   ```

2. **Set up environment variables:**
   Create a `.env` file in the `mobile` directory:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
   ```

#### iOS Testing (macOS only)

1. **Install Xcode:**
   - Download from App Store
   - Install Xcode Command Line Tools: `xcode-select --install`

2. **Install CocoaPods:**
   ```bash
   sudo gem install cocoapods
   ```

3. **Install iOS dependencies:**
   ```bash
   cd mobile
   cd ios
   pod install
   cd ..
   ```

4. **Run on iOS Simulator:**
   ```bash
   npm run ios
   ```
   Or build for physical device:
   ```bash
   npx expo run:ios --device
   ```

#### Android Testing

1. **Install Android Studio:**
   - Download from https://developer.android.com/studio
   - Install Android SDK
   - Set up Android emulator or connect physical device

2. **Set up Android environment:**
   - Add Android SDK to PATH
   - Enable USB debugging on physical device (Settings > Developer Options)

3. **Run on Android:**
   ```bash
   npm run android
   ```
   Or build for physical device:
   ```bash
   npx expo run:android --device
   ```

#### Testing on Physical Devices at Resort

1. **Build development build:**
   ```bash
   # iOS
   npx expo run:ios --device
   
   # Android
   npx expo run:android --device
   ```

2. **Install on device:**
   - iOS: Installs directly to connected device (or use TestFlight)
   - Android: Installs APK directly

3. **Test GPS at resort:**
   - Grant location permissions when prompted
   - Test GPS tracking accuracy
   - Test background tracking
   - Monitor battery usage

### Option 3: EAS Build (For Distribution)

For sharing with others or installing on multiple devices:

1. **Install EAS CLI:**
   ```bash
   npm install -g eas-cli
   ```

2. **Login to Expo:**
   ```bash
   eas login
   ```

3. **Configure build:**
   ```bash
   eas build:configure
   ```

4. **Build for device:**
   ```bash
   # iOS
   eas build --platform ios --profile development
   
   # Android
   eas build --platform android --profile development
   ```

5. **Install on device:**
   - Download the build from Expo dashboard
   - iOS: Install via TestFlight or direct install
   - Android: Install APK

## Testing Checklist

### Basic Functionality
- [ ] App starts without errors
- [ ] Navigation works
- [ ] Supabase connection works
- [ ] Authentication flow (if implemented)

### GPS Tracking
- [ ] Location permissions requested
- [ ] Current location displayed
- [ ] Location tracking starts/stops
- [ ] Background tracking works (development build only)
- [ ] GPS accuracy at resort
- [ ] Battery usage acceptable

### Map Features (Development Build Only)
- [ ] Map loads correctly
- [ ] Resort data loads
- [ ] Ski features displayed
- [ ] 3D terrain renders (if configured)
- [ ] User location marker
- [ ] Map interactions work

### Run Tracking
- [ ] Session creation
- [ ] Location history recording
- [ ] Run detection (if implemented)
- [ ] Run completion logging
- [ ] Data syncs to Supabase

## Troubleshooting

### Expo Go Issues

**Problem:** Maps don't work
- **Solution:** Use development build (Expo Go doesn't support native modules like @rnmapbox/maps)

**Problem:** Environment variables not loading
- **Solution:** Ensure variables start with `EXPO_PUBLIC_` and restart the server

### Development Build Issues

**Problem:** Build fails
- **Solution:** Check that all dependencies are installed, especially native modules

**Problem:** Mapbox errors
- **Solution:** Verify `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` is set correctly

**Problem:** GPS not working
- **Solution:** 
  - Check permissions in app.json
  - Grant permissions in device settings
  - Test on physical device (simulators may have limited GPS)

**Problem:** Supabase connection errors
- **Solution:**
  - Verify environment variables
  - Check Supabase project URL and keys
  - Ensure RLS policies allow access

## Quick Test Commands

```bash
# Start development server (Expo Go)
cd mobile
npm start

# Run on iOS simulator (macOS)
npm run ios

# Run on Android emulator
npm run android

# Run on connected device
npx expo run:ios --device
npx expo run:android --device

# Clear cache and restart
npx expo start --clear
```

## Environment Variables Setup

Create `mobile/.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your-mapbox-token-here
```

Get Supabase credentials:
1. Go to https://app.supabase.com
2. Select your project
3. Settings → API
4. Copy Project URL and anon/public key

Get Mapbox token:
1. Go to https://account.mapbox.com/
2. Access Tokens
3. Copy default public token



