/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, useState, useEffect } from 'react';
import { MessageSquare, Gamepad2, Image as ImageIcon, Users, Settings as SettingsIcon, LogIn, Loader2, WifiOff } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AIChat } from './components/AIChat';
import { ImageGen } from './components/ImageGen';
import { MultiplayerGame } from './components/MultiplayerGame';
import { Friends } from './components/Friends';
import { Settings } from './components/Settings';
import { cn } from './lib/utils';
import { auth, signIn, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

type View = 'chat' | 'game' | 'image' | 'friends' | 'settings';

class ErrorBoundary extends React.Component<any, any> {
  state = { hasError: false };
  
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    // @ts-ignore
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen p-6 text-center bg-slate-50">
          <h2 className="text-2xl font-bold text-red-600 mb-4">حدث خطأ ما</h2>
          <p className="text-slate-600 mb-6">نعتذر عن هذا الخلل. يرجى محاولة إعادة تحميل التطبيق.</p>
          <button onClick={() => window.location.reload()} className="px-6 py-2 bg-blue-600 text-white rounded-full">إعادة التحميل</button>
        </div>
      );
    }
    // @ts-ignore
    return this.props.children;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<View>('chat');
  const [user, setUser] = useState<any>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        // Sync user to Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          lastSeen: serverTimestamp()
        }, { merge: true });
      } else {
        setUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const renderView = () => {
    switch (activeView) {
      case 'chat': return <AIChat />;
      case 'image': return <ImageGen />;
      case 'game': return <MultiplayerGame />;
      case 'friends': return <Friends />;
      case 'settings': return <Settings />;
      default: return <AIChat />;
    }
  };

  const navItems = [
    { id: 'chat', label: 'الذكاء الاصطناعي', icon: MessageSquare, color: 'text-blue-600' },
    { id: 'image', label: 'الصور', icon: ImageIcon, color: 'text-purple-600' },
    { id: 'game', label: 'الألعاب', icon: Gamepad2, color: 'text-red-600' },
    { id: 'friends', label: 'الأصدقاء', icon: Users, color: 'text-green-600' },
    { id: 'settings', label: 'الإعدادات', icon: SettingsIcon, color: 'text-slate-600' },
  ];

  if (!isOnline) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center" dir="rtl">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-6">
          <WifiOff className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-800 mb-2">الرجاء الاتصال بالإنترنت</h2>
        <p className="text-slate-500">لا يوجد اتصال بالإنترنت. يرجى التحقق من الشبكة والمحاولة مرة أخرى.</p>
      </div>
    );
  }

  if (!isAuthReady) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center" dir="rtl">
        <div className="w-20 h-20 bg-blue-600 rounded-3xl flex items-center justify-center mb-8 shadow-xl shadow-blue-200">
          <MessageSquare className="w-10 h-10 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-900 mb-4">مرحباً بك في AI Hub</h1>
        <p className="text-slate-500 mb-10 max-w-xs">سجل دخولك للبدء في استخدام الذكاء الاصطناعي واللعب مع أصدقائك.</p>
        <button
          onClick={() => signIn()}
          className="flex items-center gap-3 px-8 py-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-700 shadow-sm hover:shadow-md transition-all active:scale-95"
        >
          <LogIn className="w-6 h-6 text-blue-600" />
          تسجيل الدخول باستخدام Google
        </button>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="flex flex-col h-screen bg-white overflow-hidden" dir="rtl">
        {/* Main Content */}
        <main className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="absolute inset-0"
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Bottom Navigation */}
        <nav className="h-20 bg-white border-t border-slate-100 flex items-center justify-around px-2 pb-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id as View)}
                className={cn(
                  "flex flex-col items-center gap-1 transition-all duration-300 relative px-3 py-2 rounded-2xl min-w-[64px]",
                  isActive ? "scale-110" : "opacity-40 hover:opacity-70"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-bg"
                    className="absolute inset-0 bg-slate-50 rounded-2xl -z-10"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <Icon className={cn("w-5 h-5", isActive ? item.color : "text-slate-600")} />
                <span className={cn(
                  "text-[9px] font-bold uppercase tracking-wider",
                  isActive ? "text-slate-900" : "text-slate-500"
                )}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </ErrorBoundary>
  );
}


