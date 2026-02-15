import { useEffect, useState } from 'react';
import { Wifi, Power } from 'lucide-react';

interface WifiControlProps {
  projectId: string;
  publicAnonKey: string;
}

export function WifiControl({ projectId, publicAnonKey }: WifiControlProps) {
  const [wifiStatus, setWifiStatus] = useState<'on' | 'off'>('off');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadWifiStatus();
    
    // Poll for status updates every 5 seconds
    const interval = setInterval(loadWifiStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadWifiStatus() {
    try {
      console.log('Loading WiFi status from:', `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/wifi/status`);
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/wifi/status`,
        {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('WiFi status response error:', response.status, errorText);
        console.error('⚠️ Unable to connect to server. Using default status.');
        return;
      }
      
      const data = await response.json();
      console.log('WiFi status loaded:', data);
      setWifiStatus(data.status);
    } catch (error) {
      console.error('❌ Error loading WiFi status:', error);
      console.error('⚠️ Network error - Is the Supabase Edge Function deployed?');
      console.error('⚠️ Check: https://supabase.com/dashboard/project/' + projectId + '/functions');
      console.error('⚠️ The server must be running at /functions/v1/make-server-eecaf9a9');
    }
  }

  async function toggleWifi() {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/wifi/toggle`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );
      const data = await response.json();
      if (data.success) {
        setWifiStatus(data.status);
      }
    } catch (error) {
      console.error('Error toggling WiFi:', error);
      alert('Failed to toggle WiFi. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="bg-gray-800 border border-gray-700 p-8 rounded-xl shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-base text-gray-400">
            Status: <span className={`font-semibold ${wifiStatus === 'on' ? 'text-blue-400' : 'text-gray-500'}`}>
              {wifiStatus.toUpperCase()}
            </span>
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {wifiStatus === 'on' && (
            <div className="flex items-center gap-2 bg-blue-900/30 border border-blue-700 px-4 py-2 rounded-full">
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-blue-300 font-semibold">Connected</span>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={toggleWifi}
        disabled={isLoading}
        className={`w-full flex items-center justify-center gap-3 px-8 py-6 rounded-xl font-bold text-xl transition-all ${
          wifiStatus === 'on'
            ? 'bg-red-600 hover:bg-red-700 text-white shadow-xl hover:shadow-2xl'
            : 'bg-green-600 hover:bg-green-700 text-white shadow-xl hover:shadow-2xl'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <Power className="w-7 h-7" />
        {isLoading ? 'Processing...' : wifiStatus === 'on' ? 'Turn Off WiFi' : 'Turn On WiFi'}
      </button>
    </div>
  );
}