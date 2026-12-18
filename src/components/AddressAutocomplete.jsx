import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { searchAddressSuggestions } from '../lib/geocode';

export default function AddressAutocomplete({ value, onChange, onSelect, placeholder, required }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const trimmed = (value || '').trim();
    if (trimmed.length < 4) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await searchAddressSuggestions(trimmed, controller.signal);
        setSuggestions(items);
        setOpen(items.length > 0);
      } catch (err) {
        if (err.name !== 'AbortError') setSuggestions([]);
      }
    }, 350); // debounce to protect Mapbox quota

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  useEffect(() => {
    const onOutside = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <input
        required={required}
        value={value}
        onFocus={() => suggestions.length && setOpen(true)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 rounded-lg bg-surface border border-line text-sm text-primary"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 w-full rounded-xl bg-card border border-line shadow-lg overflow-hidden">
          {suggestions.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onChange(item.label);
                  onSelect?.(item);
                  setOpen(false);
                }}
                className="w-full px-3 py-2.5 text-left text-xs text-primary hover:bg-surface flex items-start gap-2"
              >
                <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
