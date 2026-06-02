import { useState, useEffect } from 'react';
import { MapPin, Navigation, Info, Eye } from 'lucide-react';
import { TouristPlace } from '../types.js';

interface MapBoxProps {
  places: TouristPlace[];
  onSelectPlace?: (place: TouristPlace) => void;
  activePlace?: TouristPlace | null;
}

export default function MapBox({ places, onSelectPlace, activePlace }: MapBoxProps) {
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [routeFromPlace, setRouteFromPlace] = useState<TouristPlace | null>(null);
  const [routeToPlace, setRouteToPlace] = useState<TouristPlace | null>(null);
  const [routeDistance, setRouteDistance] = useState<number | null>(null);

  useEffect(() => {
    if (activePlace) {
      setSelectedPlaceId(activePlace.id);
      setRouteToPlace(activePlace);
    }
  }, [activePlace]);

  // Calculate simulated Haversine distance between 2 coordinates in km
  const getDistanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // Radius of earth
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Number((R * c).toFixed(2));
  };

  const handleCreateRoute = (place: TouristPlace) => {
    if (!routeFromPlace) {
      setRouteFromPlace(place);
    } else if (!routeToPlace) {
      setRouteToPlace(place);
      const dist = getDistanceKm(routeFromPlace.latitude, routeFromPlace.longitude, place.latitude, place.longitude);
      setRouteDistance(dist);
    } else {
      setRouteFromPlace(place);
      setRouteToPlace(null);
      setRouteDistance(null);
    }
  };

  const clearRoute = () => {
    setRouteFromPlace(null);
    setRouteToPlace(null);
    setRouteDistance(null);
  };

  // Coordinates boundaries to map places onto an SVG plane of India
  const minLat = 8;
  const maxLat = 30;
  const minLng = 72;
  const maxLng = 85;

  const getSvgCoordinates = (lat: number, lng: number) => {
    // Map latitude and longitude to percentage bounding box
    const x = ((lng - minLng) / (maxLng - minLng)) * 100;
    // Latitude is inverted on Y coordinate because 0 is top
    const y = 100 - ((lat - minLat) / (maxLat - minLat)) * 100;
    return { 
      x: Math.max(5, Math.min(x, 95)), 
      y: Math.max(5, Math.min(y, 95)) 
    };
  };

  const selectedPlace = places.find(p => p.id === selectedPlaceId);

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-4 h-[550px]" id="tourist-map-container">
      {/* Sidebar Controls */}
      <div className="p-5 bg-slate-50 border-r border-slate-100 flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Navigation className="w-5 h-5 text-indigo-600 animate-pulse" />
            <h3 className="font-display font-bold text-slate-800 text-lg">Interactive Map</h3>
          </div>
          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
            Locations plotted dynamically relative to Indian coordinate systems. Click markers to view accessibility scores.
          </p>

          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 mb-4">
            <h4 className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5 mb-1">
              <Info className="w-3.5 h-3.5" />
              Accessibility Pin Colors:
            </h4>
            <div className="space-y-1.5 mt-2">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span>
                <span>Excellent Index (&gt;= 85)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
                <span>Good Index (70 - 84)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-3 h-3 rounded-full bg-amber-500 inline-block"></span>
                <span>Moderate Index (50 - 69)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>
                <span>Limited Index (&lt; 50)</span>
              </div>
            </div>
          </div>

          {/* Route planner panel */}
          <div className="border border-slate-200 rounded-xl p-3 bg-white">
            <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
              <Navigation className="w-3 h-3 text-slate-600" />
              Accessible Route Planner
            </h4>
            {routeFromPlace ? (
              <div className="space-y-2">
                <div className="text-xs">
                  <span className="text-slate-400 font-medium font-mono">From:</span>{' '}
                  <span className="text-slate-700 font-semibold truncate block">{routeFromPlace.name}</span>
                </div>
                {routeToPlace ? (
                  <div className="text-xs border-t border-dashed border-slate-100 pt-1.5">
                    <span className="text-slate-400 font-medium font-mono">To:</span>{' '}
                    <span className="text-slate-700 font-semibold truncate block">{routeToPlace.name}</span>
                    <div className="mt-2 bg-emerald-50 text-emerald-800 p-1.5 rounded text-center text-xs font-bold flex items-center justify-center gap-1">
                      Distance: {routeDistance} km
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-indigo-600 animate-pulse mt-1 font-medium">
                    🔍 Select second marker to plot route
                  </div>
                )}
                <button 
                  onClick={clearRoute}
                  className="w-full text-center mt-2 text-[10px] uppercase font-bold text-red-500 hover:text-red-700 cursor-pointer"
                >
                  Clear Route
                </button>
              </div>
            ) : (
              <p className="text-[10px] text-slate-400">
                Click any marker above and use the "Plan Route" helper to establish inclusive trip lengths.
              </p>
            )}
          </div>
        </div>

        {/* Selected card preview */}
        {selectedPlace && (
          <div className="bg-white border border-slate-100 rounded-xl p-3 mt-4 shadow-sm">
            <span className="text-[9px] uppercase tracking-wider text-indigo-600 font-bold font-mono">
              {selectedPlace.category}
            </span>
            <h4 className="font-display font-bold text-slate-800 text-sm truncate">{selectedPlace.name}</h4>
            <p className="text-[10px] text-slate-500 truncate mb-2">{selectedPlace.city}, {selectedPlace.state}</p>
            <div className="flex items-center justify-between">
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                selectedPlace.accessibility_index >= 85 ? 'bg-emerald-50 text-emerald-700' :
                selectedPlace.accessibility_index >= 70 ? 'bg-blue-50 text-blue-700' :
                selectedPlace.accessibility_index >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
              }`}>
                Index: {selectedPlace.accessibility_index}
              </span>
              <div className="flex gap-1.5">
                <button 
                  onClick={() => onSelectPlace && onSelectPlace(selectedPlace)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                  title="View place details"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={() => handleCreateRoute(selectedPlace)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                  title="Plot route"
                >
                  <Navigation className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SVG Canvas Map */}
      <div className="lg:col-span-3 relative bg-slate-900 flex items-center justify-center p-3">
        {/* Mock Map Tiles background style */}
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        {/* Outline map representation of tourist network coordinates */}
        <svg className="w-full h-full min-h-[350px] relative z-10" viewBox="0 0 100 100" preserveAspectRatio="none">
          {/* Draw connecting grids */}
          <line x1="0" y1="50" x2="100" y2="50" stroke="#334155" strokeWidth="0.15" strokeDasharray="2,2"/>
          <line x1="50" y1="0" x2="50" y2="100" stroke="#334155" strokeWidth="0.15" strokeDasharray="2,2"/>

          {/* Plot active connecting route lines */}
          {routeFromPlace && routeToPlace && (() => {
            const fromCoords = getSvgCoordinates(routeFromPlace.latitude, routeFromPlace.longitude);
            const toCoords = getSvgCoordinates(routeToPlace.latitude, routeToPlace.longitude);
            return (
              <>
                <motion-path d={`M ${fromCoords.x} ${fromCoords.y} L ${toCoords.x} ${toCoords.y}`} />
                <line 
                  x1={fromCoords.x} 
                  y1={fromCoords.y} 
                  x2={toCoords.x} 
                  y2={toCoords.y} 
                  stroke="#6366f1" 
                  strokeWidth="0.8" 
                  strokeDasharray="1.5,1.5"
                  className="animate-pulse"
                />
              </>
            );
          })()}

          {/* Map markers as SVG elements containing interactive behaviors */}
          {places.map((place) => {
            const coords = getSvgCoordinates(place.latitude, place.longitude);
            const isSelected = selectedPlaceId === place.id;
            
            // Marker color selector
            let markerColor = '#f59e0b'; // amber
            if (place.accessibility_index >= 85) markerColor = '#10b981'; // emerald
            else if (place.accessibility_index >= 70) markerColor = '#3b82f6'; // blue
            else if (place.accessibility_index < 50) markerColor = '#ef4444'; // red

            return (
              <g 
                key={place.id}
                onClick={() => setSelectedPlaceId(place.id)}
                className="cursor-pointer group"
              >
                {/* Ping ring for selected or hovered coordinates */}
                <circle 
                  cx={coords.x} 
                  cy={coords.y} 
                  r={isSelected ? 4 : 2.5} 
                  fill={markerColor} 
                  opacity={isSelected ? 0.4 : 0.15}
                  className="transition-all duration-200 group-hover:opacity-30"
                />
                
                {/* Main point */}
                <circle 
                  cx={coords.x} 
                  cy={coords.y} 
                  r={isSelected ? 1.6 : 1.1} 
                  fill={markerColor}
                  stroke="#ffffff"
                  strokeWidth="0.25"
                  className="transition-all duration-200 group-hover:r-1.5"
                />

                {/* Popover label on hover */}
                <g className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
                  <rect 
                    x={coords.x + 2} 
                    y={coords.y - 4} 
                    width="24" 
                    height="5.5" 
                    rx="1" 
                    fill="#1e293b" 
                  />
                  <text 
                    x={coords.x + 3} 
                    y={coords.y - 1.5} 
                    fill="#ffffff" 
                    fontSize="1.8" 
                    fontWeight="bold"
                  >
                    {place.name.substring(0, 15)}...
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Dynamic coordinate compass helper */}
        <div className="absolute bottom-3 right-3 bg-slate-800/80 backdrop-blur-sm border border-slate-700 p-2 rounded-lg text-[9px] text-slate-400 font-mono z-15">
          <div>SCALE BOUNDS: {minLat}°N - {maxLat}°N | {minLng}°E - {maxLng}°E</div>
          {selectedPlace && (
            <div className="text-emerald-400 mt-1">
              CURRENT PLOT: {selectedPlace.latitude}°N, {selectedPlace.longitude}°E
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
