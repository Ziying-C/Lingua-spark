import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import VocabBuilder from './components/VocabBuilder';
import GrammarCoach from './components/GrammarCoach';
import LiveTutor from './components/LiveTutor';
import Assessment from './components/Assessment';
import { AppView } from './types';
import { Menu, Activity, Award, Star } from 'lucide-react';

const Dashboard: React.FC<{ onNavigate: (view: AppView) => void }> = ({ onNavigate }) => {
    return (
        <div className="space-y-8 max-w-6xl mx-auto">
            <header><h2 className="text-3xl font-bold text-slate-900">Welcome back!</h2></header>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-indigo-500 p-6 rounded-2xl text-white"><Star className="mb-2"/> <div>Streak: 3 Days</div></div>
                <div className="bg-emerald-500 p-6 rounded-2xl text-white"><Award className="mb-2"/> <div>Level: B1</div></div>
                <div className="bg-orange-500 p-6 rounded-2xl text-white"><Activity className="mb-2"/> <div>XP: 1250</div></div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button onClick={() => onNavigate(AppView.LIVE_TUTOR)} className="p-8 bg-white border rounded-2xl hover:shadow-lg text-left"><h3 className="font-bold text-xl mb-2">Practice Speaking</h3><p>Talk to AI tutor</p></button>
                <button onClick={() => onNavigate(AppView.VOCABULARY)} className="p-8 bg-white border rounded-2xl hover:shadow-lg text-left"><h3 className="font-bold text-xl mb-2">Build Vocabulary</h3><p>Learn new words</p></button>
            </div>
        </div>
    );
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(AppView.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const renderView = () => {
    switch (currentView) {
      case AppView.ASSESSMENT: return <Assessment />;
      case AppView.VOCABULARY: return <VocabBuilder />;
      case AppView.GRAMMAR: return <GrammarCoach />;
      case AppView.LIVE_TUTOR: return <LiveTutor />;
      default: return <Dashboard onNavigate={setCurrentView} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 font-sans">
      <Sidebar currentView={currentView} onNavigate={setCurrentView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <div className="md:hidden flex items-center p-4 bg-white border-b sticky top-0 z-10">
          <button onClick={() => setIsSidebarOpen(true)} className="p-2"><Menu size={24} /></button>
          <span className="ml-4 font-bold text-lg">LinguaSpark</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">{renderView()}</div>
      </main>
    </div>
  );
};
export default App;
