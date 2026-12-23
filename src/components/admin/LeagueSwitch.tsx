'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useLeague } from '@/contexts/LeagueContext';
import { CustomEmoji } from '@/components/emoji/Emoji';

interface LeagueSwitchProps {
  className?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function LeagueSwitch({ 
  className = '', 
  showLabel = true,
  size = 'md' 
}: LeagueSwitchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentLeague, setCurrentLeague, isIPL, isWPL } = useLeague();

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  const iconSizes = {
    sm: 12,
    md: 16,
    lg: 20
  };

  const handleLeagueChange = (league: 'ipl' | 'wpl') => {
    if (league !== currentLeague) {
      setCurrentLeague(league);
      if (!pathname) return;

      if (league === 'wpl' && pathname.includes('/zk-94m7-v3qx/ipl')) {
        router.push(pathname.replace('/zk-94m7-v3qx/ipl', '/zk-94m7-v3qx/wpl'));
      } else if (league === 'ipl' && pathname.includes('/zk-94m7-v3qx/wpl')) {
        router.push(pathname.replace('/zk-94m7-v3qx/wpl', '/zk-94m7-v3qx/ipl'));
      }
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showLabel && (
        <span className="text-gray-400 text-sm font-medium">League:</span>
      )}
      
      <div className="flex bg-gray-800/50 rounded-lg p-1 border border-gray-700/50">
        {/* IPL Button */}
        <button
          onClick={() => handleLeagueChange('ipl')}
          className={`
            flex items-center gap-2 rounded-md transition-all duration-200
            ${isIPL 
              ? 'bg-gradient-to-r from-ipl-blue to-ipl-purple text-white shadow-lg shadow-ipl-blue/25' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }
            ${sizeClasses[size]}
          `}
        >
          <CustomEmoji type="cricket" size={iconSizes[size]} />
          <span className="font-medium">IPL</span>
        </button>

        {/* WPL Button */}
        <button
          onClick={() => handleLeagueChange('wpl')}
          className={`
            flex items-center gap-2 rounded-md transition-all duration-200
            ${isWPL 
              ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-500/25' 
              : 'text-gray-400 hover:text-white hover:bg-white/10'
            }
            ${sizeClasses[size]}
          `}
        >
          <CustomEmoji type="star" size={iconSizes[size]} />
          <span className="font-medium">WPL</span>
        </button>
      </div>

      {/* Current League Indicator */}
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <div className={`w-2 h-2 rounded-full ${isIPL ? 'bg-ipl-blue' : 'bg-pink-500'}`} />
        <span>{currentLeague.toUpperCase()}</span>
      </div>
    </div>
  );
}
