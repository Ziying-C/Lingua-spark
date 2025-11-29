import React, { useState, useEffect } from 'react';
import { assessUserLevel } from '../services/geminiService';
import { LearningPlan } from '../types';
import { Compass, Loader2, Trash2 } from 'lucide-react';

const Assessment: React.FC = () => {
  const [step, setStep] = useState<'input' | 'loading' | 'result'>('input');
  const [userInput, setUserInput] = useState('');
  const [plan, setPlan] = useState<LearningPlan | null>(null);

  useEffect(() => {
    const savedPlan = localStorage.getItem('lingua_learning_plan');
    if (savedPlan) { setPlan(JSON.parse(savedPlan)); setStep('result'); }
  }, []);

  const handleSubmit = async () => {
    if (!userInput.trim()) return;
    setStep('loading');
    try {
      const result = await assessUserLevel(userInput);
      setPlan(result);
      localStorage.setItem('lingua_learning_plan', JSON.stringify(result));
      setStep('result');
    } catch (error) { setStep('input'); }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header className="space-y-4"><h2 className="text-2xl font-bold">Learning Path Assessment</h2></header>
      {step === 'input' && (
        <div className="bg-white p-8 rounded-2xl shadow-sm border space-y-6">
          <textarea className="w-full p-4 border rounded-xl h-40" placeholder="Introduce yourself in English..." value={userInput} onChange={(e) => setUserInput(e.target.value)} />
          <button onClick={handleSubmit} disabled={!userInput.trim()} className="w-full bg-primary text-white py-3 rounded-xl font-medium">Generate Plan</button>
        </div>
      )}
      {step === 'loading' && <div className="flex justify-center"><Loader2 className="animate-spin text-primary" size={48} /></div>}
      {step === 'result' && plan && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-8 rounded-3xl text-white">
            <h3 className="text-4xl font-bold mb-2">{plan.level}</h3>
            <p className="text-indigo-100">{plan.summary}</p>
          </div>
          <div className="grid gap-4">
              {plan.recommendedPath.map((week, idx) => (
                <div key={idx} className="bg-white p-6 rounded-2xl border">
                  <h4 className="font-bold text-lg">{week.week}: {week.focus}</h4>
                  <div className="flex flex-wrap gap-2 mt-2">{week.activities.map((act, i) => <span key={i} className="px-3 py-1 bg-slate-100 rounded-full text-xs">{act}</span>)}</div>
                </div>
              ))}
          </div>
          <button onClick={() => { localStorage.removeItem('lingua_learning_plan'); setPlan(null); setStep('input'); }} className="flex items-center gap-2 text-red-500 mx-auto"><Trash2 size={14} /> Retake</button>
        </div>
      )}
    </div>
  );
};
export default Assessment;
