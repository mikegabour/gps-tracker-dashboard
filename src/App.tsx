import { useState, useEffect } from "react";
import { MapView } from "./components/MapView";
import { SensorCharts } from "./components/SensorCharts";
import { HeaterControl } from "./components/HeaterControl";
import { Wifi, Satellite, Map, BarChart3, Settings } from "lucide-react";
import { BatteryIcon } from "./components/BatteryIcon";
import { StatusIndicator } from "./components/StatusIndicator";
import { projectId, publicAnonKey } from './utils/supabase/info';
import { supabase } from './utils/supabase/client';

// Device Status Component
function DeviceStatus({ 
  headerData, 
  position,
  isOnline 
}: { 
  headerData: any; 
  position: 'left' | 'right';
  isOnline: boolean;
}) {
  const [showWifiPopup, setShowWifiPopup] = useState(false);
  const [showGpsPopup, setShowGpsPopup] = useState(false);
  const [showBatteryPopup, setShowBatteryPopup] = useState(false);

  if (!headerData) {
    return (
      <div className="flex items-center gap-4">
        {position === 'left' ? (
          <>
            <Wifi className="w-5 h-5" style={{ color: '#9ca3af' }} />
            <Satellite className="w-5 h-5" style={{ color: '#9ca3af' }} />
          </>
        ) : (
          <BatteryIcon percentage={0} />
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      {position === 'left' ? (
        <>
          {/* WiFi Icon with Popup */}
          <div className="relative">
            <button
              onClick={() => setShowWifiPopup(!showWifiPopup)}
              className="hover:opacity-80 transition-opacity"
            >
              <Wifi className="w-5 h-5" style={{ color: headerData.wifi_color_hex || '#9ca3af' }} strokeWidth={2} />
            </button>
            {showWifiPopup && (
              <div className="absolute top-full left-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-xl z-50 min-w-[200px]">
                <div className="text-white">
                  <div className="font-semibold mb-2">WiFi Status</div>
                  <div className="text-sm text-gray-300 space-y-1">
                    <div>
                      <span className="text-gray-400">Status:</span>{' '}
                      <span className={
                        headerData.wifi_text?.toLowerCase().includes('connected') 
                          ? 'text-green-400 font-semibold' 
                          : headerData.wifi_text?.toLowerCase().includes('disconnect')
                          ? 'text-red-400 font-semibold'
                          : 'text-gray-300'
                      }>
                        {headerData.wifi_text || 'Unknown'}
                      </span>
                    </div>
                    {headerData.wifi_ssid && (
                      <div>
                        <span className="text-gray-400">Network:</span>{' '}
                        <span className="text-white font-medium">{headerData.wifi_ssid}</span>
                      </div>
                    )}
                    {headerData.wifi_signal && (
                      <div>
                        <span className="text-gray-400">Signal:</span> {headerData.wifi_signal}
                      </div>
                    )}
                    {headerData.wifi_ip && (
                      <div>
                        <span className="text-gray-400">IP:</span> {headerData.wifi_ip}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setShowWifiPopup(false)}
                  className="mt-2 text-xs text-gray-400 hover:text-white"
                >
                  Close
                </button>
              </div>
            )}
          </div>

          {/* GPS Satellite Icon with Popup */}
          <div className="relative">
            <button
              onClick={() => setShowGpsPopup(!showGpsPopup)}
              className="hover:opacity-80 transition-opacity"
            >
              <Satellite className="w-5 h-5" style={{ color: headerData.gps_color_hex || '#9ca3af' }} strokeWidth={2} />
            </button>
            {showGpsPopup && (
              <div className="absolute top-full left-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-xl z-50 min-w-[200px]">
                <div className="text-white">
                  <div className="text-sm text-gray-300">
                    <div>Status: {headerData.gps_text || 'Unknown'}</div>
                    {headerData.gps_satellites && <div>Satellites: {headerData.gps_satellites}</div>}
                    {headerData.gps_accuracy && <div>Accuracy: {headerData.gps_accuracy}m</div>}
                    {headerData.gps_lat && <div>Lat: {headerData.gps_lat}</div>}
                    {headerData.gps_lon && <div>Lon: {headerData.gps_lon}</div>}
                  </div>
                </div>
                <button
                  onClick={() => setShowGpsPopup(false)}
                  className="mt-2 text-xs text-gray-400 hover:text-white"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        // Battery Icon with Popup - NEW DYNAMIC DESIGN
        <div className="relative">
          <button
            onClick={() => setShowBatteryPopup(!showBatteryPopup)}
            className="hover:opacity-80 transition-opacity"
          >
            <DynamicBatteryIcon 
              level={headerData?.battery_level ?? 0}
              color={headerData?.battery_color_hex || '#9ca3af'}
            />
          </button>
          {showBatteryPopup && (
            <div className="absolute top-full right-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-xl z-50 min-w-[200px]">
              <div className="text-white">
                <div className="font-semibold mb-2">Battery Status</div>
                <div className="text-sm text-gray-300">
                  {/* Main Battery Text from database */}
                  <div className="mb-3 text-base font-medium">
                    {headerData?.battery_text || 'Loading...'}
                  </div>
                  
                  {/* Visual Progress Bar */}
                  {headerData?.battery_level != null && (
                    <div className="mt-2">
                      <div className="text-xs text-gray-400 mb-1">Level</div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                          <div 
                            className="h-full rounded-full transition-all duration-300"
                            style={{ 
                              width: `${headerData.battery_level}%`,
                              backgroundColor: headerData.battery_color_hex || '#9ca3af'
                            }}
                          ></div>
                        </div>
                        <span className="text-xs font-medium">{headerData.battery_level}%</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <button
                onClick={() => setShowBatteryPopup(false)}
                className="mt-2 text-xs text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// WiFi Control Component
function WifiControl({ projectId, publicAnonKey }: { projectId: string; publicAnonKey: string }) {
  const [status, setStatus] = useState<string>('off');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStatus();
  }, []);

  async function loadStatus() {
    // WiFi control would query a view or table if available
    // For now, keeping it simple
    setStatus('off');
  }

  async function toggleWifi() {
    setLoading(true);
    try {
      // Would call an RPC function if available
      const newStatus = status === 'on' ? 'off' : 'on';
      setStatus(newStatus);
    } catch (error) {
      console.error('Error toggling WiFi:', error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Wifi className="w-6 h-6 text-blue-500" />
          <div>
            <h3 className="text-lg font-semibold">WiFi</h3>
            <p className="text-sm text-gray-400">
              Status: <span className={status === 'on' ? 'text-green-500' : 'text-red-500'}>
                {status.toUpperCase()}
              </span>
            </p>
          </div>
        </div>
        <button
          onClick={toggleWifi}
          disabled={loading}
          className={`px-6 py-3 rounded-lg font-semibold ${
            status === 'on'
              ? 'bg-red-600 hover:bg-red-700'
              : 'bg-green-600 hover:bg-green-700'
          } disabled:opacity-50`}
        >
          {loading ? 'Loading...' : status === 'on' ? 'Turn Off' : 'Turn On'}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [dateFilter, setDateFilter] = useState<string>("today");
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");
  
  // Anchor alarm state
  const [anchorStatus, setAnchorStatus] = useState<any>(null);
  const [anchorRadius, setAnchorRadius] = useState<number>(100);
  const [isDropping, setIsDropping] = useState(false);
  const [isLifting, setIsLifting] = useState(false);

  // Dashboard header data (shared between DeviceStatus and StatusIndicator)
  const [headerData, setHeaderData] = useState<any>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [lastSeenText, setLastSeenText] = useState("Just now");
  const [showStatusPopup, setShowStatusPopup] = useState(false);

  // Date range for GPS map
  const [dateRange, setDateRange] = useState(() => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    return {
      start: start.toISOString(),
      end: end.toISOString(),
    };
  });

  function getTodayRange() {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0);
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
    return {
      start: start.toISOString(),
      end: end.toISOString(),
    };
  }

  function getYesterdayRange() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const start = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 0, 0, 0);
    const end = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59);
    return {
      start: start.toISOString(),
      end: end.toISOString(),
    };
  }

  function handleDateFilterChange(filter: string) {
    setDateFilter(filter);
    if (filter === "today") {
      setDateRange(getTodayRange());
    } else if (filter === "yesterday") {
      setDateRange(getYesterdayRange());
    }
  }

  function handleCustomRangeApply() {
    if (customStart && customEnd) {
      const start = new Date(customStart + "T00:00:00");
      const end = new Date(customEnd + "T23:59:59");
      setDateRange({
        start: start.toISOString(),
        end: end.toISOString(),
      });
    }
  }

  // Load anchor status periodically
  useEffect(() => {
    loadAnchorData();
    const interval = setInterval(loadAnchorData, 5000);
    return () => clearInterval(interval);
  }, [projectId, publicAnonKey]);

  async function loadAnchorData() {
    try {
      // Call server endpoint for anchor status
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/anchor/status`,
        {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );

      if (!response.ok) {
        console.error('Error loading anchor data: HTTP', response.status);
        // Don't throw - just log and continue
        return;
      }

      const data = await response.json();
      setAnchorStatus(data);
    } catch (error) {
      // Server not available - this is okay, anchor features just won't work
      console.log('⚠️ Anchor server not available:', error instanceof Error ? error.message : String(error));
      // Set null status to hide anchor features
      setAnchorStatus(null);
    }
  }

  async function handleDropAnchor() {
    if (anchorRadius < 10 || anchorRadius > 1000) {
      alert('Radius must be between 10 and 1000 feet');
      return;
    }

    console.log('🎯 Dropping anchor with radius:', anchorRadius);
    setIsDropping(true);
    try {
      // Call server endpoint to drop anchor
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/anchor/drop`,
        {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ radius_ft: anchorRadius })
        }
      );

      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to drop anchor:', error);
        alert('Failed to drop anchor. Please try again.');
        return;
      }

      const data = await response.json();
      console.log('✅ Anchor dropped:', data);
      
      await loadAnchorData();
    } catch (error) {
      console.log('⚠️ Anchor server not deployed:', error instanceof Error ? error.message : String(error));
      alert('Anchor feature requires server deployment. Please deploy the server first.');
    } finally {
      setIsDropping(false);
    }
  }

  async function handleLiftAnchor() {
    console.log('🎯 Lifting anchor');
    setIsLifting(true);
    try {
      // Call server endpoint to lift anchor
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/anchor/lift`,
        {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${publicAnonKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to lift anchor:', error);
        alert('Failed to lift anchor. Please try again.');
        return;
      }

      const data = await response.json();
      console.log('✅ Anchor lifted:', data);
      
      await loadAnchorData();
    } catch (error) {
      console.log('⚠️ Anchor server not deployed:', error instanceof Error ? error.message : String(error));
      alert('Anchor feature requires server deployment. Please deploy the server first.');
    } finally {
      setIsLifting(false);
    }
  }

  // Load header data from dashboard_header (consolidated)
  useEffect(() => {
    loadHeaderData();
    const interval = setInterval(loadHeaderData, 10000);
    return () => clearInterval(interval);
  }, []);

  async function loadHeaderData() {
    try {
      console.log('📡 Loading dashboard_header data...');
      const { data, error } = await supabase
        .from('dashboard_header')
        .select('*')
        .limit(1)
        .single();

      if (error) {
        // Don't log as error - view might not exist yet, which is okay
        console.log('⚠️ Header data not available:', error.message);
        // Set default header data so UI still works
        setHeaderData({
          wifi_color_hex: '#9ca3af',
          wifi_text: 'Unknown',
          wifi_ssid: null,
          wifi_signal: null,
          wifi_ip: null,
          gps_color_hex: '#9ca3af',
          gps_text: 'Unknown',
          battery_color_hex: '#9ca3af',
          battery_text: '',
          battery_percent: 0,
          battery_voltage: 0,
          last_seen_text: 'Never'
        });
        setLastSeenText('Never');
        setIsOnline(false);
        return;
      }

      if (data) {
        console.log('✅ Dashboard header loaded successfully:', data);
        console.log('   📶 WiFi:', {
          color: data.wifi_color_hex,
          text: data.wifi_text,
          ssid: data.wifi_ssid,
          signal: data.wifi_signal,
          ip: data.wifi_ip
        });
        console.log('   📡 GPS:', {
          color: data.gps_color_hex,
          text: data.gps_text
        });
        console.log('   🔋 Battery:', {
          percent: data.battery_percent,
          voltage: data.battery_voltage,
          text: data.battery_text,
          color: data.battery_color_hex
        });
        
        setHeaderData(data);
        
        // Extract last seen information for status indicator
        // Try different possible column names
        const lastSeen = data.last_seen || data.last_seen_text || data.lastseen || 'Never';
        setLastSeenText(lastSeen);
        
        // Determine if online based on last seen text
        const isRecent = lastSeen.includes('sec') || 
                        lastSeen.includes('Just now') ||
                        lastSeen.toLowerCase().includes('online') ||
                        (lastSeen.includes('min') && parseInt(lastSeen) <= 5);
        setIsOnline(isRecent);
      }
    } catch (error) {
      // Network error or database not configured - provide defaults
      console.log('⚠️ Database not available:', error instanceof Error ? error.message : String(error));
      setHeaderData({
        wifi_color_hex: '#9ca3af',
        wifi_text: 'Unknown',
        wifi_ssid: null,
        wifi_signal: null,
        wifi_ip: null,
        gps_color_hex: '#9ca3af',
        gps_text: 'Unknown',
        battery_color_hex: '#9ca3af',
        battery_text: '',
        battery_percent: 0,
        battery_voltage: 0,
        last_seen_text: 'Never'
      });
      setLastSeenText('Never');
      setIsOnline(false);
    }
  }

  // Set favicon on mount
  useEffect(() => {
    const setFavicon = () => {
      // Remove existing favicon links
      const existingLinks = document.querySelectorAll("link[rel*='icon']");
      existingLinks.forEach(link => link.remove());

      // Create SVG favicon with sailboat
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
          <rect width="100" height="100" fill="#1e293b"/>
          <!-- Sail -->
          <path d="M 50 20 L 50 65 L 25 65 Z" fill="#3b82f6" stroke="#2563eb" stroke-width="1.5"/>
          <path d="M 50 20 L 50 65 L 72 65 Z" fill="#60a5fa" stroke="#3b82f6" stroke-width="1.5"/>
          <!-- Mast -->
          <line x1="50" y1="20" x2="50" y2="68" stroke="#94a3b8" stroke-width="2"/>
          <!-- Hull -->
          <path d="M 30 68 L 70 68 L 65 75 L 35 75 Z" fill="#475569" stroke="#334155" stroke-width="1.5"/>
          <!-- Water -->
          <path d="M 0 78 Q 10 75 20 78 T 40 78 T 60 78 T 80 78 T 100 78 L 100 100 L 0 100 Z" fill="#0ea5e9" opacity="0.6"/>
        </svg>
      `;
      
      const blob = new Blob([svg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = url;
      document.head.appendChild(link);
    };

    setFavicon();
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Left side: WiFi and GPS icons */}
          <div className="flex-1">
            <DeviceStatus 
              headerData={headerData} 
              position="left"
              isOnline={isOnline}
            />
          </div>
          
          {/* Center: Title */}
          <div className="flex flex-col items-center">
            <h1 className="text-2xl font-bold">elby Boat Remote</h1>
          </div>
          
          {/* Right side: Status Indicator + Battery icon */}
          <div className="flex-1 flex justify-end items-center gap-3">
            {/* Status Indicator with Popup */}
            <div className="relative">
              <button
                onClick={() => setShowStatusPopup(!showStatusPopup)}
                className="hover:opacity-80 transition-opacity"
              >
                <StatusIndicator 
                  isOnline={true} 
                  lastSeen={lastSeenText} 
                  showLabel={false}
                />
              </button>
              {showStatusPopup && (
                <div className="absolute top-full right-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg p-4 shadow-xl z-50 min-w-[200px]">
                  <div className="text-white">
                    {/* Status with Icon */}
                    <div className="flex items-center gap-2 mb-3">
                      {isOnline ? (
                        // Variant A: Online - Green Dot
                        <>
                          <div className="w-2.5 h-2.5 rounded-full bg-[#23C48E]"></div>
                          <span className="font-semibold">System Online</span>
                        </>
                      ) : (
                        // Variant B: Offline - Grey Circle with diagonal line
                        <>
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="6" cy="6" r="5" stroke="#9E9E9E" strokeWidth="2" fill="transparent" />
                            <line x1="2" y1="10" x2="10" y2="2" stroke="#9E9E9E" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                          <span className="font-semibold text-gray-400">Module Offline</span>
                        </>
                      )}
                    </div>

                    {/* Additional Info */}
                    <div className="text-sm text-gray-300">
                      <div>Last Seen: {lastSeenText}</div>
                      {headerData?.connection_type && (
                        <div>Connection: {headerData.connection_type}</div>
                      )}
                      {headerData?.uptime && (
                        <div>Uptime: {headerData.uptime}</div>
                      )}
                    </div>
                  </div>

                  {/* Close Button */}
                  <button
                    onClick={() => setShowStatusPopup(false)}
                    className="mt-2 text-xs text-gray-400 hover:text-white"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
            <DeviceStatus 
              headerData={headerData} 
              position="right"
              isOnline={isOnline}
            />
          </div>
        </div>
      </header>

      {/* Scrollable Content */}
      <main className="overflow-auto">
        {/* Map Section */}
        <section id="map" className="bg-gray-900 border-b border-gray-700 pb-8">
          <div className="p-6">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              {/* Title */}
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-600 rounded-lg">
                  <Map className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl font-bold text-white">GPS Tracking</h2>
              </div>
              
              {/* Date Dropdown - No Label */}
              <select
                value={dateFilter}
                onChange={(e) => handleDateFilterChange(e.target.value)}
                className="px-3 py-1.5 bg-gray-700 border border-gray-600 text-white rounded-lg text-sm"
              >
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="custom">Custom</option>
              </select>

              {/* Custom Date Inputs */}
              {dateFilter === "custom" && (
                <>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 text-white rounded-lg text-sm"
                  />
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 text-white rounded-lg text-sm"
                  />
                  <button
                    onClick={handleCustomRangeApply}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                  >
                    Apply
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="px-6">
            <MapView 
              projectId={projectId} 
              publicAnonKey={publicAnonKey}
              dateRange={dateRange}
              anchorStatus={anchorStatus}
              anchorRadius={anchorRadius}
              isDropping={isDropping}
              isLifting={isLifting}
              onRadiusChange={setAnchorRadius}
              onDropAnchor={handleDropAnchor}
              onLiftAnchor={handleLiftAnchor}
            />
          </div>
        </section>

        {/* Sensors Section */}
        <section id="sensors" className="bg-gray-800 border-b border-gray-700 pb-8">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-green-600 rounded-lg">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">Sensor Metrics</h2>
            </div>
          </div>
          <SensorCharts 
            projectId={projectId} 
            publicAnonKey={publicAnonKey}
            selectedDate={selectedDate}
          />
        </section>

        {/* Controls Section */}
        <section id="controls" className="bg-gray-900 border-b border-gray-700 pb-8">
          <div className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-purple-600 rounded-lg">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">Controls</h2>
            </div>
          </div>
          <div className="px-6 space-y-6">
            <HeaterControl projectId={projectId} publicAnonKey={publicAnonKey} />
            <WifiControl projectId={projectId} publicAnonKey={publicAnonKey} />
          </div>
        </section>
      </main>
    </div>
  );
}

function getTodayDateString() {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

/**
 * DynamicBatteryIcon - Horizontal Battery Status Component (Icon Only, No Text)
 * 
 * Props:
 * - level: 0-100 (battery percentage from battery_level)
 * - color: hex color from battery_color_hex (e.g., "#22c55e", "#ef4444", "#9ca3af")
 */
function DynamicBatteryIcon({ level, color }: { level: number; color: string }) {
  const batteryLevel = Math.max(0, Math.min(100, level));
  
  // Calculate inner fill width (percentage of the available space inside the body)
  // Body inner space: x=2.5 to x=18.5 (16px wide), so fillWidth = 16 * (level / 100)
  const fillWidth = 16 * (batteryLevel / 100);
  
  return (
    <svg
      width="24"
      height="12"
      viewBox="0 0 24 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="cursor-pointer"
    >
      {/* Outer Shell (Stroke Rectangle) */}
      <rect
        x="1"
        y="1"
        width="19"
        height="10"
        rx="1.5"
        stroke={color}
        strokeWidth="1.5"
        fill="none"
      />
      
      {/* Terminal Nub (Right Side) - Filled */}
      <rect
        x="20.5"
        y="4"
        width="2.5"
        height="4"
        rx="0.5"
        fill={color}
      />
      
      {/* Inner Fuel Rectangle (Single Dynamic Fill) */}
      {batteryLevel > 0 && (
        <rect
          x="2.5"
          y="2.5"
          width={fillWidth}
          height="7"
          rx="0.5"
          fill={color}
        />
      )}
    </svg>
  );
}