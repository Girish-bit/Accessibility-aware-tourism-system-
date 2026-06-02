import React, { useState, useEffect } from 'react';
import { 
  Compass, 
  LogIn, 
  User, 
  Mail, 
  Languages, 
  Check, 
  MapPin, 
  Database, 
  Github, 
  Eye, 
  EyeOff, 
  Accessibility,
  ArrowRight,
  Info
} from 'lucide-react';
import { translations, SupportedLanguages } from '../translations.js';
import { User as UserType } from '../types.js';

interface FrontLoginPageProps {
  language: SupportedLanguages;
  setLanguage: (lang: SupportedLanguages) => void;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  highContrast: boolean;
  setHighContrast: (contrast: boolean) => void;
  onLoginSuccess: (user: UserType) => void;
}

export default function FrontLoginPage({
  language,
  setLanguage,
  theme,
  setTheme,
  highContrast,
  setHighContrast,
  onLoginSuccess
}: FrontLoginPageProps) {
  const t = translations[language];

  // Auth local states
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  
  // Registration form values
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    preferred_language: language,
    accessibility_needs: [] as string[],
    age_group: 'Adult' as 'Senior' | 'Adult' | 'Youth',
    budget: 'Medium' as 'Low' | 'Medium' | 'High'
  });

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ totalPlaces: 100, totalUsers: 500, totalReviews: 1000 });

  // Load backend stats if available for preview metrics
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/metrics');
        const data = await res.json();
        if (data && data.totalPlaces) {
          setStats({
            totalPlaces: data.totalPlaces,
            totalUsers: data.totalUsers,
            totalReviews: data.totalReviews
          });
        }
      } catch (err) {
        console.warn('Could not fetch active metrics table counters:', err);
      }
    };
    fetchStats();
  }, []);

  // Update regForm language preference automatically when chosen in header
  useEffect(() => {
    setRegForm(prev => ({ ...prev, preferred_language: language }));
  }, [language]);

  const handleSignIn = async (emailToSubmit: string) => {
    if (!emailToSubmit) {
      setErrorMsg('Please input your email address.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSubmit.trim() })
      });
      const data = await res.json();
      
      if (data.success) {
        setSuccessMsg(`Welcome back, ${data.user.name}! Connecting...`);
        setTimeout(() => {
          onLoginSuccess(data.user);
        }, 1200);
      } else {
        setErrorMsg(data.error || 'User details not found. Please try registering first.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'SQLite session endpoint is busy or offline.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!regForm.name || !regForm.email) {
      setErrorMsg('Required fields: Name and Email.');
      return;
    }
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm)
      });
      const data = await res.json();

      if (data.success) {
        setSuccessMsg('Profile created inside SQLite! Entering Dashboard...');
        setTimeout(() => {
          onLoginSuccess(data.user);
        }, 1200);
      } else {
        setErrorMsg(data.error || 'Registration failed. Try using a unique email address.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'SQLite insertion error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGuestEntry = () => {
    const guestUser: UserType = {
      id: 'guest',
      name: 'Guest Traveler',
      email: 'guest@tourism.org',
      role: 'Tourist',
      preferred_language: language,
      accessibility_needs: [],
      age_group: 'Adult',
      budget: 'Medium'
    };
    onLoginSuccess(guestUser);
  };

  const toggleAccessibilityNeed = (needKey: string) => {
    setRegForm(prev => {
      const existing = prev.accessibility_needs;
      if (existing.includes(needKey)) {
        return { ...prev, accessibility_needs: existing.filter(k => k !== needKey) };
      } else {
        return { ...prev, accessibility_needs: [...existing, needKey] };
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-[#0b0f19] text-slate-800 dark:text-slate-100 transition-colors duration-300 font-sans" id="front-login-page">
      {/* LOCALIZATION HEADER */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-250/50 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 backdrop-blur-md sticky top-0 z-10 w-full">
        <div className="flex items-center gap-2">
          <div className="bg-[#4299e1] p-2 rounded-lg text-white font-bold flex items-center justify-center">
            <Compass className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-none text-[#1a365d] dark:text-blue-400">Accessible Bharat</h1>
            <p className="text-[9px] font-mono uppercase tracking-widest text-slate-400 mt-0.5">Dual-Mode SQLite Sandbox</p>
          </div>
        </div>

        {/* Global Controls */}
        <div className="flex items-center gap-3">
          {/* Language selection dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 rounded-lg border dark:border-slate-700">
            <Languages className="w-3.5 h-3.5 text-slate-500" />
            <select 
              value={language} 
              onChange={(e) => setLanguage(e.target.value as SupportedLanguages)}
              className="text-xs bg-transparent border-none outline-none font-medium cursor-pointer"
            >
              <option value="English" className="text-slate-900">English</option>
              <option value="Kannada" className="text-slate-900">ಕನ್ನಡ (Kannada)</option>
              <option value="Hindi" className="text-slate-900">हिन्दी (Hindi)</option>
              <option value="Tamil" className="text-slate-900">தமிழ் (Tamil)</option>
              <option value="Telugu" className="text-slate-900">తెలుగు (Telugu)</option>
            </select>
          </div>

          {/* Theme Switcher Button */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold border dark:border-slate-700 cursor-pointer"
            title="Toggle Visual Theme"
          >
            {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
          </button>

          {/* Accessibility High Contrast Switch */}
          <button
            onClick={() => setHighContrast(!highContrast)}
            className={`px-2 py-1 text-[10px] uppercase font-bold tracking-wider rounded border ${
              highContrast 
                ? 'bg-amber-400 border-amber-500 text-slate-900' 
                : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500 hover:text-slate-800'
            } cursor-pointer`}
          >
            Contrast: {highContrast ? 'HIGH' : 'STD'}
          </button>
        </div>
      </header>

      {/* PORTABLE DATABASE DECORATION BANNER */}
      <div className="bg-blue-50 dark:bg-blue-950/40 border-b border-blue-100 dark:border-blue-900/55 text-blue-800 dark:text-blue-300 px-6 py-2 flex items-center justify-center gap-2 text-xs font-medium">
        <Database className="w-4 h-4 text-blue-500" />
        <span>
          <strong>Portable SQLite Mode Enabled:</strong> All interactive data remains secured inside <code>data/tourism.db</code> on your workspace. Ready for laptop Git export.
        </span>
      </div>

      {/* TWO PANEL HERO CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center" id="front-login-panels">
        
        {/* LEFT COMPANION HERO PANEL - width 7/12 */}
        <div className="md:col-span-7 space-y-6 text-left">
          <div className="space-y-4">
            <span className="inline-block bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 text-xs font-extrabold uppercase px-3 py-1 rounded-full">
              ✨ Inclusive India Explorer
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
              {t.app_title}
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm md:text-base leading-relaxed">
              {t.tagline}. Discover wheelchair ramps, multilingual tactile support guides, reserved physical parking slots, and customizable senior-friendly travel itineraries powered by SQLite database.
            </p>
          </div>

          {/* SEED COUNTER CARDS (BENTO STYLE) */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-3.5 border border-slate-200/60 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400 block">Sights Indexed</span>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">{stats.totalPlaces}</span>
              <div className="h-1 bg-emerald-500 rounded-full w-2/3" />
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 border border-slate-200/60 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400 block">Tested Profiles</span>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">{stats.totalUsers}</span>
              <div className="h-1 bg-blue-500 rounded-full w-4/5" />
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 border border-slate-200/60 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400 block">Expert Reviews</span>
              <span className="text-2xl font-black text-slate-800 dark:text-slate-100">{stats.totalReviews}</span>
              <div className="h-1 bg-purple-500 rounded-full w-full" />
            </div>
          </div>

          {/* VETTED FEATURE MATRIX CHIPS */}
          <div className="space-y-3">
            <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400 block">Vetted Inclusivity Indicators</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { label: 'Wheelchair Wider Access Ramps', desc: 'Step-free thresholds and corridors' },
                { label: 'Tactile Signboard Literature', desc: 'Braille plaques on main artifacts' },
                { label: 'Multi-feature Assistive Audio', desc: 'Custom text-to-speech audio support' },
                { label: 'Sign Language Staff Support', desc: 'Empathetic gesture communication assistance' }
              ].map((feat, index) => (
                <div key={index} className="flex gap-2.5 items-start bg-white/40 dark:bg-slate-900/30 p-2.5 rounded-lg border border-slate-205 dark:border-slate-800/50">
                  <span className="text-emerald-500 font-bold text-sm">✓</span>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">{feat.label}</h4>
                    <p className="text-[10px] text-slate-500">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT PANEL - SECURE WORKSPACE AUTHENTICATION GATE - width 5/12 */}
        <div className="md:col-span-5 w-full flex flex-col justify-center">
          <div className="bg-white dark:bg-slate-900 shadow-xl rounded-2xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
            
            {/* TABS SELECTOR */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 text-center bg-slate-50/50 dark:bg-slate-950/20">
              <button
                onClick={() => {
                  setAuthTab('signin');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex-1 py-3 text-xs font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  authTab === 'signin' 
                    ? 'border-[#4299e1] text-[#1a365d] dark:text-blue-400 bg-white dark:bg-slate-900' 
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In Access</span>
              </button>
              
              <button
                onClick={() => {
                  setAuthTab('signup');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`flex-1 py-3 text-xs font-extrabold flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
                  authTab === 'signup' 
                    ? 'border-[#4299e1] text-[#1a365d] dark:text-blue-400 bg-white dark:bg-slate-900' 
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/50'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Register Custom Profile</span>
              </button>
            </div>

            {/* ERROR AND SUCCESS NOTIFIERS */}
            <div className="px-6 pt-4 space-y-2">
              {errorMsg && (
                <div className="p-3 text-[11px] font-bold text-red-750 bg-red-50 border border-red-150 rounded-lg text-left">
                  ✖ {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="p-3 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-150 rounded-lg text-left">
                  ✓ {successMsg}
                </div>
              )}
            </div>

            {/* TAB PANELS CONTAINER */}
            <div className="p-6 text-left">
              
              {/* TAB 1: SIGN IN */}
              {authTab === 'signin' && (
                <div className="space-y-4 animate-in fade-in duration-200">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Registered Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. tourist2@gmail.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-lg pl-10 pr-4 py-2 text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleSignIn(loginEmail)}
                    disabled={isLoading}
                    className="w-full bg-[#1a365d] hover:bg-[#142b4a] text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 shadow transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>Secure Sign In</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {/* QUICK ACCESS ACCOUNTS FOR EFFORTLESS TESTING SENSE */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2.5">
                    <span className="block text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">Quick click simulation profiles</span>
                    <div className="flex flex-col gap-1.5">
                      
                      <button
                        onClick={() => {
                          setLoginEmail('gireeshggireeshg446@gmail.com');
                          handleSignIn('gireeshggireeshg446@gmail.com');
                        }}
                        className="w-full text-left p-2 rounded-lg border border-slate-100 dark:border-slate-800 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-950 flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">Gireesh Kumar</p>
                          <p className="text-[10px] text-slate-400 font-mono">gireeshggireeshg446@gmail.com • Tourist</p>
                        </div>
                        <span className="text-[9px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border border-emerald-100 dark:border-emerald-900 rounded px-1.5 py-0.5 font-bold">Standard</span>
                      </button>

                      <button
                        onClick={() => {
                          setLoginEmail('admin@tourism.org');
                          handleSignIn('admin@tourism.org');
                        }}
                        className="w-full text-left p-2 rounded-lg border border-slate-100 dark:border-slate-800 hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-950 flex items-center justify-between text-xs transition-colors cursor-pointer"
                      >
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">Administrator</p>
                          <p className="text-[10px] text-slate-400 font-mono">admin@tourism.org • Admin Panel access</p>
                        </div>
                        <span className="text-[9px] bg-[#4299e1]/10 text-[#4299e1] border border-blue-100 dark:border-blue-900 rounded px-1.5 py-0.5 font-bold">Manager</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: REGISTER PROFILE */}
              {authTab === 'signup' && (
                <form onSubmit={handleSignUp} className="space-y-3.5 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Your Name</label>
                      <input
                        type="text"
                        required
                        placeholder="John Doe"
                        value={regForm.name}
                        onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Email ID</label>
                      <input
                        type="email"
                        required
                        placeholder="john@example.com"
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Age Profile</label>
                      <div className="grid grid-cols-3 gap-1 bg-slate-50 dark:bg-slate-950 p-1 border dark:border-slate-800 rounded-lg">
                        {(['Senior', 'Adult', 'Youth'] as const).map(group => (
                          <button
                            key={group}
                            type="button"
                            onClick={() => setRegForm({ ...regForm, age_group: group })}
                            className={`py-1 text-[10px] font-bold rounded cursor-pointer ${
                              regForm.age_group === group
                                ? 'bg-[#4299e1] text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-150 dark:hover:bg-slate-900'
                            }`}
                          >
                            {group}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">Travel Budget</label>
                      <div className="grid grid-cols-3 gap-1 bg-slate-50 dark:bg-slate-950 p-1 border dark:border-slate-800 rounded-lg">
                        {(['Low', 'Medium', 'High'] as const).map(b => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setRegForm({ ...regForm, budget: b })}
                            className={`py-1 text-[10px] font-bold rounded cursor-pointer ${
                              regForm.budget === b
                                ? 'bg-[#4299e1] text-white shadow-xs'
                                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-150 dark:hover:bg-slate-900'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SELECTABLE CHECKBOXES FOR ACCESSIBILITY SUPPORT CARRIER */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                      Select custom physical / cognitive requirements
                    </label>
                    <div className="border dark:border-slate-800 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-950/20 max-h-40 overflow-y-auto space-y-2">
                      {[
                        { key: 'wheelchair_access', label: 'Wheelchair Support & Wide Paths' },
                        { key: 'ramp_availability', label: 'Smooth Ramps & Low Inclines' },
                        { key: 'braille_support', label: 'Braille tactile signboards' },
                        { key: 'audio_guide', label: 'Assistive Spoken Audio Directory' },
                        { key: 'accessible_toilet', label: 'Toilets with Grab rails handles' },
                        { key: 'sign_language_support', label: 'Sign Language interpreter assist' },
                        { key: 'parking_availability', label: 'Near-entrance Reserved Parking' }
                      ].map((item) => {
                        const active = regForm.accessibility_needs.includes(item.key);
                        return (
                          <div 
                            key={item.key} 
                            onClick={() => toggleAccessibilityNeed(item.key)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border cursor-pointer text-xs transition-all ${
                              active 
                                ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-900 text-blue-800 dark:text-blue-200 font-bold' 
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex-1 text-xs">{item.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-[#1a365d] hover:bg-[#142b4a] text-white py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1 shadow transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>Register SQLite Profile & Login</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              )}

              {/* OPTION 3: INSTANT GUEST PASS WITH SINGLE CLICK */}
              <div className="relative my-4 flex items-center justify-center">
                <span className="absolute bg-white dark:bg-slate-900 px-3 text-slate-400 font-mono text-[9px] uppercase tracking-widest">Or click below</span>
                <div className="w-full border-t border-slate-100 dark:border-slate-800" />
              </div>

              <button
                onClick={handleGuestEntry}
                disabled={isLoading}
                className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 py-2 rounded-lg text-xs font-bold block text-center transition-colors shadow-sm border border-slate-250 dark:border-slate-700 cursor-pointer"
              >
                Continue instantly as Guest Traveler
              </button>

            </div>
          </div>
        </div>
      </main>

      {/* STYLISH FOOTER */}
      <footer className="py-4 border-t border-slate-200/50 dark:border-slate-800 text-center text-[10px] font-mono text-slate-400 bg-white/30 dark:bg-slate-900/10">
        <p>Built with React 19 • Tailwind v4 • SQLite Session Store • Gemini-3.5-Flash integration</p>
      </footer>
    </div>
  );
}
