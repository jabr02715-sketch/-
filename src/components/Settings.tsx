import React from 'react';
import { Settings as SettingsIcon, User, Bell, Shield, Globe, Monitor, Info, LogOut, ChevronRight } from 'lucide-react';
import { auth, logOut } from '../firebase';
import { cn } from '../lib/utils';

export const Settings: React.FC = () => {
  const user = auth.currentUser;

  const sections = [
    {
      title: 'الحساب',
      items: [
        { icon: User, label: 'الملف الشخصي', value: user?.displayName || 'غير معروف' },
        { icon: Globe, label: 'اللغة والمنطقة', value: 'العربية (مصر)' },
      ]
    },
    {
      title: 'النظام',
      items: [
        { icon: Monitor, label: 'المظهر', value: 'فاتح' },
        { icon: Bell, label: 'الإشعارات', value: 'مفعلة' },
        { icon: Shield, label: 'الخصوصية والأمان', value: '' },
      ]
    },
    {
      title: 'حول',
      items: [
        { icon: Info, label: 'عن التطبيق', value: 'الإصدار 1.0.0' },
      ]
    }
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 text-right" dir="rtl">
      <div className="p-6 bg-white border-b flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800">الإعدادات</h2>
        <SettingsIcon className="w-7 h-7 text-slate-400" />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">
        {/* User Header */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-10 h-10 text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-slate-800">{user?.displayName}</h3>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
          <button 
            onClick={() => logOut()}
            className="p-3 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-colors"
          >
            <LogOut className="w-6 h-6" />
          </button>
        </div>

        {/* Settings Sections */}
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">{section.title}</h3>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
              {section.items.map((item, i) => {
                const Icon = item.icon;
                return (
                  <button
                    key={i}
                    className={cn(
                      "w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors",
                      i !== section.items.length - 1 && "border-b border-slate-50"
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center">
                        <Icon className="w-5 h-5 text-slate-600" />
                      </div>
                      <span className="font-medium text-slate-700">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-400">{item.value}</span>
                      <ChevronRight className="w-4 h-4 text-slate-300 transform rotate-180" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
