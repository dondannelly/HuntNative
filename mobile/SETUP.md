# Mobile App Setup Guide

## What Was Implemented

This mobile app has been set up with the following components:

### ✅ Project Structure
- React Native + Expo project with TypeScript
- Project structure organized into components, screens, hooks, utils, and types
- Navigation setup with React Navigation

### ✅ Supabase Integration
- Supabase client configured for React Native
- Uses AsyncStorage for session persistence
- Shares the same backend as the Next.js admin panel

### ✅ GPS Tracking
- Custom hook `useLocationTracking` for GPS tracking
- Supports foreground and background location tracking
- Configurable accuracy and update intervals
- Location history recording

### ✅ Run Logging
- Utilities for run detection and logging
- Session management (get/create/end sessions)
- Run completion detection based on GPS tracks
- Location history recording

### ✅ 3D Map Screen
- MapScreen component with Mapbox integration
- Loads resort data and ski features from Supabase
- Displays ski features on the map
- Structure for 3D terrain rendering (needs Mapbox configuration)

## Next Steps

### 1. Configure Environment Variables

Create a `.env` file in the `mobile` directory:
```env
EXPO_PUBLIC_SUPABASE_URL=your_supabase_project_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_access_token
```

### 2. Configure Mapbox

The `@rnmapbox/maps` library requires native code, so you'll need to:

1. **Install Mapbox token:**
   - Get a Mapbox access token from https://account.mapbox.com/
   - Set it in your `.env` file as `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN`

2. **Use Development Builds (not Expo Go):**
   - `@rnmapbox/maps` requires native code and won't work in Expo Go
   - You'll need to build a development build:
     ```bash
     npx expo run:ios
     # or
     npx expo run:android
     ```

### 3. Refine Mapbox Integration

The MapScreen currently has a basic structure. You'll need to:
- Verify the @rnmapbox/maps API usage (check latest documentation)
- Configure 3D terrain rendering properly
- Test map performance and GPS overlay
- Add user location marker
- Add run tracking visualization

### 4. Test GPS Tracking

1. **Build development build:**
   ```bash
   npx expo run:ios
   # or
   npx expo run:android
   ```

2. **Test at resort:**
   - Install the app on a physical device
   - Test GPS accuracy
   - Test background tracking
   - Test run detection

### 5. Implement Authentication

Currently, the app assumes the user is authenticated. You'll need to:
- Add login/signup screens
- Implement authentication flow
- Handle session persistence

### 6. Complete Run Detection Algorithm

The run detection in `src/utils/runTracking.ts` is simplified. You'll need to:
- Implement proper geometry calculations (use Turf.js or PostGIS)
- Refine run detection logic
- Add proper distance/proximity calculations
- Handle edge cases

### 7. Add UI Features

- User location marker on map
- Run tracking controls (start/stop)
- Session stats display
- Run history view
- Settings screen

## Testing at Resorts

1. **Build development build:**
   ```bash
   npx expo run:ios
   # or
   npx expo run:android
   ```

2. **Install on device:**
   - iOS: Install via TestFlight or direct install
   - Android: Install APK or use Google Play Internal Testing

3. **Test GPS tracking:**
   - Ensure location permissions are granted
   - Test GPS accuracy at the resort
   - Test background tracking
   - Monitor battery usage

## Notes

- **@rnmapbox/maps**: Requires native code, use development builds (not Expo Go)
- **Background GPS**: May drain battery quickly - optimize update intervals
- **3D Maps**: Mapbox terrain tiles require proper configuration
- **Run Detection**: Current algorithm is simplified - needs refinement
- **Testing**: Best tested on physical devices at the resort

## File Structure

```
mobile/
├── src/
│   ├── components/          # Reusable components (empty for now)
│   ├── screens/
│   │   └── MapScreen.tsx    # Main 3D map screen
│   ├── hooks/
│   │   └── useLocationTracking.ts  # GPS tracking hook
│   ├── lib/
│   │   └── supabase/
│   │       └── client.ts    # Supabase client
│   ├── types/
│   │   └── index.ts         # TypeScript types
│   └── utils/
│       ├── runTracking.ts           # Run detection/logging
│       └── sessionManagement.ts     # Session management
├── App.tsx                   # Root component with navigation
├── app.json                  # Expo configuration
└── README.md                 # Main README
```

## Dependencies

Key dependencies installed:
- `@supabase/supabase-js` - Supabase client
- `@rnmapbox/maps` - Mapbox SDK for React Native
- `expo-location` - Location services
- `@react-navigation/native` - Navigation
- `@react-native-async-storage/async-storage` - Storage
- `react-native-url-polyfill` - URL polyfill for Supabase



