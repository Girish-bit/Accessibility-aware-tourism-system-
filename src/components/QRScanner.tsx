import React, { useState, useEffect, useRef } from 'react';
import { 
  QrCode, 
  X, 
  Camera, 
  FileImage, 
  Sparkles, 
  Volume2, 
  Accessibility, 
  CheckCircle, 
  Maximize, 
  ArrowRight,
  Database,
  HelpCircle,
  Play,
  RotateCcw
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { TouristPlace } from '../types';

interface QRScannerProps {
  places: TouristPlace[];
  onScanSuccess: (placeId: string) => void;
  language: string;
}

export default function QRScanner({ places, onScanSuccess, language }: QRScannerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'simulation' | 'camera' | 'upload'>('simulation');
  
  // Simulation tab states
  const [selectedSimPlaceId, setSelectedSimPlaceId] = useState(places[0]?.id || 'place_1');
  const [isSimScanning, setIsSimScanning] = useState(false);
  const [simScanProgress, setSimScanProgress] = useState(0);
  
  // Camera tab states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [camerasList, setCamerasList] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  
  // Upload tab states
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccessName, setUploadSuccessName] = useState<string | null>(null);
  
  const qrReaderRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const selectedPlace = places.find(p => p.id === selectedSimPlaceId) || places[0];

  // Load cameras if camera tab is chosen and permission is supported
  useEffect(() => {
    if (activeTab === 'camera' && isOpen) {
      requestCameras();
    } else {
      stopCamera();
    }
  }, [activeTab, isOpen]);

  // Clean up on unmount or close
  useEffect(() => {
    return () => {
      stopCamera();
      if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
    };
  }, []);

  const requestCameras = async () => {
    setCameraError(null);
    try {
      const devices = await Html5Qrcode.getCameras();
      if (devices && devices.length > 0) {
        setCamerasList(devices);
        setSelectedCameraId(devices[0].id);
        startCamera(devices[0].id);
      } else {
        setCameraError('No camera devices found. Ensure webcam is connected.');
      }
    } catch (err: any) {
      console.warn('Camera request error:', err);
      setCameraError('Camera permissions restricted or iframe feature-policy blocked access. Please use the simulated scanner sandbox.');
    }
  };

  const startCamera = async (cameraId: string) => {
    setCameraError(null);
    setIsCameraActive(false);
    
    // Stop any existing instance
    if (qrReaderRef.current) {
      try {
        await qrReaderRef.current.stop();
      } catch (e) {}
    }

    try {
      const html5QrCode = new Html5Qrcode('camera-scanner-viewport');
      qrReaderRef.current = html5QrCode;
      
      await html5QrCode.start(
        cameraId,
        {
          fps: 10,
          qrbox: { width: 220, height: 220 }
        },
        (decodedText) => {
          // Check if decoded text contains place index or raw code
          handleDecodedResult(decodedText);
        },
        (errorMessage) => {
          // verbose log ignored for fluid frames
        }
      );
      
      setIsCameraActive(true);
    } catch (err: any) {
      setCameraError(`Failed to bind camera stream: ${err.message || err}`);
    }
  };

  const stopCamera = async () => {
    if (qrReaderRef.current) {
      try {
        if (qrReaderRef.current.isScanning) {
          await qrReaderRef.current.stop();
        }
      } catch (e) {
        console.warn('Errored stopping scanner:', e);
      }
      qrReaderRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleDeviceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedCameraId(id);
    startCamera(id);
  };

  // Image File QR decode logic
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setUploadSuccessName(null);

    const tempReader = new Html5Qrcode('file-scanner-temp');
    try {
      const decodedText = await tempReader.scanFile(file, true);
      handleDecodedResult(decodedText);
    } catch (err: any) {
      setUploadError('Could not find or decode valid tourist QR Code in this image.');
    } finally {
      // clear reference
      try {
        tempReader.clear();
      } catch(e){}
    }
  };

  // Main Decoder outcome router
  const handleDecodedResult = (text: string) => {
    // Robust parsing: Look for ids in content structure like: "spot_22", "places_10", or uri params
    console.log('Decoded QR contents:', text);
    
    // Match any numbers or ID tokens
    let detectedId = '';
    const idMatch = text.match(/place_([a-zA-Z0-9_\-]+)/i) || text.match(/spot_([a-zA-Z0-9_\-]+)/i) || text.match(/id=([a-zA-Z0-9_\-]+)/i);
    
    if (idMatch) {
      detectedId = idMatch[0].toLowerCase();
    } else {
      // Fallback matching if they typed a simple number or text name
      const foundPlace = places.find(p => 
        p.id.toLowerCase() === text.trim().toLowerCase() ||
        p.name.toLowerCase().includes(text.toLowerCase())
      );
      if (foundPlace) {
        detectedId = foundPlace.id;
      }
    }

    // Default match if it looks like we got an ID but without prefix
    if (!detectedId && text.startsWith('place_')) {
      detectedId = text;
    } else if (!detectedId && /^\d+$/.test(text)) {
      detectedId = `place_${text}`;
    }

    // Check if place is valid in lists
    const finalPlace = places.find(p => p.id === detectedId);
    if (finalPlace) {
      // Audio cue beep
      playAudioBeep();
      
      // Close modal and call details trigger
      setIsOpen(false);
      onScanSuccess(finalPlace.id);
    } else {
      const msg = `Scanned text: "${text}", but no matching tourist destination matches inside our system. Code coordinates must begin with "place_1" to "place_100".`;
      if (activeTab === 'camera') {
        setCameraError(msg);
      } else if (activeTab === 'upload') {
        setUploadError(msg);
      } else {
        alert(msg);
      }
    }
  };

  // Laser Sweep trigger simulation
  const startSimulationScan = () => {
    if (isSimScanning) return;
    setIsSimScanning(true);
    setSimScanProgress(0);

    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

    scanIntervalRef.current = setInterval(() => {
      setSimScanProgress(prev => {
        if (prev >= 100) {
          if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);
          
          setTimeout(() => {
            setIsSimScanning(false);
            playAudioBeep();
            setIsOpen(false);
            onScanSuccess(selectedSimPlaceId);
          }, 300);
          
          return 100;
        }
        return prev + 10;
      });
    }, 150);
  };

  const playAudioBeep = () => {
    try {
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, context.currentTime); // High A-note chirp
      gain.gain.setValueAtTime(0.08, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(context.destination);
      osc.start();
      osc.stop(context.currentTime + 0.3);
    } catch (e) {
      console.log('Audio Context beep ignored:', e);
    }
  };

  // Access indicators helper
  const getSimAccessibilityList = () => {
    if (!selectedPlace) return [];
    return Object.entries(selectedPlace.accessibility)
      .filter(([_, value]) => value === true)
      .map(([key]) => key.replace('_', ' '));
  };

  return (
    <div id="qr-scanner-feature-wrapper" className="inline-block">
      {/* TRIGGER SCANNER FLOATING / HEADER BUTTON */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-600 to-[#4299e1] hover:from-emerald-500 hover:to-[#3182ce] text-white text-xs font-bold px-4 py-1.5 rounded-lg shadow-sm cursor-pointer transition-all hover:shadow-md animate-in fade-in"
        title="Scan Spot QR Code"
      >
        <QrCode className="w-4 h-4 text-white pb-0.5" />
        <Accessibility className="w-4 h-4 text-white accessibility-pulse-icon" />
        <span className="hidden sm:inline">Scan Spot QR</span>
      </button>

      {/* SCANNER ENTIRE SCREEN MODAL DUAL DIALOG */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col text-left">
            
            {/* MODAL BANNER HEADER */}
            <div className="bg-gradient-to-r from-[#1a365d] to-[#1e3d68] text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="bg-emerald-500 p-1.5 rounded-lg text-white">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm tracking-tight">Bharat Tourism QR Assist</h3>
                  <p className="text-[10px] text-blue-200 font-mono tracking-wider uppercase opacity-85">Instant Spot Inclusiveness & Audio Guide</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  stopCamera();
                }}
                className="text-slate-200 hover:text-white bg-white/10 hover:bg-white/20 p-1 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* PORTABILITY ALERT METRIC */}
            <div className="bg-emerald-500/10 border-b border-emerald-505/20 px-4 py-2.5 flex items-center justify-between text-[11px] text-emerald-800 dark:text-emerald-400 font-mono">
              <span className="flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Simulated indexes & digital QR matrices linked to SQLite database.</span>
              </span>
              <span className="font-bold">SQLite v3.45</span>
            </div>

            {/* MODE SWITCHER TABS */}
            <div className="flex bg-slate-100 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-805 text-xs text-slate-600 dark:text-slate-400">
              <button
                onClick={() => setActiveTab('simulation')}
                className={`flex-1 py-3 font-bold text-center border-b-2 cursor-pointer transition-all flex items-center justify-center gap-1 ${
                  activeTab === 'simulation' 
                    ? 'border-[#4299e1] bg-white dark:bg-[#0f172a] text-[#1a365d] dark:text-blue-400' 
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demonstration Sandbox (QR Emulator)</span>
              </button>

              <button
                onClick={() => setActiveTab('camera')}
                className={`flex-1 py-3 font-bold text-center border-b-2 cursor-pointer transition-all flex items-center justify-center gap-1 ${
                  activeTab === 'camera' 
                    ? 'border-[#4299e1] bg-white dark:bg-[#0f172a] text-[#1a365d] dark:text-blue-400' 
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Use Live Webcam</span>
              </button>

              <button
                onClick={() => setActiveTab('upload')}
                className={`flex-1 py-3 font-bold text-center border-b-2 cursor-pointer transition-all flex items-center justify-center gap-1 ${
                  activeTab === 'upload' 
                    ? 'border-[#4299e1] bg-white dark:bg-[#0f172a] text-[#1a365d] dark:text-blue-400' 
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileImage className="w-3.5 h-3.5" />
                <span>Decode Image File</span>
              </button>
            </div>

            {/* MODAL VIEWPORTS CONTAINER */}
            <div className="p-6 flex-1 min-h-[340px] flex flex-col justify-between">
              
              {/* TAB 1: SIMULATION SANDBOX */}
              {activeTab === 'simulation' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center animate-in fade-in duration-150">
                  {/* GENERATED SPOT QR DISPLAY WITH RETICLE GRID */}
                  <div className="flex flex-col items-center justify-center text-center space-y-3">
                    <span className="text-[10px] uppercase tracking-wider font-mono text-slate-400">Scan Area Viewfinder</span>
                    
                    <div className="relative w-48 h-48 bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center shadow overflow-hidden group">
                      
                      {/* Laser scanner effect bar lines */}
                      {isSimScanning && (
                        <div 
                          className="absolute left-0 right-0 h-1 bg-emerald-500 shadow-lg shadow-emerald-500/80 z-10"
                          style={{ 
                            top: `${simScanProgress}%`,
                            transition: 'top 0.15s linear'
                          }}
                        />
                      )}

                      {/* Sci-fi targeting reticles corners */}
                      <div className="absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-emerald-500" />
                      <div className="absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-emerald-500" />
                      <div className="absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-emerald-500" />
                      <div className="absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-emerald-500" />

                      {/* Decoded/Generated QR Code container using Serverless API */}
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=place_${selectedSimPlaceId}`}
                        alt={`QR code for ${selectedPlace?.name || 'Tourist Place'}`}
                        referrerPolicy="no-referrer"
                        className={`w-36 h-36 border p-1 bg-white rounded transition-all duration-300 ${isSimScanning ? 'opacity-40 scale-95 blur-[1px]' : 'opacity-100'}`}
                      />
                    </div>

                    <div className="text-center w-full">
                      <p className="text-[11px] font-mono select-all bg-slate-100 dark:bg-slate-950 px-2 py-1 rounded border dark:border-slate-850 inline-block text-slate-500">
                        Content: <strong className="text-slate-800 dark:text-blue-400">place_{selectedSimPlaceId}</strong>
                      </p>
                    </div>
                  </div>

                  {/* DESTINATION SELECTION CONFIG */}
                  <div className="space-y-4 text-left">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-500 uppercase">Select Destination to Simulate QR for:</h4>
                      <select
                        value={selectedSimPlaceId}
                        onChange={(e) => setSelectedSimPlaceId(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-lg p-2 text-xs font-bold outline-none text-slate-805 dark:text-slate-100"
                        id="simulation-place-dropdown"
                      >
                        {places.map((place) => (
                          <option key={place.id} value={place.id}>
                            {place.name} ({place.city}, {place.state})
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedPlace && (
                      <div className="bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded-xl p-3.5 space-y-2.5">
                        <div>
                          <span className="text-[9px] bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 px-2 py-0.5 rounded font-mono uppercase font-bold text-left">{selectedPlace.category}</span>
                          <h4 className="font-bold text-xs mt-1.5 text-slate-800 dark:text-slate-200">{selectedPlace.name}</h4>
                        </div>

                        {/* Feature mini chips */}
                        <div className="space-y-1">
                          <span className="text-[9px] text-slate-400 font-sans block uppercase font-bold">Physical Support Systems Available:</span>
                          <div className="flex flex-wrap gap-1">
                            {getSimAccessibilityList().map((feat, index) => (
                              <span 
                                key={index} 
                                className="text-[9px] font-medium bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/60 rounded px-1.5 py-0.5 capitalize flex items-center gap-0.5"
                              >
                                <span className="text-emerald-500 leading-none mr-0.5">✓</span>
                                {feat}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="flex gap-2 items-center text-[10px] text-slate-500 italic bg-white dark:bg-slate-900 p-2 rounded border dark:border-slate-800/80">
                          <Volume2 className="w-3.5 h-3.5 text-[#4299e1]" />
                          <span>Includes high-fidelity auditory translation and descriptions.</span>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={startSimulationScan}
                      disabled={isSimScanning}
                      className={`w-full text-white py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isSimScanning 
                          ? 'bg-emerald-600 animate-pulse' 
                          : 'bg-[#1a365d] hover:bg-[#142b4a]'
                      }`}
                    >
                      {isSimScanning ? (
                        <span>Simulating Laser Sweep {simScanProgress}%...</span>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Align in Viewfinder & Scan QR Code</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: ACTIVE WEBCAM CAPTURE */}
              {activeTab === 'camera' && (
                <div className="space-y-4 animate-in fade-in duration-150 flex flex-col items-center">
                  
                  {/* DEVICE SELECTION IF MULTIPLE DETECTED */}
                  {camerasList.length > 1 && (
                    <div className="w-full max-w-sm flex items-center gap-2 text-xs">
                      <span className="text-slate-500 shrink-0 font-bold whitespace-nowrap">Stream Device:</span>
                      <select
                        onChange={handleDeviceChange}
                        value={selectedCameraId}
                        className="w-full bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded p-1.5 text-xs outline-none font-medium"
                      >
                        {camerasList.map(dev => (
                          <option key={dev.deviceId} value={dev.deviceId}>
                            {dev.label || `Camera ${dev.deviceId.substring(0, 5)}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* ACTIVE CAMERA VIEWPORT */}
                  <div className="relative w-full max-w-md aspect-video bg-black rounded-xl overflow-hidden border border-slate-300 dark:border-slate-800 flex items-center justify-center">
                    
                    {/* Viewport element targeted by Html5Qrcode */}
                    <div id="camera-scanner-viewport" className="w-full h-full object-cover"></div>

                    {/* Masked status/placeholder if device not active yet */}
                    {!isCameraActive && (
                      <div className="absolute inset-0 bg-slate-900/90 text-center flex flex-col items-center justify-center p-6 text-white space-y-4">
                        <div className="p-3 bg-slate-800 rounded-full text-slate-400">
                          <Camera className="w-8 h-8 animate-pulse text-blue-400" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-bold">Requesting Secure Video Pipeline...</p>
                          <p className="text-[10px] text-slate-400 max-w-xs leading-relaxed">
                            Awaiting viewport authorization permissions. Ensure camera accessor toggle button is unblocked on your browser tab request.
                          </p>
                        </div>
                        <button 
                          onClick={requestCameras}
                          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-xs font-bold transition-all cursor-pointer"
                        >
                          Retry Camera Probe
                        </button>
                      </div>
                    )}

                    {/* Scanner Target Frame HUD Overlay when camera is active */}
                    {isCameraActive && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="w-48 h-48 border-2 border-dashed border-emerald-400 rounded-lg flex items-center justify-center">
                          <div className="w-full h-0.5 bg-emerald-500/80 animate-bounce" />
                        </div>
                        <div className="absolute top-2 left-3 bg-black/60 px-2 py-0.5 rounded text-[9px] font-mono text-emerald-400 uppercase tracking-widest">
                          ● Active Target HUD
                        </div>
                      </div>
                    )}
                  </div>

                  {cameraError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-900 rounded-lg text-xs text-red-700 dark:text-red-300 flex items-start gap-2 max-w-md text-left">
                      <HelpCircle className="w-4 h-4 shrink-0 text-red-500" />
                      <div className="space-y-1">
                        <p className="font-bold">Iframe Web-Sandbox Permission Restrictions:</p>
                        <p className="text-[10px] leading-relaxed">{cameraError}</p>
                      </div>
                    </div>
                  )}

                  <div className="text-center">
                    <p className="text-[11px] text-slate-400">
                      Hold a printed or phone-displayed tourist spot QR code in front of the lens. It decodes instantly.
                    </p>
                  </div>
                </div>
              )}

              {/* TAB 3: FILE UPLOAD DISK DECODER */}
              {activeTab === 'upload' && (
                <div className="space-y-5 animate-in fade-in duration-150 flex flex-col items-center justify-center py-4">
                  
                  {/* File Upload selector canvas */}
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full max-w-md h-36 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-950/30 hover:bg-slate-50 dark:hover:bg-slate-950 hover:border-[#4299e1] cursor-pointer transition-all p-6 text-center space-y-2 group"
                  >
                    <div className="bg-blue-50 dark:bg-slate-900 border dark:border-slate-800 p-2.5 rounded-full text-slate-400 group-hover:text-blue-500 transition-colors">
                      <FileImage className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Drag or click to choose QR Code Image</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-1">Supports PNG, JPG, WEBP, or SVG snapshots</p>
                    </div>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </div>

                  {/* Temporary hidden holder needed for Html5Qrcode instance scanning targeting */}
                  <div id="file-scanner-temp" className="hidden" />

                  {/* Errors and state indicators */}
                  {uploadError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/80 rounded-xl text-left text-xs text-red-700 dark:text-red-300 max-w-md w-full">
                      <strong>Decode Failure:</strong> {uploadError}
                    </div>
                  )}

                  <div className="bg-slate-50 dark:bg-slate-950 border dark:border-slate-800 rounded-xl p-3.5 text-xs text-left text-slate-500 max-w-md space-y-1.5 leading-relaxed">
                    <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5 text-blue-500" />
                      <span>How to generate custom tourist QR test code?</span>
                    </p>
                    <p className="text-[11.5px]">
                      You can generate any QR code on online generators using text parameters like <code className="bg-slate-200 dark:bg-slate-800 px-1 border rounded text-slate-800 dark:text-blue-400 font-bold select-all">place_12</code>. Capture and save the image, then drag it here to scan instantly!
                    </p>
                  </div>
                </div>
              )}

              {/* STYLISH ACCESSIBILITY HELPER NOTE */}
              <div className="border-t border-slate-100 dark:border-slate-850 pt-4 mt-4 flex items-start gap-2.5 text-slate-400 text-[10px] font-sans leading-normal">
                <Accessibility className="w-4 h-4 text-[#4299e1] shrink-0 mt-0.5" />
                <p>
                  <strong>Visual Assist Tech:</strong> Successive scanning automatically initiates physical accessibility logs. Screen readers process location details automatically. Touchscreen keys respond to keyboard arrow hooks under active guidelines.
                </p>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
