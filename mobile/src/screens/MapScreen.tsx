import React, { useState, useEffect, useRef } from 'react'
import { View, StyleSheet, Text, ActivityIndicator, Platform } from 'react-native'
import { WebView } from 'react-native-webview'
import { supabase } from '../lib/supabase/client'
import { Resort, SkiFeature } from '../types'
import { NativeStackScreenProps } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../App'
// MapTiler API key for Procedural GL JS
// Get a free key at: https://cloud.maptiler.com/account/keys/
const maptilerApiKey = process.env.EXPO_PUBLIC_MAPTILER_API_KEY || ''

type MapScreenProps = NativeStackScreenProps<RootStackParamList, 'Map'>

export default function MapScreen({ route }: MapScreenProps) {
  const resortSlug = route?.params?.resortSlug
  const [resort, setResort] = useState<Resort | null>(null)
  const [skiFeatures, setSkiFeatures] = useState<SkiFeature[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const webViewRef = useRef<WebView>(null)

  useEffect(() => {
    loadResortData()
  }, [resortSlug])

  const loadResortData = async () => {
    try {
      setLoading(true)
      setError(null)

      if (!resortSlug) {
        const { data: resorts, error: resortsError } = await supabase
          .from('resorts')
          .select('*')
          .limit(1)

        if (resortsError) throw resortsError
        if (!resorts || resorts.length === 0) {
          setError('No resorts found. Please add a resort first.')
          setLoading(false)
          return
        }

        const resortData = resorts[0]
        setResort(resortData)

        const { data: featuresData, error: featuresError } = await supabase
          .from('ski_features')
          .select('*')
          .eq('resort_id', resortData.id)
          .eq('active', true)

        if (featuresError) throw featuresError
        const features = featuresData || []
        console.log('📊 Loaded ski features:', features.length)
        console.log('📊 Feature types:', features.map(f => f.type))
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:loadResortData:first',message:'Ski features loaded (first)',data:{featureCount:features.length,featureTypes:features.map(f => f.type),resortName:resortData?.name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H9'})}).catch(()=>{});
        // #endregion
        setSkiFeatures(features)
        setLoading(false)
        return
      }

      const { data: resortData, error: resortError } = await supabase
        .from('resorts')
        .select('*')
        .eq('slug', resortSlug)
        .single()

      if (resortError) throw resortError
      if (!resortData) throw new Error('Resort not found')

      setResort(resortData)

      const { data: featuresData, error: featuresError } = await supabase
        .from('ski_features')
        .select('*')
        .eq('resort_id', resortData.id)
        .eq('active', true)

      if (featuresError) throw featuresError
      const features = featuresData || []
      console.log('📊 Loaded ski features:', features.length)
      console.log('📊 Feature types:', features.map(f => f.type))
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:loadResortData',message:'Ski features loaded',data:{featureCount:features.length,featureTypes:features.map(f => f.type),resortName:resortData?.name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H9'})}).catch(()=>{});
      // #endregion
      setSkiFeatures(features)
      setLoading(false)
    } catch (err) {
      console.error('Error loading resort data:', err)
      setError(err instanceof Error ? err.message : 'Failed to load resort data')
      setLoading(false)
    }
  }

  // Calculate bounds from ski features
  const calculateBounds = () => {
    if (skiFeatures.length === 0) {
      const center = resort?.map_config?.center || [-119.363, 50.363]
      return {
        center,
        zoom: resort?.map_config?.zoom || 13,
      }
    }

    let minLng = Infinity
    let maxLng = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity

    const extractCoordinates = (geometry: any) => {
      switch (geometry.type) {
        case 'Point':
          const [lng, lat] = geometry.coordinates
          minLng = Math.min(minLng, lng)
          maxLng = Math.max(maxLng, lng)
          minLat = Math.min(minLat, lat)
          maxLat = Math.max(maxLat, lat)
          break
        case 'LineString':
        case 'MultiPoint':
          geometry.coordinates.forEach((coord: number[]) => {
            const [lng, lat] = coord
            minLng = Math.min(minLng, lng)
            maxLng = Math.max(maxLng, lng)
            minLat = Math.min(minLat, lat)
            maxLat = Math.max(maxLat, lat)
          })
          break
        case 'Polygon':
        case 'MultiLineString':
          geometry.coordinates.forEach((ring: any) => {
            if (Array.isArray(ring[0])) {
              ring.forEach((coord: number[]) => {
                const [lng, lat] = coord
                minLng = Math.min(minLng, lng)
                maxLng = Math.max(maxLng, lng)
                minLat = Math.min(minLat, lat)
                maxLat = Math.max(maxLat, lat)
              })
            } else {
              const [lng, lat] = ring
              minLng = Math.min(minLng, lng)
              maxLng = Math.max(maxLng, lng)
              minLat = Math.min(minLat, lat)
              maxLat = Math.max(maxLat, lat)
            }
          })
          break
        case 'MultiPolygon':
          geometry.coordinates.forEach((polygon: any) => {
            polygon.forEach((ring: any) => {
              ring.forEach((coord: number[]) => {
                const [lng, lat] = coord
                minLng = Math.min(minLng, lng)
                maxLng = Math.max(maxLng, lng)
                minLat = Math.min(minLat, lat)
                maxLat = Math.max(maxLat, lat)
              })
            })
          })
          break
      }
    }

    skiFeatures.forEach((feature) => {
      extractCoordinates(feature.geometry)
    })

    if (minLng === Infinity) {
      const center = resort?.map_config?.center || [-119.363, 50.363]
      return {
        center,
        zoom: resort?.map_config?.zoom || 13,
      }
    }

    const lngPadding = (maxLng - minLng) * 0.1
    const latPadding = (maxLat - minLat) * 0.1

    const center: [number, number] = [
      (minLng + maxLng) / 2,
      (minLat + maxLat) / 2,
    ]

    const lngDiff = (maxLng - minLng) + lngPadding * 2
    const latDiff = (maxLat - minLat) + latPadding * 2
    const maxDiff = Math.max(lngDiff, latDiff)

    let zoom = 13
    if (maxDiff > 1) zoom = 8
    else if (maxDiff > 0.1) zoom = 10
    else if (maxDiff > 0.05) zoom = 12
    else if (maxDiff > 0.01) zoom = 14
    else zoom = 16

    console.log('📍 Calculated map bounds:', { center, zoom, bounds: { minLng, maxLng, minLat, maxLat } })
    // #region agent log
    fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:calculateBounds',message:'Calculated map bounds from features',data:{center,zoom,featureCount:skiFeatures.length,bounds:{minLng,maxLng,minLat,maxLat}},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H9'})}).catch(()=>{});
    // #endregion

    return { center, zoom }
  }

  const bounds = calculateBounds()

  // Convert ski features to GeoJSON for Procedural GL JS
  const geoJsonFeatures = {
    type: 'FeatureCollection' as const,
    features: skiFeatures.map((feature) => ({
      type: 'Feature' as const,
      id: feature.id,
      properties: {
        name: feature.name,
        type: feature.type,
        difficulty: feature.difficulty || 'other',
        status: feature.status || 'open',
      },
      geometry: feature.geometry,
    })),
  }

  // Send command to WebView
  const sendCommand = (command: any) => {
    if (webViewRef.current) {
      console.log('📤 Sending command to WebView:', command.action, command)
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:sendCommand',message:'Sending command to WebView',data:{action:command.action,hasConfig:!!command.config,mapReady},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H4'})}).catch(()=>{});
      // #endregion
      webViewRef.current.injectJavaScript(`
        (function() {
          window.postMessage(${JSON.stringify(command)}, '*');
        })();
        true;
      `)
    } else {
      console.warn('⚠️ WebView ref not available, cannot send command:', command.action)
    }
  }

  // Handle messages from WebView
  const handleMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data)
      console.log('📨 Message from WebView:', message.type, message)
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:handleMessage',message:'Message from WebView',data:{messageType:message.type,hasError:!!message.error,error:message.error,mapReady:message.type==='mapReady'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H1'})}).catch(()=>{});
      // #endregion
      
      switch (message.type) {
        case 'htmlLoaded':
          console.log('✅ HTML loaded, waiting for script to load...')
          // Don't initialize yet - wait for scriptLoaded message
          // The script will send scriptLoaded when Procedural GL JS is ready
          break
          
        case 'mapInitialized':
          console.log('✅ Procedural GL JS map initialized')
          // Display location and add overlays after map is ready
          if (resort && bounds.center) {
            setTimeout(() => {
              sendCommand({
                action: 'displayLocation',
                location: {
                  latitude: bounds.center[1],
                  longitude: bounds.center[0],
                },
              })
              
              sendCommand({
                action: 'setCamera',
                pitch: 60,
                bearing: 0,
                zoom: bounds.zoom,
              })
              
              // Add overlays
              console.log('🎨 Preparing to add overlays, GeoJSON features:', geoJsonFeatures.features.length)
              console.log('🎨 GeoJSON feature types:', geoJsonFeatures.features.map(f => ({ type: f.properties?.type, name: f.properties?.name })))
              // #region agent log
              fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:mapInitialized',message:'Preparing to add overlays',data:{featureCount:geoJsonFeatures.features.length,center:bounds.center,zoom:bounds.zoom},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H9'})}).catch(()=>{});
              // #endregion
              if (geoJsonFeatures.features.length > 0) {
                sendCommand({
                  action: 'addOverlay',
                  geojson: geoJsonFeatures,
                })
              } else {
                console.warn('⚠️ No features to display on map')
              }
            }, 500)
          }
          break
          
        case 'mapReady':
          console.log('🗺️🗺️🗺️ MAP LOADED WITH TRUE 3D TERRAIN (Procedural GL JS)! 🗺️🗺️🗺️')
          setMapReady(true)
          break
          
        case 'scriptLoaded':
          console.log('✅ Procedural GL JS script loaded, initializing map...')
          // Script is loaded, now we can safely initialize the map
          if (!mapReady) {
            console.log('🔄 Sending initialize command after script loaded...')
            // #region agent log
            fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:scriptLoaded',message:'Sending initialize command',data:{hasApiKey:!!maptilerApiKey,mapReady},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H4'})}).catch(()=>{});
            // #endregion
            sendCommand({
              action: 'initialize',
              config: {
                maptilerApiKey,
                initialPitch: 60,
              },
            })
          } else {
            console.log('⚠️ Map already ready, skipping initialization')
          }
          break
          
        case 'error':
          console.error('❌ Map error:', message.error)
          setError(`Map error: ${message.error}`)
          setLoading(false)
          break
          
        default:
          console.log('📨 Unknown message type:', message.type)
      }
    } catch (error) {
      console.error('Error parsing message:', error)
    }
  }

  // Update overlays when ski features change
  useEffect(() => {
    if (mapReady && geoJsonFeatures.features.length > 0) {
      sendCommand({
        action: 'clearOverlays',
      })
      
      setTimeout(() => {
        sendCommand({
          action: 'addOverlay',
          geojson: geoJsonFeatures,
        })
      }, 100)
    }
  }, [skiFeatures, mapReady])

  // HTML content for Procedural GL JS
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>3D Map</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      overflow: hidden;
      width: 100%;
      height: 100%;
      background: #f8f4f0;
      /* Prevent text selection and long-press menus */
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      /* Prevent tap highlight */
      -webkit-tap-highlight-color: transparent;
    }
    #map-container {
      width: 100%;
      height: 100%;
      position: absolute;
      top: 0;
      left: 0;
      /* Ensure touch events are captured */
      touch-action: none;
      /* Prevent context menu on long press */
      -webkit-touch-callout: none;
    }
    /* Prevent any links from being clickable */
    a {
      pointer-events: none;
      user-select: none;
    }
  </style>
