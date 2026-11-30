import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ErrorBoundary from '../components/ErrorBoundary';
import { ArrowLeftRight, Search, Plane, Clock, Check, Navigation, User, ArrowLeft, Sparkles, Plus, X, ChevronDown, Info } from 'lucide-react';
// Sabre components removed due to Duffel integration
import { TicketCard, Button, MonoLabel, SectionTitle, StatusPill } from '../components/hanger/ui';
import { airportCity, currency } from '../lib/hanger';
import { AirportAutocomplete } from '../components/hanger/AirportAutocomplete';
import CheckoutFlow from './CheckoutFlow';
import { useWorkflow } from '../context/WorkflowContext';

const inputCls = 'rounded-md border border-input bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-ring/30 placeholder:text-muted-foreground';

function Field({ label, children }) {
  return (
    <label className="flex flex-col gap-1.5 w-full">
      <MonoLabel>{label}</MonoLabel>
      {children}
    </label>
  );
}

// Simple Chip Input for Airlines
function ChipInput({ value, onChange, placeholder }) {
  const [input, setInput] = useState('');
  
  const addChip = (e) => {
    if (e.key === 'Enter' && input.trim()) {
      e.preventDefault();
      if (!value.includes(input.trim().toUpperCase())) {
        onChange([...value, input.trim().toUpperCase()]);
      }
      setInput('');
    }
  };
  
  const removeChip = (chip) => {
    onChange(value.filter(c => c !== chip));
  };
  
  return (
    <div className={`${inputCls} p-1.5 flex flex-wrap gap-1 min-h-[42px] items-center`}>
      {value.map(chip => (
        <span key={chip} className="bg-muted text-foreground text-xs font-mono px-2 py-1 rounded-sm flex items-center gap-1">
          {chip} <X className="size-3 cursor-pointer hover:text-primary" onClick={() => removeChip(chip)} />
        </span>
      ))}
      <input
        type="text"
        className="flex-1 bg-transparent outline-none text-sm font-mono uppercase min-w-[80px] ml-1"
        placeholder={value.length === 0 ? placeholder : ''}
        value={input}
        onChange={e => setInput(e.target.value.toUpperCase())}
        onKeyDown={addChip}
      />
    </div>
  );
}

