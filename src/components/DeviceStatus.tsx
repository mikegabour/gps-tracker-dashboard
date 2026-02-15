import { Wifi, Battery, Satellite } from 'lucide-react';
import { useState, useEffect } from 'react';

interface DeviceStatusProps {
  projectId: string;
  publicAnonKey: string;
  position: 'left' | 'right';
}

interface DashboardHeaderData {
  wifi_color_hex: string;
  wifi_text: string;
  gps_color_hex: string;
  gps_text: string;
  battery_color_hex: string;
  battery_text: string;
  last_seen_text: string;
}

/**
 * DeviceStatus Component
 * 
 * Data Source: dashboard_header view (single row)
 * 
 * Backend Requirements:
 * - GET /dashboard/header endpoint must return JSON with structure:
 *   {
 *     wifi_color_hex: string (e.g., "#22c55e"),
 *     wifi_text: string (e.g., "Pixel Mike"),
 *     gps_color_hex: string (e.g., "#22c55e"),
 *     gps_text: string (e.g., "Locked (7 Sats)"),
 *     battery_color_hex: string (e.g., "#22c55e"),
 *     battery_text: string (e.g., "4.12V (90%)"),
 *     last_seen_text: string (e.g., "2 mins ago")
 *   }
 * 
 * Layout:
 * - Left position: WiFi Icon + Satellite Icon
 * - Right position: Battery Icon
 * - All icons use color prop bound to *_color_hex fields
 * - Click on any icon shows popup with status details
 */
export function DeviceStatus({ projectId, publicAnonKey, position }: DeviceStatusProps) {
  const [header, setHeader] = useState<DashboardHeaderData>({
    wifi_color_hex: '#9ca3af',
    wifi_text: 'Unknown',
    gps_color_hex: '#9ca3af',
    gps_text: 'Unknown',
    battery_color_hex: '#9ca3af',
    battery_text: '',
    last_seen_text: 'Never',
  });
  const [activePopup, setActivePopup] = useState<'wifi' | 'gps' | 'battery' | null>(null);

  useEffect(() => {
    fetchDashboardHeader();
    const interval = setInterval(fetchDashboardHeader, 30000);
    return () => clearInterval(interval);
  }, [projectId, publicAnonKey]);

  async function fetchDashboardHeader() {
    try {
      const endpoint = `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/dashboard/header`;
      
      const response = await fetch(endpoint, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${publicAnonKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Dashboard header fetch error:', response.status, errorText);
        return;
      }

      const data = await response.json();
      
      setHeader({
        wifi_color_hex: data.wifi_color_hex || '#9ca3af',
        wifi_text: data.wifi_text || 'Unknown',
        gps_color_hex: data.gps_color_hex || '#9ca3af',
        gps_text: data.gps_text || 'Unknown',
        battery_color_hex: data.battery_color_hex || '#9ca3af',
        battery_text: data.battery_text || '',
        last_seen_text: data.last_seen_text || 'Never',
      });
      
      console.log('🎨 Icon Colors Applied:');
      console.log('  WiFi:', data.wifi_color_hex || '#9ca3af (default)');
      console.log('  GPS:', data.gps_color_hex || '#9ca3af (default)');
      console.log('  Battery:', data.battery_color_hex || '#9ca3af (default)');
    } catch (error) {
      console.error('❌ Error fetching dashboard header:', error);
    }
  }

  return (
    <div className={`flex items-center gap-3 ${position === 'right' ? 'justify-end' : 'justify-start'}`}>
      {position === 'left' && (
        <>
          {/* WiFi Icon */}
          <div className="relative">
            <button
              onClick={() => setActivePopup(activePopup === 'wifi' ? null : 'wifi')}
              className="cursor-pointer hover:opacity-80 transition-opacity"
            >
              <Wifi 
                className="w-5 h-5" 
                color={header.wifi_color_hex}
                strokeWidth={2}
              />
            </button>
            {activePopup === 'wifi' && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white rounded-lg shadow-lg p-3 min-w-[150px]">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">{header.wifi_text}</div>
                  <button 
                    onClick={() => setActivePopup(null)}
                    className="text-gray-400 hover:text-gray-600 ml-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* GPS Satellite Icon */}
          <div className="relative">
            <button
              onClick={() => setActivePopup(activePopup === 'gps' ? null : 'gps')}
              className="cursor-pointer hover:opacity-80 transition-opacity"
            >
              <Satellite 
                className="w-5 h-5" 
                color={header.gps_color_hex}
                strokeWidth={2}
              />
            </button>
            {activePopup === 'gps' && (
              <div className="absolute top-full left-0 mt-2 z-50 bg-white rounded-lg shadow-lg p-3 min-w-[150px]">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">{header.gps_text}</div>
                  <button 
                    onClick={() => setActivePopup(null)}
                    className="text-gray-400 hover:text-gray-600 ml-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {position === 'right' && (
        <>
          {/* Battery Icon */}
          <div className="relative">
            <button
              onClick={() => setActivePopup(activePopup === 'battery' ? null : 'battery')}
              className="cursor-pointer hover:opacity-80 transition-opacity"
            >
              <Battery 
                className="w-5 h-5" 
                color={header.battery_color_hex}
                strokeWidth={2}
              />
            </button>
            {activePopup === 'battery' && (
              <div className="absolute top-full right-0 mt-2 z-50 bg-white rounded-lg shadow-lg p-3 min-w-[150px]">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">{header.battery_text || 'No data'}</div>
                  <button 
                    onClick={() => setActivePopup(null)}
                    className="text-gray-400 hover:text-gray-600 ml-2"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}