</head>
<body>
  <div id="map-container"></div>
  
  <script>
    // Load Procedural GL JS dynamically with error handling
    (function() {
      console.log('🔄 Attempting to load Procedural GL JS...');
      
      const script = document.createElement('script');
      // Using unpkg CDN with correct path structure
      script.src = 'https://unpkg.com/procedural-gl@latest/build/procedural-gl.min.js';
      script.async = true;
      script.crossOrigin = 'anonymous';
      
      script.onload = function() {
        console.log('✅ Procedural GL JS script loaded successfully from unpkg');
        if (typeof Procedural !== 'undefined') {
          sendMessage({ type: 'scriptLoaded' });
        } else {
          console.error('❌ Procedural object not available after script load');
          sendMessage({ type: 'error', error: 'Procedural GL JS loaded but object not available' });
        }
      };
      
      script.onerror = function(error) {
        console.error('❌ Failed to load Procedural GL JS from unpkg:', error);
        console.log('🔄 Trying jsdelivr CDN as fallback...');
        
        // Fallback to jsdelivr CDN with correct path
        const script2 = document.createElement('script');
        script2.src = 'https://cdn.jsdelivr.net/npm/procedural-gl@latest/build/procedural-gl.min.js';
        script2.async = true;
        script2.crossOrigin = 'anonymous';
        
        script2.onload = function() {
          console.log('✅ Procedural GL JS script loaded from jsdelivr');
          if (typeof Procedural !== 'undefined') {
            sendMessage({ type: 'scriptLoaded' });
          } else {
            console.error('❌ Procedural object not available after script load');
            sendMessage({ type: 'error', error: 'Procedural GL JS loaded but object not available' });
          }
        };
        
        script2.onerror = function(error2) {
          console.error('❌ Failed to load Procedural GL JS from both CDNs');
          console.error('unpkg URL:', script.src);
          console.error('jsdelivr URL:', script2.src);
          console.error('Network status:', navigator.onLine ? 'online' : 'offline');
          
          // Try fetching the URL directly to see the actual error
          fetch(script2.src, { method: 'HEAD', mode: 'no-cors' })
            .then(() => {
              console.log('⚠️ URL is accessible but script tag failed - likely CORS or CSP issue');
            })
            .catch((fetchError) => {
              console.error('❌ Direct fetch also failed:', fetchError);
            });
          
          sendMessage({ 
            type: 'error', 
            error: 'Failed to load Procedural GL JS from CDN. Both unpkg and jsdelivr failed. Check network connection, CORS, and CSP settings.' 
          });
        };
        
        document.head.appendChild(script2);
      };
      
      document.head.appendChild(script);
    })();
  </script>
  <script>
    // Global variables
    let proceduralMap = null;
    let isInitialized = false;
    let pendingCommands = [];
    let scriptLoaded = false;
    
    // Note: window.ReactNativeWebView is injected by react-native-webview
    // We just use it directly when available, no need to define it ourselves
    
    // Check if Procedural is available (script loaded)
    function checkProceduralAvailable() {
      if (typeof Procedural !== 'undefined') {
        console.log('✅ Procedural GL JS is available');
        scriptLoaded = true;
        sendMessage({ type: 'scriptLoaded' });
        return true;
      }
      return false;
    }
    
    // Initialize Procedural GL JS
    function initializeMap(config) {
      if (isInitialized) {
        console.warn('Map already initialized');
        return;
      }
      
      // Check if Procedural is available
      if (typeof Procedural === 'undefined') {
        console.error('❌ Procedural GL JS is not available yet');
        sendMessage({ type: 'error', error: 'Procedural GL JS script not loaded' });
        // Retry after a delay
        setTimeout(() => {
          if (typeof Procedural !== 'undefined') {
            initializeMap(config);
          } else {
            sendMessage({ type: 'error', error: 'Procedural GL JS failed to load after retry' });
          }
        }, 1000);
        return;
      }
      
      console.log('🚀 Initializing Procedural GL JS map...');
      console.log('📦 Procedural object type:', typeof Procedural);
      console.log('📦 Procedural.init type:', typeof Procedural?.init);
      
      try {
        const container = document.getElementById('map-container');
        console.log('🗺️ Container element:', container ? 'found' : 'NOT FOUND');
        if (!container) {
          throw new Error('Map container not found');
        }
        
        const datasource = {
          provider: 'maptiler',
          apiKey: config.maptilerApiKey || ''
        };
        
        console.log('📋 Datasource config:', { 
          provider: datasource.provider, 
          hasApiKey: !!datasource.apiKey,
          apiKeyLength: datasource.apiKey?.length || 0
        });
        
        // Initialize Procedural GL JS
        console.log('🎬 Calling Procedural.init()...');
        console.log('📊 Init params:', {
          container: container ? 'found' : 'missing',
          datasourceProvider: datasource.provider,
          hasApiKey: !!datasource.apiKey,
          apiKeyLength: datasource.apiKey?.length || 0
        });
        
        try {
          Procedural.init({
            container,
            datasource,
            onLocationLoaded: () => {
              console.log('✅ Location loaded callback triggered');
              sendMessage({ type: 'mapReady' });
            },
            onError: (error) => {
              console.error('❌ Map error callback triggered:', error);
              console.error('❌ Error details:', {
                message: error?.message,
                stack: error?.stack,
                error: String(error)
              });
              sendMessage({ type: 'error', error: String(error) });
            }
          });
          console.log('✅ Procedural.init() called successfully');
        } catch (initError) {
          console.error('❌ Procedural.init() threw an exception:', initError);
          console.error('❌ Exception details:', {
            message: initError?.message,
            stack: initError?.stack,
            name: initError?.name
          });
          sendMessage({ 
            type: 'error', 
            error: 'Procedural.init() failed: ' + String(initError) 
          });
          throw initError;
        }
        
        // Check available methods before calling
        const allMethods = Object.keys(Procedural).filter(key => typeof Procedural[key] === 'function');
        console.log('📋 Available Procedural methods:', allMethods.slice(0, 30));
        console.log('📋 Total Procedural methods:', allMethods.length);
        // #region agent log
        fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:availableMethods',message:'Available Procedural methods',data:{methods:allMethods.slice(0,30),totalCount:allMethods.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H5'})}).catch(()=>{});
        // #endregion
        
        // Enable rotation control (if method exists)
        if (typeof Procedural.setRotationControlVisible === 'function') {
          try {
            Procedural.setRotationControlVisible(true);
            console.log('✅ Rotation control enabled');
          } catch (err) {
            console.warn('⚠️ setRotationControlVisible failed:', err);
          }
        } else {
          console.warn('⚠️ setRotationControlVisible not available');
        }
        
        // Set initial camera pitch for 3D terrain viewing (if method exists)
        if (config.initialPitch !== undefined) {
          // Try different possible method names
          if (typeof Procedural.setCameraPitch === 'function') {
            try {
              Procedural.setCameraPitch(config.initialPitch);
              console.log('✅ Camera pitch set to', config.initialPitch);
            } catch (err) {
              console.warn('⚠️ setCameraPitch failed:', err);
            }
          } else if (typeof Procedural.setPitch === 'function') {
            try {
              Procedural.setPitch(config.initialPitch);
              console.log('✅ Camera pitch set to', config.initialPitch, '(using setPitch)');
            } catch (err) {
              console.warn('⚠️ setPitch failed:', err);
            }
          } else {
            console.warn('⚠️ Camera pitch methods not available, desired pitch:', config.initialPitch);
          }
        }
        
        // Store reference
        proceduralMap = Procedural;
        isInitialized = true;
        
        // Execute pending commands
        pendingCommands.forEach(cmd => executeCommand(cmd));
        pendingCommands = [];
        
        sendMessage({ type: 'mapInitialized' });
      } catch (error) {
        console.error('Failed to initialize map:', error);
        sendMessage({ type: 'error', error: String(error) });
      }
    }
    
    // Execute command from React Native
    function executeCommand(command) {
      // 'initialize' command should always execute, even if map isn't initialized yet
      // All other commands should wait until map is initialized
      if (command.action !== 'initialize' && !isInitialized) {
        console.log('⏳ Map not initialized yet, queueing command:', command.action);
        pendingCommands.push(command);
        return;
      }
      
      try {
        switch (command.action) {
          case 'initialize':
            console.log('🎯 Executing initialize command...');
            initializeMap(command.config || {});
            break;
            
          case 'displayLocation':
            if (command.location) {
              try {
                if (typeof Procedural.displayLocation === 'function') {
                  Procedural.displayLocation({
                    latitude: command.location.latitude || command.location[1],
                    longitude: command.location.longitude || command.location[0]
                  });
                  console.log('✅ Location displayed:', command.location);
                } else if (typeof Procedural.setCenter === 'function') {
                  Procedural.setCenter({
                    latitude: command.location.latitude || command.location[1],
                    longitude: command.location.longitude || command.location[0]
                  });
                  console.log('✅ Location set (using setCenter):', command.location);
                } else {
                  console.warn('⚠️ displayLocation/setCenter methods not available');
                }
              } catch (err) {
                console.error('❌ Error displaying location:', err);
              }
            }
            break;
            
          case 'setCamera':
            try {
              if (command.pitch !== undefined) {
                if (typeof Procedural.setCameraPitch === 'function') {
                  Procedural.setCameraPitch(command.pitch);
                  console.log('✅ Camera pitch set to', command.pitch);
                } else if (typeof Procedural.setPitch === 'function') {
                  Procedural.setPitch(command.pitch);
                  console.log('✅ Camera pitch set to', command.pitch, '(using setPitch)');
                } else {
                  console.warn('⚠️ Pitch method not available');
                }
              }
              if (command.bearing !== undefined) {
                if (typeof Procedural.setCameraBearing === 'function') {
                  Procedural.setCameraBearing(command.bearing);
                  console.log('✅ Camera bearing set to', command.bearing);
                } else if (typeof Procedural.setBearing === 'function') {
                  Procedural.setBearing(command.bearing);
                  console.log('✅ Camera bearing set to', command.bearing, '(using setBearing)');
                } else {
                  console.warn('⚠️ Bearing method not available');
                }
              }
              if (command.zoom !== undefined) {
                if (typeof Procedural.setCameraZoom === 'function') {
                  Procedural.setCameraZoom(command.zoom);
                  console.log('✅ Camera zoom set to', command.zoom);
                } else if (typeof Procedural.setZoom === 'function') {
                  Procedural.setZoom(command.zoom);
                  console.log('✅ Camera zoom set to', command.zoom, '(using setZoom)');
                } else {
                  console.warn('⚠️ Zoom method not available');
                }
              }
            } catch (err) {
              console.error('❌ Error setting camera:', err);
            }
            break;
            
          case 'addOverlay':
            if (command.geojson) {
              try {
                console.log('🎨 Attempting to add overlay, GeoJSON features:', command.geojson?.features?.length || 0);
                console.log('📋 Available overlay methods:', {
                  addOverlay: typeof Procedural.addOverlay === 'function',
                  addLayer: typeof Procedural.addLayer === 'function',
                  addSource: typeof Procedural.addSource === 'function'
                });
                
                // #region agent log
                fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay',message:'Attempting to add overlay',data:{hasAddOverlay:typeof Procedural.addOverlay === 'function',hasAddLayer:typeof Procedural.addLayer === 'function',hasAddSource:typeof Procedural.addSource === 'function',geojsonType:command.geojson?.type,featuresCount:command.geojson?.features?.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                // #endregion
                
                // Try different possible overlay methods
                if (typeof Procedural.addOverlay === 'function') {
                  try {
                    Procedural.addOverlay({
                      type: 'geojson',
                      data: command.geojson,
                      style: command.style || {}
                    });
                    console.log('✅ Overlay added successfully using addOverlay');
                    // #region agent log
                    fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:success',message:'Overlay added successfully',data:{method:'addOverlay'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                    // #endregion
                  } catch (overlayErr) {
                    console.error('❌ addOverlay failed:', overlayErr);
                    console.error('❌ Error message:', overlayErr?.message);
                    console.error('❌ Error stack:', overlayErr?.stack);
                    // #region agent log
                    fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:error',message:'addOverlay failed',data:{errorMessage:String(overlayErr),errorStack:overlayErr?.stack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                    // #endregion
                    // Try alternative: direct GeoJSON parameter
                    try {
                      Procedural.addOverlay(command.geojson, command.style || {});
                      console.log('✅ Overlay added using alternative format');
                      // #region agent log
                      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:altSuccess',message:'Overlay added using alternative format',data:{method:'addOverlay-alt'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                      // #endregion
                    } catch (altErr) {
                      console.error('❌ Alternative addOverlay format also failed:', altErr);
                      // #region agent log
                      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:altError',message:'Alternative addOverlay format failed',data:{errorMessage:String(altErr)},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                      // #endregion
                      // Don't throw error - just log it as a warning
                      // Overlay failure shouldn't prevent map from working
                      console.warn('⚠️ Could not add overlay. Map will continue without overlays.');
                    }
                  }
                } else if (typeof Procedural.addLayer === 'function') {
                  // Try addLayer if addOverlay doesn't exist
                  try {
                    Procedural.addLayer({
                      id: 'geojson-overlay',
                      type: 'geojson',
                      data: command.geojson,
                      style: command.style || {}
                    });
                    console.log('✅ Overlay added using addLayer');
                  } catch (layerErr) {
                    console.error('❌ addLayer failed:', layerErr);
                    console.warn('⚠️ Could not add overlay. Map will continue without overlays.');
                  }
                } else {
                  const overlayMethods = Object.keys(Procedural).filter(k => typeof Procedural[k] === 'function' && (k.toLowerCase().includes('overlay') || k.toLowerCase().includes('layer') || k.toLowerCase().includes('source')));
                  console.warn('⚠️ Overlay methods not available. Available methods with overlay/layer/source in name:', overlayMethods);
                  // #region agent log
                  fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:noMethods',message:'Overlay methods not available',data:{availableMethods:overlayMethods},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                  // #endregion
                }
              } catch (err) {
                console.error('❌ Error adding overlay:', err);
                console.error('❌ Error details:', {
                  message: err?.message,
                  stack: err?.stack,
                  geojsonType: command.geojson?.type,
                  featuresCount: command.geojson?.features?.length
                });
                // #region agent log
                fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:addOverlay:catchError',message:'Caught error adding overlay',data:{errorMessage:String(err),errorStack:err?.stack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H6'})}).catch(()=>{});
                // #endregion
                // Don't send error message to React Native for overlay failures
                // Overlay failure shouldn't prevent map from working
                console.warn('⚠️ Overlay failed but map will continue to work');
              }
            }
            break;
            
          case 'clearOverlays':
            try {
              if (typeof Procedural.clearOverlays === 'function') {
                Procedural.clearOverlays();
                console.log('✅ Overlays cleared');
              } else if (typeof Procedural.removeLayer === 'function') {
                // Alternative: remove specific layer
                Procedural.removeLayer('geojson-overlay');
                console.log('✅ Overlays cleared using removeLayer');
              } else {
                console.warn('⚠️ clearOverlays/removeLayer methods not available');
              }
            } catch (err) {
              console.error('❌ Error clearing overlays:', err);
            }
            break;
            
          case 'removeOverlay':
            if (command.id) {
              try {
                if (typeof Procedural.removeOverlay === 'function') {
                  Procedural.removeOverlay(command.id);
                  console.log('✅ Overlay removed:', command.id);
                } else if (typeof Procedural.removeLayer === 'function') {
                  Procedural.removeLayer(command.id);
                  console.log('✅ Overlay removed using removeLayer:', command.id);
                } else {
                  console.warn('⚠️ removeOverlay/removeLayer methods not available');
                }
              } catch (err) {
                console.error('❌ Error removing overlay:', err);
              }
            }
            break;
            
          default:
            console.warn('Unknown command:', command.action);
        }
      } catch (error) {
        console.error('Error executing command:', error);
        sendMessage({ type: 'error', error: String(error) });
      }
    }
    
    // Send message to React Native
    function sendMessage(message) {
      console.log('📤 Sending message to React Native:', message.type, message);
      try {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(message));
        } else {
          console.warn('⚠️ ReactNativeWebView not available yet, queuing message:', message);
          // Queue message if bridge not ready
          if (!window.pendingMessages) {
            window.pendingMessages = [];
          }
          window.pendingMessages.push(message);
        }
      } catch (error) {
        console.error('❌ Error sending message:', error);
      }
    }
    
    // Flush pending messages when bridge is ready
    function flushPendingMessages() {
      if (window.pendingMessages && window.pendingMessages.length > 0) {
        console.log('📤 Flushing', window.pendingMessages.length, 'pending messages');
        window.pendingMessages.forEach(msg => {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(msg));
          }
        });
        window.pendingMessages = [];
      }
    }
    
    // Listen for commands from React Native
    window.addEventListener('message', function(event) {
      console.log('📨 Message event received:', event.type, event.origin, event.data);
      try {
        const command = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        console.log('📥 Received command from React Native:', command.action, command);
        
        // Check if Procedural is available before executing initialize
        if (command.action === 'initialize' && typeof Procedural === 'undefined') {
          console.warn('⚠️ Procedural not available yet, waiting 100ms...');
          setTimeout(() => {
            console.log('📥 Retrying initialize command...');
            executeCommand(command);
          }, 100);
          return;
        }
        
        executeCommand(command);
      } catch (error) {
        console.error('❌ Error parsing command:', error);
        console.error('❌ Error details:', {
          message: error.message,
          stack: error.stack,
          data: event.data
        });
        sendMessage({ type: 'error', error: 'Failed to parse command: ' + String(error) });
      }
    });
    
    // Also check for React Native bridge availability periodically
    let bridgeCheckInterval = setInterval(function() {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        console.log('✅ ReactNativeWebView bridge is available');
        flushPendingMessages();
        clearInterval(bridgeCheckInterval);
      } else {
        console.warn('⚠️ ReactNativeWebView bridge not yet available');
      }
    }, 100);
    
    // Stop checking after 5 seconds
    setTimeout(function() {
      clearInterval(bridgeCheckInterval);
    }, 5000);
    
    // Handle errors
    window.addEventListener('error', function(event) {
      const errorMessage = String(event.error);
      const errorStack = event.error?.stack || '';
      
      console.error('Window error:', event.error);
      console.error('Error message:', errorMessage);
      console.error('Error stack:', errorStack);
      
      // #region agent log
      fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:windowError',message:'Window error event',data:{errorMessage,errorStack},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H7'})}).catch(()=>{});
      // #endregion
      
      // Filter out non-fatal overlay errors - these shouldn't prevent map from working
      if (errorMessage.includes('overlay') || errorMessage.includes('concat') || errorMessage.includes('addOverlay') || errorMessage.includes('addLayer')) {
        console.warn('⚠️ Overlay error caught by window error handler (non-fatal):', errorMessage);
        // Don't send overlay errors to React Native - map can work without overlays
        return;
      }
      
      // Send other errors to React Native
      sendMessage({ type: 'error', error: errorMessage });
    });
    
    // Prevent default link/context menu behaviors
    document.addEventListener('contextmenu', function(e) {
      e.preventDefault();
      return false;
    });
    
    // Prevent long-press on mobile that opens context menu
    document.addEventListener('touchstart', function(e) {
      if (e.touches.length > 1) {
        e.preventDefault(); // Prevent pinch zoom
      }
    }, { passive: false });
    
    document.addEventListener('touchend', function(e) {
      // Prevent any default touch behaviors
      e.preventDefault();
    }, { passive: false });
    
    // Prevent link clicks
    document.addEventListener('click', function(e) {
      // Allow clicks on the map container (handled by Procedural GL)
      if (e.target.tagName !== 'A' && !e.target.closest('a')) {
        return; // Allow normal clicks
      }
      e.preventDefault();
      e.stopPropagation();
      console.log('🚫 Link click prevented');
      return false;
    }, true); // Use capture phase
    
    // Prevent drag/select that might trigger navigation
    document.addEventListener('selectstart', function(e) {
      e.preventDefault();
      return false;
    });
    
    // Notify React Native that HTML is loaded
    console.log('📄 HTML document loaded');
    sendMessage({ type: 'htmlLoaded' });
    
    // Check for Procedural after script loads
    setTimeout(() => {
      if (checkProceduralAvailable()) {
        console.log('✅ Procedural GL JS ready');
      } else {
        console.warn('⚠️ Procedural GL JS not loaded yet, checking again...');
        // Try checking again
        const checkInterval = setInterval(() => {
          if (checkProceduralAvailable()) {
            clearInterval(checkInterval);
          }
        }, 500);
        // Stop checking after 10 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          if (!scriptLoaded) {
            console.error('❌ Procedural GL JS failed to load after 10 seconds');
            sendMessage({ type: 'error', error: 'Procedural GL JS script timeout' });
          }
        }, 10000);
      }
    }, 500);
  </script>
