import React, { useState, useEffect } from 'react';
import { auth, db, signInWithGoogle } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { I18nProvider, useI18n } from './lib/i18n';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import PenaltyForm from './components/PenaltyForm';
import { motion, AnimatePresence } from 'motion/react';
import { LogIn, ShieldCheck, User as UserIcon, Building2, Terminal } from 'lucide-react';
import { OperationType, handleFirestoreError } from './lib/utils';

function LoginScreen() {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-surface" dir="rtl">
      {/* Left: Content */}
      <div className="flex-1 flex flex-col justify-center px-8 md:px-24 py-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="max-w-md w-full"
        >
          <div className="mb-12 flex items-center gap-4">
            <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center text-white shadow-xl shadow-primary/30">
              <ShieldCheck size={32} />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 leading-none">الموارد البشرية</h1>
              <p className="text-[10px] font-bold text-primary tracking-[0.2em] mt-1 uppercase">Kabbani Furniture</p>
            </div>
          </div>

          <h2 className="text-5xl font-black text-slate-900 leading-[1.2] mb-6 tracking-tight font-arabic">
            قباني للأثاث <br/>
            <span className="text-primary text-4xl">نظام تقديم الجزاءات</span>
          </h2>
          <p className="text-slate-500 text-lg font-medium mb-12 leading-relaxed">
            المنصة المخصصة لمديري الفروع والإدارات لتقديم ومتابعة طلبات الجزاءات الإدارية الخاصة بالموظفين.
          </p>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-4 bg-primary text-white py-5 rounded-2xl font-bold hover:bg-primary-hover transition-all shadow-xl shadow-primary/20 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <LogIn size={20} />
                <span className="text-xl font-arabic">تقديم طلب</span>
              </>
            )}
          </button>

          <div className="mt-12 flex items-center gap-8 text-[12px] font-black uppercase tracking-widest text-slate-400">
            <span className="flex items-center gap-2"><ShieldCheck size={16} /> نظام داخلي آمن</span>
            <span className="flex items-center gap-2"><Building2 size={16} /> إدارة العمليات</span>
          </div>
        </motion.div>
      </div>

      {/* Right: Abstract Design */}
      <div className="hidden md:flex flex-1 bg-sidebar relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, #E31E24 1px, transparent 0)', backgroundSize: '64px 64px' }} />
        </div>
        
        <div className="relative">
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
            className="relative z-10 text-white/5 font-black text-[25vw] leading-none select-none"
          >
            KF
          </motion.div>
          <div className="absolute inset-0 flex items-center justify-center">
             <div className="w-72 h-72 border-8 border-primary/10 rounded-full animate-pulse" />
          </div>
        </div>
        
        <div className="absolute bottom-12 left-12 right-12 flex justify-between items-end" dir="ltr">
          <div className="text-white/30 text-[10px] font-bold uppercase tracking-[0.3em]">Kabbani Furniture System v1.0</div>
          <div className="w-24 h-px bg-primary/30" />
        </div>
      </div>
    </div>
  );
}

function MainContent() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'dashboard' | 'form'>('dashboard');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const userDoc = await getDoc(doc(db, 'users', u.uid));
          if (userDoc.exists()) {
            const profile = userDoc.data();
            setUserProfile(profile);
            setView(profile.role === 'hr' ? 'dashboard' : 'form');
          } else {
            // Self-register as manager by default for this simple app
            const isHR = u.email === 'saeedheikal16@gmail.com';
            const newProfile = {
              name: u.displayName || u.email?.split('@')[0],
              email: u.email,
              role: isHR ? 'hr' : 'manager', // Hardcode admin for user who requested
              department: 'General'
            };
            await setDoc(doc(db, 'users', u.uid), newProfile);
            setUserProfile(newProfile);
            setView(isHR ? 'dashboard' : 'form');
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'users', auth);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFCFB]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#141414]/10 border-t-[#141414] rounded-full animate-spin" />
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#9E9E9E]">System Loading</span>
        </div>
      </div>
    );
  }

  if (!user) return <LoginScreen />;

  return (
    <Layout 
      user={user} 
      userProfile={userProfile}
      onSetView={setView}
      currentView={view}
    >
      <AnimatePresence mode="wait">
        {view === 'dashboard' ? (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <Dashboard 
              userProfile={userProfile} 
              onNewRequest={() => setView('form')} 
            />
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <PenaltyForm 
              userProfile={userProfile}
              onSuccess={() => setView('dashboard')}
              onCancel={() => setView('dashboard')}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <MainContent />
    </I18nProvider>
  );
}