function FareSearchContent() {
  const location = useLocation();
  const navigate = useNavigate();
  const { activeCustomer, activeTask, stagedSearchResults, setStagedSearchResults, stagedFare, setStagedFare } = useWorkflow();
  const td = activeTask?.taskDetails || {};
  
  const [activeTab, setActiveTab] = useState('priority');
  const [priorityMode, setPriorityMode] = useState('Best Value');
  const [aiQuery, setAiQuery] = useState('');
  const [selectedGDS, setSelectedGDS] = useState('Sabre');
  const gdsProviders = ['Sabre', 'Amadeus', 'TBO', 'Indigo', 'Riya'];
  
  // -- BFM Search State --
  const [tripType, setTripType] = useState(td.itinerary || 'round-trip');
  const [segments, setSegments] = useState([
    { id: '1', origin: td.origin || '', destination: td.destination || '', date: td.date || '2026-12-15' },
    { id: '2', origin: td.destination || '', destination: td.origin || '', date: td.returnDate || '' }
  ]);
  
  const [passengers, setPassengers] = useState({ 
    adults: Number(td.adults) || 1, 
    children: Number(td.children) || 0, 
    infants: 0, 
    infantsInLap: Number(td.infants) || 0, 
    infantsOwnSeat: 0 
  });
  const [cabin, setCabin] = useState('Any');
  const [contentSource, setContentSource] = useState('All');
  const [showSourceInfo, setShowSourceInfo] = useState(false);
  const [pcc, setPcc] = useState('DEFAULT');
  
  // Post-filterable parameters
  const [stops, setStops] = useState('Any');
  const initialPrefAirlines = td.preferredAirlines ? td.preferredAirlines.split(',').map(s=>s.trim().toUpperCase()) : [];
  const [preferredAirlines, setPreferredAirlines] = useState(initialPrefAirlines);
  const [excludedAirlines, setExcludedAirlines] = useState([]);
  const [fareTypeFilter, setFareTypeFilter] = useState('All');
  
  const [customers, setCustomers] = useState([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  
  // Status State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [timeoutError, setTimeoutError] = useState(false);
  
  // Caching
  const cachedResults = stagedSearchResults;
  const setCachedResults = setStagedSearchResults;
  const [cachedParamsKey, setCachedParamsKey] = useState('');
  
  // View State Machine
  const [viewMode, setViewMode] = useState('search');
  const selectedFare = stagedFare;
  const setSelectedFare = setStagedFare;
  const [revalidating, setRevalidating] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const initializedFromState = React.useRef(false);

  useEffect(() => {
    if (location.state?.flightSearchData && !initializedFromState.current) {
      initializedFromState.current = true;
      const data = location.state.flightSearchData;
      if (data.itinerary === 'one-way') {
        setTripType('one-way');
        setSegments([{ id: '1', origin: data.origin || '', destination: data.destination || '', date: data.date || '' }]);
      } else if (data.itinerary === 'return') {
        setTripType('round-trip');
        setSegments([
          { id: '1', origin: data.origin || '', destination: data.destination || '', date: data.date || '' },
          { id: '2', origin: data.destination || '', destination: data.origin || '', date: data.returnDate || '' }
        ]);
      } else if (data.itinerary === 'multi-city') {
        setTripType('multi-city');
        setSegments([{ id: '1', origin: data.origin || '', destination: data.destination || '', date: data.date || '' }]);
      }

      setPassengers(prev => ({
        ...prev,
        adults: parseInt(data.adults) || 1,
        children: parseInt(data.children) || 0,
        infants: parseInt(data.infants) || 0
      }));

      if (data.preferredAirlines) {
        let airlinesList = [];
        if (typeof data.preferredAirlines === 'string') {
          airlinesList = data.preferredAirlines.split(',').map(a => a.trim().toUpperCase()).filter(a => a);
        } else if (Array.isArray(data.preferredAirlines)) {
          airlinesList = data.preferredAirlines.map(a => typeof a === 'string' ? a.trim().toUpperCase() : '').filter(a => a);
        }
        setPreferredAirlines(airlinesList);
      }
    }
  }, [location.state]);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/customers');
        const data = await res.json();
        setCustomers(Array.isArray(data) ? data : []);
        if (Array.isArray(data) && data.length > 0) setSelectedCustomerId(data[0].id);
      } catch (err) {}
    };
    fetchCustomers();
  }, []);

  const getCustomerContext = () => customers.find(c => c.id == selectedCustomerId) || null;

  // Sync segments based on trip type
  useEffect(() => {
    if (tripType === 'one-way') {
      setSegments(prev => [prev[0]]);
    } else if (tripType === 'round-trip' && segments.length === 1) {
      setSegments(prev => [
        prev[0], 
        { id: '2', origin: prev[0].destination, destination: prev[0].origin, date: '' }
      ]);
    }
  }, [tripType]);

  const updateSegment = (id, field, value) => {
    setSegments(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const addSegment = () => {
    const last = segments[segments.length - 1];
    setSegments(prev => [...prev, { id: Date.now().toString(), origin: last ? last.destination : '', destination: '', date: '' }]);
  };

  const removeSegment = (id) => {
    setSegments(prev => prev.filter(s => s.id !== id));
  };

  // Passenger limits logic
  const handlePassengerChange = (type, delta) => {
    setPassengers(prev => {
      const next = { ...prev };
      next[type] += delta;
      
      const totalSeats = next.adults + next.children + next.infantsOwnSeat;
      if (totalSeats > 9) return prev;
      if (next.adults < 1) return prev;
      if (next.children < 0 || next.infantsInLap < 0 || next.infantsOwnSeat < 0) return prev;
      
      // Infants in lap cannot exceed adults
      if (type === 'infantsInLap' && next.infantsInLap > next.adults) return prev;
      if (type === 'adults' && next.infantsInLap > next.adults) next.infantsInLap = next.adults;
      
      next.infants = next.infantsInLap + next.infantsOwnSeat;
      return next;
    });
  };

  const generateParamsKey = () => {
    return JSON.stringify({ segments, passengers, cabin, contentSource, pcc });
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    
    if (activeTab === 'priority' && priorityMode === 'Custom Route') {
      alert('Custom route booking coming soon via Duffel');
      return;
    }

    const newKey = generateParamsKey();
    
    // Check cache for core parameters
    if (cachedParamsKey === newKey && cachedResults && activeTab === 'priority') {
      // Re-apply post filters to cache without network request
      console.log("Applying filters to cached results");
      return; 
    }

    setLoading(true);
    setError(null);
    setTimeoutError(false);
    setCachedResults(null);
    setSelectedFare(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
      setTimeoutError(true);
      setLoading(false);
    }, 60000);

    try {
      const isAiSearch = activeTab === 'ai';
      const fetchUrl = isAiSearch 
        ? 'http://localhost:5678/webhook/hanger-search' 
        : 'http://localhost:5000/api/search-fares';

      let extractOrigin = segments[0].origin;
      let extractDest = segments[0].destination;
      let extractDate = segments[0].date;

      if (isAiSearch && aiQuery) {
        const match = aiQuery.match(/from\s+([a-zA-Z]{3})\s+to\s+([a-zA-Z]{3})\s+on\s+(.*)/i);
        if (match) {
          extractOrigin = match[1].toUpperCase();
          extractDest = match[2].toUpperCase();
          try {
            const parsed = new Date(match[3].replace(/(st|nd|rd|th)/, ''));
            if (!isNaN(parsed)) extractDate = parsed.toISOString().split('T')[0];
          } catch(e) {}
        }
      }

      const activeSegments = tripType === 'one-way' ? segments.slice(0, 1) : segments;
      const validSegments = activeSegments.filter(s => s.date); // exclude empty dates to avoid Duffel crashes

      const reqBody = isAiSearch 
        ? { origin: extractOrigin, destination: extractDest, departureDate: extractDate, passengers: passengers.adults, priorityMode, provider: selectedGDS }
        : { segments: validSegments, passengers, cabin, contentSource, pcc, stops, preferredAirlines, excludedAirlines, priorityMode: 'Manual', provider: selectedGDS };

      const res = await fetch(fetchUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqBody),
        signal: controller.signal
      });
      const data = await res.json();
      
      if (data.success) {
        setCachedResults(data.fares);
        setCachedParamsKey(newKey);
      } else {
        setError(typeof data.error === 'string' ? data.error : (data.error?.message || 'Flight search failed.'));
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError('Failed to connect to the server.');
      }
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const handleConfirmBooking = async (fare) => {
    setRevalidating(true);
    try {
      const res = await fetch('http://localhost:5000/api/booking/price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ offerId: fare.id })
      });
      const data = await res.json();
      
        if (data.success) {
          if (data.data.priceChanged) {
            setError(`This fare has changed since it was searched. New price: ${currency(data.data.newPrice)}. Please re-search to get the current price.`);
            setCachedResults(null);
            setSelectedFare(null);
          } else {
            // Success! Show Booking Panel
            setShowCheckout(true);
          }
        } else {
          setError(data.error || "Price lock failed.");
        }
      } catch (err) {
        setError("Revalidation check failed.");
      }
    setRevalidating(false);
  };

  // Client-side post filtering
  const filteredResults = cachedResults?.filter(f => {
    if (activeTab === 'ai') return true;
    if (fareTypeFilter !== 'All' && f.fareType !== fareTypeFilter) return false;
    if (stops !== 'Any' && f.stops > parseInt(stops, 10)) return false;
    if (preferredAirlines.length > 0 && !preferredAirlines.includes(f.airlineCode)) return false;
    if (excludedAirlines.length > 0 && excludedAirlines.includes(f.airlineCode)) return false;
    return true;
  });

  const cheapest = filteredResults ? Math.min(...filteredResults.map(r => r.price)) : 0;

  if (showCheckout && selectedFare) {
    return (
      <div className="mx-auto max-w-[1400px] px-6 py-6 relative">
        <CheckoutFlow 
          fare={selectedFare} 
          passengerCount={passengers.adults + passengers.children + passengers.infantsOwnSeat}
          onBack={() => setShowCheckout(false)}
          onComplete={(bookingData) => {
            console.log('Booking Completed', bookingData);
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex h-full w-full gap-4 relative">
      {/* Banner for Active Customer Workflow */}
      {activeCustomer && !showCheckout && (
        <div className="absolute -top-12 left-0 right-0 h-10 bg-primary/10 border border-primary/20 rounded-md flex items-center px-4 gap-2 text-primary font-medium text-sm animate-in fade-in slide-in-from-top-4">
          <User size={16} />
          <span>Currently building itinerary for: <strong>{activeCustomer.name}</strong></span>
        </div>
      )}

      {/* Main Search Panel (Left) */}
      <div className={`flex-1 transition-all duration-300 ${showCheckout ? 'hidden' : 'block'}`}>
      <div className="mx-auto max-w-[1400px] px-6 py-6 relative">
      {/* Session Debug Indicator */}
      <div className="absolute top-2 right-6 flex items-center gap-2">
        <StatusPill status="Confirmed" />
        <span className="text-[10px] text-muted-foreground font-mono">Session Token: REUSED</span>
      </div>
      
      {/* Multi-GDS Tabs */}
      <div className="mb-4 flex gap-2">
        {gdsProviders.map(provider => (
          <button
            key={provider}
            onClick={() => {
              setSelectedGDS(provider);
              setCachedResults(null);
              setSelectedFare(null);
            }}
            className={`px-4 py-2 text-sm font-semibold rounded-t-md transition-colors ${
              selectedGDS === provider 
                ? 'bg-card text-primary border-t border-l border-r border-border shadow-[0_4px_0_0_hsl(var(--card))]' 
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {provider}
          </button>
        ))}
      </div>

      <TicketCard className={`p-6 mb-6 ${selectedGDS ? 'rounded-tl-none' : ''}`}>
        <div className="mb-6 flex gap-4 border-b border-border pb-4">
          <button onClick={() => setActiveTab('priority')} className={`text-sm font-medium ${activeTab === 'priority' ? 'text-primary border-b-2 border-primary -mb-[17px] pb-4' : 'text-muted-foreground'}`}>Manual Search</button>
          <button onClick={() => setActiveTab('ai')} className={`text-sm font-medium ${activeTab === 'ai' ? 'text-primary border-b-2 border-primary -mb-[17px] pb-4' : 'text-muted-foreground'}`}>AI Search</button>
        </div>

        {activeTab === 'ai' ? (
          <form onSubmit={handleSearch} className="flex gap-4 items-end">
            <div className="flex-1">
              <Field label="What are you looking for?">
                <div className="relative">
                  <Sparkles className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-primary" strokeWidth={1.75} />
                  <input placeholder="e.g. Find the cheapest flight for 2 adults from Sydney to Delhi on Dec 15" value={aiQuery} onChange={(e) => setAiQuery(e.target.value)} className={`${inputCls} w-full pl-9`} />
                </div>
              </Field>
            </div>
            <Button variant="primary" icon={<Search className="size-4" />} className="h-[42px] shrink-0" type="submit">
              {loading ? 'Searching...' : 'Ask AI'}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleSearch} className="flex flex-col gap-6">
            
            {/* Trip Type & Top Controls */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex bg-muted p-1 rounded-md">
                {['one-way', 'round-trip', 'multi-city'].map(t => (
                  <button 
                    key={t} type="button" 
                    onClick={() => setTripType(t)}
                    className={`px-4 py-1.5 text-xs font-medium rounded-sm capitalize ${tripType === t ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {t.replace('-', ' ')}
                  </button>
                ))}
              </div>
              
              <div className="flex items-center gap-4">
                <Field label={
                  <div className="flex items-center gap-1.5 relative">
                    CONTENT SOURCE
                    <button type="button" onClick={() => setShowSourceInfo(!showSourceInfo)} className="focus:outline-none shrink-0">
                      <Info className="size-3 text-muted-foreground hover:text-foreground cursor-pointer transition-colors" />
                    </button>
                    {showSourceInfo && (
                      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 p-3 bg-card border border-border rounded-md shadow-lg z-50 animate-in fade-in zoom-in-95 duration-200">
                        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 border-l-8 border-r-8 border-t-8 border-transparent border-t-card drop-shadow-sm"></div>
                        <p className="text-xs text-muted-foreground mb-1 font-sans normal-case tracking-normal"><strong className="text-foreground">ATPCO:</strong> Traditional published fares.</p>
                        <p className="text-xs text-muted-foreground mb-1 font-sans normal-case tracking-normal"><strong className="text-foreground">LCC:</strong> Low-cost carrier fares.</p>
                        <p className="text-xs text-muted-foreground mb-1 font-sans normal-case tracking-normal"><strong className="text-foreground">NDC:</strong> Airline-branded fares.</p>
                        <p className="text-xs text-muted-foreground font-sans normal-case tracking-normal"><strong className="text-foreground">All:</strong> Searches every source.</p>
                      </div>
                    )}
                  </div>
                }>
                  <select value={contentSource} onChange={e => setContentSource(e.target.value)} className={`${inputCls} py-1.5 min-w-[120px]`}>
                    <option value="All">All Sources</option>
                    <option value="ATPCO">ATPCO</option>
                    <option value="LCC">LCC</option>
                    <option value="NDC">NDC</option>
                  </select>
                </Field>

              </div>
            </div>

            {/* Route Builder */}
            <div className="flex flex-col gap-4 bg-background/50 p-4 rounded-lg border border-border">
              {segments.map((seg, idx) => (
                <div key={seg.id} className="grid grid-cols-[1fr_auto_1fr_1fr_auto] gap-3 items-end">
                  <Field label={tripType === 'multi-city' ? `Flight ${idx + 1} Origin` : "Origin"}>
                    <AirportAutocomplete 
                      value={seg.origin} 
                      onChange={(val) => updateSegment(seg.id, 'origin', val)} 
                      className={`${inputCls} w-full font-mono`} 
                      placeholder="City or Airport"
                    />
                  </Field>
                  
                  {tripType !== 'multi-city' ? (
                    <button type="button" onClick={() => {
                      const temp = seg.origin;
                      updateSegment(seg.id, 'origin', seg.destination);
                      updateSegment(seg.id, 'destination', temp);
                    }} className="mb-2 size-8 flex items-center justify-center shrink-0 rounded-full border border-border bg-background text-muted-foreground hover:text-primary transition-colors">
                      <ArrowLeftRight className="size-3.5" />
                    </button>
                  ) : <div className="w-8 shrink-0" />}
                  
                  <Field label="Destination">
                    <AirportAutocomplete 
                      value={seg.destination} 
                      onChange={(val) => updateSegment(seg.id, 'destination', val)} 
                      className={`${inputCls} w-full font-mono`} 
                      placeholder="City or Airport"
                    />
                  </Field>
                  
                  <Field label="Date">
                    <input 
                      type="date" 
                      min={new Date().toISOString().split('T')[0]}
                      value={seg.date} 
                      onChange={e => updateSegment(seg.id, 'date', e.target.value)} 
                      className={`${inputCls} w-full font-mono`} 
                    />
                  </Field>
                  
                  {tripType === 'multi-city' && idx >= 2 && (
                    <button type="button" onClick={() => removeSegment(seg.id)} className="mb-2 size-8 flex items-center justify-center shrink-0 rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 transition-colors">
                      <X className="size-4" />
                    </button>
                  )}
                </div>
              ))}
              
              {tripType === 'multi-city' && (
                <div className="pt-2">
                  <Button type="button" variant="ghost" onClick={addSegment} icon={<Plus className="size-3" />} className="h-8 text-xs">
                    Add another flight
                  </Button>
                </div>
              )}
            </div>

            {/* Passenger & Cabin Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 xl:gap-8">
              <Field label="Adults (1-9)">
                <div className="flex items-center h-[42px] max-w-[180px]">
                  <button type="button" onClick={() => handlePassengerChange('adults', -1)} className="px-4 h-full border border-r-0 border-border rounded-l-md bg-muted hover:bg-muted/80">-</button>
                  <input readOnly value={passengers.adults} className={`${inputCls} h-full flex-1 text-center font-mono rounded-none border-x-0 bg-background w-full`} />
                  <button type="button" onClick={() => handlePassengerChange('adults', 1)} className="px-4 h-full border border-l-0 border-border rounded-r-md bg-muted hover:bg-muted/80">+</button>
                </div>
              </Field>
              <Field label="Children (0-8)">
                <div className="flex items-center h-[42px] max-w-[180px]">
                  <button type="button" onClick={() => handlePassengerChange('children', -1)} className="px-4 h-full border border-r-0 border-border rounded-l-md bg-muted hover:bg-muted/80">-</button>
                  <input readOnly value={passengers.children} className={`${inputCls} h-full flex-1 text-center font-mono rounded-none border-x-0 bg-background w-full`} />
                  <button type="button" onClick={() => handlePassengerChange('children', 1)} className="px-4 h-full border border-l-0 border-border rounded-r-md bg-muted hover:bg-muted/80">+</button>
                </div>
              </Field>
              
              <Field label="Infants (0-2 yrs)">
                <div className="flex flex-col gap-1.5 max-w-[220px]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="shrink-0 text-muted-foreground font-medium">In Lap:</span>
                    <div className="flex items-center h-[26px]">
                      <button type="button" onClick={() => handlePassengerChange('infantsInLap', -1)} className="px-3 h-full border border-r-0 border-border rounded-l-md bg-muted hover:bg-muted/80">-</button>
                      <span className="font-mono text-center w-8 bg-background border-y border-border flex items-center justify-center h-full">{passengers.infantsInLap}</span>
                      <button type="button" onClick={() => handlePassengerChange('infantsInLap', 1)} className="px-3 h-full border border-l-0 border-border rounded-r-md bg-muted hover:bg-muted/80">+</button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="shrink-0 text-muted-foreground font-medium">Own Seat:</span>
                    <div className="flex items-center h-[26px]">
                      <button type="button" onClick={() => handlePassengerChange('infantsOwnSeat', -1)} className="px-3 h-full border border-r-0 border-border rounded-l-md bg-muted hover:bg-muted/80">-</button>
                      <span className="font-mono text-center w-8 bg-background border-y border-border flex items-center justify-center h-full">{passengers.infantsOwnSeat}</span>
                      <button type="button" onClick={() => handlePassengerChange('infantsOwnSeat', 1)} className="px-3 h-full border border-l-0 border-border rounded-r-md bg-muted hover:bg-muted/80">+</button>
                    </div>
                  </div>
                </div>
              </Field>

              <Field label="Cabin Class">
                <select value={cabin} onChange={e => setCabin(e.target.value)} className={`${inputCls} h-full`}>
                  <option value="Any">Any cabin (cheapest)</option>
                  <option value="Economy">Economy</option>
                  <option value="Premium Economy">Premium Economy</option>
                  <option value="Business">Business</option>
                  <option value="First">First</option>
                </select>
              </Field>
            </div>

            {/* Advanced Filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-muted/30 p-4 rounded-lg border border-border">
              <Field label="Max Stops">
                <select value={stops} onChange={e => { setStops(e.target.value); handleSearch(); }} className={inputCls}>
                  <option value="Any">Any stops</option>
                  <option value="0">Nonstop only (0)</option>
                  <option value="1">Up to 1 stop</option>
                  <option value="2">Up to 2 stops</option>
                </select>
              </Field>
              
              <Field label="Preferred Airlines">
                <ChipInput value={preferredAirlines} onChange={val => { setPreferredAirlines(val); handleSearch(); }} placeholder="e.g. SQ, EK" />
              </Field>
              
              <Field label="Excluded Airlines">
                <ChipInput value={excludedAirlines} onChange={val => { setExcludedAirlines(val); handleSearch(); }} placeholder="e.g. TR" />
              </Field>
            </div>

            {/* Action Row */}
            <div className="flex justify-end pt-2 border-t border-border">
              <Button variant="primary" icon={<Search className="size-4" />} className="h-[48px] px-8 text-sm uppercase tracking-wider font-semibold" type="submit">
                Search Fares
              </Button>
            </div>
          </form>
        )}
      </TicketCard>

      {/* Loading & Timeout States */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
          <p className="text-muted-foreground font-mono text-sm animate-pulse">Searching Duffel — this can take up to 60 seconds for live routes.</p>
        </div>
      )}

      {timeoutError && (
        <div className="bg-destructive/10 border border-destructive text-destructive text-sm p-6 rounded-md mb-6 flex flex-col items-center gap-4">
          <p>The search timed out after 60 seconds.</p>
          <Button variant="secondary" onClick={handleSearch}>Retry Search</Button>
        </div>
      )}

      {error && !timeoutError && (
        <div className="bg-destructive/10 border border-destructive text-destructive text-sm p-4 rounded-md mb-6">
          {error}
        </div>
      )}

      {/* Results */}
      {!loading && filteredResults && (
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
          <section className="min-w-0">
            <div className="flex items-center justify-between mb-4">
              <SectionTitle hint={`${filteredResults.length} fares found`}>
                Available fares
              </SectionTitle>
              
              {/* Fare Type Filter */}
              <div className="flex items-center gap-2 bg-muted p-1 rounded-md">
                {['All', 'Published', 'Private', 'Net', 'Web'].map(t => (
                  <button 
                    key={t} onClick={() => setFareTypeFilter(t)}
                    className={`px-3 py-1 text-[11px] font-medium rounded-sm uppercase tracking-wider ${fareTypeFilter === t ? 'bg-background shadow-sm text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>              <div className="flex flex-col gap-3">
                {filteredResults.map((r) => {
                  const active = selectedFare?.id === r.id;
                  const best = r.price === cheapest;
                  
                  // Safe placeholders for UI
                  const airlineCodeStr = r.airlineCode || r.airline?.substring(0, 2)?.toUpperCase() || 'UN';
                  const depTimeStr = r.departureTime || '--:--';
                  const arrTimeStr = r.arrivalTime || '--:--';
                  const originStr = r.route ? r.route.split(' - ')[0] : 'ORG';
                  const destStr = r.route ? r.route.split(' - ')[1] : 'DST';

                  return (
                    <TicketCard
                      key={r.id} as="button" interactive
                      onClick={() => setSelectedFare(r)}
                      className={`w-full text-left transition-all ${active ? 'ring-2 ring-primary bg-muted/20' : ''}`}
                    >
                      <div className="flex items-center gap-5 p-5">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-foreground font-mono text-sm font-semibold text-background">
                          {airlineCodeStr}
                        </span>
  
                        <div className="flex items-center gap-4 flex-1">
                          <div className="text-center">
                            <div className="font-mono text-lg tabular-nums text-foreground">{depTimeStr}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">{originStr}</div>
                          </div>
                          <div className="flex flex-col items-center px-2 flex-1">
                            <div className="text-[10px] text-muted-foreground mb-1">{r.duration || '--h --m'}</div>
                            <div className="w-full relative flex items-center justify-center h-px bg-border">
                              <Plane className="size-3 text-muted-foreground absolute bg-background px-0.5" />
                            </div>
                            <div className="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                              {r.stops > 0 ? `${r.stops} STOP` : 'DIRECT'}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="font-mono text-lg tabular-nums text-foreground">{arrTimeStr}</div>
                            <div className="font-mono text-[10px] text-muted-foreground">{destStr}</div>
                          </div>
                        </div>
                      </div>

                      <div className="ml-auto text-right flex flex-col justify-between items-end gap-2 border-l border-border pl-5">
                        <div>
                           <div className="font-mono text-xl tabular-nums text-foreground font-bold">{currency(r.price)}</div>
                           <div className="text-[10px] text-muted-foreground font-mono uppercase mt-1">{r.class}</div>
                        </div>
                        <div className="flex items-center gap-1.5 mt-2">
                           {best && <span className="bg-success/10 text-success text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm tracking-wider">Best</span>}
                           <span className="bg-muted text-foreground text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm tracking-wider">{r.fareType}</span>
                        </div>
                      </div>
                    
                    {/* Expandable Fare Rules when selected */}
                    {active && r.fareRules && (
                      <div className="border-t border-dashed border-border p-4 bg-muted/10 grid grid-cols-3 gap-4 text-xs animate-fade-in-up">
                         <div>
                            <span className="block text-muted-foreground mb-1 uppercase tracking-wider text-[10px] font-bold">Refundability</span>
                            <span className="font-medium">{r.fareRules.refundability}</span>
                         </div>
                         <div>
                            <span className="block text-muted-foreground mb-1 uppercase tracking-wider text-[10px] font-bold">Change Fee</span>
                            <span className="font-medium">{r.fareRules.changeFee}</span>
                         </div>
                         <div>
                            <span className="block text-muted-foreground mb-1 uppercase tracking-wider text-[10px] font-bold">Baggage</span>
                            <span className="font-medium">{r.fareRules.baggage}</span>
                         </div>
                      </div>
                    )}
                  </TicketCard>
                )
              })}
            </div>
          </section>

          {/* Right sidebar action panel */}
          <section className="min-w-0">
            {selectedFare ? (
              <div className="sticky top-6">
                <SectionTitle className="mb-3">Fare breakdown</SectionTitle>
                <TicketCard className="flex flex-col gap-4 pl-6 pr-5 py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-md bg-foreground font-mono text-sm font-semibold text-background">
                      {selectedFare.airlineCode}
                    </span>
                    <div>
                      <div className="text-sm font-medium text-foreground">{selectedFare.airline}</div>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground mt-0.5">
                         {selectedFare.route}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-md border border-border bg-background/50 p-3.5 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Base Fare</span>
                      <span className="font-mono tabular-nums text-foreground">{currency(selectedFare.baseFare || 0)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Taxes & Fees</span>
                      <span className="font-mono tabular-nums text-foreground">{currency(selectedFare.tax || 0)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm border-t border-border mt-1 pt-2 font-bold">
                      <span className="text-foreground">Total Fare</span>
                      <span className="font-mono tabular-nums text-foreground text-base">{currency(selectedFare.price)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-muted-foreground flex items-center gap-1">Provider Source</span>
                      <span className="font-mono text-[10px] uppercase tracking-widest font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-sm">{selectedFare.providerSource || 'N/A'}</span>
                    </div>
                  </div>
                  
                  <div className="pt-2 flex gap-3">
                    <Button variant="outline" className="w-1/3 py-4 text-sm font-bold uppercase tracking-wider border-primary text-primary hover:bg-primary/10" onClick={() => navigate('/quotations', { state: { fare: selectedFare, passengers } })}>
                      Add to Quotation
                    </Button>
                    <Button variant="primary" className="w-2/3 py-4 text-sm font-bold uppercase tracking-wider" onClick={() => handleConfirmBooking(selectedFare)} disabled={revalidating}>
                      {revalidating ? 'Revalidating price...' : 'Select & Book (Duffel)'}
                    </Button>
                  </div>
                </TicketCard>
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 border border-dashed border-border rounded-lg text-muted-foreground text-sm">
                Select a fare to view details
              </div>
            )}
          </section>
        </div>
      )}
      </div>
      </div>
    </div>
  );
}

export default function FareSearch() {
  return (
    <ErrorBoundary>
      <FareSearchContent />
    </ErrorBoundary>
  );
}
