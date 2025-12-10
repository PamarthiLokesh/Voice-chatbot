import React, { useState, useEffect } from 'react';
import { useLiveSession } from './hooks/useLiveSession';
import { Visualizer } from './components/Visualizer';
import { InfoModal } from './components/InfoModal';
import { ConnectionState } from './types';
import { CANDIDATE_PROFILE } from './constants';

const App: React.FC = () => {
  const { status, connect, disconnect, volume, errorMessage } = useLiveSession();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(false);

  // Check for API key on mount
  useEffect(() => {
    if (window.aistudio) {
      window.aistudio.hasSelectedApiKey().then(setHasApiKey);
    } else {
      // Fallback for local dev or environments without the injection
      setHasApiKey(true);
    }
  }, []);

  // Handle errors that indicate key issues
  useEffect(() => {
    if (errorMessage && (errorMessage.includes("Requested entity was not found") || errorMessage.includes("Network error"))) {
      setHasApiKey(false);
    }
  }, [errorMessage]);

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      // Assume success due to race condition note
      setHasApiKey(true);
    }
  };

  const isConnected = status === ConnectionState.CONNECTED;
  const isConnecting = status === ConnectionState.CONNECTING;
  const isError = status === ConnectionState.ERROR;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600 rounded-full blur-[100px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600 rounded-full blur-[100px]" />
      </div>

      <header className="absolute top-0 left-0 w-full p-6 flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center font-bold text-slate-950">
                100x
            </div>
            <span className="font-semibold text-slate-200 tracking-tight">AI Assessment</span>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="text-sm text-slate-400 hover:text-white transition underline underline-offset-4"
        >
          View Profile
        </button>
      </header>

      <main className="relative z-10 w-full max-w-md flex flex-col items-center">
        
        {/* Status Indicator */}
        <div className="mb-8 flex flex-col items-center">
           <div className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider border mb-4 transition-colors duration-300
             ${isConnected ? 'bg-green-950/50 border-green-500/50 text-green-400' : 
               isConnecting ? 'bg-yellow-950/50 border-yellow-500/50 text-yellow-400' :
               isError ? 'bg-red-950/50 border-red-500/50 text-red-400' :
               'bg-slate-800 border-slate-700 text-slate-400'
             }
           `}>
             {status}
           </div>
           <h1 className="text-3xl font-bold text-center text-white mb-2">
             Interview with {CANDIDATE_PROFILE.name}
           </h1>
           <p className="text-slate-400 text-center text-sm">
             Tap the mic to start the live voice assessment.
           </p>
        </div>

        {/* Visualizer Container */}
        <div className="w-72 h-72 rounded-full border border-slate-800 bg-slate-900/50 backdrop-blur-md flex items-center justify-center relative shadow-[0_0_60px_-15px_rgba(6,182,212,0.1)] visualizer-container">
          <div className="absolute inset-2 rounded-full overflow-hidden">
             <Visualizer 
                inputVolume={volume.input} 
                outputVolume={volume.output} 
                isActive={isConnected}
             />
          </div>
        </div>

        {/* Controls */}
        <div className="mt-12 w-full flex justify-center">
          {/* API Key Selection State */}
          {!hasApiKey && !isConnecting && (
            <div className="flex flex-col items-center gap-4">
              <button
                onClick={handleSelectKey}
                className="group relative flex items-center justify-center gap-3 bg-slate-800 hover:bg-slate-700 text-cyan-400 border border-cyan-500/30 px-8 py-4 rounded-full font-bold text-lg transition-all hover:scale-105 shadow-lg shadow-cyan-900/20"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>
                Select API Key
              </button>
              <p className="text-xs text-slate-500 max-w-[250px] text-center">
                A paid Google Cloud project is required for the Gemini Live API. 
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-slate-400 underline hover:text-cyan-400 ml-1">
                  Learn more
                </a>
              </p>
            </div>
          )}

          {/* Connected/Ready State */}
          {hasApiKey && !isConnected && !isConnecting && (
            <button
              onClick={connect}
              className="group relative flex items-center justify-center gap-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-8 py-4 rounded-full font-bold text-lg transition-all hover:scale-105 active:scale-95 shadow-lg shadow-cyan-500/25"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
              Start Interview
            </button>
          )}

          {isConnecting && (
             <div className="flex flex-col items-center gap-2 text-cyan-400">
               <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
               <span className="text-sm font-medium">Connecting to Gemini Live...</span>
             </div>
          )}

          {isConnected && (
            <button
              onClick={disconnect}
              className="group flex items-center justify-center gap-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50 px-8 py-4 rounded-full font-bold text-lg transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" x2="12" y1="2" y2="12"/></svg>
              End Call
            </button>
          )}
        </div>
        
        {isError && (
          <div className="mt-6 p-4 bg-red-950/30 border border-red-900/50 rounded-xl max-w-sm text-center">
             <p className="text-red-400 text-sm font-medium mb-1">Connection Failed</p>
             <p className="text-red-500/70 text-xs">{errorMessage || "Please check permissions and API key."}</p>
          </div>
        )}

      </main>
      
      <InfoModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

export default App;
