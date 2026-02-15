import { useEffect, useState } from 'react';
import { Flame, Power } from 'lucide-react';

interface HeaterControlProps {
  projectId: string;
  publicAnonKey: string;
}

export function HeaterControl({ projectId, publicAnonKey }: HeaterControlProps) {
  const [heaterStatus, setHeaterStatus] = useState<'on' | 'off'>('off');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadHeaterStatus();
    
    // Poll for status updates every 5 seconds
    const interval = setInterval(loadHeaterStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  async function loadHeaterStatus() {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/heater/status`,
        {
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );
      
      if (!response.ok) {
        // Silently fail - server not available
        return;
      }
      
      const data = await response.json();
      setHeaterStatus(data.status);
    } catch (error) {
      // Silently fail - server not available
    }
  }

  async function toggleHeater() {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-eecaf9a9/heater/toggle`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${publicAnonKey}` },
        }
      );
      const data = await response.json();
      if (data.success) {
        setHeaterStatus(data.status);
      }
    } catch (error) {
      console.error('Error toggling heater:', error);
      alert('Failed to toggle heater. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="bg-gray-800 border border-gray-700 p-8 rounded-xl shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-base text-gray-400">
            Status: <span className={`font-semibold ${heaterStatus === 'on' ? 'text-orange-400' : 'text-gray-500'}`}>
              {heaterStatus.toUpperCase()}
            </span>
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {heaterStatus === 'on' && (
            <div className="flex items-center gap-2 bg-orange-900/30 border border-orange-700 px-4 py-2 rounded-full">
              <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-orange-300 font-semibold">Running</span>
            </div>
          )}
        </div>
      </div>

      <button
        onClick={toggleHeater}
        disabled={isLoading}
        className={`w-full flex items-center justify-center gap-3 px-8 py-6 rounded-xl font-bold text-xl transition-all ${
          heaterStatus === 'on'
            ? 'bg-red-600 hover:bg-red-700 text-white shadow-xl hover:shadow-2xl'
            : 'bg-green-600 hover:bg-green-700 text-white shadow-xl hover:shadow-2xl'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <Power className="w-7 h-7" />
        {isLoading ? 'Processing...' : heaterStatus === 'on' ? 'Turn Off Heater' : 'Turn On Heater'}
      </button>

      {heaterStatus === 'on' && (
        <div className="mt-6 p-5 bg-orange-900/20 border border-orange-800 rounded-lg">
          <p className="text-sm text-orange-300">
            <strong>⚠️ Safety Notice:</strong> The heater is currently running. 
            Ensure proper ventilation and monitor the system regularly.
          </p>
        </div>
      )}
    </div>
  );
}