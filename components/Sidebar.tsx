import React from 'react';
import { AppView } from '../types';
import { BookOpen, GraduationCap, Mic, LayoutDashboard, Languages, Compass } from 'lucide-react';

interface SidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpen, setIsOpen }) => {
  const navItems = [
    { view: AppView.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
    { view: AppView.ASSESSMENT, label: 'Learning Path', icon: Compass },
    { view: AppView.VOCABULARY, label: 'Vocabulary Builder', icon: BookOpen },
    { view: AppView.GRAMMAR, label: 'Grammar & News', icon: GraduationCap },
    { view: AppView.LIVE_TUTOR, label: 'Live Tutor', icon: Mic },
  ];

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
      <aside 
        className={`
          fixed top-0 left-0 z-30 h-full w-64 bg-white border-r border-slate-200 shadow-xl transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 md:static md:shadow-none
        `}
      >
        <div className="flex items-center gap-3 p-6 border-b border-slate-100">
          <div className="bg-primary/10 p-2 rounded-xl text-primary">
            <Languages size={24} />
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-indigo-600 bg-clip-text text-transparent">
            LinguaSpark
          </h1>
        </div>
        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.view}
              onClick={() => {
                onNavigate(item.view);
                setIsOpen(false);
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors
                ${currentView === item.view 
                  ? 'bg-primary text-white shadow-lg shadow-primary/30' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}
              `}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
};
export default Sidebar;
