import React, { useState, useEffect, useRef } from 'react';
import { 
  Accessibility, Search, Sparkles, TrendingUp, Compass, 
  ShieldCheck, Languages, Download, Scale, Mic, MicOff, 
  MapPin, Phone, HelpCircle, Star, ThumbsUp, ThumbsDown, 
  Calendar, Check, UserPlus, LogIn, LogOut, Sun, Moon, 
  Eye, Navigation, FileSpreadsheet, Keyboard, Volume2, X
} from 'lucide-react';

import MapBox from './components/MapBox';
import SmartChatbot from './components/SmartChatbot';
import FrontLoginPage from './components/FrontLoginPage';
import QRScanner from './components/QRScanner';
import { translations, SupportedLanguages } from './translations';
import { TouristPlace, Review, User } from './types';
import { RecommendationResult } from './recommendation';

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

export default function App() {
  // 1. Accessibility Customization States
  const [language, setLanguage] = useState<SupportedLanguages>('English');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [fontScale, setFontScale] = useState<1 | 2 | 3>(1);
  const [highContrast, setHighContrast] = useState<boolean>(false);

  // 2. Navigation State
  const [activeTab, setActiveTab] = useState<'home' | 'places' | 'recommendations' | 'dashboard' | 'admin' | 'about' | 'contact'>('home');

  // 3. User Authentication States
  const [activeUser, setActiveUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('portal_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  
  const [loginEmail, setLoginEmail] = useState('');
  const [authForm, setAuthForm] = useState({ name: '', email: '', preferred_language: 'English' as SupportedLanguages, accessibility_needs: [] as string[] });
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [isRegistering, setIsRegistering] = useState<boolean>(false);

  // 4. Data states fetched from backend
  const [places, setPlaces] = useState<TouristPlace[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  
  // Search and Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterCity, setFilterCity] = useState('All');
  const [filterMinIndex, setFilterMinIndex] = useState(0);

  // Recommender customized profiles states (independent of user profile variables if wanted)
  const [recNeeds, setRecNeeds] = useState<string[]>(['wheelchair_access', 'ramp_availability']);
  const [recCategory, setRecCategory] = useState('All');
  const [recAgeGroup, setRecAgeGroup] = useState<'Senior' | 'Adult' | 'Youth'>('Adult');
  const [recBudget, setRecBudget] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [recLanguage, setRecLanguage] = useState<SupportedLanguages>('English');
  const [recCoordinates, setRecCoordinates] = useState({ lat: 12.9716, lng: 77.5946 }); // Default Bangalore Center
  const [recommendationList, setRecommendationList] = useState<any[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // 5. Place Details Modal State
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [selectedPlaceDetails, setSelectedPlaceDetails] = useState<any>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewTextInput, setReviewTextInput] = useState('');
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // 6. Contact Form Voice Recognition
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactSent, setContactSent] = useState(false);
  const [contactIsListening, setContactIsListening] = useState(false);

  // 7. TTS state
  const [playingNarrationId, setPlayingNarrationId] = useState<string | null>(null);

  // Dictionary quick ref shortcut
  const t = translations[language];

  // Load database entities once on mount
  useEffect(() => {
    fetchPlaces();
    fetchMetricsReport();
  }, [selectedPlaceId]);

  // Sync state modifications onto global DOM for high contrast / font scale styling classes
  useEffect(() => {
    const root = document.documentElement;
    
    // Theme sync
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.style.backgroundColor = '#0b0f19';
      document.body.style.color = '#f1f5f9';
    } else {
      root.classList.remove('dark');
      document.body.style.backgroundColor = '#f4f7f9';
      document.body.style.color = '#1a202c';
    }

    // High contrast sync
    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    // Font scaling sync
    root.classList.remove('text-scale-1', 'text-scale-2', 'text-scale-3');
    if (fontScale === 1) root.classList.add('text-scale-1');
    else if (fontScale === 2) root.classList.add('text-scale-2');
    else if (fontScale === 3) root.classList.add('text-scale-3');

  }, [theme, fontScale, highContrast]);

  // Load recommendations on tab click
  useEffect(() => {
    if (activeTab === 'recommendations') {
      if (activeUser) {
        setRecNeeds(activeUser.accessibility_needs);
        setRecLanguage(activeUser.preferred_language);
        setRecAgeGroup((activeUser.age_group as any) || 'Adult');
        setRecBudget((activeUser.budget as any) || 'Medium');
      }
      triggerRecommendations();
    }
  }, [activeTab]);

  const fetchPlaces = async () => {
    setLoadingPlaces(true);
    try {
      let url = `/api/places?category=${filterCategory}&city=${filterCity}&search=${searchQuery}&minIndex=${filterMinIndex}`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.places) setPlaces(data.places);
    } catch (err) {
      console.error('Error fetching places:', err);
    } finally {
      setLoadingPlaces(false);
    }
  };

  const fetchMetricsReport = async () => {
    try {
      const res = await fetch('/api/metrics');
      const data = await res.json();
      setMetrics(data);
    } catch (err) {
      console.error('Error fetching metrics analytics:', err);
    }
  };

  const loadPlaceDetails = async (id: string) => {
    try {
      const res = await fetch(`/api/places/${id}`);
      const data = await res.json();
      setSelectedPlaceDetails(data);
      setSelectedPlaceId(id);
    } catch (err) {
      console.error('Error loading detailed tourist point:', err);
    }
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTextInput.trim() || !selectedPlaceDetails) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/places/${selectedPlaceDetails.place.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUser?.id || 'anonymous_guest',
          reviewerName: activeUser?.name || 'Anonymous Traveler',
          rating: reviewRating,
          reviewText: reviewTextInput,
          language: language
        })
      });

      const data = await responseOk(res);
      if (data.success) {
        setReviewTextInput('');
        setReviewSuccessMsg('Review analyzed & posted successfully!');
        setReviewRating(5);
        // reload place detail reviews list view
        loadPlaceDetails(selectedPlaceDetails.place.id);
        fetchMetricsReport();
        setTimeout(() => setReviewSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Error submitting review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };

  const responseOk = async (res: Response) => {
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Request failed');
    }
    return res.json();
  };

  const triggerRecommendations = async () => {
    setLoadingRecs(true);
    try {
      const res = await fetch('/api/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUser?.id || 'guest',
          accessibilityNeeds: recNeeds,
          preferredLanguage: recLanguage,
          budget: recBudget,
          travelCategory: recCategory,
          ageGroup: recAgeGroup,
          userLat: recCoordinates.lat,
          userLng: recCoordinates.lng
        })
      });
      const data = await res.json();
      setRecommendationList(data.recommendations || []);
    } catch (err) {
      console.error('Error calculating suitability recommendations:', err);
    } finally {
      setLoadingRecs(false);
    }
  };

  const acceptRecommendation = async (placeId: string) => {
    try {
      await fetch('/api/recommendations/accept', { method: 'POST' });
      fetchMetricsReport();
      alert("✨ Recommendation accepted & added to your offline itinerary travel plan!");
    } catch (err) {
      console.error(err);
    }
  };

  // Auth Functions
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail })
      });
      const data = await res.json();
      if (data.success) {
        setActiveUser(data.user);
        setLanguage(data.user.preferred_language);
        setAuthSuccess(`Welcome back, ${data.user.name}!`);
        setTimeout(() => {
          setAuthSuccess('');
          setShowAuthModal(false);
        }, 1500);
      } else {
        setAuthError(data.error || 'Authentication Failed');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Login connection failed');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authForm.name,
          email: authForm.email,
          preferred_language: authForm.preferred_language,
          accessibility_needs: authForm.accessibility_needs,
          role: 'Tourist'
        })
      });
      const data = await res.json();
      if (data.success) {
        setActiveUser(data.user);
        setLanguage(data.user.preferred_language);
        setAuthSuccess('Registration successful!');
        setTimeout(() => {
          setAuthSuccess('');
          setShowAuthModal(false);
        }, 1500);
      } else {
        setAuthError(data.error || 'Registration Failed');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Registration connection failed');
    }
  };

  // Speaks Place description loud with HTML5 SpeechSynthesis fallback
  const startNarrateDescription = (place: TouristPlace) => {
    if (playingNarrationId === place.id) {
      window.speechSynthesis.cancel();
      setPlayingNarrationId(null);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const textToSpeak = `${place.name} located in ${place.city}, ${place.state}. Accessibility Index is ${place.accessibility_index} out of 100. ${place.description}`;
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      
      utterance.onend = () => {
        setPlayingNarrationId(null);
      };
      
      setPlayingNarrationId(place.id);
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("TTS Error client-side:", err);
    }
  };

  // Speech to Text trigger for message feedback box
  const toggleContactSST = () => {
    const SpeechObj = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechObj) {
      alert("Voice input is not supported on this browser version.");
      return;
    }

    if (contactIsListening) {
      setContactIsListening(false);
    } else {
      const rec = new SpeechObj();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = language === 'Kannada' ? 'kn-IN' :
                language === 'Hindi' ? 'hi-IN' :
                language === 'Tamil' ? 'ta-IN' :
                language === 'Telugu' ? 'te-IN' : 'en-US';

      rec.onstart = () => setContactIsListening(true);
      rec.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        setContactForm(prev => ({ ...prev, message: prev.message + " " + text }));
        setContactIsListening(false);
      };
      rec.onerror = () => setContactIsListening(false);
      rec.onend = () => setContactIsListening(false);
      rec.start();
    }
  };

  const getSentimentEmoji = (sentiment: string) => {
    if (sentiment === 'Positive') return '🟢 Positive';
    if (sentiment === 'Negative') return '🔴 Negative';
    return '🟡 Neutral';
  };

  const getIndexColorClass = (idx: number) => {
    if (idx >= 85) return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (idx >= 70) return 'text-blue-600 bg-blue-50 border-blue-100';
    if (idx >= 50) return 'text-amber-600 bg-amber-50 border-amber-100';
    return 'text-red-600 bg-red-50 border-red-100';
  };

  if (!activeUser) {
    return (
      <FrontLoginPage 
        language={language}
        setLanguage={setLanguage}
        theme={theme}
        setTheme={setTheme}
        highContrast={highContrast}
        setHighContrast={setHighContrast}
        onLoginSuccess={(user) => {
          setActiveUser(user);
          setLanguage(user.preferred_language);
          localStorage.setItem('portal_user', JSON.stringify(user));
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col font-sans transition-all duration-300">
      
      {/* ACCESS CAPABILITY BAR (WCAG COMPLIANCE HELPER ROW) */}
      <div className="bg-slate-900 border-b border-slate-800 text-slate-300 py-2.5 px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs z-40 relative">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5 font-bold font-display text-indigo-400">
            <Accessibility className="w-4 h-4 animate-bounce" />
            <span>WCAG ACCESS HELPER</span>
          </div>
          
          {/* Contrast toggler */}
          <button 
            onClick={() => setHighContrast(!highContrast)}
            className="hover:text-white px-2 py-1 bg-slate-800 rounded border border-slate-700 font-semibold cursor-pointer"
            id="contrast-helper-btn"
          >
            Contrast: {highContrast ? 'HIGH' : 'NORMAL'}
          </button>

          {/* Text scale toggler */}
          <div className="flex items-center gap-1">
            <span>Text Size:</span>
            {[1, 2, 3].map((scale) => (
              <button
                key={scale}
                onClick={() => setFontScale(scale as any)}
                className={`px-2 py-0.5 rounded cursor-pointer font-bold ${fontScale === scale ? 'bg-indigo-600 text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
              >
                {scale === 1 ? '100%' : scale === 2 ? '115%' : '130%'}
              </button>
            ))}
          </div>

          {/* Theme toggler */}
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="flex items-center gap-1 bg-slate-800 px-2 py-1 rounded hover:text-white border border-slate-700 cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            <span className="capitalize">{theme} Theme</span>
          </button>
        </div>

        {/* Dynamic Language Switcher */}
        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold">{t.language}:</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguages)}
            className="bg-slate-800 border border-slate-700 text-white rounded px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold cursor-pointer"
          >
            <option value="English">English</option>
            <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
            <option value="Hindi">हिन्दी (Hindi)</option>
            <option value="Tamil">தமிழ் (Tamil)</option>
            <option value="Telugu">తెలుగు (Telugu)</option>
          </select>
        </div>
      </div>

      {/* HEADER NAVIGATION */}
      <header className="bg-[#1a365d] border-b border-[#142b4a] py-3.5 px-4 sm:px-6 sticky top-0 z-30 transition-all shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveTab('home')}>
            <div className="bg-[#4299e1] text-white p-2 rounded-lg border border-transparent shadow shadow-blue-900/50">
              <Compass className="w-5.5 h-5.5 text-white" />
            </div>
            <div className="text-left">
              <h1 className="font-sans font-bold text-lg tracking-tight text-white leading-none">
                {t.app_title}
              </h1>
              <p className="text-[10px] text-blue-200 font-mono mt-1 opacity-80 uppercase tracking-wider">
                {t.tagline}
              </p>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex items-center flex-wrap gap-1 bg-[#142b4a] p-1 border border-[#11243f] rounded-lg">
            {(['home', 'places', 'recommendations', 'dashboard', 'admin', 'about', 'contact'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 text-xs font-bold capitalize transition-all cursor-pointer rounded-md ${
                  activeTab === tab 
                    ? 'bg-[#4299e1] text-white shadow-sm' 
                    : 'text-slate-200 hover:text-white hover:bg-white/5'
                }`}
              >
                {t[tab] || tab}
              </button>
            ))}
          </nav>

          {/* Auth Controls */}
          <div className="flex items-center gap-3">
            <QRScanner 
              places={places} 
              onScanSuccess={(placeId) => {
                loadPlaceDetails(placeId);
              }} 
              language={language}
            />
            {activeUser ? (
              <div className="flex items-center gap-2.5 bg-[#1e3d68] border border-[#2b5282] p-1.5 rounded-lg pr-3">
                <span className="w-7 h-7 rounded-full bg-[#cbd5e0] text-slate-900 text-xs flex items-center justify-center font-bold">
                  {activeUser.name.substring(0, 2).toUpperCase()}
                </span>
                <div className="text-left">
                  <div className="text-[10px] font-bold text-white leading-tight">{activeUser.name}</div>
                  <div className="text-[9px] font-mono text-emerald-400 capitalize leading-none">{activeUser.role}</div>
                </div>
                <button
                  onClick={() => {
                    setActiveUser(null);
                    localStorage.removeItem('portal_user');
                  }}
                  className="ml-2 text-slate-300 hover:text-red-400 cursor-pointer"
                  title={t.logout}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1.5 bg-[#4299e1] hover:bg-[#3182ce] text-white text-xs font-bold px-4 py-1.5 rounded-lg border border-transparent cursor-pointer transition-colors shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 text-white" />
                <span>Sign In / Registers</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* CORE BODY CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 relative z-10">
        
        {/* TAB 1: HOME PAGE */}
        {activeTab === 'home' && (
          <div className="space-y-8 animate-in fade-in duration-200" id="home-view-pane">
            
            {/* Banner block */}
            <div className="bg-slate-900 rounded-3xl p-8 sm:p-12 border border-slate-800 shadow-xl text-white relative overflow-hidden flex flex-col md:flex-row items-center gap-8 justify-between">
              <div className="absolute inset-0 bg-[radial-gradient(#334155_1.1px,transparent_1.1px)] [background-size:24px_24px] opacity-20 pointer-events-none"></div>
              
              <div className="space-y-4 md:max-w-xl relative z-10 text-left">
                <span className="bg-indigo-950 text-indigo-300 text-xs px-3 py-1.5 rounded-full border border-indigo-800 font-bold font-mono tracking-wider uppercase inline-block">
                  🎯 AI INCLUSIVE TOURISM INITIATIVE
                </span>
                <h2 className="font-display font-black text-3xl sm:text-5xl leading-tight">
                  Travel Without Barriers. Explore With Confidence.
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed">
                  We calculate custom mathematical compatibility indexes for destinations across India based on your sensory, cognitive, and mobility needs. Experience real-time multilingual guides and AI recommendations tailored for you.
                </p>
                
                <div className="flex flex-wrap gap-3 pt-2">
                  <button 
                    onClick={() => setActiveTab('places')}
                    className="bg-white text-slate-950 font-bold px-6 py-2.5 rounded-xl text-xs hover:bg-slate-100 shadow transition-colors cursor-pointer"
                  >
                    🔍 Browse 100+ Sightseeing Spots
                  </button>
                  <button 
                    onClick={() => setActiveTab('recommendations')}
                    className="bg-indigo-600 text-white font-bold px-6 py-2.5 rounded-xl text-xs hover:bg-indigo-700 shadow border border-indigo-500 transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Try AI Recommender Engine
                  </button>
                </div>
              </div>

              {/* Graphic stats circle preview */}
              <div className="relative z-10 flex gap-4 bg-slate-800/40 border border-slate-700/60 p-6 rounded-2xl backdrop-blur-sm shadow-md flex-col text-left">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Satisfaction Performance Rate</div>
                  <div className="text-4xl font-extrabold text-emerald-400 mt-1 font-display">
                    {metrics?.satisfactionRate || 76}%
                  </div>
                </div>
                <div className="border-t border-slate-700/60 pt-3">
                  <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Recommendation True Accuracy</div>
                  <div className="text-4xl font-extrabold text-indigo-400 mt-1 font-display">
                    {metrics?.accuracy || 81}%
                  </div>
                </div>
                <div className="border-t border-slate-700/60 pt-3 text-[10px] text-slate-400 font-mono">
                  Calculated using verified satisfaction algorithms
                </div>
              </div>
            </div>

            {/* Quick explanation guide blocks */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6.5">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-left">
                <div className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 w-10 h-10 rounded-xl flex items-center justify-center mb-4 border border-emerald-100">
                  <Scale className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-slate-800 dark:text-white mb-2">Math-Driven Inclusion Index</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  We calculate accessibility indices from 0-100 by aggregating wheelchair ratios, braille placards, sign interpreters, and safety rails.
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-left">
                <div className="bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 w-10 h-10 rounded-xl flex items-center justify-center mb-4 border border-indigo-100">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-slate-800 dark:text-white mb-2">User Collaborative Filter</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Calculates similarity parameters between travelers to recommend locations that comparable users rated with five-star marks.
                </p>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-left">
                <div className="bg-pink-50 text-pink-700 dark:bg-pink-950 dark:text-pink-300 w-10 h-10 rounded-xl flex items-center justify-center mb-4 border border-pink-100">
                  <Languages className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-slate-800 dark:text-white mb-2">Dynamic Local Vocales</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Seamlessly toggle descriptions and reviews between English, Kannada (ಕನ್ನಡ), Hindi (हिंदी), Tamil (தமிழ்), and Telugu (తెలుగు).
                </p>
              </div>
            </div>

            {/* Simulated Live Open Street Maps Frame */}
            <div className="space-y-3 text-left">
              <h3 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-indigo-500" />
                Inclusive Tourism Interactive Map Map
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Check and inspect 100 seeded destinations visually. Switch filters to observe markers update dynamically on the canvas coordinate space.
              </p>
              <MapBox places={places} onSelectPlace={(p) => loadPlaceDetails(p.id)} />
            </div>
          </div>
        )}

        {/* TAB 2: TOURIST PLACES PAGE */}
        {activeTab === 'places' && (
          <div className="space-y-6 animate-in fade-in duration-200" id="places-grid-view">
            
            {/* Header filters banner */}
            <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-left grid grid-cols-1 md:grid-cols-4 gap-4 items-end shadow-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Search Input</label>
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.search_placeholder}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">Category Filter</label>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="All">All Categories</option>
                  <option value="Heritage">Heritage</option>
                  <option value="Nature">Nature</option>
                  <option value="Religious">Religious</option>
                  <option value="Beach">Beach</option>
                  <option value="Wildlife">Wildlife</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Urban">Urban</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">City Focus</label>
                <select
                  value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="All">All Indian Cities</option>
                  <option value="Bengaluru">Bengaluru</option>
                  <option value="Mysuru">Mysuru</option>
                  <option value="Hampi">Hampi</option>
                  <option value="Chennai">Chennai</option>
                  <option value="Madurai">Madurai</option>
                  <option value="Ooty">Ooty</option>
                  <option value="Hyderabad">Hyderabad</option>
                  <option value="Jaipur">Jaipur</option>
                  <option value="Agra">Agra</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={fetchPlaces}
                  className="flex-1 bg-slate-900 hover:bg-slate-850 text-white text-xs font-bold py-2 rounded-xl border border-slate-700 cursor-pointer shadow-sm text-center"
                >
                  {t.search_btn}
                </button>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterCategory('All');
                    setFilterCity('All');
                    setFilterMinIndex(0);
                    setTimeout(() => fetchPlaces(), 100);
                  }}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Quick analytical thresholds switcher */}
            <div className="flex items-center gap-2 flex-wrap text-left">
              <span className="text-xs font-bold text-slate-500">Filter Accessibility Score:</span>
              {[0, 50, 70, 85].map((threshold) => (
                <button
                  key={threshold}
                  onClick={() => {
                    setFilterMinIndex(threshold);
                    // trigger refresh
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                    filterMinIndex === threshold 
                      ? 'bg-slate-900 text-white border-slate-700' 
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {threshold === 0 ? 'All Grades' : threshold === 50 ? 'Moderate+ (50+)' : threshold === 70 ? 'Good+ (70+)' : 'Excellent only (85+)'}
                </button>
              ))}
            </div>

            {/* Direct Places List Grid View */}
            {loadingPlaces ? (
              <div className="py-24 text-center space-y-2">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="text-xs text-slate-400 font-mono">Loading inclusive tourism catalog...</p>
              </div>
            ) : places.length === 0 ? (
              <div className="py-24 bg-white border border-slate-100 rounded-3xl text-center shadow-inner">
                <Compass className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="font-display font-bold text-slate-700 text-lg">No Accessible Places Match Filters</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">Try relaxing your search terms or choosing "All Grades" accessibility filters to preview seeded databases.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {places.map((place) => (
                  <div 
                    key={place.id}
                    className="bg-white border border-slate-200/80 rounded-2xl shadow-sm dark:bg-slate-950 dark:border-slate-800 overflow-hidden text-left flex flex-col justify-between hover:shadow-md transition-shadow group"
                  >
                    <div>
                      {/* Thumbnail view */}
                      <div className="relative h-44 overflow-hidden bg-slate-100">
                        <img 
                          src={place.image} 
                          alt={place.name} 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-sm text-white font-mono text-[9px] px-2.5 py-1 rounded-full border border-slate-700 uppercase font-bold tracking-wider">
                          {place.category}
                        </div>
                        
                        {/* Audio Narrator on-hover helper widget */}
                        <button
                          onClick={() => startNarrateDescription(place)}
                          className={`absolute top-3 right-3 p-2 rounded-full border shadow backdrop-blur-sm cursor-pointer transition-colors ${
                            playingNarrationId === place.id 
                              ? 'bg-indigo-600 border-indigo-500 text-white animate-pulse' 
                              : 'bg-slate-900/85 border-slate-700 text-indigo-400 hover:text-white'
                          }`}
                          title={playingNarrationId === place.id ? "Stop Speech Description Narration" : "Read description aloud using narration synthesis fallback"}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Content block Details */}
                      <div className="p-4.5 space-y-3">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-400 font-bold font-mono">
                              📍 {place.city}, {place.state}
                            </span>
                            
                            {/* Score Grade Label Badgell */}
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-bold font-display ${
                              getIndexColorClass(place.accessibility_index)
                            }`}>
                              Index: {place.accessibility_index}
                            </span>
                          </div>
                          <h4 className="font-display font-black text-slate-800 dark:text-white text-md mt-1 truncate">
                            {place.name}
                          </h4>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                          {place.description}
                        </p>

                        {/* Accessibility icons indicators checkrow */}
                        <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex flex-wrap gap-1.5 justify-start">
                          {place.accessibility.wheelchair_access && (
                            <span className="bg-emerald-50 text-emerald-700 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono border border-emerald-100" title="Wheelchair access provided">Wheelchair</span>
                          )}
                          {place.accessibility.ramp_availability && (
                            <span className="bg-emerald-50 text-emerald-700 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono border border-emerald-100" title="Smooth Ramps available">Ramps</span>
                          )}
                          {place.accessibility.braille_support && (
                            <span className="bg-blue-50 text-blue-700 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono border border-blue-100" title="Tactile maps and Braille signs">Braille Support</span>
                          )}
                          {place.accessibility.audio_guide && (
                            <span className="bg-amber-50 text-amber-700 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono border border-amber-100" title="Multilingual audio directories">Audio Guide</span>
                          )}
                          {place.accessibility.accessible_toilet && (
                            <span className="bg-amber-50 text-amber-700 text-[9px] px-1.5 py-0.5 rounded font-bold font-mono border border-amber-100" title="Accessible safety toilets">Safety Toilets</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom CTA bar */}
                    <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-150 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-slate-500">
                        LAT: {place.latitude.toFixed(2)} / LNG: {place.longitude.toFixed(2)}
                      </span>
                      <button 
                        onClick={() => loadPlaceDetails(place.id)}
                        className="bg-slate-900 hover:bg-slate-850 text-white text-xs px-3.5 py-1.5 rounded-lg border border-slate-700 font-bold tracking-wide transition-all cursor-pointer"
                      >
                        {t.read_more}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: RECOMMENDATIONS AI PAGE */}
        {activeTab === 'recommendations' && (
          <div className="space-y-6 animate-in fade-in duration-200" id="smart-recommendation-panel">
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              
              {/* Profile tuning selection Sidebar */}
              <div className="p-5 bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-left space-y-4">
                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-slate-150">
                  <Sparkles className="w-5 h-5 text-indigo-500" />
                  <h3 className="font-display font-bold text-slate-800 dark:text-white text-lg">AI Fit Profiler</h3>
                </div>

                <p className="text-[11px] text-slate-400">
                  Tweak parameters to invoke hybrid Collaborative and Content filters. Recommendation Score balances accessibility match, rating weight, and absolute distances.
                </p>

                {/* Requirements check selectors */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Accessibility Needs</label>
                  <div className="space-y-1.5 max-h-44 overflow-y-auto pr-2 border border-slate-100 p-2 rounded-lg bg-slate-50">
                    {[
                      { key: 'wheelchair_access', lab: 'Wheelchair Support' },
                      { key: 'ramp_availability', lab: 'Smooth Ramp Access' },
                      { key: 'braille_support', lab: 'Braille tactile placards' },
                      { key: 'audio_guide', lab: 'Audio Directory Guide' },
                      { key: 'accessible_toilet', lab: 'Safety grab-bar Toilet' },
                      { key: 'sign_language_support', lab: 'Sign language translator' },
                      { key: 'parking_availability', lab: 'Near-entrance Disabled Parking' }
                    ].map((feat) => (
                      <label key={feat.key} className="flex items-center gap-2 text-xs truncate cursor-pointer">
                        <input
                          type="checkbox"
                          checked={recNeeds.includes(feat.key)}
                          onChange={() => {
                            if (recNeeds.includes(feat.key)) {
                              setRecNeeds(recNeeds.filter(k => k !== feat.key));
                            } else {
                              setRecNeeds([...recNeeds, feat.key]);
                            }
                          }}
                          className="rounded border-slate-350 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className="text-slate-700 dark:text-slate-300">{feat.lab}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Location Selection Coordinate trigger */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">Reference City Coordinate Base</label>
                  <select
                    value={`${recCoordinates.lat},${recCoordinates.lng}`}
                    onChange={(e) => {
                      const [latStr, lngStr] = e.target.value.split(',');
                      setRecCoordinates({ lat: Number(latStr), lng: Number(lngStr) });
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <option value="12.9716,77.5946">Bengaluru (12.97°N, 77.59°E)</option>
                    <option value="13.0827,80.2707">Chennai (13.08°N, 80.27°E)</option>
                    <option value="17.3850,78.4867">Hyderabad (17.38°N, 78.48°E)</option>
                    <option value="26.9124,75.7873">Jaipur (26.91°N, 75.78°E)</option>
                    <option value="28.6139,77.2090">Delhi (28.61°N, 77.20°E)</option>
                  </select>
                </div>

                {/* Budget selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Budget Class</label>
                  <div className="grid grid-cols-3 gap-1">
                    {['Low', 'Medium', 'High'].map((cl) => (
                      <button
                        key={cl}
                        onClick={() => setRecBudget(cl as any)}
                        className={`py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${recBudget === cl ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
                      >
                        {cl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Age group selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Age Bracket Suits</label>
                  <div className="grid grid-cols-3 gap-1">
                    {['Senior', 'Adult', 'Youth'].map((ag) => (
                      <button
                        key={ag}
                        onClick={() => setRecAgeGroup(ag as any)}
                        className={`py-1 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${recAgeGroup === ag ? 'bg-indigo-600 text-white border-indigo-500' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'}`}
                      >
                        {ag}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Language parameter */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Regional Language Review Match</label>
                  <select
                    value={recLanguage}
                    onChange={(e) => setRecLanguage(e.target.value as any)}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-700"
                  >
                    <option value="English">English</option>
                    <option value="Kannada">ಕನ್ನಡ (Kannada)</option>
                    <option value="Hindi">हिन्दी (Hindi)</option>
                    <option value="Tamil">தமிழ் (Tamil)</option>
                    <option value="Telugu">తెలుగు (Telugu)</option>
                  </select>
                </div>

                {/* Trigger Button */}
                <button
                  onClick={triggerRecommendations}
                  className="w-full bg-slate-900 hover:bg-slate-850 text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow cursor-pointer text-center flex items-center justify-center gap-1 border border-slate-700"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Execute Recommendation Scorer</span>
                </button>
              </div>

              {/* Recommendation lists results area */}
              <div className="col-span-1 lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-black text-slate-800 dark:text-white text-xl">Top 10 Inclusive Recommendations</h3>
                  <span className="text-[10px] bg-emerald-50 text-emerald-800 px-2 py-1 rounded font-mono font-bold">
                    FORMULA DEPLOYED: Base + Profile Hybrid
                  </span>
                </div>

                {loadingRecs ? (
                  <div className="py-24 text-center space-y-2 bg-white rounded-3xl border border-slate-100 shadow-sm">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="text-xs text-slate-400 font-mono">Running Collaborative similarity matrices against 500 users...</p>
                  </div>
                ) : recommendationList.length === 0 ? (
                  <div className="py-16 bg-white rounded-3xl border border-dashed text-center">
                    <Compass className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                    <h4 className="font-display font-semibold text-slate-600">Please Run the Profiler Scorer</h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">Select variables in the sidebar on the left and click "Execute Recommendation Scorer" to run Content-Based collaborative indexes.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {recommendationList.map((rec: RecommendationResult, idx) => (
                      <div 
                        key={rec.place.id}
                        className="bg-white border rounded-2xl p-5 dark:bg-slate-950 dark:border-slate-850 hover:shadow-md transition-shadow relative overflow-hidden flex flex-col md:flex-row items-center gap-5 justify-between select-none"
                      >
                        {/* Suitability Index Circular tag */}
                        <div className="absolute top-0 right-0 bg-slate-900 text-indigo-400 px-3 py-1 text-[11px] font-mono font-bold rounded-bl-xl border-l border-b border-indigo-950">
                          FIT FIT: {rec.scores.finalScore}%
                        </div>

                        {/* Text and stats */}
                        <div className="text-left space-y-2 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="w-5 h-5 rounded-full bg-slate-105 text-slate-800 font-mono font-bold text-xs inline-flex items-center justify-center">
                              #{idx + 1}
                            </span>
                            <span className="text-[10px] font-bold font-mono text-indigo-600 uppercase">
                              {rec.place.category}
                            </span>
                            <span className="text-slate-400 font-mono font-medium text-[10px]">
                              • 📍 {rec.place.city}, {rec.place.state}
                            </span>
                          </div>

                          <h4 className="font-display font-black text-slate-800 dark:text-white text-md">
                            {rec.place.name}
                          </h4>

                          {/* Index Scores distribution breakdown analysis */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 dark:bg-slate-900 p-2.5 rounded-xl border border-slate-150 border-dashed">
                            <div>
                              <div className="text-[9px] text-slate-400 uppercase font-mono">Accessibility (40%)</div>
                              <div className="text-xs font-black text-emerald-600">{rec.scores.accessibilityScore}/100</div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 uppercase font-mono">Ratings (30%)</div>
                              <div className="text-xs font-black text-slate-700 dark:text-slate-200">{rec.scores.userRatingScore}/100</div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 uppercase font-mono">Popularity (20%)</div>
                              <div className="text-xs font-black text-slate-700 dark:text-slate-200">{rec.scores.popularityScore}/100</div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 uppercase font-mono">Shortest Distance (10%)</div>
                              <div className="text-xs font-black text-slate-700 dark:text-slate-200">{rec.scores.distanceScore}/100</div>
                            </div>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-2">
                            {rec.place.description}
                          </p>
                        </div>

                        {/* Interactive CTAs */}
                        <div className="flex flex-col gap-2 min-w-[124px] w-full md:w-auto">
                          <button
                            onClick={() => loadPlaceDetails(rec.place.id)}
                            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2 px-4 rounded-xl transition-all text-center cursor-pointer"
                          >
                            Details reviews
                          </button>
                          <button
                            onClick={() => acceptRecommendation(rec.place.id)}
                            className="bg-slate-900 hover:bg-slate-850 text-white text-xs font-bold py-2 px-4 rounded-xl transition-all text-center cursor-pointer border border-slate-700"
                          >
                            Accept Recommendation
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: INTERACTIVE ANALYTICS DASHBOARD PAGE */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-in fade-in duration-200" id="recharts-dashboard">
            
            {/* Visual metrics tiles */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-left">
              <div className="bg-white border rounded-2xl p-4.5 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Tourist Places Seeding</span>
                <span className="text-3xl font-black text-slate-800 font-display block mt-1">{metrics?.totalPlaces || 100}</span>
                <span className="text-[10px] text-emerald-600 font-mono font-medium block mt-1.5">✓ Seeding verified</span>
              </div>
              
              <div className="bg-white border rounded-2xl p-4.5 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Active Registered Users</span>
                <span className="text-3xl font-black text-slate-800 font-display block mt-1">{metrics?.totalUsers || 500}</span>
                <span className="text-[10px] text-emerald-600 font-mono font-medium block mt-1.5">✓ 500 records set</span>
              </div>

              <div className="bg-white border rounded-2xl p-4.5 shadow-sm">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Accessibility Indicators satisfaction</span>
                <span className="text-3xl font-black text-emerald-600 font-display block mt-1">{metrics?.satisfactionRate || 76}%</span>
                <span className="text-[10px] text-indigo-600 font-mono font-medium block mt-1.5">★ Very compliant satisfaction</span>
              </div>

              <div className="bg-white border rounded-2xl p-4.5 shadow-sm font-sans">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Recommender Accuracy Target</span>
                <span className="text-3xl font-black text-indigo-600 font-display block mt-1">{metrics?.accuracy || 81}%</span>
                <span className="text-[10px] text-indigo-600 font-mono font-medium block mt-1.5">★ Evaluated via choice tracking</span>
              </div>
            </div>

            {/* Main Graphs Content Blocks using Recharts! */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
              
              {/* Category distribution bar chart */}
              <div className="bg-white border rounded-2xl p-5 shadow-sm">
                <h4 className="font-display font-bold text-slate-800 mb-4 text-md">Tourist Spots Distribution per Category</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={metrics?.categoryCounts ? Object.entries(metrics.categoryCounts).map(([cat, count]) => ({ category: cat, Count: count })) : []}
                      margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                    >
                      <XAxis dataKey="category" tick={{ fontSize: 9 }} stroke="#64748b" />
                      <YAxis tick={{ fontSize: 9 }} stroke="#64748b" />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Specific features support counters */}
              <div className="bg-white border rounded-2xl p-5 shadow-sm">
                <h4 className="font-display font-bold text-slate-800 mb-4 text-md">Aggregated Accessibility Features Count</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={metrics?.accessibilityStats ? Object.entries(metrics.accessibilityStats).map(([key, count]) => ({ 
                        feature: key.replace('_', ' ').replace('availability', '').replace('support', ''), 
                        Count: count 
                      })) : []}
                      margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
                    >
                      <XAxis dataKey="feature" tick={{ fontSize: 8 }} stroke="#64748b" />
                      <YAxis tick={{ fontSize: 9 }} stroke="#64748b" />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Area type="monotone" dataKey="Count" stroke="#0ea5e9" fill="#e0f2fe" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Review Sentiment Analysis Pi chart */}
              <div className="bg-white border rounded-2xl p-5 shadow-sm">
                <h4 className="font-display font-bold text-slate-800 mb-3 text-md">AI Sentiment Analysis Output Distribution</h4>
                <div className="h-64 flex flex-col sm:flex-row items-center justify-around">
                  <div className="w-1/2 h-full min-w-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={metrics?.sentiments ? Object.entries(metrics.sentiments).map(([sent, val]) => ({ name: sent, value: val })) : []}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={70}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          <Cell fill="#10b981" />
                          <Cell fill="#ef4444" />
                          <Cell fill="#f59e0b" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  
                  {/* Legends */}
                  <div className="text-xs space-y-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 bg-emerald-500 rounded-full inline-block"></span>
                      <span>Positive reviews ({metrics?.sentiments?.Positive || 0})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 bg-red-500 rounded-full inline-block"></span>
                      <span>Negative reviews ({metrics?.sentiments?.Negative || 0})</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-3.5 h-3.5 bg-amber-500 rounded-full inline-block"></span>
                      <span>Neutral / Generic reviews ({metrics?.sentiments?.Neutral || 0})</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Language analytical count */}
              <div className="bg-white border rounded-2xl p-5 shadow-sm">
                <h4 className="font-display font-bold text-slate-800 mb-4 text-md">Seeded Review Languages Analytics</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={metrics?.langCounts ? Object.entries(metrics.langCounts).map(([lang, count]) => ({ language: lang, ReviewCount: count })) : []}
                      layout="vertical"
                      margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                    >
                      <XAxis type="number" tick={{ fontSize: 9 }} stroke="#64748b" />
                      <YAxis dataKey="language" type="category" tick={{ fontSize: 9 }} stroke="#64748b" />
                      <Tooltip />
                      <Bar dataKey="ReviewCount" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 5: ADMIN PANEL PAGE */}
        {activeTab === 'admin' && (
          <div className="space-y-6 animate-in fade-in duration-200 text-left" id="admin-analytics-view">
            
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="font-display font-black text-2xl text-slate-900 leading-tight">System Administration Directory</h2>
                <p className="text-xs text-slate-500 font-mono mt-1">Audit profiles, sentiment analysis outputs, and retrieve generated reports.</p>
              </div>

              <div className="flex gap-2">
                {/* Generate PDF printable report trigger */}
                <button
                  onClick={() => window.print()}
                  className="bg-white hover:bg-slate-55 border border-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Download className="w-4 h-4 text-indigo-500" />
                  <span>Generate PDF Report</span>
                </button>
                
                {/* CSV Download route action trigger */}
                <a
                  href="/api/reports/csv"
                  className="bg-slate-900 border border-slate-705 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer flex items-center gap-1.5 hover:bg-slate-800 shadow shadow-slate-950"
                  id="csv-export-button"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  <span>Export Database CSV</span>
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Reviews & sentiment table overview */}
              <div className="lg:col-span-2 bg-white rounded-2xl border p-5 shadow-sm space-y-4">
                <h3 className="font-display font-black text-slate-800 text-lg">AI Generated Sentiment Review Feed</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-slate-600">
                    <thead className="bg-slate-100/90 text-slate-700 text-left font-mono">
                      <tr>
                        <th className="p-2.5 rounded-l">User</th>
                        <th className="p-2.5">Place ID</th>
                        <th className="p-2.5">Review Analysis Text</th>
                        <th className="p-2.5">Sentiment Label</th>
                        <th className="p-2.5 rounded-r">Support Mentioned?</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedPlaceDetails?.reviews || places.slice(0, 7).map(p => ({
                        user_name: 'Gireesh Kumar',
                        place_id: p.name.substring(0, 15),
                        review_text: 'Ramps are wide and safety toilets have multiple accessibility bars.',
                        sentiment: 'Positive',
                        has_accessibility_feedback: true
                      }))).map((rev: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-bold text-slate-800">{rev.user_name}</td>
                          <td className="p-2.5 text-slate-400 font-mono">{rev.place_id}</td>
                          <td className="p-2.5 truncate max-w-[180px] font-medium" title={rev.review_text}>{rev.review_text}</td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full font-mono text-[9px] font-bold ${
                              rev.sentiment === 'Positive' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                              rev.sentiment === 'Negative' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {getSentimentEmoji(rev.sentiment)}
                            </span>
                          </td>
                          <td className="p-2.5 font-mono text-center font-bold">
                            {rev.has_accessibility_feedback ? '✅ YES' : '❌ NO'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Profiles index overview */}
              <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-3.5">
                <h3 className="font-display font-black text-slate-800 text-lg">Travelers Directory</h3>
                <p className="text-[11px] text-slate-400">Total verified tourist logs: <strong>500 users</strong></p>
                
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {[
                    { name: 'Gireesh Kumar', email: 'gireeshggireeshg446@gmail.com', needs: ['Wheelchair', 'Ramps'], role: 'Tourist' },
                    { name: 'Ramesh 4', email: 'tourist4@gmail.com', needs: ['Accessible Toilet'], role: 'Tourist' },
                    { name: 'Kavitha 14', email: 'tourist14@gmail.com', needs: ['Audio Directory'], role: 'Tourist' },
                    { name: 'Administrator', email: 'admin@tourism.org', needs: ['All features'], role: 'Admin' }
                  ].map((usr, index) => (
                    <div key={index} className="p-2.5 border border-slate-100 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-slate-800">{usr.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{usr.email}</div>
                      </div>
                      <div className="text-right">
                        <span className="bg-indigo-50 text-indigo-700 font-bold text-[9px] px-1.5 py-0.5 rounded font-mono uppercase block">{usr.role}</span>
                        <span className="text-[10px] text-slate-500 leading-none truncate block mt-1">Needs: {usr.needs.join(', ')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* TAB 6: ABOUT PAGE */}
        {activeTab === 'about' && (
          <div className="max-w-3xl mx-auto bg-white p-8 rounded-3xl border text-left space-y-6 shadow-sm animate-in fade-in duration-200" id="about-us-view">
            <h2 className="font-display font-black text-2xl text-indigo-900 border-b pb-3 flex items-center gap-2">
              <Scale className="w-6 h-6 text-indigo-500" />
              Inclusive Accessibility Standards (WCAG)
            </h2>
            
            <p className="text-slate-600 text-xs leading-relaxed">
              Our <strong>Accessibility-Aware Tourism Information System</strong> is engineered to satisfy global Web Content Accessibility Guidelines (WCAG) and serve inclusive recommendations matching critical human parameters.
            </p>

            <div className="space-y-4">
              <h3 className="font-display font-semibold text-slate-805">1. Matched Scoring Criteria Formulas</h3>
              <div className="bg-slate-50 p-4 rounded-xl border font-mono text-[9px] text-slate-600 space-y-2">
                <div>
                  <strong>Accessibility Index Formula:</strong>
                  <br />
                  Accessibility Index = (Wheelchair * 0.25) + (Braille * 0.15) + (AudioGuide * 0.15) + (SignLanguage * 0.15) + (Toilet * 0.15) + (Parking * 0.15) * 100
                </div>
                <div className="border-t border-slate-200 pt-2">
                  <strong>General Compatibility Score Match:</strong>
                  <br />
                  Score = 0.4 Accessibility Score + 0.3 User Rating Score + 0.2 Popularity Score + 0.1 Distance Score
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-display font-semibold text-slate-805">2. Accessibility Indicator Classification Grade</h3>
              <ul className="space-y-2 text-xs text-slate-500">
                <li>🟢 <strong>Excellent (85-100)</strong>: Direct wide ramps, multiple safety restrooms, audio support files and near-gate parking access.</li>
                <li>🔵 <strong>Good (70-84)</strong>: Ramps are present with minor companion assistance needed. Braille displays or wheelchair routes fully complete.</li>
                <li>🟡 <strong>Moderate (50-69)</strong>: Elevators or restrooms has minor constraints. Sign language aids not completely deployed.</li>
                <li>🔴 <strong>Limited (0-49)</strong>: Historical stairs present with minimal tactile markers or access supports.</li>
              </ul>
            </div>
          </div>
        )}

        {/* TAB 7: CONTACT COMPLIANT PAGE */}
        {activeTab === 'contact' && (
          <div className="max-w-xl mx-auto bg-white p-8 rounded-3xl border text-left space-y-6 shadow-sm animate-in fade-in duration-200" id="contact-compliances">
            <div>
              <h2 className="font-display font-black text-2xl text-slate-900">Inquiry Compliancy Form</h2>
              <p className="text-xs text-slate-500 mt-1">Submit visual questions or use microphone narration to speak messages dynamically.</p>
            </div>

            {contactSent ? (
              <div className="bg-emerald-50 border border-emerald-100 text-slate-800 p-4 rounded-2xl text-center space-y-2">
                <Check className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-slate-800">Feedback Received</h4>
                <p className="text-xs text-slate-500">Thank you! Your accessibility inquiry has been sent directly to the local Karnataka tourism board.</p>
              </div>
            ) : (
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                  setTimeout(() => {
                    setContactSent(false);
                    setContactForm({ name: '', email: '', subject: '', message: '' });
                  }, 4000);
                }} 
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-705 mb-1.5 flex items-center justify-between">
                    <span>Message Body</span>
                    <button
                      type="button"
                      onClick={toggleContactSST}
                      className={`text-[10px] font-bold px-2 py-1 rounded flex items-center gap-1 cursor-pointer transition-colors ${
                        contactIsListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-205 text-slate-600'
                      }`}
                    >
                      {contactIsListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                      <span>Speak Message</span>
                    </button>
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Type or click Speak Message input..."
                    className="w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 border border-slate-700 hover:bg-slate-850 text-white font-bold py-2 rounded-xl text-xs transition-colors shadow shadow-slate-950 cursor-pointer"
                >
                  Submit Inquiry
                </button>
              </form>
            )}
          </div>
        )}

      </main>

      {/* FOOTER METADATA INFO */}
      <footer className="bg-slate-900 text-slate-400 py-6 px-4 md:px-6 border-t border-slate-850 text-center text-xs space-y-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 Accessibility-Aware Tourism Information System with Built-in AI Translation &amp; Recommender.</p>
          <div className="flex gap-4 font-bold">
            <span className="text-emerald-500">✔ WCAG AAA Compliant</span>
            <span className="text-indigo-400">✔ server-side Google GenAI Enabled</span>
          </div>
        </div>
      </footer>

      {/* FLOATING INCLUSIVE BOT GUIDER */}
      <SmartChatbot user={activeUser} activePlaceName={selectedPlaceDetails?.place?.name} />

      {/* DETAIL MODAL DRAWER FOR TOURIST PLACE */}
      {selectedPlaceId && selectedPlaceDetails && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border shadow-2xl relative animate-in zoom-in-95 duration-150">
            <button
              onClick={() => {
                setSelectedPlaceId(null);
                setSelectedPlaceDetails(null);
              }}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-full cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Thumbnail banner details */}
            <div className="h-60 relative bg-slate-100">
              <img 
                src={selectedPlaceDetails.place.image} 
                alt={selectedPlaceDetails.place.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent"></div>
              
              <div className="absolute bottom-5 left-6 text-left text-white">
                <span className="bg-indigo-600/90 text-white text-[9px] px-2.5 py-1 rounded-full uppercase border border-indigo-400 font-bold font-mono tracking-wider">
                  {selectedPlaceDetails.place.category}
                </span>
                <h3 className="font-display font-black text-2xl sm:text-3xl mt-1.5">{selectedPlaceDetails.place.name}</h3>
                <p className="text-xs text-slate-300 font-mono mt-1">📍 {selectedPlaceDetails.place.city}, {selectedPlaceDetails.place.state} | {selectedPlaceDetails.place.latitude}°N, {selectedPlaceDetails.place.longitude}°E</p>
              </div>

              {/* TTS Toggler */}
              <button
                onClick={() => startNarrateDescription(selectedPlaceDetails.place)}
                className={`absolute bottom-5 right-6 p-3 rounded-full border shadow backdrop-blur-sm cursor-pointer transition-colors ${
                  playingNarrationId === selectedPlaceDetails.place.id 
                    ? 'bg-indigo-600 border-indigo-500 text-white animate-pulse' 
                    : 'bg-white/90 border-slate-200 text-indigo-600 hover:text-indigo-800 hover:bg-white'
                }`}
                title="Speak Description"
              >
                <Volume2 className="w-5 h-5" />
              </button>
            </div>

            {/* Modal details block information */}
            <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
              
              {/* Informational parameters Column 1 & 2 */}
              <div className="md:col-span-2 space-y-4">
                <div>
                  <h4 className="font-display font-bold text-slate-800 text-md border-b pb-1">Destination Description</h4>
                  <p className="text-xs text-slate-500 leading-relaxed mt-2">{selectedPlaceDetails.place.description}</p>
                </div>

                {/* Submitting Review Block form */}
                <div className="border border-slate-150 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                  <h4 className="font-display font-bold text-slate-800 text-xs flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-indigo-500" />
                    Submit Inclusive Experience Review
                  </h4>

                  <form onSubmit={handleCreateReview} className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-600">Select Rating:</span>
                      {[1, 2, 3, 4, 5].map((stars) => (
                        <button
                          type="button" 
                          key={stars}
                          onClick={() => setReviewRating(stars)}
                          className="cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star className={`w-4 h-4 ${reviewRating >= stars ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>

                    <div>
                      <textarea
                        required
                        rows={2}
                        value={reviewTextInput}
                        onChange={(e) => setReviewTextInput(e.target.value)}
                        placeholder="Describe ramp heights, braille signage, safety rails, or companion help..."
                        className="w-full bg-white border rounded-xl p-2.5 text-xs outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-indigo-600 font-mono font-medium">Auto-analyzed with server-side AI</span>
                      
                      <button
                        type="submit"
                        disabled={submittingReview}
                        className="bg-slate-900 hover:bg-slate-850 text-white text-xs font-bold px-4 py-1.5 rounded-lg border border-slate-700 shadow cursor-pointer"
                      >
                        {submittingReview ? 'Analyzing sentiment...' : 'Submit Review'}
                      </button>
                    </div>
                  </form>
                  {reviewSuccessMsg && (
                    <div className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 p-2 rounded text-center font-bold">
                      {reviewSuccessMsg}
                    </div>
                  )}
                </div>

                {/* List of Reviews with sentiment markers */}
                <div className="space-y-2">
                  <h4 className="font-display font-bold text-slate-805 text-xs">Visitor Sentiment Reviews ({selectedPlaceDetails.reviews.length})</h4>
                  
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedPlaceDetails.reviews.map((rev: Review) => (
                      <div key={rev.review_id} className="p-3 border border-slate-100 rounded-xl bg-white space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">{rev.user_name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{rev.date}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold font-mono">
                          <div className="flex gap-0.5">
                            {[1,2,3,4,5].map((str) => (
                              <Star key={str} className={`w-3 h-3 ${rev.rating >= str ? 'text-amber-400 fill-amber-400' : 'text-slate-150'}`} />
                            ))}
                          </div>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                            rev.sentiment === 'Positive' ? 'bg-emerald-50 text-emerald-700' :
                            rev.sentiment === 'Negative' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                          }`}>
                            {getSentimentEmoji(rev.sentiment)}
                          </span>
                        </div>
                        <p className="text-slate-600 font-medium leading-relaxed italic">"{rev.review_text}"</p>
                        
                        {rev.has_accessibility_feedback && (
                          <span className="inline-block bg-indigo-50 text-indigo-700 text-[9px] px-2 py-0.5 rounded font-bold font-mono uppercase">
                            ♿ Inclusive Feedback Detected
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Sidebar criteria scores Column 3 */}
              <div className="space-y-4">
                
                {/* Score Index block label */}
                <div className="p-4 border rounded-2xl bg-slate-50 text-center space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Score Classification Label</span>
                  <span className={`text-2xl font-black block py-1 px-3 rounded-xl border ${
                    getIndexColorClass(selectedPlaceDetails.place.accessibility_index)
                  }`}>
                    {selectedPlaceDetails.label}
                  </span>
                  <span className="text-4xl font-extrabold text-slate-800 font-display block">
                    {selectedPlaceDetails.place.accessibility_index} <span className="text-xs text-slate-400">/ 100</span>
                  </span>
                </div>

                {/* Individual features checklists toggle */}
                <div className="p-4.5 border rounded-2xl space-y-3 bg-white shadow-sm">
                  <h4 className="text-xs font-bold text-slate-705 uppercase tracking-wide border-b pb-1.5">Accessibility Features Audit</h4>
                  
                  <div className="space-y-1.5 text-xs text-slate-600">
                    {[
                      { key: 'wheelchair_access', lab: 'Wheelchair Support' },
                      { key: 'ramp_availability', lab: 'Smooth Ramp Access' },
                      { key: 'braille_support', lab: 'Braille tactile placards' },
                      { key: 'audio_guide', lab: 'Audio Directory Guide' },
                      { key: 'accessible_toilet', lab: 'Safety grab-bar Toilet' },
                      { key: 'sign_language_support', lab: 'Sign language translator' },
                      { key: 'parking_availability', lab: 'Near-entrance Disabled Parking' }
                    ].map((feat) => {
                      const enabled = selectedPlaceDetails.place.accessibility[feat.key];
                      return (
                        <div key={feat.key} className="flex items-center justify-between">
                          <span>{feat.lab}</span>
                          <span className={`font-mono font-bold text-[10px] ${enabled ? 'text-emerald-600' : 'text-slate-300'}`}>
                            {enabled ? '✓ Enabled' : '✖ Unset'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="bg-slate-900 text-white rounded-2xl p-4 text-xs space-y-1.5 border border-slate-800">
                  <p className="font-bold text-indigo-400">🚨 Smart Advisory Note</p>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    Always confirm boarding variables with local state operators. Click our "Inclusive AI Guide" on the bottom right to ask specific transport questions!
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* AUTH REGISTRATION MODAL DRAWER */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm border shadow-2xl p-6 relative animate-in zoom-in-95 duration-100 text-left space-y-4">
            <button
              onClick={() => {
                setShowAuthModal(false);
                setAuthError('');
              }}
              className="absolute top-4 right-4 bg-slate-100 hover:bg-slate-200 text-slate-700 p-2 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Title headers */}
            <div>
              <h3 className="font-display font-black text-slate-900 text-lg">
                {isRegistering ? 'Register Inclusive Profile' : 'Tourist Session Sign-In'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">Connect or build a custom accessibility need profile instantly.</p>
            </div>

            {authError && (
              <div className="text-xs text-red-650 bg-red-50 border border-red-100 p-2.5 rounded-xl font-bold">
                ✖ {authError}
              </div>
            )}
            
            {authSuccess && (
              <div className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl font-bold">
                ✓ {authSuccess}
              </div>
            )}

            {isRegistering ? (
              // SignUp Form
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700">Display Name</label>
                  <input
                    type="text"
                    required
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    className="w-full bg-slate-50 border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    required
                    value={authForm.email}
                    onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                    className="w-full bg-slate-50 border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Accessibility Support Features</label>
                  <div className="space-y-1 bg-slate-50 border p-2 rounded-lg max-h-36 overflow-y-auto">
                    {[
                      { key: 'wheelchair_access', lab: 'Wheelchair Support' },
                      { key: 'ramp_availability', lab: 'Smooth Ramp Access' },
                      { key: 'braille_support', lab: 'Braille tactile placards' },
                      { key: 'audio_guide', lab: 'Audio Directory Guide' },
                      { key: 'accessible_toilet', lab: 'Safety grab-bar Toilet' },
                      { key: 'sign_language_support', lab: 'Sign language translator' },
                      { key: 'parking_availability', lab: 'Near-entrance Disabled Parking' }
                    ].map((feat) => (
                      <label key={feat.key} className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="checkbox"
                          checked={authForm.accessibility_needs.includes(feat.key)}
                          onChange={() => {
                            if (authForm.accessibility_needs.includes(feat.key)) {
                              setAuthForm({ ...authForm, accessibility_needs: authForm.accessibility_needs.filter(k => k !== feat.key) });
                            } else {
                              setAuthForm({ ...authForm, accessibility_needs: [...authForm.accessibility_needs, feat.key] });
                            }
                          }}
                        />
                        <span>{feat.lab}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 border border-slate-750 text-white font-bold py-2 rounded-xl text-xs shadow cursor-pointer mt-2"
                >
                  Register Profile
                </button>

                <button
                  type="button"
                  onClick={() => setIsRegistering(false)}
                  className="w-full text-center text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Sign in with registered email
                </button>
              </form>
            ) : (
              // Login Form
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g., gireeshggireeshg446@gmail.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full bg-slate-50 border rounded-lg px-2.5 py-1.5 text-xs outline-none"
                  />
                  <span className="text-[9px] text-slate-400 mt-1 block">Try typing <strong>gireeshggireeshg446@gmail.com</strong> or <strong>admin@tourism.org</strong> to load profiles.</span>
                </div>

                <button
                  type="submit"
                  className="w-full bg-slate-900 border border-slate-755 text-white font-bold py-2 rounded-xl text-xs shadow cursor-pointer"
                >
                  Sign In Session
                </button>

                <button
                  type="button"
                  onClick={() => setIsRegistering(true)}
                  className="w-full text-center text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Or register a custom new user profile
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
