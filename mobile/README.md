# The Hunt - Mobile App

React Native + Expo mobile app for ski resort tracking with 3D maps and GPS run logging.

## Features

- 🗺️ 3D terrain maps using Mapbox
- 📍 GPS tracking and run logging
- 🎿 Track ski runs on the mountain
- 📱 Native iOS and Android support
- 🔄 Real-time sync with Supabase backend

## Tech Stack

- **Framework**: React Native + Expo
- **Navigation**: React Navigation
- **Maps**: @rnmapbox/maps (Mapbox SDK)
- **Location**: expo-location
- **Backend**: Supabase (shared with web admin)
- **Language**: TypeScript

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- iOS Simulator (macOS) or Android Emulator (or physical device)
- Supabase account and project
- Mapbox account and access token

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the `mobile` directory:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
   ```

3. **Get your Supabase credentials:**
   - Go to your Supabase project dashboard
   - Navigate to **Settings** → **API**
   - Copy the **Project URL** and **anon/public key**

4. **Get your Mapbox token:**
   - Create a free account at https://account.mapbox.com/
   - Go to **Access Tokens**
   - Copy your default public token

5. **Configure Mapbox (required for @rnmapbox/maps):**
   - Update `app.json` with your Mapbox token
   - Note: @rnmapbox/maps requires native code, so you'll need to use Expo development builds (not Expo Go)

## Running the App

### Development

**Using Expo Go (limited functionality):**
```bash
npm start
```
Then scan the QR code with the Expo Go app on your device.

**Using Development Build (recommended for full features):**
```bash
# Build development client
npx expo run:ios
# or
npx expo run:android
```

### Testing at Resorts

1. **Development Build:**
   - Build a development build for iOS/Android
   - Install on device via TestFlight (iOS) or Google Play Internal Testing (Android)
   - Test GPS tracking and 3D maps at the resort

2. **Expo Go (limited):**
   - Install Expo Go app
   - Run `npm start` and scan QR code
   - Note: Some features (like background GPS) may be limited in Expo Go

## Project Structure

```
mobile/
├── src/
│   ├── components/       # Reusable components
│   ├── screens/          # Screen components
│   │   └── MapScreen.tsx # Main 3D map screen
│   ├── hooks/            # Custom React hooks
│   │   └── useLocationTracking.ts # GPS tracking hook
│   ├── lib/
│   │   └── supabase/     # Supabase client setup
│   ├── types/            # TypeScript types
│   └── utils/            # Utility functions
│       ├── runTracking.ts        # Run detection and logging
│       └── sessionManagement.ts  # Session management
├── App.tsx               # Root component
└── app.json              # Expo configuration
```

## Features in Development

- ✅ Basic project setup
- ✅ Supabase integration
- ✅ GPS tracking hook
- ✅ Run logging utilities
- ✅ Map screen structure
- ⏳ 3D terrain rendering (requires Mapbox configuration)
- ⏳ Run detection algorithm
- ⏳ Background GPS tracking
- ⏳ Authentication flow
- ⏳ Session management UI

## Notes

- **@rnmapbox/maps**: Requires native code, so you need to use Expo development builds, not Expo Go
- **Background GPS**: Requires proper permissions and may drain battery quickly
- **3D Maps**: Mapbox terrain tiles require a Mapbox account and token
- **Testing**: For best results, test GPS tracking on physical devices at the resort

## Backend

This app shares the same Supabase backend as the Next.js admin panel. The database schema and API are documented in the main project README.

## License

ISC



