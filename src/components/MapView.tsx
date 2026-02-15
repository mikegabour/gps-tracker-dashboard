import { useEffect, useState, useRef } from "react";
import { format } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';
import { supabase } from '../utils/supabase/client';

interface GPSPoint {
  id?: number | string;
  lat: number;
  lng: number;
  timestamp: string;
}

interface DateRange {
  start: string;
  end: string;
}

interface AnchorStatus {
  is_active: boolean;
  anchor_lat: number;
  anchor_lon: number;
  radius_ft: number;
  drift_distance_ft: number;
  status_text: string;
  status_color: string;
}

interface MapViewProps {
  projectId: string;
  publicAnonKey: string;
  dateRange: DateRange;
  anchorStatus: AnchorStatus | null;
  anchorRadius: number;
  isDropping: boolean;
  isLifting: boolean;
  onRadiusChange: (radius: number) => void;
  onDropAnchor: () => void;
  onLiftAnchor: () => void;
}

// Declare Leaflet type for global window object
declare global {
  interface Window {
    L: any;
  }
}

export function MapView({
  projectId,
  publicAnonKey,
  dateRange,
  anchorStatus,
  anchorRadius,
  isDropping,
  isLifting,
  onRadiusChange,
  onDropAnchor,
  onLiftAnchor,
}: MapViewProps) {
  const [points, setPoints] = useState<GPSPoint[]>([]);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [hasRealData, setHasRealData] = useState(false);
  
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const anchorCircleRef = useRef<any>(null);
  const anchorMarkerRef = useRef<any>(null);
  const anchorLineRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const previousStatusTextRef = useRef<string>('');

  // Load Leaflet from CDN
  useEffect(() => {
    if (window.L) {
      setLeafletLoaded(true);
      return;
    }

    // Load CSS
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);

    // Load JS
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => setLeafletLoaded(true);
    document.head.appendChild(script);

    return () => {
      link.remove();
      script.remove();
    };
  }, []);

  // Initialize audio
  useEffect(() => {
    // Create a simple beep sound using Web Audio API instead of loading an audio file
    // This avoids the "no supported sources" error
    const audioContext = new AudioContext();
    audioContextRef.current = audioContext;

    const oscillator = audioContext.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
    oscillatorRef.current = oscillator;

    const gainNode = audioContext.createGain();
    gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
    gainNodeRef.current = gainNode;

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (oscillatorRef.current) {
        oscillatorRef.current.stop();
        oscillatorRef.current = null;
      }
      if (gainNodeRef.current) {
        gainNodeRef.current.disconnect();
        gainNodeRef.current = null;
      }
    };
  }, []);

  // Monitor status changes for alarm
  useEffect(() => {
    if (!anchorStatus) return;

    if (previousStatusTextRef.current && previousStatusTextRef.current !== anchorStatus.status_text) {
      if (anchorStatus.status_text === 'ALARM') {
        // Start alarm sound using Web Audio API
        try {
          if (audioContextRef.current && oscillatorRef.current) {
            // Resume audio context if suspended (required by browser autoplay policies)
            if (audioContextRef.current.state === 'suspended') {
              audioContextRef.current.resume();
            }
            // Start the oscillator if not already started
            if (oscillatorRef.current) {
              try {
                oscillatorRef.current.start();
              } catch (e) {
                // Oscillator already started, create a new one
                const newOscillator = audioContextRef.current.createOscillator();
                newOscillator.type = 'square';
                newOscillator.frequency.setValueAtTime(440, audioContextRef.current.currentTime);
                newOscillator.connect(gainNodeRef.current!);
                newOscillator.start();
                oscillatorRef.current = newOscillator;
              }
            }
          }
        } catch (err) {
          console.error('Failed to play alarm sound:', err);
        }
      } else if (anchorStatus.status_text !== 'ALARM') {
        // Stop alarm sound
        try {
          if (oscillatorRef.current) {
            oscillatorRef.current.stop();
            // Create a new oscillator for next time
            if (audioContextRef.current && gainNodeRef.current) {
              const newOscillator = audioContextRef.current.createOscillator();
              newOscillator.type = 'square';
              newOscillator.frequency.setValueAtTime(440, audioContextRef.current.currentTime);
              newOscillator.connect(gainNodeRef.current);
              oscillatorRef.current = newOscillator;
            }
          }
        } catch (e) {
          // Ignore errors when stopping
        }
      }
    }
    previousStatusTextRef.current = anchorStatus.status_text;
  }, [anchorStatus?.status_text]);

  // Generate sample points
  function generateSamplePoints(): GPSPoint[] {
    const baseTime = new Date();
    baseTime.setHours(9, 0, 0, 0);

    const waterPoints = [
      { lat: 40.702, lng: -74.023 },
      { lat: 40.708, lng: -74.022 },
      { lat: 40.715, lng: -74.021 },
      { lat: 40.72, lng: -74.02 },
      { lat: 40.721, lng: -74.01 },
      { lat: 40.716, lng: -74.005 },
      { lat: 40.709, lng: -74.004 },
      { lat: 40.703, lng: -74.008 },
    ];

    return waterPoints.map((point, index) => ({
      lat: point.lat,
      lng: point.lng,
      timestamp: new Date(
        baseTime.getTime() + index * 15 * 60 * 1000,
      ).toISOString(),
    }));
  }

  // Load points on mount and when date changes
  useEffect(() => {
    loadGPSData();
  }, [dateRange]);

  // Real-time subscription for new GPS points
  useEffect(() => {
    console.log('🔴 Setting up real-time GPS subscription...');
    
    const channel = supabase
      .channel('gps_updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'gps_logs'
        },
        (payload) => {
          console.log('📍 New GPS point received:', payload);
          
          const newRow = payload.new as any;
          const lat = parseFloat(newRow.latitude || newRow.lat || newRow.Latitude || newRow.LAT || 0);
          const lng = parseFloat(newRow.longitude || newRow.lng || newRow.lon || newRow.Longitude || newRow.LON || 0);
          const timestamp = newRow.created_at || newRow.timestamp || newRow.time || newRow.datetime || new Date().toISOString();
          const id = newRow.id || newRow.ID || newRow.Id;
          
          // Only add valid points
          if (lat !== 0 && lng !== 0) {
            const newPoint = { id, lat, lng, timestamp };
            
            // Check if this point is within the current date range
            const pointDate = new Date(timestamp);
            const rangeStart = new Date(dateRange.start);
            const rangeEnd = new Date(dateRange.end);
            
            if (pointDate >= rangeStart && pointDate <= rangeEnd) {
              setPoints(prevPoints => {
                // Avoid duplicates by checking if point already exists
                const exists = prevPoints.some(p => p.id === id);
                if (exists) return prevPoints;
                
                // Add new point and keep sorted by timestamp
                const updated = [...prevPoints, newPoint].sort((a, b) => 
                  new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
                );
                
                console.log('✅ GPS point added to map. Total points:', updated.length);
                return updated;
              });
              setHasRealData(true);
            } else {
              console.log('⚠️ New GPS point outside current date range, skipping');
            }
          } else {
            console.log('⚠️ Invalid GPS coordinates, skipping');
          }
        }
      )
      .subscribe((status) => {
        console.log('Real-time subscription status:', status);
      });

    return () => {
      console.log('🔴 Cleaning up real-time GPS subscription');
      supabase.removeChannel(channel);
    };
  }, [dateRange]); // Re-subscribe when date range changes

  // Update anchor circle when settings or status change
  useEffect(() => {
    if (!mapInstanceRef.current || !window.L || !anchorStatus) {
      console.log('Circle not rendered - missing dependencies:', {
        hasMap: !!mapInstanceRef.current,
        hasLeaflet: !!window.L,
        hasAnchorStatus: !!anchorStatus
      });
      return;
    }

    const L = window.L;

    // Remove old circle if exists
    if (anchorCircleRef.current) {
      anchorCircleRef.current.remove();
      anchorCircleRef.current = null;
    }

    // Remove old anchor marker if exists
    if (anchorMarkerRef.current) {
      anchorMarkerRef.current.remove();
      anchorMarkerRef.current = null;
    }

    // Remove old line if exists
    if (anchorLineRef.current) {
      anchorLineRef.current.remove();
      anchorLineRef.current = null;
    }

    // Only show circle if anchor is active and has valid coordinates
    if (!anchorStatus.is_active || 
        !anchorStatus.anchor_lat || 
        !anchorStatus.anchor_lon ||
        anchorStatus.anchor_lat === 0 ||
        anchorStatus.anchor_lon === 0) {
      console.log('Circle not rendered - anchor not active or invalid coords:', {
        isActive: anchorStatus.is_active,
        lat: anchorStatus.anchor_lat,
        lon: anchorStatus.anchor_lon,
        radius: anchorStatus.radius_ft
      });
      return;
    }

    console.log('✅ Drawing anchor circle:', {
      lat: anchorStatus.anchor_lat,
      lon: anchorStatus.anchor_lon,
      radius_ft: anchorStatus.radius_ft,
      color: anchorStatus.status_color
    });

    // Convert feet to meters (1 ft = 0.3048 m)
    const radiusMeters = anchorStatus.radius_ft * 0.3048;

    // Add new circle with valid coordinates
    try {
      const circle = L.circle([anchorStatus.anchor_lat, anchorStatus.anchor_lon], {
        radius: radiusMeters,
        color: anchorStatus.status_color,
        fillColor: anchorStatus.status_color,
        fillOpacity: 0.2,
        weight: 2,
      }).addTo(mapInstanceRef.current);

      anchorCircleRef.current = circle;
      console.log('✅ Anchor circle added to map successfully');

      // Add anchor emoji marker at the anchor location
      const anchorIcon = L.divIcon({
        className: 'anchor-marker',
        html: `<div style="
          font-size: 32px;
          text-align: center;
          line-height: 1;
          filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
        ">⚓</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const anchorMarker = L.marker([anchorStatus.anchor_lat, anchorStatus.anchor_lon], {
        icon: anchorIcon,
        zIndexOffset: 1500,
      }).addTo(mapInstanceRef.current).bindPopup(`
        <div style="color: #1f2937; font-family: system-ui, -apple-system, sans-serif;">
          <div style="font-weight: 600; margin-bottom: 4px;">⚓ Anchor Location</div>
          <div style="font-size: 14px;">
            <strong>Radius:</strong> ${anchorStatus.radius_ft} ft<br/>
            <strong>Status:</strong> <span style="color: ${anchorStatus.status_color}; font-weight: bold;">${anchorStatus.status_text}</span>
          </div>
        </div>
      `);

      anchorMarkerRef.current = anchorMarker;
      console.log('✅ Anchor marker added to map successfully');

      // Add dashed line connecting anchor to current location if we have GPS points
      if (points.length > 0) {
        const lastPoint = points[points.length - 1];
        const line = L.polyline(
          [[anchorStatus.anchor_lat, anchorStatus.anchor_lon], [lastPoint.lat, lastPoint.lng]],
          {
            color: '#9ca3af',
            weight: 2,
            opacity: 0.5,
            dashArray: '5, 10',
          }
        ).addTo(mapInstanceRef.current);

        anchorLineRef.current = line;
        console.log('✅ Anchor connecting line added to map successfully');
      }

    } catch (error) {
      console.error('Error creating anchor circle:', error);
    }
  }, [anchorStatus, points]);

  /**
   * loadGPSData - Fetches GPS coordinates for the map
   * 
   * Source: gps_logs table directly via Supabase client
   * Filters: Only rows with valid lat/lng coordinates (lat !== 0 && lng !== 0)
   * Order: created_at ASC (chronological order for path rendering)
   */
  async function loadGPSData() {
    try {
      console.log("=== Loading GPS Data ===");
      console.log("Project ID:", projectId);
      console.log("Date Range:", dateRange);

      // Query gps_logs table directly
      const { data, error } = await supabase
        .from('gps_logs')
        .select('*')
        .gte('created_at', dateRange.start)
        .lte('created_at', dateRange.end)
        .order('created_at', { ascending: true })
        .limit(10000);

      if (error) {
        console.error("GPS data query error:", error);
        console.log("No GPS data available due to error");
        setPoints([]);
        setHasRealData(false);
        return;
      }

      console.log("GPS data response:", data);
      console.log("Number of points received:", data?.length || 0);

      if (data && data.length > 0) {
        // Transform data to match the expected format
        const points = data
          .map((row: any) => {
            const lat = parseFloat(row.latitude || row.lat || row.Latitude || row.LAT || 0);
            const lng = parseFloat(row.longitude || row.lng || row.lon || row.Longitude || row.LON || 0);
            const timestamp = row.created_at || row.timestamp || row.time || row.datetime || new Date().toISOString();
            const id = row.id || row.ID || row.Id;
            
            return { id, lat, lng, timestamp };
          })
          .filter(p => p.lat !== 0 && p.lng !== 0); // Filter out invalid points

        console.log("First point:", points[0]);
        console.log("Last point:", points[points.length - 1]);
        setPoints(points);
        setHasRealData(true);
      } else {
        console.log("No GPS data found for selected date");
        setPoints([]);
        setHasRealData(false);
      }
    } catch (error) {
      console.error("Error loading GPS data:", error);
      setPoints([]);
      setHasRealData(false);
    }
  }

  // Initialize map when everything is ready
  useEffect(() => {
    if (
      !mapContainerRef.current ||
      !leafletLoaded ||
      !window.L
    ) {
      return;
    }

    // Clean up existing map first to prevent conflicts
    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.stop();
        mapInstanceRef.current.remove();
      } catch (e) {
        console.warn('Error cleaning up previous map:', e);
      }
      mapInstanceRef.current = null;
    }

    const L = window.L;

    // Default center (New York Harbor area) when no points
    let center = [40.7128, -74.0060];
    let zoom = 11;

    // Calculate center from points if available
    if (points.length > 0) {
      // Center on the last (most recent) GPS location
      const lastPoint = points[points.length - 1];
      center = [lastPoint.lat, lastPoint.lng];
      zoom = 16; // Closer zoom for detail around current location
    }
    // Otherwise, if anchor is active, center on anchor (but only on initial load)
    else if (anchorStatus?.is_active && 
        anchorStatus.anchor_lat && 
        anchorStatus.anchor_lon &&
        anchorStatus.anchor_lat !== 0 &&
        anchorStatus.anchor_lon !== 0) {
      center = [anchorStatus.anchor_lat, anchorStatus.anchor_lon];
      zoom = 14;
      console.log('📍 Initial map center on anchor location:', center);
    }

    // Create map
    const map = L.map(mapContainerRef.current, {
      center: center,
      zoom: zoom,
      zoomAnimation: true,
      fadeAnimation: true,
    });

    // Add dark tile layer
    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "© OpenStreetMap © CARTO",
        maxZoom: 20,
      },
    ).addTo(map);

    // Only add route and markers if we have points
    if (points.length > 0) {
      // Layer 1: Add route line (Blue polyline)
      if (points.length > 1) {
        const coords = points.map((p) => [p.lat, p.lng]);
        L.polyline(coords, {
          color: "#3b82f6",
          weight: 4,
          opacity: 0.8,
        }).addTo(map);
      }

      // Layer 2: Add invisible markers for each point
      points.forEach((point) => {
        // Create invisible icon (transparent circle)
        const invisibleIcon = L.divIcon({
          className: 'invisible-marker',
          html: '<div style="width: 10px; height: 10px; background: transparent; border-radius: 50%; cursor: pointer;\"></div>',
          iconSize: [10, 10],
          iconAnchor: [5, 5],
        });

        // Format timestamp for display
        const timestamp = new Date(point.timestamp);
        const timeStr = formatInTimeZone(timestamp, 'America/New_York', 'h:mm:ss a');
        const dateStr = format(timestamp, 'MMM d, yyyy');

        // Create popup content
        const popupContent = `
          <div style="color: #1f2937; font-family: system-ui, -apple-system, sans-serif;">
            <div style="font-weight: 600; margin-bottom: 4px;">GPS Point</div>
            <div style="font-size: 14px; margin-bottom: 2px;">
              <strong>Time:</strong> ${timeStr}
            </div>
            <div style="font-size: 14px;">
              <strong>Date:</strong> ${dateStr}
            </div>
          </div>
        `;

        // Add marker
        const marker = L.marker([point.lat, point.lng], {
          icon: invisibleIcon,
          zIndexOffset: 1000, // Ensure markers are on top
        });

        marker.bindPopup(popupContent, {
          closeButton: true,
          autoClose: true,
          closeOnClick: true,
        });

        marker.addTo(map);
      });

      // Layer 3: Add glowing blue dot for current location (last point)
      const lastPoint = points[points.length - 1];
      const blueDotIcon = L.divIcon({
        className: 'blue-dot-marker',
        html: `<div style="
          width: 20px;
          height: 20px;
          background-color: #3B82F6;
          border: 3px solid white;
          border-radius: 50%;
          animation: glow-pulse 2s infinite;
          z-index: 2000;
        "></div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      L.marker([lastPoint.lat, lastPoint.lng], {
        icon: blueDotIcon,
        zIndexOffset: 2000,
      }).addTo(map).bindPopup(`
        <div style="color: #1f2937; font-family: system-ui, -apple-system, sans-serif;">
          <div style="font-weight: 600; color: #3B82F6; margin-bottom: 4px;">Current Location</div>
          <div style="font-size: 14px;">
            <strong>Coordinates:</strong><br/>
            ${lastPoint.lat.toFixed(5)}, ${lastPoint.lng.toFixed(5)}
          </div>
        </div>
      `);

      // Set view to last point with close zoom instead of fitting all bounds
      map.setView([lastPoint.lat, lastPoint.lng], 14, { animate: false });
    }

    mapInstanceRef.current = map;

    return () => {
      // Clean up anchor visualizations
      if (anchorCircleRef.current) {
        try {
          anchorCircleRef.current.remove();
        } catch (e) {
          // Ignore cleanup errors
        }
        anchorCircleRef.current = null;
      }

      if (anchorMarkerRef.current) {
        try {
          anchorMarkerRef.current.remove();
        } catch (e) {
          // Ignore cleanup errors
        }
        anchorMarkerRef.current = null;
      }

      if (anchorLineRef.current) {
        try {
          anchorLineRef.current.remove();
        } catch (e) {
          // Ignore cleanup errors
        }
        anchorLineRef.current = null;
      }
      
      // Clean up map with proper animation stops
      if (mapInstanceRef.current) {
        try {
          // Stop all animations before removing
          mapInstanceRef.current.stop();
          // Close all popups
          mapInstanceRef.current.closePopup();
          // Remove the map
          mapInstanceRef.current.off();
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Error during map cleanup:', e);
        }
        mapInstanceRef.current = null;
      }
    };
  }, [points, leafletLoaded]); // Removed anchorStatus to prevent constant map recreation

  return (
    <div className="w-full">
      {/* Map */}
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "500px",
          backgroundColor: "#1f2937",
          position: "relative",
        }}
      >
        {/* LIVE Badge - Top Left */}
        <div style={{ position: "absolute", top: "12px", left: "12px", zIndex: 1000 }}>
          <div style={{
            backgroundColor: "#dc2626",
            color: "white",
            padding: "4px 12px",
            borderRadius: "9999px",
            fontSize: "12px",
            fontWeight: "bold",
            letterSpacing: "0.05em",
            boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
            animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite"
          }}>
            LIVE
          </div>
        </div>

        {/* Re-center FAB - Top Right */}
        {mapInstanceRef.current && (
          <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 1000 }}>
            <button
              onClick={() => {
                if (mapInstanceRef.current && points.length > 0) {
                  const lastPoint = points[points.length - 1];
                  mapInstanceRef.current.setView([lastPoint.lat, lastPoint.lng], 14, { animate: true });
                }
              }}
              style={{
                backgroundColor: "rgba(17, 24, 39, 0.9)",
                color: "white",
                padding: "12px",
                borderRadius: "12px",
                border: "1px solid #374151",
                cursor: "pointer",
                boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
                transition: "all 0.2s",
                display: "flex",
                alignItems: "center",
                justifyContent: "center"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = "#3b82f6";
                e.currentTarget.style.transform = "scale(1.05)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "rgba(17, 24, 39, 0.9)";
                e.currentTarget.style.transform = "scale(1)";
              }}
              title="Re-center View"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="22" y1="12" x2="18" y2="12" />
                <line x1="6" y1="12" x2="2" y2="12" />
                <line x1="12" y1="6" x2="12" y2="2" />
                <line x1="12" y1="22" x2="12" y2="18" />
              </svg>
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }
        
        @keyframes glow-pulse {
          0%, 100% {
            box-shadow: 0 0 20px rgba(59, 130, 246, 0.8), 0 0 40px rgba(59, 130, 246, 0.4);
            transform: scale(1);
          }
          50% {
            box-shadow: 0 0 30px rgba(59, 130, 246, 1), 0 0 60px rgba(59, 130, 246, 0.6);
            transform: scale(1.05);
          }
        }
      `}</style>

      {/* Anchor Controls Below Map */}
      <div className="bg-gray-800 border-t border-gray-700 p-4 mt-4">
        <div className="flex gap-3 items-center">
          {/* Radius Dropdown */}
          <select
            value={anchorRadius}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            disabled={anchorStatus?.is_active}
            className="px-3 py-2 bg-gray-700 border border-gray-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="50">50 ft</option>
            <option value="100">100 ft</option>
            <option value="150">150 ft</option>
            <option value="200">200 ft</option>
            <option value="250">250 ft</option>
            <option value="300">300 ft</option>
          </select>

          {/* Drop/Lift Anchor Button - Expands to fill remaining width */}
          {!anchorStatus?.is_active ? (
            <button
              onClick={onDropAnchor}
              disabled={isDropping}
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDropping ? 'DROPPING...' : 'DROP ANCHOR'}
            </button>
          ) : (
            <button
              onClick={onLiftAnchor}
              disabled={isLifting}
              className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 border-2 border-red-500 text-white rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLifting ? 'LIFTING...' : 'LIFT ANCHOR'}
            </button>
          )}
        </div>

        {/* Status Display Row - Only when anchor is active */}
        {anchorStatus?.is_active && anchorStatus.drift_distance_ft != null && (
          <div
            className="mt-3 px-4 py-2 rounded-lg font-semibold text-center"
            style={{ 
              backgroundColor: anchorStatus.status_color + '20', // 20 = 12.5% opacity
              color: anchorStatus.status_color,
              border: `2px solid ${anchorStatus.status_color}`
            }}
          >
            <div className="text-lg">{anchorStatus.status_text}</div>
            <div className="text-sm mt-1">
              {anchorStatus.drift_distance_ft.toFixed(1)} ft / {anchorStatus.radius_ft} ft
            </div>
          </div>
        )}
      </div>
    </div>
  );
}