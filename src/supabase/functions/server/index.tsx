import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable CORS for all routes and methods - must be before logger
app.use(
  "*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  }),
);

// Enable logger
app.use('*', logger(console.log));

// Health check endpoint
app.get("/make-server-eecaf9a9/health", (c) => {
  return c.json({ status: "ok" });
});

// Start/Stop GPS Tracking
app.post("/make-server-eecaf9a9/gps/start", async (c) => {
  try {
    await kv.set("gps:tracking", "active");
    return c.json({ success: true, status: "active" });
  } catch (error) {
    console.log(`Error starting GPS tracking: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.post("/make-server-eecaf9a9/gps/stop", async (c) => {
  try {
    await kv.set("gps:tracking", "inactive");
    return c.json({ success: true, status: "inactive" });
  } catch (error) {
    console.log(`Error stopping GPS tracking: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.get("/make-server-eecaf9a9/gps/status", async (c) => {
  try {
    const status = await kv.get("gps:tracking") || "inactive";
    return c.json({ status });
  } catch (error) {
    console.log(`Error getting GPS status: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Save GPS point
app.post("/make-server-eecaf9a9/gps/point", async (c) => {
  try {
    const { lat, lng, timestamp } = await c.req.json();
    const key = `gps:point:${timestamp}`;
    await kv.set(key, { lat, lng, timestamp });
    return c.json({ success: true });
  } catch (error) {
    console.log(`Error saving GPS point: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Get GPS points for a date
app.get("/make-server-eecaf9a9/gps/points/:date", async (c) => {
  try {
    const date = c.req.param("date");
    const prefix = `gps:point:${date}`;
    const points = await kv.getByPrefix(prefix);
    return c.json({ points: points.sort((a, b) => a.timestamp - b.timestamp) });
  } catch (error) {
    console.log(`Error getting GPS points: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Save sensor data
app.post("/make-server-eecaf9a9/sensor/data", async (c) => {
  try {
    const data = await c.req.json();
    const { type, value, timestamp } = data;
    const key = `sensor:${type}:${timestamp}`;
    await kv.set(key, { type, value, timestamp });
    return c.json({ success: true });
  } catch (error) {
    console.log(`Error saving sensor data: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Get sensor data for a date and type
app.get("/make-server-eecaf9a9/sensor/data/:type/:date", async (c) => {
  try {
    const type = c.req.param("type");
    const date = c.req.param("date");
    const prefix = `sensor:${type}:${date}`;
    const data = await kv.getByPrefix(prefix);
    return c.json({ data: data.sort((a, b) => a.timestamp - b.timestamp) });
  } catch (error) {
    console.log(`Error getting sensor data: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Heater control
app.post("/make-server-eecaf9a9/heater/toggle", async (c) => {
  try {
    const currentStatus = await kv.get("heater:status") || "off";
    const newStatus = currentStatus === "on" ? "off" : "on";
    await kv.set("heater:status", newStatus);
    return c.json({ success: true, status: newStatus });
  } catch (error) {
    console.log(`Error toggling heater: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.get("/make-server-eecaf9a9/heater/status", async (c) => {
  try {
    const status = await kv.get("heater:status") || "off";
    return c.json({ status });
  } catch (error) {
    console.log(`Error getting heater status: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// WiFi control
app.post("/make-server-eecaf9a9/wifi/toggle", async (c) => {
  try {
    const currentStatus = await kv.get("wifi:status") || "off";
    const newStatus = currentStatus === "on" ? "off" : "on";
    await kv.set("wifi:status", newStatus);
    return c.json({ success: true, status: newStatus });
  } catch (error) {
    console.log(`Error toggling WiFi: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

app.get("/make-server-eecaf9a9/wifi/status", async (c) => {
  try {
    const status = await kv.get("wifi:status") || "off";
    return c.json({ status });
  } catch (error) {
    console.log(`Error getting WiFi status: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Get Mapbox token
app.get("/make-server-eecaf9a9/config/mapbox-token", (c) => {
  try {
    const token = Deno.env.get("MAPBOX_TOKEN") || "";
    return c.json({ token });
  } catch (error) {
    console.log(`Error getting Mapbox token: ${error}`);
    return c.json({ token: "" }, 500);
  }
});

// Get Google Maps API key
app.get("/make-server-eecaf9a9/config/google-maps-key", (c) => {
  try {
    const apiKey = Deno.env.get("GOOGLE_MAPS_API_KEY") || "";
    return c.json({ apiKey });
  } catch (error) {
    console.log(`Error getting Google Maps API key: ${error}`);
    return c.json({ apiKey: "" }, 500);
  }
});

// Get GPS logs from gps_logs table with date range filtering
app.get("/make-server-eecaf9a9/gps/logs", async (c) => {
  try {
    const start = c.req.query("start");
    const end = c.req.query("end");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      console.log("Supabase configuration missing");
      return c.json({ error: "Supabase configuration missing", points: [] }, 500);
    }

    console.log(`Fetching GPS logs for date range: ${start} to ${end}`);
    console.log(`Supabase URL: ${supabaseUrl}`);

    // Build query with date range filters and order by created_at ascending
    let queryUrl = `${supabaseUrl}/rest/v1/gps_logs?order=created_at.asc&limit=10000`;
    
    if (start) {
      queryUrl += `&created_at=gte.${start}`;
    }
    if (end) {
      queryUrl += `&created_at=lte.${end}`;
    }

    console.log(`Query URL: ${queryUrl}`);

    const allRecordsResponse = await fetch(queryUrl, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!allRecordsResponse.ok) {
      const errorText = await allRecordsResponse.text();
      console.log(`Error querying gps_logs: ${allRecordsResponse.status} - ${errorText}`);
      return c.json({ error: errorText, points: [] });
    }

    const allData = await allRecordsResponse.json();
    console.log(`Total records in gps_logs: ${allData.length}`);
    if (allData.length > 0) {
      console.log(`Sample record (full):`, JSON.stringify(allData[0]));
      console.log(`All column names:`, Object.keys(allData[0]));
    }
    
    // Transform data to match the expected format - try all possible column name variations
    const points = allData.map((row: any) => {
      const lat = parseFloat(row.latitude || row.lat || row.Latitude || row.LAT || 0);
      const lng = parseFloat(row.longitude || row.lng || row.lon || row.Longitude || row.LON || 0);
      const timestamp = row.created_at || row.timestamp || row.time || row.datetime || new Date().toISOString();
      const id = row.id || row.ID || row.Id;
      
      return { id, lat, lng, timestamp };
    }).filter(p => p.lat !== 0 && p.lng !== 0); // Filter out invalid points

    console.log(`Returning ${points.length} valid points in chronological order`);
    if (points.length > 0) {
      console.log(`First point:`, JSON.stringify(points[0]));
      console.log(`Last point:`, JSON.stringify(points[points.length - 1]));
    }
    
    return c.json({ points });
  } catch (error) {
    console.log(`Error fetching GPS logs: ${error}`);
    return c.json({ error: String(error), points: [] });
  }
});

// Get latest GPS heartbeat (most recent log entry)
app.get("/make-server-eecaf9a9/gps/heartbeat", async (c) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      console.log("Supabase configuration missing");
      return c.json({ error: "Supabase configuration missing" }, 500);
    }

    // Fetch absolute latest row regardless of lat/lng values
    const queryUrl = `${supabaseUrl}/rest/v1/gps_logs?order=created_at.desc&limit=1`;
    
    console.log(`Fetching heartbeat from: ${queryUrl}`);

    const response = await fetch(queryUrl, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`Error querying gps_logs heartbeat: ${response.status} - ${errorText}`);
      return c.json({ error: errorText, lastSeen: null, net: null, sig: null, lat: null });
    }

    const data = await response.json();
    console.log(`Heartbeat query returned ${data.length} rows`);
    
    if (data.length > 0) {
      const lastEntry = data[0];
      console.log(`Latest heartbeat entry:`, JSON.stringify(lastEntry));
      
      const lastSeen = lastEntry.created_at || lastEntry.timestamp || null;
      const net = lastEntry.net || null;
      const sig = lastEntry.sig !== null && lastEntry.sig !== undefined ? lastEntry.sig : null;
      const lat = lastEntry.latitude || lastEntry.lat || null;
      
      console.log(`Returning heartbeat - lastSeen: ${lastSeen}, net: ${net}, sig: ${sig}, lat: ${lat}`);
      
      return c.json({ lastSeen, net, sig, lat });
    } else {
      console.log(`No rows found in gps_logs table`);
      return c.json({ lastSeen: null, net: null, sig: null, lat: null });
    }
  } catch (error) {
    console.log(`Error fetching GPS heartbeat: ${error}`);
    return c.json({ error: String(error), lastSeen: null, net: null, sig: null, lat: null });
  }
});

// Get device status from device_status view
app.get("/make-server-eecaf9a9/device/status", async (c) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      console.log("Supabase configuration missing");
      return c.json({ error: "Supabase configuration missing" }, 500);
    }

    // Fetch from device_status view (should only have 1 row)
    const queryUrl = `${supabaseUrl}/rest/v1/device_status?limit=1`;
    
    console.log(`Fetching device status from: ${queryUrl}`);

    const response = await fetch(queryUrl, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`Error querying device_status: ${response.status} - ${errorText}`);
      return c.json({ 
        error: errorText, 
        is_online: false, 
        wifi_name: null, 
        battery_info: null,
        sig: null,
        lat: null
      });
    }

    const data = await response.json();
    console.log(`Device status query returned ${data.length} rows`);
    
    if (data.length > 0) {
      const status = data[0];
      console.log(`Device status:`, JSON.stringify(status));
      
      // Extract fields from device_status view
      const is_online = status.is_online || false;
      const wifi_name = status.wifi_name || null;
      const battery_info = status.battery_info || null;
      const sig = status.sig !== null && status.sig !== undefined ? status.sig : null;
      const lat = status.lat !== null && status.lat !== undefined ? status.lat : null;
      
      console.log(`Returning device status - is_online: ${is_online}, wifi_name: ${wifi_name}, battery_info: ${battery_info}, sig: ${sig}, lat: ${lat}`);
      
      return c.json({ is_online, wifi_name, battery_info, sig, lat });
    } else {
      console.log(`No rows found in device_status view`);
      return c.json({ 
        is_online: false, 
        wifi_name: null, 
        battery_info: null,
        sig: null,
        lat: null
      });
    }
  } catch (error) {
    console.log(`Error fetching device status: ${error}`);
    return c.json({ 
      error: String(error), 
      is_online: false, 
      wifi_name: null, 
      battery_info: null,
      sig: null,
      lat: null
    });
  }
});

// Get dashboard header data from dashboard_header view
app.get("/make-server-eecaf9a9/dashboard/header", async (c) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      console.log("Supabase configuration missing");
      return c.json({ error: "Supabase configuration missing" }, 500);
    }

    // Fetch from dashboard_header view (should only have 1 row)
    const queryUrl = `${supabaseUrl}/rest/v1/dashboard_header?limit=1`;
    
    console.log(`Fetching dashboard header from: ${queryUrl}`);

    const response = await fetch(queryUrl, {
      headers: {
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.log(`Error querying dashboard_header: ${response.status} - ${errorText}`);
      return c.json({ 
        error: errorText, 
        wifi_color_hex: '#9ca3af',
        wifi_text: 'Unknown',
        gps_color_hex: '#9ca3af',
        gps_text: 'Unknown',
        battery_color_hex: '#9ca3af',
        battery_text: '',
        last_seen_text: 'Never'
      });
    }

    const data = await response.json();
    console.log(`Dashboard header query returned ${data.length} rows`);
    
    if (data.length > 0) {
      const header = data[0];
      console.log(`Dashboard header:`, JSON.stringify(header));
      
      // Extract fields from dashboard_header view
      // Using _hex suffix for color fields (simple icon binding)
      const wifi_color_hex = header.wifi_color_hex || '#9ca3af';
      const wifi_text = header.wifi_text || 'Unknown';
      const gps_color_hex = header.gps_color_hex || '#9ca3af';
      const gps_text = header.gps_text || 'Unknown';
      const battery_color_hex = header.battery_color_hex || '#9ca3af';
      const battery_text = header.battery_text || '';
      const last_seen_text = header.last_seen_text || 'Never';
      
      console.log(`Returning dashboard header - wifi_color_hex: ${wifi_color_hex}, wifi_text: ${wifi_text}, gps_color_hex: ${gps_color_hex}, gps_text: ${gps_text}, battery_color_hex: ${battery_color_hex}, battery_text: ${battery_text}, last_seen_text: ${last_seen_text}`);
      
      return c.json({ wifi_color_hex, wifi_text, gps_color_hex, gps_text, battery_color_hex, battery_text, last_seen_text });
    } else {
      console.log(`No rows found in dashboard_header view`);
      return c.json({ 
        wifi_color_hex: '#9ca3af',
        wifi_text: 'Unknown',
        gps_color_hex: '#9ca3af',
        gps_text: 'Unknown',
        battery_color_hex: '#9ca3af',
        battery_text: '',
        last_seen_text: 'Never'
      });
    }
  } catch (error) {
    console.log(`Error fetching dashboard header: ${error}`);
    return c.json({ 
      error: String(error), 
      wifi_color_hex: '#9ca3af',
      wifi_text: 'Unknown',
      gps_color_hex: '#9ca3af',
      gps_text: 'Unknown',
      battery_color_hex: '#9ca3af',
      battery_text: '',
      last_seen_text: 'Never'
    });
  }
});

// Clear all data (for demo purposes)
app.delete("/make-server-eecaf9a9/data/clear", async (c) => {
  try {
    // Clear GPS data
    const gpsPoints = await kv.getByPrefix("gps:point:");
    for (const point of gpsPoints) {
      await kv.del(`gps:point:${point.timestamp}`);
    }
    
    // Clear sensor data
    const sensorTypes = ['bilge_frequency', 'battery_voltage_s', 'battery_voltage_p', 'freshwater_tank_b', 'freshwater_tank_s', 'fuel_tank'];
    for (const type of sensorTypes) {
      const sensorData = await kv.getByPrefix(`sensor:${type}:`);
      for (const data of sensorData) {
        await kv.del(`sensor:${type}:${data.timestamp}`);
      }
    }
    
    return c.json({ success: true, message: "All data cleared" });
  } catch (error) {
    console.log(`Error clearing data: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

// Anchor Monitoring Endpoints

/**
 * POST /anchor/drop
 * Drops anchor at current GPS location with specified radius
 * Body: { radius_ft: number }
 */
app.post("/make-server-eecaf9a9/anchor/drop", async (c) => {
  try {
    const { radius_ft } = await c.req.json();
    
    if (!radius_ft || radius_ft < 10 || radius_ft > 1000) {
      return c.json({ success: false, error: "Invalid radius: must be between 10 and 1000 feet" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    if (!supabaseUrl || !supabaseKey) {
      return c.json({ error: "Supabase configuration missing" }, 500);
    }

    // Get the latest GPS location from gps_logs
    const response = await fetch(`${supabaseUrl}/rest/v1/gps_logs?order=created_at.desc&limit=1`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${supabaseKey}`,
        "apikey": supabaseKey,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      console.log(`Error fetching latest GPS location: ${error}`);
      return c.json({ success: false, error: "Failed to get current location" }, 500);
    }

    const gpsData = await response.json();
    
    if (!gpsData || gpsData.length === 0) {
      console.log("No GPS data found, using default location");
      // Use default location if no GPS data exists
      await kv.set("anchor:settings", {
        is_active: true,
        anchor_lat: 40.7128,
        anchor_lon: -74.0060,
        radius_ft: radius_ft,
        dropped_at: new Date().toISOString(),
      });
    } else {
      const latestGPS = gpsData[0];
      const anchor_lat = parseFloat(latestGPS.latitude || latestGPS.lat || 0);
      const anchor_lon = parseFloat(latestGPS.longitude || latestGPS.lng || latestGPS.lon || 0);
      
      console.log(`📍 Dropping anchor at: ${anchor_lat}, ${anchor_lon} with radius ${radius_ft} ft`);
      
      await kv.set("anchor:settings", {
        is_active: true,
        anchor_lat: anchor_lat,
        anchor_lon: anchor_lon,
        radius_ft: radius_ft,
        dropped_at: new Date().toISOString(),
      });
    }

    // Initialize status
    await kv.set("anchor:status", {
      drift_distance_ft: 0,
      status_text: "SAFE",
      status_color: "#22c55e", // green
    });

    console.log(`✅ Anchor dropped with radius: ${radius_ft} ft`);
    return c.json({ success: true, radius_ft });
  } catch (error) {
    console.log(`Error in anchor drop endpoint: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

/**
 * POST /anchor/lift
 * Lifts anchor and clears settings
 */
app.post("/make-server-eecaf9a9/anchor/lift", async (c) => {
  try {
    // Clear anchor settings
    await kv.set("anchor:settings", {
      is_active: false,
      anchor_lat: 0,
      anchor_lon: 0,
      radius_ft: 0,
      dropped_at: null,
    });

    // Reset status
    await kv.set("anchor:status", {
      drift_distance_ft: 0,
      status_text: "LIFTED",
      status_color: "#9ca3af", // gray
    });

    console.log(`✅ Anchor lifted`);
    return c.json({ success: true });
  } catch (error) {
    console.log(`Error in anchor lift endpoint: ${error}`);
    return c.json({ success: false, error: String(error) }, 500);
  }
});

/**
 * GET /anchor/status
 * Returns combined anchor status and settings
 * Returns: { is_active, anchor_lat, anchor_lon, radius_ft, drift_distance_ft, status_text, status_color }
 */
app.get("/make-server-eecaf9a9/anchor/status", async (c) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    
    // Get anchor settings from KV store
    const settings = await kv.get("anchor:settings") || {
      is_active: false,
      anchor_lat: 0,
      anchor_lon: 0,
      radius_ft: 0,
    };

    const status = await kv.get("anchor:status") || {
      drift_distance_ft: 0,
      status_text: "LIFTED",
      status_color: "#9ca3af",
    };

    // If anchor is active, calculate drift from latest GPS
    if (settings.is_active && settings.anchor_lat && settings.anchor_lon) {
      try {
        // Query gps_logs table for the most recent GPS point via REST API
        const gpsResponse = await fetch(`${supabaseUrl}/rest/v1/gps_logs?order=created_at.desc&limit=1`, {
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
        });

        if (gpsResponse.ok) {
          const gpsData = await gpsResponse.json();
          
          if (gpsData && gpsData.length > 0) {
            const currentGPS = gpsData[0];
            const current_lat = parseFloat(currentGPS.latitude || currentGPS.lat || 0);
            const current_lon = parseFloat(currentGPS.longitude || currentGPS.lng || currentGPS.lon || 0);
            
            console.log(`⚓ Calculating drift - Anchor: (${settings.anchor_lat}, ${settings.anchor_lon}), Current: (${current_lat}, ${current_lon})`);
            
            // Calculate distance in feet using Haversine formula
            const R = 20902231; // Earth's radius in feet
            const lat1 = settings.anchor_lat * Math.PI / 180;
            const lat2 = current_lat * Math.PI / 180;
            const deltaLat = (current_lat - settings.anchor_lat) * Math.PI / 180;
            const deltaLon = (current_lon - settings.anchor_lon) * Math.PI / 180;

            const a = Math.sin(deltaLat/2) * Math.sin(deltaLat/2) +
                    Math.cos(lat1) * Math.cos(lat2) *
                    Math.sin(deltaLon/2) * Math.sin(deltaLon/2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
            const driftDistance = R * c;

            console.log(`📏 Drift distance: ${driftDistance.toFixed(1)} ft (radius: ${settings.radius_ft} ft)`);

            // Update status based on drift
            const isAlarm = driftDistance > settings.radius_ft;
            const updatedStatus = {
              drift_distance_ft: driftDistance,
              status_text: isAlarm ? "ALARM" : "SAFE",
              status_color: isAlarm ? "#ef4444" : "#22c55e", // red : green
            };

            console.log(`🚨 Status: ${updatedStatus.status_text} (${isAlarm ? 'ALARM!' : 'Safe'})`);

            // Save updated status
            await kv.set("anchor:status", updatedStatus);

            return c.json({
              is_active: settings.is_active,
              anchor_lat: settings.anchor_lat,
              anchor_lon: settings.anchor_lon,
              radius_ft: settings.radius_ft,
              drift_distance_ft: updatedStatus.drift_distance_ft,
              status_text: updatedStatus.status_text,
              status_color: updatedStatus.status_color,
            });
          }
        } else {
          console.log(`Error querying GPS data: ${gpsResponse.status}`);
        }
      } catch (error) {
        console.log(`Error calculating drift: ${error}`);
      }
    }

    // Return current status without drift calculation
    return c.json({
      is_active: settings.is_active,
      anchor_lat: settings.anchor_lat,
      anchor_lon: settings.anchor_lon,
      radius_ft: settings.radius_ft,
      drift_distance_ft: status.drift_distance_ft,
      status_text: status.status_text,
      status_color: status.status_color,
    });
  } catch (error) {
    console.log(`Error in anchor status endpoint: ${error}`);
    return c.json({ 
      is_active: false,
      anchor_lat: 0,
      anchor_lon: 0,
      radius_ft: 0,
      drift_distance_ft: 0,
      status_text: "LIFTED", 
      status_color: "#9ca3af" 
    }, 200);
  }
});

Deno.serve(app.fetch);