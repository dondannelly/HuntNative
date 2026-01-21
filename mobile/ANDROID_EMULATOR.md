# Testing on Android Emulator (Windows)

## Quick Setup for Android Emulator

You can test the app on your Windows computer using an Android emulator.

## Step 1: Install Android Studio

1. Download Android Studio: https://developer.android.com/studio
2. Install it with default settings
3. During installation, make sure "Android Virtual Device (AVD)" is checked

## Step 2: Create an Android Emulator

1. Open Android Studio
2. Click "More Actions" → "Virtual Device Manager"
3. Click "Create Device"
4. Choose a device (e.g., "Pixel 5" or "Pixel 7")
5. Click "Next"
6. Download a system image (e.g., "Tiramisu" API 33 or latest)
7. Click "Finish"
8. Click the play button (▶) to start the emulator

## Step 3: Run the App

Once the emulator is running:

```bash
cd mobile
npm run android
```

Or:

```bash
cd mobile
npx expo run:android
```

This will:
- Build the app for Android
- Install it on the emulator
- Launch the app automatically

## Step 4: Enable Location in Emulator

To test GPS features:
1. In the emulator, go to Settings → Location
2. Enable location services
3. You can set a mock location for testing

## Notes

- First build takes longer (downloads Android SDK components)
- Emulator needs to be running before you run `npm run android`
- Maps will work in the emulator (since it's a development build)
- GPS tracking can be tested with mock locations

## Quick Commands

```bash
# Start emulator (if not already running)
# Open Android Studio → Virtual Device Manager → Start emulator

# Run app on emulator
cd mobile
npm run android
```



