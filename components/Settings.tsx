
import React from 'react';
import { AppSettings, TranslationTone } from '../types';

interface SettingsProps {
  settings: AppSettings;
  onClose: () => void;
  onUpdate: (newSettings: AppSettings) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, onClose, onUpdate }) => {
  const tones: { value: TranslationTone; label: string; icon: string }[] = [
    { value: 'informal', label: 'Informal', icon: 'fa-user-friends' },
    { value: 'neutral', label: 'Neutral', icon: 'fa-minus' },
    { value: 'formal', label: 'Formal', icon: 'fa-user-tie' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 max-h-[90vh] flex flex-col">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 flex-shrink-0">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <i className="fas fa-cog text-gray-400"></i> Settings
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-2">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>
        
        <div className="p-6 space-y-6 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">Push-to-Talk Mode</p>
              <p className="text-xs text-gray-500">Hold button to record, release to translate</p>
            </div>
            <button 
              onClick={() => onUpdate({ ...settings, pttMode: !settings.pttMode })}
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 flex-shrink-0 ${settings.pttMode ? 'bg-blue-600' : 'bg-gray-200'}`}
            >
              <div className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ${settings.pttMode ? 'translate-x-6' : 'translate-x-0'}`}></div>
            </button>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">Auto-play Translation</p>
              <p className="text-xs text-gray-500">Read out the translation immediately</p>
            </div>
            <button 
              onClick={() => onUpdate({ ...settings, autoPlay: !settings.autoPlay })}
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 flex-shrink-0 ${settings.autoPlay ? 'bg-blue-600' : 'bg-gray-200'}`}
            >
              <div className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ${settings.autoPlay ? 'translate-x-6' : 'translate-x-0'}`}></div>
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <p className="font-semibold text-gray-900">Translation Tone</p>
              <p className="text-xs text-gray-500 mb-2">Choose the level of formality</p>
            </div>
            <div className="flex p-1 bg-gray-100 rounded-2xl">
              {tones.map((t) => (
                <button
                  key={t.value}
                  onClick={() => onUpdate({ ...settings, tone: t.value })}
                  className={`flex-1 flex flex-col items-center justify-center py-2 rounded-xl transition-all ${
                    settings.tone === t.value 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <i className={`fas ${t.icon} text-sm mb-1`}></i>
                  <span className="text-[10px] font-bold uppercase tracking-tight">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between">
              <p className="font-semibold text-gray-900">Voice Speed</p>
              <span className="text-xs font-mono bg-blue-50 text-blue-600 px-2 py-0.5 rounded">{settings.voiceSpeed}x</span>
            </div>
            <input 
              type="range" 
              min="0.5" 
              max="2" 
              step="0.1" 
              value={settings.voiceSpeed}
              onChange={(e) => onUpdate({ ...settings, voiceSpeed: parseFloat(e.target.value) })}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-gray-900">Noise Filter</p>
              <p className="text-xs text-gray-500">Aggressive echo and noise suppression</p>
            </div>
            <button 
              onClick={() => onUpdate({ ...settings, noiseFilter: !settings.noiseFilter })}
              className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 flex-shrink-0 ${settings.noiseFilter ? 'bg-blue-600' : 'bg-gray-200'}`}
            >
              <div className={`bg-white w-6 h-6 rounded-full shadow-md transform transition-transform duration-200 ${settings.noiseFilter ? 'translate-x-6' : 'translate-x-0'}`}></div>
            </button>
          </div>
        </div>

        <div className="p-6 bg-gray-50 border-t border-gray-100 flex-shrink-0">
          <button 
            onClick={onClose}
            className="w-full bg-blue-600 text-white font-bold py-3 rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
