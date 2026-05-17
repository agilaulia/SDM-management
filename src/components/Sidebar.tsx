import React from 'react';
import { 
  MessageSquare, 
  LayoutDashboard, 
  ChevronRight,
  Menu,
  X,
  Anchor,
  FileText
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const menuItems = [
    { id: 'dashboard', label: 'input operator', icon: LayoutDashboard },
    { id: 'permintaan', label: 'Permintaan Shift', icon: MessageSquare },
    { id: 'rekap', label: 'Rekap shift', icon: FileText },
  ];

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    // Auto-close sidebar on mobile after selecting a menu item
    if (window.innerWidth < 1024) {
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Mobile hamburger button - fixed top-left */}
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed top-3 left-3 z-30 p-2.5 rounded-xl bg-white border border-slate-200 shadow-lg text-slate-600 hover:text-indigo-600 transition-all lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={22} />
      </button>

      {/* Sidebar */}
      <div className={cn(
        "fixed lg:relative z-50 h-screen bg-white border-r border-slate-200 transition-all duration-300 flex flex-col shrink-0",
        // Mobile: slide in/out from left
        "lg:translate-x-0",
        isOpen ? "translate-x-0 w-64 shadow-2xl" : "-translate-x-full lg:translate-x-0 w-64 lg:w-64"
      )}>
        <div className="p-4 sm:p-6 flex items-center justify-between border-b border-slate-100">
          <h1 className="font-bold text-lg sm:text-xl text-indigo-600 tracking-tight flex items-center gap-2">
            <Anchor className="text-black" size={20} /> Shift-Master
          </h1>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-500 transition-colors lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 p-3 sm:p-4 space-y-1.5 sm:space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={cn(
                "w-full flex items-center p-3 rounded-xl transition-all group",
                activeTab === item.id 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200" 
                  : "text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
              )}
            >
              <item.icon size={22} className={cn(
                "shrink-0",
                activeTab === item.id ? "text-white" : "group-hover:text-indigo-600"
              )} />
              <span className="ml-3 font-medium">{item.label}</span>
              {activeTab === item.id && <ChevronRight size={16} className="ml-auto opacity-70" />}
            </button>
          ))}
        </nav>
      </div>
    </>
  );
};

export default Sidebar;
