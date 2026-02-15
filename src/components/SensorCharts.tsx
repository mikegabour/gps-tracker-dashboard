import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../utils/supabase/client';

interface SensorData {
  timestamp: string;
  value: number;
}

interface BatteryHistoryData {
  created_at: string;
  battery_pct: number;
}

interface SensorChartsProps {
  projectId: string;
  publicAnonKey: string;
  selectedDate: string;
}

export function SensorCharts({ projectId, publicAnonKey, selectedDate }: SensorChartsProps) {
  // Battery usage state
  const [batteryUsageData, setBatteryUsageData] = useState<BatteryHistoryData[]>([]);
  const [batteryLoading, setBatteryLoading] = useState(true);

  // Generate minimal sample data (5 points per chart)
  const generateSampleData = (baseValue: number, variance: number): SensorData[] => {
    const now = new Date();
    const data: SensorData[] = [];
    
    for (let i = 0; i < 5; i++) {
      const timestamp = new Date(now.getTime() - (4 - i) * 3600000); // Hourly intervals
      data.push({
        timestamp: timestamp.toISOString(),
        value: baseValue + (Math.random() - 0.5) * variance,
      });
    }
    
    return data;
  };

  const [bilgeData] = useState<SensorData[]>(generateSampleData(2, 2));
  const [batteryVoltageS] = useState<SensorData[]>(generateSampleData(12.5, 1));
  const [batteryVoltageP] = useState<SensorData[]>(generateSampleData(12.8, 1));
  const [freshwaterTankB] = useState<SensorData[]>(generateSampleData(75, 20));
  const [freshwaterTankS] = useState<SensorData[]>(generateSampleData(65, 20));
  const [fuelTank] = useState<SensorData[]>(generateSampleData(55, 15));

  // Load battery history data
  useEffect(() => {
    loadBatteryHistory();
    const interval = setInterval(loadBatteryHistory, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  async function loadBatteryHistory() {
    try {
      // Get data from last 24 hours
      const twentyFourHoursAgo = new Date();
      twentyFourHoursAgo.setHours(twentyFourHoursAgo.getHours() - 24);
      
      const { data, error } = await supabase
        .from('battery_history')
        .select('created_at, battery_pct')
        .gte('created_at', twentyFourHoursAgo.toISOString())
        .order('created_at', { ascending: true });

      if (error) {
        console.log('⚠️ Battery history view not available:', error.message);
        // Generate sample data
        setBatteryUsageData(generateBatterySampleData());
        setBatteryLoading(false);
        return;
      }

      if (data && data.length > 0) {
        setBatteryUsageData(data);
      } else {
        // No data available - use sample data
        setBatteryUsageData(generateBatterySampleData());
      }
      setBatteryLoading(false);
    } catch (err) {
      console.log('⚠️ Database not available:', err instanceof Error ? err.message : String(err));
      setBatteryUsageData(generateBatterySampleData());
      setBatteryLoading(false);
    }
  }

  const generateBatterySampleData = (): BatteryHistoryData[] => {
    const now = new Date();
    const data: BatteryHistoryData[] = [];
    
    for (let i = 0; i < 24; i++) {
      const timestamp = new Date(now.getTime() - (23 - i) * 3600000);
      data.push({
        created_at: timestamp.toISOString(),
        battery_pct: 100 - (i * 2) + (Math.random() - 0.5) * 5,
      });
    }
    
    return data;
  };

  function formatTime(timestamp: string) {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const chartConfig = {
    height: 300,
    margin: { top: 5, right: 20, left: 0, bottom: 5 },
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-800 border border-gray-700 p-3 rounded-lg shadow-lg">
          <p className="text-gray-300 text-sm">{formatTime(label)}</p>
          <p className="text-white font-semibold">{`${payload[0].name}: ${payload[0].value.toFixed(2)}${payload[0].unit || ''}`}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 px-6">
      {/* Bilge Frequency */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Bilge Frequency</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={bilgeData} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#3b82f6" 
              name="Frequency"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Fuel Tank */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Fuel Tank</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={fuelTank} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} domain={[0, 100]} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#f97316" 
              name="Level"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Battery Voltage (P) */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Battery Voltage (P)</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={batteryVoltageP} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} domain={[10, 15]} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#10b981" 
              name="Voltage"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Battery Voltage (S) */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Battery Voltage (S)</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={batteryVoltageS} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} domain={[10, 15]} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#10b981" 
              name="Voltage"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Freshwater Tank (B) */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Freshwater Tank (B)</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={freshwaterTankB} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} domain={[0, 100]} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#06b6d4" 
              name="Level"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Freshwater Tank (S) */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Freshwater Tank (S)</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart data={freshwaterTankS} margin={chartConfig.margin}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="timestamp" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} domain={[0, 100]} stroke="#4b5563" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="value" 
              stroke="#06b6d4" 
              name="Level"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Device Batt */}
      <div className="bg-gray-800 border border-gray-700 p-6 rounded-xl shadow-xl">
        <h3 className="text-xl font-bold mb-4 text-white">Device Batt</h3>
        <ResponsiveContainer width="100%" height={chartConfig.height}>
          <LineChart 
            data={batteryUsageData} 
            margin={chartConfig.margin}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="created_at" 
              tickFormatter={formatTime}
              tick={{ fontSize: 12, fill: '#9ca3af' }}
              stroke="#4b5563"
            />
            <YAxis 
              tick={{ fontSize: 12, fill: '#9ca3af' }} 
              domain={[0, 100]} 
              stroke="#4b5563" 
            />
            <Tooltip 
              content={({ active, payload, label }: any) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-gray-800 border border-gray-700 p-3 rounded-lg shadow-lg">
                      <p className="text-gray-300 text-sm">{formatTime(label)}</p>
                      <p className="text-white font-semibold">{`Device Batt: ${Math.round(payload[0].value)}%`}</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend wrapperStyle={{ color: '#e5e7eb' }} />
            <Line 
              type="monotone" 
              dataKey="battery_pct" 
              stroke="#10b981" 
              name="Device Batt"
              strokeWidth={3}
              dot={false}
              connectNulls={true}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}