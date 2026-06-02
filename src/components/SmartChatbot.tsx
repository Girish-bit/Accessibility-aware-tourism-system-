import { useState, useRef, useEffect } from 'react';
import { Send, Bot, X, MessageSquare, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { User } from '../types.js';

interface SmartChatbotProps {
  user: User | null;
  activePlaceName?: string;
  onSelectLanguage?: (lang: any) => void;
}

export default function SmartChatbot({ user, activePlaceName }: SmartChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string; time: string }>>([
    {
      sender: 'bot',
      text: "Namaste! I am your AI Inclusive Tour Guide. Ask me anything about ramps, wheelchair access, visually impaired tactile routes, or travel spots across Karnataka, Tamil Nadu, and Jaipur!",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Voice Synthesis/Recognition States
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioFeedbackOn, setAudioFeedbackOn] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Handle Speech Recognition setup
  useEffect(() => {
    const SpeechObj = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechObj) {
      const rec = new SpeechObj();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = user?.preferred_language === 'Kannada' ? 'kn-IN' :
                 user?.preferred_language === 'Hindi' ? 'hi-IN' :
                 user?.preferred_language === 'Tamil' ? 'ta-IN' :
                 user?.preferred_language === 'Telugu' ? 'te-IN' : 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (e: any) => {
        const transcript = e.results[0][0].transcript;
        setInputValue(transcript);
        setIsListening(false);
      };

      rec.onerror = () => {
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, [user?.preferred_language]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser version. Try using Chrome.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  const speakText = (text: string) => {
    if (!audioFeedbackOn) return;
    try {
      window.speechSynthesis.cancel();
      const cleanMarkdownText = text.replace(/[*#_`\-]/g, ''); // strip markdown
      const utterance = new SpeechSynthesisUtterance(cleanMarkdownText);
      
      // Attempt to pick a matching language voice
      const voices = window.speechSynthesis.getVoices();
      const langCode = user?.preferred_language === 'Kannada' ? 'kn-IN' :
                       user?.preferred_language === 'Hindi' ? 'hi-IN' :
                       user?.preferred_language === 'Tamil' ? 'ta-IN' :
                       user?.preferred_language === 'Telugu' ? 'te-IN' : 'en-US';
      
      const foundVoice = voices.find(v => v.lang.startsWith(langCode));
      if (foundVoice) utterance.voice = foundVoice;
      utterance.lang = langCode;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("TTS Synthesis failed:", e);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputValue;
    if (!text.trim()) return;

    const userMsg = {
      sender: 'user' as const,
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInputValue('');
    setLoading(true);

    try {
      // Call backend AI proxy
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          activePlaceName,
          userNeeds: user?.accessibility_needs || [],
          preferredLanguage: user?.preferred_language || 'English'
        })
      });

      const data = await response.json();
      
      const botMsg = {
        sender: 'bot' as const,
        text: data.reply || "I didn't capture that, please repeat your query.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, botMsg]);
      speakText(botMsg.text);
    } catch (err) {
      console.error('Chat bot failed:', err);
      const errorMsg = {
        sender: 'bot' as const,
        text: "Apologies, I had an error with our cloud neural engine. I believe our south monuments are generally moderate access. How can I help you regarding lift access?",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const selectPresetQuery = (query: string) => {
    handleSendMessage(query);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans" id="smart-chatbot-widget">
      {/* Floating Circle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center justify-center gap-2 bg-slate-900 text-white rounded-full p-4 shadow-xl hover:bg-slate-800 transition-all duration-300 transform hover:scale-105 cursor-pointer border border-slate-700 font-display font-semibold"
          id="chatbot-opener"
        >
          <MessageSquare className="w-5 h-5 text-indigo-400" />
          <span>Inclusive AI Guide</span>
          {activePlaceName && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block"></span>
          )}
        </button>
      )}

      {/* Main Chat Panel Container */}
      {isOpen && (
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-96 max-w-full h-[500px] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          
          {/* Header */}
          <div className="bg-slate-900 text-white p-4 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="bg-indigo-950 p-2 rounded-xl">
                <Bot className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <h3 className="font-display font-black text-sm tracking-wide">ACCESS GUIDE AI</h3>
                <span className="text-[10px] text-emerald-400 font-mono">● ONLINE | MULTILINGUAL</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Narration toggle */}
              <button
                onClick={() => {
                  setAudioFeedbackOn(!audioFeedbackOn);
                  if (audioFeedbackOn) window.speechSynthesis.cancel();
                }}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${audioFeedbackOn ? 'text-indigo-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-800'}`}
                title={audioFeedbackOn ? "Mute Speech Voice Output" : "Enable Speech Voice Output"}
              >
                {audioFeedbackOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active context panel indicator */}
          {activePlaceName && (
            <div className="bg-indigo-50 border-b border-indigo-100 p-2 text-[10px] text-indigo-900 flex items-center justify-between px-4">
              <span>ACTIVE SPOT: <strong>{activePlaceName}</strong></span>
              <span className="bg-indigo-200 text-indigo-800 font-bold px-1 rounded">ACCESSIBILITY Q&amp;A</span>
            </div>
          )}

          {/* Message scroll container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/50">
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white rounded-tr-none'
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-200 shadow-sm'
                  }`}
                >
                  <div className="whitespace-pre-line">{msg.text}</div>
                  <span
                    className={`text-[9px] block text-right mt-1.5 font-mono ${
                      msg.sender === 'user' ? 'text-slate-400' : 'text-slate-400'
                    }`}
                  >
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-slate-200 rounded-xl rounded-tl-none p-3 shadow-sm flex items-center gap-2">
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce delay-100"></span>
                  <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-bounce delay-200"></span>
                  <span className="text-xs text-slate-400 font-mono">Analyzing coordinates &amp; ramps...</span>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Preset Helper Questions */}
          <div className="p-2 border-t border-slate-100 bg-white overflow-x-auto flex gap-1.5 no-scrollbar scroll-smooth">
            <button
              onClick={() => selectPresetQuery("Are there wheelchair ramps here?")}
              className="text-[10px] whitespace-nowrap bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-100 hover:bg-indigo-100 cursor-pointer font-medium"
            >
              ♿ Ramp Access?
            </button>
            <button
              onClick={() => selectPresetQuery("What clean places support senior citizens?")}
              className="text-[10px] whitespace-nowrap bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-100 hover:bg-indigo-100 cursor-pointer font-medium"
            >
              👴 Seniors Support?
            </button>
            <button
              onClick={() => selectPresetQuery("Is Braille signage or audio guidance provided?")}
              className="text-[10px] whitespace-nowrap bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-100 hover:bg-indigo-100 cursor-pointer font-medium"
            >
              👁️ Audios/Braille?
            </button>
            <button
              onClick={() => selectPresetQuery("What are the best places in Bangalore with disabled toilets?")}
              className="text-[10px] whitespace-nowrap bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-100 hover:bg-indigo-100 cursor-pointer font-medium"
            >
              🚽 Accessible Restrooms?
            </button>
          </div>

          {/* Input Form */}
          <div className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
            {/* Speech to text */}
            <button
              onClick={toggleListening}
              className={`p-2 rounded-xl transition-all cursor-pointer ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-250 text-slate-600'}`}
              title={isListening ? "Listening... click to lock" : "Trigger Voice Dictation Input"}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSendMessage();
              }}
              placeholder={isListening ? "Listening speak now..." : "Ask AI Guide..."}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
            />

            <button
              onClick={() => handleSendMessage()}
              className="bg-slate-900 text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer border border-slate-700"
              title="Submit Prompt"
            >
              <Send className="w-4 h-4 text-indigo-400" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
