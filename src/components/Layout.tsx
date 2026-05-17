import React from 'react';
import Sidebar from './Sidebar';
import { useStore } from '../store';

const Layout: React.FC<{ children: React.ReactNode, activeTab: string, setActiveTab: (tab: string) => void }> = ({ children, activeTab, setActiveTab }) => {
  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-700">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="flex-1 flex flex-col overflow-hidden w-full min-w-0">
        <header className="h-14 sm:h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between shrink-0">
          <div className="w-10 lg:hidden" />
          <h2 className="text-base sm:text-lg font-semibold text-slate-800 capitalize truncate">
            {activeTab.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-2 sm:gap-4">
            <span className="text-xs sm:text-sm text-slate-500 font-medium hidden sm:inline">Bos unggul🫡</span>
            <img 
              src="/avatar.png" 
              alt="Avatar" 
              className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-indigo-200 object-cover"
            />
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
