import React, { useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';

// Debounce helper
function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export function AirportAutocomplete({ value, onChange, placeholder, className }) {
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef(null);

  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2 || debouncedQuery === value) {
      setResults([]);
      return;
    }

    const fetchAirports = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:5000/api/airports/lookup?q=${encodeURIComponent(debouncedQuery)}`);
        const data = await res.json();
        if (data.success) {
          setResults(data.results);
          setIsOpen(true);
        }
      } catch (err) {
        console.error("Failed to fetch airports", err);
      }
      setLoading(false);
    };

    fetchAirports();
  }, [debouncedQuery, value]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
        // Reset query to last selected value if blurred without selection
        if (query !== value) setQuery(value);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef, query, value]);

  const handleSelect = (airportCode) => {
    setQuery(airportCode);
    onChange(airportCode);
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <input
        type="text"
        className={className}
        placeholder={placeholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value.toUpperCase());
          setIsOpen(true);
        }}
        onFocus={() => {
          if (results.length > 0) setIsOpen(true);
        }}
      />
      {isOpen && (debouncedQuery.length >= 2) && (
        <div className="absolute z-50 w-full mt-1 bg-card border border-border rounded-md shadow-lg overflow-hidden max-h-60 overflow-y-auto">
          {loading ? (
            <div className="p-3 text-sm text-muted-foreground flex items-center gap-2">
              <Search className="w-3 h-3 animate-pulse" />
              Searching...
            </div>
          ) : results.length > 0 ? (
            <ul className="py-1">
              {results.map((r) => (
                <li
                  key={r.code}
                  className="px-3 py-2 hover:bg-muted cursor-pointer text-sm flex justify-between items-center group"
                  onClick={() => handleSelect(r.code)}
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground">{r.city}</span>
                    <span className="text-[10px] text-muted-foreground uppercase">{r.name}</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-muted-foreground group-hover:text-primary transition-colors">
                    {r.code}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-3 text-sm text-muted-foreground">No matches found.</div>
          )}
        </div>
      )}
    </div>
  );
}
