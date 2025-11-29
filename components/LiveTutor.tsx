import React, { useEffect, useRef, useState } from 'react';
import { getGeminiClient, generateSessionReport, suggestConversationTopics } from '../services/geminiService';
import { LiveServerMessage, Modality } from '@google/genai';
import { createPcmBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { Mic, MicOff, Radio, Volume2, FileText, X, Settings2, Sparkles, Loader2, MessageSquareQuote, ArrowRight } from 'lucide-react';
import { ChatMessage, SessionReport, Difficulty } from '../types';

const LiveTutor: React.FC = () => {
  const [step, setStep] = useState<'setup' | 'active'>('setup');
  const [topic, setTopic] = useState('Daily Life');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.INTERMEDIATE);
  const [suggestedStarters, setSuggestedStarters] = useState<string[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcripts, setTranscripts] = useState<ChatMessage[]>([]);
  const [report, setReport] = useState<SessionReport | null>(null);
  
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  useEffect(() => { return () => stopSession(); }, []);

  const startSession = async () => {
    try {
      const ai = getGeminiClient();
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioContextClass({ sampleRate: 16000 });
      const outputCtx = new AudioContextClass({ sampleRate: 24000 });
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();
      inputAudioContextRef.current = inputCtx;
      outputAudioContextRef.current = outputCtx;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setStep('active');

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob })).catch(()=>{});
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
             if (message.serverContent?.outputTranscription) currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
             if (message.serverContent?.inputTranscription) currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
             if (message.serverContent?.turnComplete) {
                const userText = currentInputTranscriptionRef.current;
                const modelText = currentOutputTranscriptionRef.current;
                if (userText || modelText) {
                    setTranscripts(prev => [...prev, 
                        ...(userText ? [{ role: 'user' as const, text: userText, id: Date.now().toString(), timestamp: new Date() }] : []),
                        ...(modelText ? [{ role: 'model' as const, text: modelText, id: (Date.now()+1).toString(), timestamp: new Date() }] : [])
                    ]);
                }
                currentInputTranscriptionRef.current = ''; currentOutputTranscriptionRef.current = '';
                setIsSpeaking(false);
             }
             const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
             if (base64Audio) {
               setIsSpeaking(true);
               if (outputAudioContextRef.current) {
                 const ctx = outputAudioContextRef.current;
                 nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                 const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                 const source = ctx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(ctx.destination);
                 source.addEventListener('ended', () => { sourcesRef.current.delete(source); if (sourcesRef.current.size === 0) setIsSpeaking(false); });
                 source.start(nextStartTimeRef.current);
                 nextStartTimeRef.current += audioBuffer.duration;
                 sourcesRef.current.add(source);
               }
             }
             if (message.serverContent?.interrupted) {
               sourcesRef.current.forEach(src => { try { src.stop(); } catch(e){} });
               sourcesRef.current.clear();
               nextStartTimeRef.current = 0;
               setIsSpeaking(false);
             }
          },
          onclose: () => setIsConnected(false),
          onerror: (err) => { if (isConnected) setIsConnected(false); }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
          systemInstruction: `You are an English tutor. Topic: ${topic}. Correct mistakes gently.`,
          inputAudioTranscription: {}, outputAudioTranscription: {},
        }
      });
    } catch (e) { setStep('setup'); }
  };

  const stopSession = () => {
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') inputAudioContextRef.current.close().catch(()=>{});
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') outputAudioContextRef.current.close().catch(()=>{});
    setIsConnected(false); setIsSpeaking(false);
  };

  if (step === 'setup') {
      return (
          <div className="max-w-2xl mx-auto py-8">
              <header className="mb-8"><h2 className="text-3xl font-bold">Configure Your Session</h2></header>
              <div className="bg-white p-8 rounded-3xl shadow-sm border space-y-6">
                  <div className="space-y-2"><label className="font-bold">Topic</label><input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full p-4 border rounded-xl" /></div>
                  <button onClick={startSession} className="w-full bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2"><Mic size={20} /> Start Session</button>
              </div>
          </div>
      )
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col">
      <header className="mb-6 flex justify-between items-center">
        <h2 className="text-2xl font-bold flex items-center gap-2">Live Tutor {isConnected && <span className="text-red-500 animate-pulse">●</span>}</h2>
        <button onClick={stopSession} className="bg-red-500 text-white px-6 py-2 rounded-full font-semibold">End Session</button>
      </header>
      <div className="flex-1 bg-white rounded-3xl shadow-sm border p-6 overflow-y-auto space-y-6">
            {transcripts.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-slate-100'}`}>{msg.text}</div>
                </div>
            ))}
      </div>
    </div>
  );
};
export default LiveTutor;
