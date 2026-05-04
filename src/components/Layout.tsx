import React from 'react';
import { useI18n } from '../lib/i18n';
import { auth } from '../lib/firebase';
import { LogOut, Languages, LayoutDashboard, PlusCircle, Archive, Settings } from 'lucide-react';
import { motion } from 'motion/react';

interface LayoutProps {
  children: React.ReactNode;
  user: any;
  userProfile: any;
  onSetView: (view: 'dashboard' | 'form') => void;
  currentView: 'dashboard' | 'form';
}

export default function Layout({ children, user, userProfile, onSetView, currentView }: LayoutProps) {
  const { lang, setLang, t, isRTL } = useI18n();

  return (
    <div className={`min-h-screen flex text-slate-800 font-sans ${isRTL ? 'font-arabic' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 bg-sidebar text-white flex-col border-r border-slate-200 sticky top-0 h-screen">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-lg font-bold flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded flex items-center justify-center shrink-0">
              <span className="text-white font-black text-sm">KF</span>
            </div>
            <span className="leading-tight">{t('app_name')}</span>
          </h1>
        </div>

        <nav className="flex-1 py-8">
          <div className="px-6 mb-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('filter') || 'Menu'}</div>
          
          {userProfile?.role === 'hr' && (
            <button
              onClick={() => onSetView('dashboard')}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-all duration-200 ${currentView === 'dashboard' ? 'bg-primary text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <LayoutDashboard size={20} />
              <span className="font-medium text-sm">{t('hr_view')}</span>
            </button>
          )}

          {userProfile?.role === 'manager' && (
            <button
              onClick={() => onSetView('form')}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-all duration-200 ${currentView === 'form' ? 'bg-primary text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
              <PlusCircle size={20} />
              <span className="font-medium text-sm">{t('new_request')}</span>
            </button>
          )}

          {userProfile?.role === 'hr' && (
            <>
              <a href="#" className="flex items-center gap-3 px-6 py-3 text-slate-400 hover:bg-slate-800 transition-colors mt-1">
                <Archive size={20} />
                <span className="font-medium text-sm">{lang === 'ar' ? 'الأرشيف والتقارير' : 'Archive & Reports'}</span>
              </a>

              <div className="px-6 mt-8 mb-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('actions') || 'Settings'}</div>
              <a href="#" className="flex items-center gap-3 px-6 py-3 text-slate-400 hover:bg-slate-800 transition-colors">
                <Settings size={20} />
                <span className="font-medium text-sm">{lang === 'ar' ? 'الإعدادات' : 'Settings'}</span>
              </a>
            </>
          )}
        </nav>

        <div className="p-6 mt-auto bg-[#0A0F1D] border-t border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center text-primary border border-slate-600">
              {userProfile?.name?.[0] || user?.email?.[0]}
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-xs truncate whitespace-nowrap">{userProfile?.name || user?.displayName}</p>
              <p className="text-[10px] text-slate-500 truncate uppercase tracking-tighter">
                {userProfile?.role === 'hr' ? t('hr_view') : t('manager_view')}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-stretch max-w-full overflow-x-hidden">
        {/* Header Bar */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-10 sticky top-0 z-40">
          <div className="flex items-center gap-4 lg:hidden">
            <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
              <span className="text-white font-black text-xs text-center">KF</span>
            </div>
          </div>

          <div className="flex-1 px-4 hidden md:block" />

          <div className="flex items-center gap-3 md:gap-6">
            <button
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="px-4 py-2 text-sm font-bold border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              {lang === 'ar' ? 'English' : 'عربي'}
            </button>

            {user && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => auth.signOut()}
                  className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-all"
                  title={t('logout')}
                >
                  <LogOut size={20} />
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 md:p-10">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
