
import React from 'react';
import { HistoryItem } from '../types';

interface HistoryProps {
  items: HistoryItem[];
  onClear: () => void;
  onReplay: (item: HistoryItem) => void;
}

const History: React.FC<HistoryProps> = ({ items, onClear, onReplay }) => {
  if (items.length === 0) return null;

  return (
    <div className="mt-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-gray-500 font-semibold uppercase text-xs tracking-wider">Recent Conversation</h3>
        <button 
          onClick={onClear}
          className="text-gray-400 hover:text-red-500 text-xs flex items-center gap-1 transition-colors"
        >
          <i className="fas fa-trash-alt"></i> Clear All
        </button>
      </div>
      <div className="space-y-3">
        {[...items].reverse().map((item) => (
          <div 
            key={item.id}
            className={`p-4 rounded-2xl bg-white border border-gray-100 shadow-sm flex flex-col gap-1 transition-all hover:border-gray-300 ${item.side === 'A' ? 'border-l-4 border-l-blue-500' : 'border-l-4 border-l-emerald-500'}`}
          >
            <div className="flex justify-between items-start">
              <span className="text-[10px] font-bold text-gray-400 uppercase">
                {item.side === 'A' ? 'You' : 'Other'} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <button 
                onClick={() => onReplay(item)}
                className="text-gray-400 hover:text-blue-500 p-1"
              >
                <i className="fas fa-volume-up"></i>
              </button>
            </div>
            <p className="text-gray-500 text-sm leading-tight italic">"{item.originalText}"</p>
            <p className="text-gray-900 font-medium">{item.translatedText}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default History;
