import { AlertTriangle, WifiOff } from 'lucide-react';

interface BatteryIconProps {
  percentage?: number;
  className?: string;
  offline?: boolean;
  signalLost?: boolean;
  variant?: 'active' | 'warning' | 'ghost' | 'healthy' | 'low' | 'offline';
  connectionStatus?: 'Connected-Good' | 'Connected-Low' | 'Disconnected-Offline';
}

/**
 * Marine UI Battery Component - REDESIGNED FROM SCRATCH
 * High-contrast design for outdoor visibility
 * 
 * NEW CONNECTION STATUS VARIANTS (Primary):
 * - 'Connected-Good': 100% full, Solid Green fill (#23C48E)
 * - 'Connected-Low': 30% full, Solid Orange fill (#FF9F43)
 * - 'Disconnected-Offline': Empty outline only, Neutral Grey (#9E9E9E), NO FILL, with diagonal slash
 * 
 * NEGATIVE CONSTRAINT: Red color is NOT used in any variant. Critical/unknown states use Grey.
 * 
 * Legacy variant modes (kept for backward compatibility):
 * - 'active': 100% filled, Solid Green (#23C48E)
 * - 'warning': 30% filled, Solid Orange (#FF9F43)
 * - 'ghost': 0% filled (outline only), Light Grey (#B2BEC3) with diagonal disconnection line
 * - 'healthy': 100% filled, Solid Green (#23C48E)
 * - 'low': 30% filled, Solid Orange (#FF9F43)
 * - 'offline': Empty outline with diagonal strikethrough, Neutral Grey (#9E9E9E)
 */
