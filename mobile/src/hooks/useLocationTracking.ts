import { useState, useEffect, useRef, useCallback } from 'react'
import * as Location from 'expo-location'
import { LocationObject } from 'expo-location'

export interface LocationPoint {
  latitude: number
  longitude: number
  altitude?: number
  speed?: number
  accuracy?: number
  timestamp: number
}

interface UseLocationTrackingOptions {
  enabled?: boolean
  accuracy?: Location.Accuracy
  distanceInterval?: number // Minimum distance (meters) between location updates
  timeInterval?: number // Minimum time (ms) between location updates
  onLocationUpdate?: (location: LocationPoint) => void
}

export function useLocationTracking(options: UseLocationTrackingOptions = {}) {
  const {
    enabled = false,
    accuracy = Location.Accuracy.Highest,
    distanceInterval = 5, // 5 meters
    timeInterval = 1000, // 1 second
    onLocationUpdate,
  } = options

  const [location, setLocation] = useState<LocationPoint | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isTracking, setIsTracking] = useState(false)
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null)
  const lastLocationRef = useRef<LocationPoint | null>(null)

  const startTracking = useCallback(async () => {
    try {
      setError(null)

      // Request permissions
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        setError('Location permission denied')
        return
      }

      // For background tracking, request background permission
      const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync()
      if (backgroundStatus !== 'granted') {
        console.warn('Background location permission not granted')
      }

      setIsTracking(true)

      // Start location updates
      subscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy,
          distanceInterval,
          timeInterval,
        },
        (location: LocationObject) => {
          const locationPoint: LocationPoint = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            altitude: location.coords.altitude ?? undefined,
            speed: location.coords.speed ? location.coords.speed * 3.6 : undefined, // Convert m/s to km/h
            accuracy: location.coords.accuracy ?? undefined,
            timestamp: location.timestamp,
          }

          setLocation(locationPoint)
          lastLocationRef.current = locationPoint

          if (onLocationUpdate) {
            onLocationUpdate(locationPoint)
          }
        }
      )
    } catch (err) {
      console.error('Error starting location tracking:', err)
      setError(err instanceof Error ? err.message : 'Failed to start location tracking')
      setIsTracking(false)
    }
  }, [accuracy, distanceInterval, timeInterval, onLocationUpdate])

  const stopTracking = useCallback(() => {
    if (subscriptionRef.current) {
      subscriptionRef.current.remove()
      subscriptionRef.current = null
    }
    setIsTracking(false)
  }, [])

  useEffect(() => {
    if (enabled) {
      startTracking()
    } else {
      stopTracking()
    }

    return () => {
      stopTracking()
    }
  }, [enabled, startTracking, stopTracking])

  const getCurrentLocation = useCallback(async (): Promise<LocationPoint | null> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync()
      if (status !== 'granted') {
        setError('Location permission denied')
        return null
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy,
      })

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        altitude: location.coords.altitude ?? undefined,
        speed: location.coords.speed ? location.coords.speed * 3.6 : undefined,
        accuracy: location.coords.accuracy ?? undefined,
        timestamp: location.timestamp,
      }
    } catch (err) {
      console.error('Error getting current location:', err)
      setError(err instanceof Error ? err.message : 'Failed to get location')
      return null
    }
  }, [accuracy])

  return {
    location,
    error,
    isTracking,
    startTracking,
    stopTracking,
    getCurrentLocation,
  }
}



