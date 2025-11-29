import React, { useState, useRef, useEffect } from 'react';
import { correctGrammar, searchLearningResources, generateStudyMaterial, evaluateSpeakingPerformance } from '../services/geminiService';
import { ResourceSearchResult, ShadowingFeedback, StudyMaterial, Difficulty, StudyAnnotation } from '../types';
import { Send, CheckCircle2, AlertCircle, Search, Play, Pause, Square, Globe, Loader2, BookOpen, X, Mic, StopCircle, RefreshCw, BookMarked, Sparkles } from 'lucide-react';
import { encode } from '../utils/audioUtils';

const GrammarCoach: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'correct' | 'resources'>('correct');
  const [input, setInput] = useState('');
  const [correctionResult, setCorrectionResult] = useState<{ corrected: string; explanation: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [resources, setResources] = useState<ResourceSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceSearchResult | null>(null);
  const [studyDifficulty, setStudyDifficulty] = useState<Difficulty>(Difficulty.INTERMEDIATE);
  const [studyMaterial, setStudyMaterial] = useState<StudyMaterial | null>(null);
  const [isGeneratingContent, setIsGeneratingContent] = useState(false);
  const [activeAnnotation, setActiveAnnotation] = useState<StudyAnnotation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [shadowFeedback, setShadowFeedback] = useState<ShadowingFeedback | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => { return () => { window.speechSynthesis.cancel(); }; }, [studyMaterial]);

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    setIsAnalyzing(true);
    setCorrectionResult(null);
    try {
      const data = await correctGrammar(input);
      setCorrectionResult(data);
    } catch (error) { alert("Error analyzing grammar."); } finally { setIsAnalyzing(false); }
  };

  const handleSearch = async () => {
      if (!searchQuery.trim()) return;
      setIsSearching(true);
      try {
          const results = await searchLearningResources(searchQuery);
          setResources(results);
      } catch (e) { alert("Search failed"); } finally { setIsSearching(false); }
  };

  const handleGenerateStudyContent = async (context: string) => {
      setIsGeneratingContent(true);
      setStudyMaterial(null);
      stopReading();
      try {
          const material = await generateStudyMaterial(context, studyDifficulty);
          setStudyMaterial(material);
      } catch (e) { alert("Could not generate material."); } finally { setIsGeneratingContent(false); }
  };

  const startReading = (text: string) => {
    window.speechSynthesis.cancel();
    setIsPaused(false);
    setIsPlaying(true);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.onend = () => { setIsPlaying(false); setIsPaused(false); };
    window.speechSynthesis.speak(utterance);
  };

  const stopReading = () => { window.speechSynthesis.cancel(); setIsPlaying(false); setIsPaused(false); };

  const startRecording = async () => {
      stopReading();
      setShadowFeedback(null);
      chunksRef.current = [];
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
          recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
          recorder.start();
          mediaRecorderRef.current = recorder;
          setIsRecording(true);
      } catch (e) { alert("Mic access denied."); }
  };

  const stopRecordingAndEvaluate = async () => {
      if (!mediaRecorderRef.current || !studyMaterial) return;
      mediaRecorderRef.current.onstop = async () => {
          setIsEvaluating(true);
          try {
              const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
              const reader = new FileReader();
              reader.readAsArrayBuffer(blob);
              reader.onloadend = async () => {
                  const base64 = encode(new Uint8Array(reader.result as ArrayBuffer));
                  const feedback = await evaluateSpeakingPerformance(studyMaterial.content, base64);
                  setShadowFeedback(feedback);
                  setIsEvaluating(false);
              };
          } catch (e) { setIsEvaluating(false); }
      };
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
  };

  const renderHighlightedText = (content: string, annotations: StudyAnnotation[]) => {
      if (!annotations.length) return content;
      // Simplified render
      return <p className="text-lg leading-relaxed text-slate-800">{content}</p>;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <header className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">Grammar & Immersion</h2>
        <div className="flex gap-4 border-b border-slate-200">
            <button onClick={() => setActiveTab('correct')} className={`pb-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'correct' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}>Corrector</button>
            <button onClick={() => setActiveTab('resources')} className={`pb-3 px-4 text-sm font-medium border-b-2 ${activeTab === 'resources' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}>News & Media Search</button>
        </div>
      </header>

      {activeTab === 'correct' && (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type your English sentence here..." className="w-full p-6 h-40 outline-none resize-none text-lg" />
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button onClick={handleAnalyze} disabled={isAnalyzing || !input.trim()} className="px-6 py-2 rounded-lg font-medium flex items-center gap-2 text-white bg-secondary hover:bg-emerald-600 disabled:bg-slate-300">
                    {isAnalyzing ? 'Analyzing...' : 'Check Grammar'} <Send size={16} />
                </button>
                </div>
            </div>
            {correctionResult && (
                <div className="space-y-6">
                <div className="bg-white rounded-2xl shadow-sm border border-emerald-100 p-6">
                        <div className="text-sm text-red-400 line-through mb-1">{input}</div>
                        <div className="text-xl text-emerald-600 font-medium">{correctionResult.corrected}</div>
                </div>
                <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6 text-slate-700">{correctionResult.explanation}</div>
                </div>
            )}
        </div>
      )}

      {activeTab === 'resources' && (
          <div className="space-y-8">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex gap-4 max-w-4xl mx-auto">
                  <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                      <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search topic (e.g. Travel)" className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl outline-none" />
                  </div>
                  <button onClick={handleSearch} disabled={isSearching} className="bg-primary text-white px-6 rounded-xl font-medium">{isSearching ? <Loader2 className="animate-spin" /> : 'Find'}</button>
              </div>
              <div className="grid grid-cols-1 gap-4 max-w-4xl mx-auto">
                  {resources.map((res, idx) => (
                      <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200">
                          <h3 className="text-lg font-bold text-slate-900 mb-2">{res.title}</h3>
                          <p className="text-slate-600 text-sm mb-4">{res.snippet}</p>
                          <button onClick={() => { setSelectedResource(res); setStudyMaterial(null); }} className="text-sm bg-slate-100 px-4 py-2 rounded-lg font-medium flex items-center gap-2"><BookOpen size={16} /> Study This</button>
                      </div>
                  ))}
              </div>
              {selectedResource && (
                  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                              <h3 className="font-bold text-lg">{studyMaterial?.title || `Studying: ${selectedResource.title}`}</h3>
                              <button onClick={() => setSelectedResource(null)}><X size={24} /></button>
                          </div>
                          <div className="flex-1 overflow-y-auto p-8">
                              {!studyMaterial ? (
                                  <div className="flex flex-col items-center justify-center h-full space-y-4">
                                      <button onClick={() => handleGenerateStudyContent(selectedResource.snippet)} disabled={isGeneratingContent} className="bg-primary text-white py-4 px-8 rounded-xl font-bold flex items-center gap-3">
                                          {isGeneratingContent ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />} Generate Material
                                      </button>
                                  </div>
                              ) : (
                                  <div className="flex flex-col md:flex-row h-full gap-8">
                                      <div className="flex-1 space-y-6">
                                          <div className="prose">{renderHighlightedText(studyMaterial.content, studyMaterial.annotations)}</div>
                                          <div className="flex gap-2">
                                              <button onClick={() => startReading(studyMaterial.content)} className="bg-indigo-100 text-indigo-700 py-2 px-4 rounded-lg font-bold flex gap-2"><Play size={20} /> Read</button>
                                              <button onClick={isRecording ? stopRecordingAndEvaluate : startRecording} className={`py-2 px-4 rounded-lg font-bold flex gap-2 ${isRecording ? 'bg-red-500 text-white' : 'bg-white border'}`}>
                                                  {isRecording ? <StopCircle size={20} /> : <Mic size={20} />} {isRecording ? 'Stop' : 'Record'}
                                              </button>
                                          </div>
                                          {isEvaluating && <div className="text-center animate-pulse">Evaluating...</div>}
                                          {shadowFeedback && (
                                              <div className="bg-slate-50 p-6 rounded-xl border">
                                                  <div className="grid grid-cols-3 gap-4 mb-4 text-center font-bold">
                                                      <div>{shadowFeedback.pronunciationScore}% Pronunciation</div>
                                                      <div>{shadowFeedback.fluencyScore}% Fluency</div>
                                                      <div>{shadowFeedback.accuracyScore}% Accuracy</div>
                                                  </div>
                                                  <p>{shadowFeedback.feedback}</p>
                                              </div>
                                          )}
                                      </div>
                                      <div className="w-80 bg-slate-50 p-4 rounded-xl">
                                          {studyMaterial.annotations.map((ann, i) => (
                                              <div key={i} className="mb-2 p-2 bg-white rounded border border-slate-200">
                                                  <div className="font-bold">{ann.text}</div>
                                                  <div className="text-xs text-slate-500">{ann.translation}</div>
                                              </div>
                                          ))}
                                      </div>
                                  </div>
                              )}
                          </div>
                      </div>
                  </div>
              )}
          </div>
      )}
    </div>
  );
};

export default GrammarCoach;
