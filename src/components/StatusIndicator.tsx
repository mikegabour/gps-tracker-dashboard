interface StatusIndicatorProps {
  isOnline: boolean;
  lastSeen?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Status Indicator Component
 * 
 * A minimalist status dot with optional "Last seen" label
 * 
 * States:
 * - Online: Neon Green (#23C48E) with soft glow
 * - Offline: Muted Red (#EB4D4B) or Grey (#636E72), flat
 * 
 * Props:
 * - isOnline: boolean - determines status (green glow vs red/grey flat)
 * - lastSeen: string - optional timestamp text (e.g., "2 mins ago")
 * - showLabel: boolean - whether to show "Last seen:" text
 * - size: 'sm' | 'md' | 'lg' - dot size (8px, 10px, 12px)
 */
export function StatusIndicator({ 
  isOnline, 
  lastSeen, 
  showLabel = false,
  size = 'md',
  className = '' 
}: StatusIndicatorProps) {
  
  const sizeClasses = {
    sm: 'w-2 h-2',      // 8px
    md: 'w-2.5 h-2.5',  // 10px
    lg: 'w-3 h-3',      // 12px
  };

  const dotSize = sizeClasses[size];

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* Status Dot */}
      <div
        className={`${dotSize} rounded-full ${
          isOnline 
            ? 'bg-[#23C48E]' 
            : 'bg-[#EB4D4B]'
        }`}
        style={
          isOnline
            ? {
                boxShadow: '0 0 8px rgba(35, 196, 142, 0.6), 0 0 12px rgba(35, 196, 142, 0.4)',
              }
            : undefined
        }
      />

      {/* Label Text */}
      {showLabel && (
        <span className="text-sm text-gray-400">
          {isOnline ? (
            <span className="text-[#23C48E]">Online</span>
          ) : (
            <>
              Last seen: <span className="text-gray-300">{lastSeen || 'Never'}</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}
