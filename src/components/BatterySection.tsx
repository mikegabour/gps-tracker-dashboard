import { useEffect, useState } from 'react';
import { supabase } from '../utils/supabase/client';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

interface BatterySectionProps {
  projectId: string;
  publicAnonKey: string;
}

interface HeaderData {
  battery_level?: number;
  battery_color_hex?: string;
  battery_text?: string;
}

interface BatteryHistoryPoint {
  created_at: string;
  batt_pct: number;
  batt_v: number;
}

/**
 * BatterySection - Redesigned battery component
 * 
 * Features:
 * 1. Dynamic battery icon with fill based on battery_level (0-100)
 * 2. Color from battery_color_hex (auto red if <20%, grey if offline)
 * 3. Text label from battery_text (e.g., "3.84V (65%)")
 * 4. Line chart showing battery history from battery_history view
 */
export function BatterySection({ projectId, publicAnonKey }: BatterySectionProps) {
  const [headerData, setHeaderData] = useState<HeaderData>({
    battery_level: 0,
    battery_color_hex: '#9ca3af',
    battery_text: 'Loading...'
  });
  const [historyData, setHistoryData] = useState<BatteryHistoryPoint[]>([]);
  const [showPopup, setShowPopup] = useState(false);

  // Load header data
  useEffect(() => {
    loadHeaderData();
    
    // Refresh every 10 seconds
    const interval = setInterval(loadHeaderData, 10000);
    return () => clearInterval(interval);
  }, []);

  // Load history data
  useEffect(() => {
    loadHistoryData();
    
    // Refresh every 30 seconds
    const interval = setInterval(loadHistoryData, 30000);
    return () => clearInterval(interval);
  }, []);

  async function loadHeaderData() {
    try {
      console.log('🔋 Loading battery data from dashboard_header...');
      const { data, error } = await supabase
        .from('dashboard_header')
        .select('battery_level, battery_color_hex, battery_text')
        .limit(1)
        .single();

      if (error) {
        console.error('❌ Error loading battery header:', error);
        throw error;
      }
      
      if (data) {
        console.log('✅ Battery data loaded:', data);
        setHeaderData({
          battery_level: data.battery_level ?? 0,
          battery_color_hex: data.battery_color_hex || '#9ca3af',
          battery_text: data.battery_text || 'No data'
        });
      }
    } catch (error) {
      console.error('❌ Error loading battery header:', error);
    }
  }

  async function loadHistoryData() {
    try {
      console.log('📊 Loading battery history from gps_logs...');

      // Query gps_logs table directly (last 24 hours of data)
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const { data, error } = await supabase
        .from('gps_logs')
        .select('created_at, batt_pct, batt_v, device_id')
        .eq('device_id', 'sim7600_A')  // Filter for this device
        .gte('created_at', twentyFourHoursAgo)  // Last 24 hours
        .order('created_at', { ascending: true })
        .limit(500);  // Up to 500 points for detailed history

      if (error) {
        console.error('❌ Error loading battery history from gps_logs:', error);
        return;
      }

      if (data) {
        console.log('✅ Battery history loaded from gps_logs:', data.length, 'points');
        setHistoryData(data);
      }
    } catch (error) {
      console.error('❌ Error loading battery history:', error);
    }
  }

  const batteryLevel = headerData.battery_level ?? 0;
  const batteryColor = headerData.battery_color_hex || '#9ca3af';
  const batteryText = headerData.battery_text || 'No data';

  console.log('🔋 Rendering battery:', { batteryLevel, batteryColor, batteryText });

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      {/* Header with Battery Icon */}
      <div className="flex items-center gap-3 mb-4">
        {/* Dynamic Battery Icon */}
        <button
          onClick={() => setShowPopup(!showPopup)}
          className="hover:opacity-80 transition-opacity relative"
        >
          <DynamicBatteryIcon
            level={batteryLevel}
            color={batteryColor}
          />
          
          {/* Popup on click */}
          {showPopup && (
            <div className="absolute top-full left-0 mt-2 bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-xl z-50 min-w-[200px]">
              <div className="text-white text-sm">
                <div className="font-semibold mb-2">Battery Status</div>
                <div className="text-gray-300">{batteryText}</div>
              </div>
              <button
                onClick={() => setShowPopup(false)}
                className="mt-2 text-xs text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>
          )}
        </button>

        {/* Text Label */}
        <div>
          <div className="text-sm text-gray-400">Battery</div>
          <div className="text-white font-medium">{batteryText}</div>
        </div>
      </div>

      {/* Battery History Chart */}
      <div className="mt-4">
        <div className="text-sm text-gray-400 mb-2">Battery History</div>
        {historyData.length > 0 ? (
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={historyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis 
                dataKey="created_at" 
                stroke="#9ca3af"
                fontSize={12}
                tickFormatter={(value) => format(new Date(value), 'HH:mm')}
              />
              <YAxis 
                stroke="#9ca3af"
                fontSize={12}
                domain={[0, 100]}
                label={{ value: '%', position: 'insideLeft', style: { fill: '#9ca3af' } }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '8px',
                  color: '#fff'
                }}
                labelFormatter={(value) => format(new Date(value), 'MMM d, HH:mm:ss')}
                formatter={(value: any, name: string, props: any) => {
                  if (name === 'batt_pct') {
                    return [`${value}%`, `Battery`];
                  }
                  return [value, name];
                }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-gray-900 border border-gray-700 rounded-lg p-2 text-white text-sm">
                        <div className="font-semibold mb-1">
                          {format(new Date(data.created_at), 'MMM d, HH:mm:ss')}
                        </div>
                        <div className="text-gray-300">
                          <div>Level: {data.batt_pct}%</div>
                          <div>Voltage: {data.batt_v}V</div>
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line 
                type="monotone" 
                dataKey="batt_pct" 
                stroke="#22c55e" 
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-gray-500 text-center py-8">No battery history data</div>
        )}
      </div>
    </div>
  );
}

/**
 * DynamicBatteryIcon - Battery icon with dynamic fill and color
 * 
 * Props:
 * - level: 0-100 (battery percentage)
 * - color: hex color (e.g., "#22c55e")
 */
function DynamicBatteryIcon({ level, color }: { level: number; color: string }) {
  // Calculate fill height (battery fills from bottom to top)
  const fillHeight = Math.max(0, Math.min(100, level));
  
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Battery Body Outline */}
      <rect
        x="6"
        y="8"
        width="16"
        height="14"
        rx="2"
        stroke={color}
        strokeWidth="2"
        fill="transparent"
      />
      
      {/* Battery Terminal (Top Nub) */}
      <rect
        x="11"
        y="6"
        width="6"
        height="2"
        rx="1"
        fill={color}
      />
      
      {/* Battery Fill (Dynamic based on level) */}
      <rect
        x="8"
        y={8 + 10 * (1 - fillHeight / 100)}
        width="12"
        height={10 * (fillHeight / 100)}
        rx="1"
        fill={color}
        opacity="0.9"
      />
    </svg>
  );
}