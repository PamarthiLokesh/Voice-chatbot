import { useState, useRef, useCallback, useEffect } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, LiveSession } from "@google/genai";
import { SYSTEM_INSTRUCTION } from '../constants';
import { base64ToUint8Array, decodeAudioData, createPcmBlob } from '../utils/audio';
import { ConnectionState } from '../types';

export const useLiveSession = () => {
  const [status, setStatus] = useState<ConnectionState>(ConnectionState.DISCONNECTED);
  const [volume, setVolume] = useState({ input: 0, output: 0 });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Refs for audio handling to avoid re-renders
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioQueueRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionRef = useRef<LiveSession | null>(null);
  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);

  const disconnect = useCallback(() => {
    // 1. Close session
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    sessionPromiseRef.current = null;

    // 2. Stop audio tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // 3. Disconnect nodes
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // 4. Close contexts
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }
    if (outputContextRef.current) {
      outputContextRef.current.close();
      outputContextRef.current = null;
    }

    // 5. Clear audio queue
    audioQueueRef.current.forEach(source => source.stop());
    audioQueueRef.current.clear();
    nextStartTimeRef.current = 0;

    setStatus(ConnectionState.DISCONNECTED);
    setVolume({ input: 0, output: 0 });
  }, []);

  const connect = useCallback(async () => {
    try {
      setStatus(ConnectionState.CONNECTING);
      setErrorMessage(null);

      // Initialize API
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // Setup Audio Contexts
      const inputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
      
      // Ensure contexts are running (vital for browser policies)
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();

      inputContextRef.current = inputCtx;
      outputContextRef.current = outputCtx;

      // Setup Output Node for Visualizer
      const outputAnalyser = outputCtx.createAnalyser();
      outputAnalyser.fftSize = 256;
      const outputGain = outputCtx.createGain();
      outputGain.connect(outputAnalyser);
      outputAnalyser.connect(outputCtx.destination); // Connect to speakers

      // Get Microphone Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Start Session
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } },
          },
          systemInstruction: SYSTEM_INSTRUCTION,
        },
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Session Opened');
            setStatus(ConnectionState.CONNECTED);
            
            // Setup Input Processing (Mic -> Gemini)
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            sourceRef.current = source;
            processorRef.current = processor;

            // Input Visualizer Setup
            const inputAnalyser = inputCtx.createAnalyser();
            inputAnalyser.fftSize = 256;
            source.connect(inputAnalyser);

            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              // Calculate Input Volume for Visualizer
              let sum = 0;
              for(let i=0; i<inputData.length; i++) {
                sum += inputData[i] * inputData[i];
              }
              const rms = Math.sqrt(sum / inputData.length);
              
              // Send to Gemini
              const blob = createPcmBlob(inputData);
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then(session => {
                   session.sendRealtimeInput({ media: blob });
                });
              }

              // Update Volume State
              setVolume(prev => ({ ...prev, input: rms }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Handle Audio Output
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              const rawData = base64ToUint8Array(base64Audio);
              const audioBuffer = await decodeAudioData(rawData, outputCtx, 24000, 1);
              
              // Scheduling
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputGain); // Connect to gain/analyser, then to destination

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              
              audioQueueRef.current.add(source);
              source.onended = () => {
                audioQueueRef.current.delete(source);
              };
            }

            // Handle Interruption
            if (msg.serverContent?.interrupted) {
              console.log('Interrupted!');
              audioQueueRef.current.forEach(s => {
                try { s.stop(); } catch(e) {}
              });
              audioQueueRef.current.clear();
              nextStartTimeRef.current = outputCtx.currentTime;
            }
          },
          onclose: () => {
            console.log('Session Closed');
            disconnect();
          },
          onerror: (err: any) => {
            console.error('Session Error', err);
            disconnect();
            setStatus(ConnectionState.ERROR);
            setErrorMessage(err instanceof Error ? err.message : String(err));
          }
        }
      });
      
      const session = await sessionPromiseRef.current;
      sessionRef.current = session;
      
      // Volume Polling for Output
      const dataArray = new Uint8Array(outputAnalyser.frequencyBinCount);
      const updateOutputVol = () => {
        if (status === ConnectionState.DISCONNECTED) return;
        outputAnalyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for(let i=0; i<dataArray.length; i++) sum += dataArray[i];
        const avg = sum / dataArray.length;
        setVolume(prev => ({ ...prev, output: avg / 255 }));
        requestAnimationFrame(updateOutputVol);
      };
      updateOutputVol();


    } catch (e: any) {
      console.error(e);
      setStatus(ConnectionState.ERROR);
      setErrorMessage(e.message || String(e));
      disconnect();
    }
  }, [disconnect, status]);

  return {
    status,
    connect,
    disconnect,
    volume,
    errorMessage
  };
};
