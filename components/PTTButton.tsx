
import React from 'react';
import { AppState } from '../types';

interface PTTButtonProps {
  side: 'A' | 'B';
  isActive: boolean;
  isDisabled: boolean;
  isPTTMode: boolean;
  label: string;
  onStart: () => void;
  onEnd: () => void;
  languageName: string;
}

const PTTButton: React.FC<PTTButtonProps> = ({
  side,
  isActive,
  isDisabled,
  isPTTMode,
  label,
  onStart,
  onEnd,
  languageName
}) => {
  const baseClasses = "flex flex-col items-center justify-center w-full py-8 px-4 rounded-3xl transition-all duration-200 transform select-none shadow-lg active:scale-95 touch-none";
  const activeClasses = side === 'A' 
    ? "bg-blue-600 text-white shadow-blue-200 ring-4 ring-blue-300" 
    : "bg-emerald-600 text-white shadow-emerald-200 ring-4 ring-emerald-300";
  const inactiveClasses = "bg-white text-gray-700 hover:bg-gray-50 border-2 border-gray-200";
  const disabledClasses = "opacity-40 cursor-not-allowed grayscale";

  const handleInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    if (isDisabled) return;
    e.preventDefault();
    if (isPTTMode) {
      onStart();
    } else {
      if (isActive) {
        onEnd();
      } else {
        onStart();
      }
    }
  };

  const handleRelease = (e: React.MouseEvent | React.TouchEvent) => {
    if (isDisabled || !isPTTMode) return;
    e.preventDefault();
    onEnd();
  };

  return (
    <div className="flex-1 flex flex-col items-center">
      <button
        onMouseDown={isPTTMode ? handleInteraction : undefined}
        onMouseUp={isPTTMode ? handleRelease : undefined}
        onMouseLeave={isPTTMode && isActive ? handleRelease : undefined}
        onTouchStart={isPTTMode ? handleInteraction : undefined}
        onTouchEnd={isPTTMode ? handleRelease : undefined}
        onClick={!isPTTMode ? handleInteraction : undefined}
        className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses} ${isDisabled && !isActive ? disabledClasses : ''}`}
      >
        <div className={`text-4xl mb-3 ${isActive ? 'animate-pulse' : ''}`}>
          {isActive ? (
            <i className="fas fa-microphone"></i>
          ) : (
            <i className="fas fa-microphone-alt"></i>
          )}
        </div>
        <span className="font-bold text-lg text-center uppercase tracking-tight">
          {isActive ? 'LISTENING...' : label}
        </span>
        <span className="mt-1 text-xs opacity-60">
          {languageName}
        </span>
      </button>
    </div>
  );
};

export default PTTButton;