export function BatteryIcon({ 
  percentage = 0, 
  className = '', 
  offline = false, 
  signalLost = false, 
  variant,
  connectionStatus
}: BatteryIconProps) {
  
  // NEW PRIMARY SYSTEM: Connection Status Variants (takes highest priority)
  if (connectionStatus) {
    if (connectionStatus === 'Connected-Good') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Green */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#23C48E"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Green */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#23C48E"
            />

            {/* 100% Fill - Solid Green */}
            <rect
              x="3.5"
              y="7.5"
              width="13"
              height="9"
              rx="0.5"
              fill="#23C48E"
            />
          </svg>
        </div>
      );
    }

    if (connectionStatus === 'Connected-Low') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Orange */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#FF9F43"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Orange */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#FF9F43"
            />

            {/* 30% Fill - Solid Orange (rightmost 30% of battery) */}
            <rect
              x="12.6"
              y="7.5"
              width="3.9"
              height="9"
              rx="0.5"
              fill="#FF9F43"
            />
          </svg>
        </div>
      );
    }

    if (connectionStatus === 'Disconnected-Offline') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Neutral Grey - Empty, NO FILL */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#9E9E9E"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Neutral Grey */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#9E9E9E"
            />

            {/* Diagonal slash line through empty container - indicates disconnection */}
            <line
              x1="3"
              y1="17"
              x2="17"
              y2="7"
              stroke="#9E9E9E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    }
  }

  // Legacy: Marine Dashboard Variant Mode - Flat, minimalist design
  if (variant) {
    // Icon 3: 'Ghost' - Disabled/Inactive - 0% full, Light Grey outline only with diagonal line
    if (variant === 'ghost') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Light Grey - NO FILL */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#B2BEC3"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Light Grey */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#B2BEC3"
            />

            {/* Diagonal disconnection line through center */}
            <line
              x1="3"
              y1="17"
              x2="17"
              y2="7"
              stroke="#B2BEC3"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    }

    // Icon 1: 'Active' - 100% full, Green
    if (variant === 'active' || variant === 'healthy') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Green */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#23C48E"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Green */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#23C48E"
            />

            {/* 100% Fill - Solid Green */}
            <rect
              x="3.5"
              y="7.5"
              width="13"
              height="9"
              rx="0.5"
              fill="#23C48E"
            />
          </svg>
        </div>
      );
    }

    // Icon 2: 'Warning' - 30% full, Orange
    if (variant === 'warning' || variant === 'low') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Orange */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#FF9F43"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Orange */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#FF9F43"
            />

            {/* 30% Fill - Solid Orange (rightmost 30% of battery) */}
            <rect
              x="12.6"
              y="7.5"
              width="3.9"
              height="9"
              rx="0.5"
              fill="#FF9F43"
            />
          </svg>
        </div>
      );
    }

    // Legacy 'offline' variant - kept for backward compatibility
    if (variant === 'offline') {
      return (
        <div className={`relative inline-flex items-center ${className}`}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Battery Outline - Neutral Grey - Empty */}
            <rect
              x="2"
              y="6"
              width="16"
              height="12"
              rx="1.5"
              stroke="#9E9E9E"
              strokeWidth="2"
              fill="transparent"
            />
            
            {/* Battery Terminal - Neutral Grey */}
            <rect
              x="18"
              y="9"
              width="3"
              height="6"
              rx="1"
              fill="#9E9E9E"
            />

            {/* Diagonal strikethrough line */}
            <line
              x1="3"
              y1="17"
              x2="17"
              y2="7"
              stroke="#9E9E9E"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    }
  }

  // Legacy: Signal Lost state - Fully greyed out with question mark indicator
  if (signalLost) {
    return (
      <div className={`relative inline-flex items-center ${className}`}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Battery Outline - Neutral Grey (#9E9E9E) - Empty/0% */}
          <rect
            x="2"
            y="6"
            width="16"
            height="12"
            rx="1.5"
            stroke="#9E9E9E"
            strokeWidth="2"
            fill="transparent"
          />
          
          {/* Battery Terminal - Neutral Grey */}
          <rect
            x="18"
            y="9"
            width="3"
            height="6"
            rx="1"
            fill="#9E9E9E"
          />

          {/* Diagonal slash through battery to indicate signal lost */}
          <line
            x1="3"
            y1="17"
            x2="17"
            y2="7"
            stroke="#9E9E9E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>

        {/* Question mark icon for unknown status */}
        <svg
          className="absolute -top-1 -right-1 w-3 h-3"
          viewBox="0 0 12 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Dark circle background for contrast */}
          <circle cx="6" cy="6" r="6" fill="#1F2937" />
          {/* Question mark */}
          <text
            x="6"
            y="9"
            textAnchor="middle"
            fontSize="8"
            fontWeight="bold"
            fill="#9E9E9E"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            ?
          </text>
        </svg>
      </div>
    );
  }

  // Legacy: Offline state - Flat, minimalist design with hash pattern
  if (offline) {
    return (
      <div className={`relative inline-flex items-center ${className}`}>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Define hash pattern for unknown status */}
          <defs>
            <pattern 
              id="diagonalHash" 
              patternUnits="userSpaceOnUse" 
              width="4" 
              height="4"
              patternTransform="rotate(45)"
            >
              <line 
                x1="0" 
                y1="0" 
                x2="0" 
                y2="4" 
                stroke="#9E9E9E" 
                strokeWidth="0.5" 
                opacity="0.3"
              />
            </pattern>
          </defs>

          {/* Battery Outline - Neutral Grey (#9E9E9E) */}
          <rect
            x="2"
            y="6"
            width="16"
            height="12"
            rx="1.5"
            stroke="#9E9E9E"
            strokeWidth="2"
            fill="url(#diagonalHash)"
          />
          
          {/* Battery Terminal - Neutral Grey */}
          <rect
            x="18"
            y="9"
            width="3"
            height="6"
            rx="1"
            fill="#9E9E9E"
          />
        </svg>

        {/* Disconnected X icon */}
        <svg
          className="absolute -top-1 -right-1 w-3 h-3"
          viewBox="0 0 12 12"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Dark circle background for contrast */}
          <circle cx="6" cy="6" r="6" fill="#1F2937" />
          {/* X icon */}
          <path
            d="M 3 3 L 9 9 M 9 3 L 3 9"
            stroke="#9E9E9E"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  // Legacy: Percentage-based system with Grey replacing Red for critical states
  // NEGATIVE CONSTRAINT: Red is NOT used - Grey is used for critical/unknown states instead
  const getBatteryState = (pct: number) => {
    if (pct >= 75) {
      return {
        color: '#23C48E', // Green - Good
        bars: pct >= 90 ? 4 : 3,
        showAlert: false,
      };
    } else if (pct >= 50) {
      return {
        color: '#FFC107', // Yellow - Warning
        bars: 2,
        showAlert: false,
      };
    } else if (pct >= 30) {
      return {
        color: '#FF9800', // Orange - Caution
        bars: 1,
        showAlert: false,
      };
    } else {
      // CHANGED: Use Grey instead of Red for critical states
      return {
        color: '#9E9E9E', // Grey - Critical/Unknown (NO RED!)
        bars: pct > 0 ? 1 : 0,
        showAlert: pct <= 10 && pct > 0,
      };
    }
  };

  const state = getBatteryState(percentage);

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {/* Battery Body */}
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Battery Outline */}
        <rect
          x="2"
          y="6"
          width="16"
          height="12"
          rx="1.5"
          stroke={state.color}
          strokeWidth="2"
          fill="none"
        />
        
        {/* Battery Terminal (positive end) */}
        <rect
          x="18"
          y="9"
          width="3"
          height="6"
          rx="1"
          fill={state.color}
        />

        {/* Bar 1 (rightmost) - Always shown if any charge */}
        {state.bars >= 1 && (
          <rect
            x="14"
            y="8.5"
            width="2.5"
            height="7"
            rx="0.5"
            fill={state.color}
          />
        )}

        {/* Bar 2 */}
        {state.bars >= 2 && (
          <rect
            x="10.5"
            y="8.5"
            width="2.5"
            height="7"
            rx="0.5"
            fill={state.color}
          />
        )}

        {/* Bar 3 */}
        {state.bars >= 3 && (
          <rect
            x="7"
            y="8.5"
            width="2.5"
            height="7"
            rx="0.5"
            fill={state.color}
          />
        )}

        {/* Bar 4 (leftmost) - Only at 90%+ */}
        {state.bars >= 4 && (
          <rect
            x="3.5"
            y="8.5"
            width="2.5"
            height="7"
            rx="0.5"
            fill={state.color}
          />
        )}
      </svg>

      {/* Alert Icon for Critical Battery (<=10%) - Now uses Grey color */}
      {state.showAlert && (
        <AlertTriangle
          className="absolute -top-1 -right-1 w-3 h-3"
          fill={state.color}
          stroke="white"
          strokeWidth={2}
        />
      )}
    </div>
  );
}
