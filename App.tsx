
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  AppState, 
  LANGUAGES, 
  Language, 
  HistoryItem, 
  AppSettings 
} from './types';
import { 
  blobToBase64, 
  translateAudio, 
  translateText,
  generateSpeech, 
  decodeBase64, 
  decodeAudioData 
} from './services/geminiService';
import PTTButton from './components/PTTButton';
import History from './components/History';
import Settings from './components/Settings';

const App: React.FC = () => {
  // Config & State
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [langA, setLangA] = useState<Language>(LANGUAGES[0]); // Spanish
  const [langB, setLangB] = useState<Language>(LANGUAGES[1]); // Romanian
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    pttMode: true,
    autoPlay: true,
    voiceSpeed: 1.0,
    noiseFilter: true,
    tone: 'neutral'
  });

  // Text Input State
  const [activeTextInput, setActiveTextInput] = useState<'A' | 'B' | null>(null);
  const [typedText, setTypedText] = useState('');

  // Current Translation Results
  const [latestResult, setLatestResult] = useState<{ original: string; translated: string } | null>(null);

  // Audio Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const playbackSourceRef = useRef<AudioBufferSourceNode | null>(null);

  // Initialization
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  // Audio Processing Handlers
  const startRecording = async (side: 'A' | 'B') => {
    if (appState !== AppState.IDLE) return;
    setActiveTextInput(null); // Close text input if recording starts

    try {
      const constraints: MediaStreamConstraints = {
        audio: {
          echoCancellation: settings.noiseFilter,
          noiseSuppression: settings.noiseFilter,
          autoGainControl: true
        }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        processAudio(audioBlob, side);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setAppState(side === 'A' ? AppState.RECORDING_A : AppState.RECORDING_B);
    } catch (err) {
      console.error("Microphone access denied:", err);
      alert("Please allow microphone access to use this app.");
      setAppState(AppState.IDLE);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
  };

  const processAudio = async (blob: Blob, side: 'A' | 'B') => {
    setAppState(AppState.PROCESSING);
    try {
      const base64 = await blobToBase64(blob);
      const from = side === 'A' ? langA : langB;
      const to = side === 'A' ? langB : langA;

      const result = await translateAudio(base64, from.name, to.name, blob.type, settings.tone);
      handleTranslationResult(result, side);
    } catch (err) {
      console.error("Translation Error:", err);
      setAppState(AppState.IDLE);
    }
  };

  const processTypedText = async () => {
    if (!typedText.trim() || !activeTextInput) return;
    
    const side = activeTextInput;
    setAppState(AppState.PROCESSING);
    setActiveTextInput(null);

    try {
      const from = side === 'A' ? langA : langB;
      const to = side === 'A' ? langB : langA;

      const result = await translateText(typedText, from.name, to.name, settings.tone);
      setTypedText('');
      handleTranslationResult(result, side);
    } catch (err) {
      console.error("Text Translation Error:", err);
      setAppState(AppState.IDLE);
    }
  };

  const handleTranslationResult = async (result: { original: string; translated: string }, side: 'A' | 'B') => {
    setLatestResult(result);
    const from = side === 'A' ? langA : langB;
    const to = side === 'A' ? langB : langA;

    // Add to history
    const newItem: HistoryItem = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      fromLang: from.code,
      toLang: to.code,
      originalText: result.original,
      translatedText: result.translated,
      side
    };
    setHistory(prev => [...prev, newItem].slice(-20));

    // Auto-play TTS
    if (settings.autoPlay) {
      await playSpeech(result.translated, to.voiceName);
    } else {
      setAppState(AppState.IDLE);
    }
  };

  const playSpeech = async (text: string, voiceName: string) => {
    setAppState(AppState.PLAYING);
    try {
      const base64Audio = await generateSpeech(text, voiceName);
      const binaryData = decodeBase64(base64Audio);
      
      const ctx = audioContextRef.current;
      if (!ctx) throw new Error("AudioContext not ready");

      const buffer = await decodeAudioData(binaryData, ctx, 24000, 1);
      
      if (playbackSourceRef.current) {
        playbackSourceRef.current.stop();
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = settings.voiceSpeed;
      source.connect(ctx.destination);
      
      source.onended = () => {
        setAppState(AppState.IDLE);
      };

      playbackSourceRef.current = source;
      source.start();
    } catch (err) {
      console.error("TTS Playback Error:", err);
      setAppState(AppState.IDLE);
    }
  };

  const handleClear = () => {
    setHistory([]);
    setLatestResult(null);
    setTypedText('');
    setActiveTextInput(null);
  };

  const handleReplay = (item: HistoryItem) => {
    const targetLang = item.side === 'A' ? langB : langA;
    playSpeech(item.translatedText, targetLang.voiceName);
  };

  const swapLanguages = () => {
    const temp = langA;
    setLangA(langB);
    setLangB(temp);
    // Clear current state to avoid confusion after swap
    setLatestResult(null);
    setHistory([]);
    setActiveTextInput(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col max-w-lg mx-auto overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="flex-shrink-0 w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
            <i className="fas fa-language"></i>
          </div>
          <h1 className="font-black text-base sm:text-lg tracking-tight text-gray-800 uppercase truncate">
            BARRERO TRANSLATE EN VIVO
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button 
            onClick={() => setShowSettings(true)}
            className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
          >
            <i className="fas fa-cog text-xl"></i>
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 p-6 space-y-6">
        
        {/* Language Selectors */}
        <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-3xl shadow-sm border border-gray-100">
          <select 
            value={langA.code}
            onChange={(e) => setLangA(LANGUAGES.find(l => l.code === e.target.value) || LANGUAGES[0])}
            className="bg-transparent font-bold text-blue-600 outline-none cursor-pointer flex-1 text-center truncate"
          >
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
          </select>
          
          <button 
            onClick={swapLanguages}
            title="Swap Languages"
            className="w-10 h-10 flex items-center justify-center rounded-full text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-all active:scale-90"
          >
            <i className="fas fa-exchange-alt"></i>
          </button>

          <select 
            value={langB.code}
            onChange={(e) => setLangB(LANGUAGES.find(l => l.code === e.target.value) || LANGUAGES[0])}
            className="bg-transparent font-bold text-emerald-600 outline-none cursor-pointer flex-1 text-center truncate"
          >
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.flag} {l.name}</option>)}
          </select>
        </div>

        {/* Translation Card (Central Display) */}
        <div className="relative min-h-[160px] bg-white rounded-3xl p-6 shadow-md border border-gray-100 flex flex-col justify-center items-center text-center overflow-hidden">
          {appState === AppState.PROCESSING && (
            <div className="absolute inset-0 bg-white/80 flex flex-col items-center justify-center animate-in fade-in z-10">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 font-bold text-blue-600 uppercase tracking-widest text-xs">Translating...</p>
            </div>
          )}

          {activeTextInput ? (
             <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${activeTextInput === 'A' ? 'text-blue-600' : 'text-emerald-600'}`}>
                    Type message ({activeTextInput === 'A' ? langA.name : langB.name})
                  </span>
                  <button onClick={() => setActiveTextInput(null)} className="text-gray-400 hover:text-gray-600">
                    <i className="fas fa-times"></i>
                  </button>
                </div>
                <div className="relative">
                  <textarea 
                    autoFocus
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder="Enter text..."
                    className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-4 text-gray-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none min-h-[80px] resize-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        processTypedText();
                      }
                    }}
                  />
                  <button 
                    onClick={processTypedText}
                    disabled={!typedText.trim()}
                    className="absolute bottom-3 right-3 w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-blue-700 disabled:opacity-40 disabled:grayscale transition-all"
                  >
                    <i className="fas fa-paper-plane"></i>
                  </button>
                </div>
             </div>
          ) : latestResult ? (
            <div className="animate-in fade-in slide-in-from-top-4 duration-500 w-full">
              <p className="text-gray-400 text-sm mb-2 italic">"{latestResult.original}"</p>
              <h2 className="text-3xl font-extrabold text-gray-900 leading-tight">
                {latestResult.translated}
              </h2>
              <div className="mt-4 flex justify-center gap-4">
                 <button 
                  onClick={() => latestResult && playSpeech(latestResult.translated, appState === AppState.RECORDING_A ? langB.voiceName : langA.voiceName)}
                  className="bg-blue-50 text-blue-600 px-4 py-2 rounded-full text-xs font-bold hover:bg-blue-100 transition-colors"
                >
                  <i className="fas fa-volume-up mr-2"></i> REPLAY
                </button>
              </div>
            </div>
          ) : (
            <div className="text-gray-300">
              <i className="fas fa-quote-left text-4xl mb-3 opacity-20"></i>
              <p className="text-gray-400 font-medium">Push a button or type below</p>
            </div>
          )}
        </div>

        {/* PTT Buttons & Keyboard Options */}
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <PTTButton 
              side="A"
              isActive={appState === AppState.RECORDING_A}
              isDisabled={appState !== AppState.IDLE && appState !== AppState.RECORDING_A}
              isPTTMode={settings.pttMode}
              label={settings.pttMode ? "HOLD TO SPEAK" : "CLICK TO SPEAK"}
              onStart={() => startRecording('A')}
              onEnd={stopRecording}
              languageName={langA.name}
            />
            <button 
              onClick={() => setActiveTextInput(activeTextInput === 'A' ? null : 'A')}
              disabled={appState !== AppState.IDLE}
              className={`w-full py-3 rounded-2xl border-2 flex items-center justify-center gap-2 transition-all ${activeTextInput === 'A' ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-100 text-gray-400 hover:border-blue-200 hover:text-blue-500'} disabled:opacity-40`}
            >
              <i className="fas fa-keyboard"></i>
              <span className="text-xs font-bold uppercase">Type {langA.name}</span>
            </button>
          </div>

          <div className="space-y-3">
            <PTTButton 
              side="B"
              isActive={appState === AppState.RECORDING_B}
              isDisabled={appState !== AppState.IDLE && appState !== AppState.RECORDING_B}
              isPTTMode={settings.pttMode}
              label={settings.pttMode ? "HOLD TO SPEAK" : "CLICK TO SPEAK"}
              onStart={() => startRecording('B')}
              onEnd={stopRecording}
              languageName={langB.name}
            />
            <button 
              onClick={() => setActiveTextInput(activeTextInput === 'B' ? null : 'B')}
              disabled={appState !== AppState.IDLE}
              className={`w-full py-3 rounded-2xl border-2 flex items-center justify-center gap-2 transition-all ${activeTextInput === 'B' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-gray-100 text-gray-400 hover:border-emerald-200 hover:text-emerald-500'} disabled:opacity-40`}
            >
              <i className="fas fa-keyboard"></i>
              <span className="text-xs font-bold uppercase">Type {langB.name}</span>
            </button>
          </div>
        </div>

        {/* History Section */}
        <History 
          items={history} 
          onClear={handleClear} 
          onReplay={handleReplay}
        />
      </main>

      {/* Footer Nav */}
      <footer className="bg-white border-t border-gray-100 p-4 sticky bottom-0 z-40">
        <div className="flex justify-around items-center max-w-xs mx-auto">
          <button className="flex flex-col items-center text-blue-600">
            <i className="fas fa-microphone-alt text-xl"></i>
            <span className="text-[10px] font-bold mt-1">CONVERSATION</span>
          </button>
          <button 
            onClick={() => setShowSettings(true)}
            className="flex flex-col items-center text-gray-400 hover:text-blue-600 transition-colors"
          >
            <i className="fas fa-sliders-h text-xl"></i>
            <span className="text-[10px] font-bold mt-1">ADJUST</span>
          </button>
          <button 
            onClick={handleClear}
            className="flex flex-col items-center text-gray-400 hover:text-red-600 transition-colors"
          >
            <i className="fas fa-broom text-xl"></i>
            <span className="text-[10px] font-bold mt-1">RESET</span>
          </button>
        </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && (
        <Settings 
          settings={settings}
          onClose={() => setShowSettings(false)}
          onUpdate={setSettings}
        />
      )}
    </div>
  );
};

export default App;