</body>
</html>`

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
        <Text>Loading map...</Text>
      </View>
    )
  }

  if (error && !mapReady) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>{error}</Text>
        <Text style={styles.info}>
          {'\n'}Make sure you have created at least one resort in the admin panel.
        </Text>
      </View>
    )
  }

  if (!resort) {
    return (
      <View style={styles.container}>
        <Text>Resort not found</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: htmlContent }}
        style={styles.map}
        onMessage={handleMessage}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        originWhitelist={['*']}
        mixedContentMode="always"
        allowsInlineMediaPlayback={true}
        mediaPlaybackRequiresUserAction={false}
        // Prevent all navigation - block any URL navigation attempts
        onShouldStartLoadWithRequest={(request) => {
          // Only allow the initial HTML load, block all other navigation
          console.log('🚫 Navigation attempt blocked:', request.url);
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:onShouldStartLoadWithRequest',message:'Navigation attempt blocked',data:{url:request.url,navigationType:request.navigationType},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H8'})}).catch(()=>{});
          // #endregion
          return false; // Block all navigation
        }}
        renderLoading={() => (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" />
            <Text>Loading 3D map...</Text>
          </View>
        )}
        onError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent
          console.error('❌ WebView error:', nativeEvent)
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:onError',message:'WebView error',data:{description:nativeEvent.description,code:nativeEvent.code,url:nativeEvent.url},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H3'})}).catch(()=>{});
          // #endregion
          setError(`Failed to load map: ${nativeEvent.description || 'Unknown error'}`)
        }}
        onHttpError={(syntheticEvent) => {
          const { nativeEvent } = syntheticEvent
          console.error('❌ WebView HTTP error:', nativeEvent)
          // #region agent log
          fetch('http://127.0.0.1:7246/ingest/b0a459af-8e6a-40f4-8bea-929d09ddbff7',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'MapScreen.tsx:onHttpError',message:'WebView HTTP error',data:{statusCode:nativeEvent.statusCode,url:nativeEvent.url,description:nativeEvent.description},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'H3'})}).catch(()=>{});
          // #endregion
        }}
      />

      {/* Info overlay */}
      <View style={styles.infoOverlay}>
        <Text style={styles.resortName}>{resort.name}</Text>
        <Text style={styles.featureCount}>{skiFeatures.length} ski features</Text>
        <Text style={styles.terrainNote}>✅ TRUE 3D TERRAIN ENABLED (Procedural GL JS) - Tilt to see mountains!</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
    backgroundColor: '#f8f4f0',
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f4f0',
  },
  infoOverlay: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  resortName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  featureCount: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  terrainNote: {
    fontSize: 12,
    color: '#2196F3',
    fontStyle: 'italic',
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    padding: 20,
    textAlign: 'center',
  },
  info: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
    color: '#666',
  },
})