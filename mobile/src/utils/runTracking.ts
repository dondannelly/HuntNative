import { supabase } from '../lib/supabase/client'
import { RunCompletion, GeoJSONLineString } from '../types'
import { LocationPoint } from '../hooks/useLocationTracking'

interface RunDetectionResult {
  runId: string | null
  confidence: number
  distance: number
}

/**
 * Detects if the user has completed a ski run based on GPS track
 */
export async function detectRunCompletion(
  sessionId: string,
  userId: string,
  gpsTrack: LocationPoint[],
  resortId: string
): Promise<RunDetectionResult | null> {
  if (gpsTrack.length < 3) {
    return null // Need at least 3 points to detect a run
  }

  // Get active ski features (trails) for this resort
  const { data: skiFeatures, error: featuresError } = await supabase
    .from('ski_features')
    .select('id, name, geometry, difficulty')
    .eq('resort_id', resortId)
    .eq('active', true)
    .eq('type', 'trail')

  if (featuresError || !skiFeatures) {
    console.error('Error fetching ski features:', featuresError)
    return null
  }

  // Convert GPS track to GeoJSON LineString
  const trackLineString: GeoJSONLineString = {
    type: 'LineString',
    coordinates: gpsTrack.map((point) => [point.longitude, point.latitude, point.altitude || 0]),
  }

  // Simple proximity detection: check if track is close to any trail
  // In a production app, you'd use more sophisticated geometry calculations
  let bestMatch: RunDetectionResult | null = null
  const MIN_CONFIDENCE = 0.5
  const MAX_DISTANCE_METERS = 100 // Within 100 meters of trail center

  for (const feature of skiFeatures) {
    // Simplified: calculate distance from track center to feature
    // In production, use proper geometry intersection/overlap calculations
    const trackCenter = calculateCenter(gpsTrack)
    const distance = calculateDistanceToFeature(trackCenter, feature.geometry)

    if (distance < MAX_DISTANCE_METERS) {
      const confidence = 1 - distance / MAX_DISTANCE_METERS
      if (!bestMatch || confidence > bestMatch.confidence) {
        bestMatch = {
          runId: feature.id,
          confidence,
          distance,
        }
      }
    }
  }

  return bestMatch && bestMatch.confidence >= MIN_CONFIDENCE ? bestMatch : null
}

/**
 * Creates a run completion record in the database
 */
export async function createRunCompletion(
  sessionId: string,
  userId: string,
  skiFeatureId: string,
  startedAt: Date,
  completedAt: Date,
  gpsTrack: LocationPoint[]
): Promise<RunCompletion | null> {
  try {
    const durationSeconds = Math.round((completedAt.getTime() - startedAt.getTime()) / 1000)
    const speeds = gpsTrack.map((p) => p.speed || 0).filter((s) => s > 0)
    const topSpeed = speeds.length > 0 ? Math.max(...speeds) : 0
    const avgSpeed = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0

    const trackLineString: GeoJSONLineString = {
      type: 'LineString',
      coordinates: gpsTrack.map((p) => [p.longitude, p.latitude, p.altitude || 0]),
    }

    const { data, error } = await supabase
      .from('run_completions')
      .insert({
        session_id: sessionId,
        user_id: userId,
        ski_feature_id: skiFeatureId,
        started_at: startedAt.toISOString(),
        completed_at: completedAt.toISOString(),
        duration_seconds: durationSeconds,
        top_speed_kmh: topSpeed > 0 ? Math.round(topSpeed * 10) / 10 : null,
        avg_speed_kmh: avgSpeed > 0 ? Math.round(avgSpeed * 10) / 10 : null,
        gps_track: trackLineString,
        detection_method: 'gps_proximity',
        segment_type: 'on_trail',
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating run completion:', error)
      return null
    }

    return data as RunCompletion
  } catch (err) {
    console.error('Error creating run completion:', err)
    return null
  }
}

/**
 * Records location history point
 */
export async function recordLocationHistory(
  sessionId: string,
  userId: string,
  location: LocationPoint
): Promise<boolean> {
  try {
    const { error } = await supabase.from('location_history').insert({
      session_id: sessionId,
      user_id: userId,
      latitude: location.latitude,
      longitude: location.longitude,
      altitude_meters: location.altitude,
      speed_kmh: location.speed,
      accuracy_meters: location.accuracy,
      recorded_at: new Date(location.timestamp).toISOString(),
    })

    if (error) {
      console.error('Error recording location history:', error)
      return false
    }

    return true
  } catch (err) {
    console.error('Error recording location history:', err)
    return false
  }
}

// Helper functions

function calculateCenter(points: LocationPoint[]): { lat: number; lng: number } {
  const sumLat = points.reduce((sum, p) => sum + p.latitude, 0)
  const sumLng = points.reduce((sum, p) => sum + p.longitude, 0)
  return {
    lat: sumLat / points.length,
    lng: sumLng / points.length,
  }
}

function calculateDistanceToFeature(
  point: { lat: number; lng: number },
  geometry: unknown
): number {
  // Simplified distance calculation
  // In production, use proper geometry libraries to calculate distance to LineString/Polygon
  // This is a placeholder - you'd use a library like Turf.js or PostGIS functions
  return 50 // Placeholder: assume 50 meters distance
}



