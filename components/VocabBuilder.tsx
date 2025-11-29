import React, { useState, useEffect } from 'react';
import { WordCard, Difficulty } from '../types';
import { generateVocabulary, evaluatePracticeSentence } from '../services/geminiService';
import { RefreshCw, Search, Volume2, BookOpen, PenTool, Check, X, Trash2 } from 'lucide-react';

const VocabBuilder: React.FC = () => {
  const [words, setWords] = useState<WordCard[]>([]);
  const [topic, setTopic] = useState('Daily Life');
  const [difficulty, setDifficulty] = useState<Difficulty>(Difficulty.INTERMEDIATE);
  const [isLoading, setIsLoading] = useState(false);
  const [activePractice, setActivePractice] = useState<number | null>(null);
  const [practiceInput, setPracticeInput] = useState('');
  const [practiceFeedback, setPracticeFeedback] = useState<any>(null);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
      const savedWords = localStorage.getItem('lingua_vocab_list');
      if (savedWords) {
          try { setWords(JSON.parse(savedWords)); } catch(e) {}
      }
  }, []);

  useEffect(() => {
      localStorage.setItem('lingua_vocab_list', JSON.stringify(words));
  }, [words]);

  const handleGenerate = async () => {
    setIsLoading(true);
    setActivePractice(null);
    try {
      const newWords = await generateVocabulary(topic, difficulty);
      setWords(prev => [...newWords, ...prev].slice(0, 50));
    } catch (error) {
      alert("Failed to generate words.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const handleCheckSentence = async (word: string) => {
    if (!practiceInput.trim()) return;
    setIsChecking(true);
    try {
        const feedback = await evaluatePracticeSentence(word, practiceInput);
        setPracticeFeedback(feedback);
    } catch(e) { } finally { setIsChecking(false); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="space-y-4 flex justify-between items-end">
        <div>
            <h2 className="text-2xl font-bold text-slate-900">Vocabulary Builder</h2>
            <p className="text-slate-600">Enter a topic and generate context-aware vocabulary cards.</p>
        </div>
        {words.length > 0 && (
            <button onClick={() => setWords([])} className="text-slate-400 hover:text-red-500 flex items-center gap-2 text-sm px-3 py-1">
                <Trash2 size={16} /> Clear List
            </button>
        )}
      </header>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-end md:items-center sticky top-0 z-10">
        <div className="flex-1 w-full space-y-2">
          <label className="text-sm font-medium text-slate-700">Topic</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg outline-none" placeholder="e.g., Business Meeting" />
          </div>
        </div>
        <div className="w-full md:w-48 space-y-2">
          <label className="text-sm font-medium text-slate-700">Level</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)} className="w-full px-4 py-2 border border-slate-200 rounded-lg outline-none bg-white">
            {Object.values(Difficulty).map(diff => <option key={diff} value={diff}>{diff}</option>)}
          </select>
        </div>
        <button onClick={handleGenerate} disabled={isLoading} className="w-full md:w-auto px-6 py-2 rounded-lg font-medium flex items-center justify-center gap-2 text-white bg-primary hover:bg-indigo-700 disabled:bg-indigo-300">
          {isLoading ? <RefreshCw className="animate-spin" size={20} /> : <RefreshCw size={20} />} {isLoading ? 'Adding...' : 'Add Words'}
        </button>
      </div>
      {words.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {words.map((card, idx) => (
            <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div><h3 className="text-xl font-bold text-slate-900">{card.word}</h3><p className="text-sm text-slate-500 font-mono mt-1">{card.pronunciation}</p></div>
                <button onClick={() => handleSpeak(card.word)} className="p-2 text-slate-400 hover:text-primary"><Volume2 size={20} /></button>
              </div>
              <div className="space-y-1"><span className="text-xs font-semibold text-primary uppercase">Definition</span><p className="text-slate-700">{card.definition}</p></div>
              <div className="bg-slate-50 p-3 rounded-lg space-y-2"><p className="text-sm text-slate-800 italic">"{card.exampleSentence}"</p><p className="text-xs text-slate-500">{card.translation}</p></div>
              <div className="pt-4 mt-auto border-t border-slate-100">
                  {activePractice === idx ? (
                      <div className="space-y-3">
                          <input type="text" className="w-full text-sm p-2 border rounded-md" placeholder={`Sentence with '${card.word}'`} value={practiceInput} onChange={e => setPracticeInput(e.target.value)} />
                          <div className="flex gap-2">
                              <button onClick={() => handleCheckSentence(card.word)} disabled={isChecking} className="flex-1 bg-slate-900 text-white text-xs py-2 rounded-md">{isChecking ? '...' : 'Check'}</button>
                              <button onClick={() => { setActivePractice(null); setPracticeFeedback(null); }} className="px-3 bg-slate-200 text-xs py-2 rounded-md">Cancel</button>
                          </div>
                          {practiceFeedback && <div className={`text-xs p-2 rounded-md ${practiceFeedback.isCorrect ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{practiceFeedback.feedback}</div>}
                      </div>
                  ) : (
                    <button onClick={() => { setActivePractice(idx); setPracticeInput(''); }} className="w-full py-2 text-sm font-medium text-slate-500 bg-slate-50 hover:text-indigo-600 rounded-lg flex items-center justify-center gap-2"><PenTool size={14} /> Practice Usage</button>
                  )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-slate-400 border-2 border-dashed border-slate-200 rounded-3xl"><BookOpen className="mx-auto mb-4 opacity-50" size={48} /><p>Ready to learn? Generate some words above!</p></div>
      )}
    </div>
  );
};
export default VocabBuilder;
