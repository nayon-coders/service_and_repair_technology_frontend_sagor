import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Package, Check, Layers, AlertCircle, Wrench } from 'lucide-react';
import { LabPartRecord, ServiceCatalogItem } from '../../types';

export interface PartAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
  onSelectPart?: (part: LabPartRecord) => void;
  onSelectService?: (service: ServiceCatalogItem) => void;
  parts?: LabPartRecord[];
  services?: ServiceCatalogItem[];
  placeholder?: string;
  required?: boolean;
  className?: string;
}

type SuggestionItem = 
  | { kind: 'SERVICE'; item: ServiceCatalogItem }
  | { kind: 'PART'; item: LabPartRecord };

export const PartAutocompleteInput: React.FC<PartAutocompleteInputProps> = ({
  value,
  onChange,
  onSelectPart,
  onSelectService,
  parts = [],
  services = [],
  placeholder = 'Type to search part or service...',
  required = false,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [filterTab, setFilterTab] = useState<'ALL' | 'SERVICES' | 'PARTS'>('ALL');
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; placeAbove: boolean }>({
    top: 0,
    left: 0,
    width: 340,
    placeAbove: false,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Calculate and update screen coordinates for portal
  const updateCoords = useCallback(() => {
    if (!inputRef.current) return;
    const rect = inputRef.current.getBoundingClientRect();
    const dropdownHeight = 280;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Flip to above if below doesn't have enough room and above has more
    const placeAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow;

    setCoords({
      top: placeAbove ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: Math.max(rect.width, 380),
      placeAbove,
    });
  }, []);

  // Update coords whenever opened, scrolled, or resized
  useEffect(() => {
    if (!isOpen) return;
    updateCoords();

    const handleScrollOrResize = () => {
      updateCoords();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, updateCoords]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current &&
        !containerRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter parts & services based on input query
  const query = (value || '').trim().toLowerCase();

  const filteredServices = query
    ? services.filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          (s.category && s.category.toLowerCase().includes(query)) ||
          (s.description && s.description.toLowerCase().includes(query))
      )
    : services.slice(0, 8);

  const filteredParts = query
    ? parts.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          (p.partNumber && p.partNumber.toLowerCase().includes(query))
      )
    : parts.slice(0, 8);

  // Combined flat list for keyboard navigation and rendering
  const activeItems: SuggestionItem[] = [];
  if (filterTab === 'ALL' || filterTab === 'SERVICES') {
    filteredServices.forEach((s) => activeItems.push({ kind: 'SERVICE', item: s }));
  }
  if (filterTab === 'ALL' || filterTab === 'PARTS') {
    filteredParts.forEach((p) => activeItems.push({ kind: 'PART', item: p }));
  }

  const handleSelect = (suggestion: SuggestionItem) => {
    if (suggestion.kind === 'SERVICE') {
      if (onSelectService) {
        onSelectService(suggestion.item);
      } else if (onSelectPart) {
        onSelectPart({
          id: suggestion.item.id,
          name: suggestion.item.name,
          unitPrice: Number(suggestion.item.price) || 0,
          unit: 'service',
          stockQuantity: 999,
          totalInQuantity: 999,
          totalOutQuantity: 0,
          createdAt: suggestion.item.createdAt,
          updatedAt: suggestion.item.updatedAt,
        });
      }
    } else {
      if (onSelectPart) {
        onSelectPart(suggestion.item);
      }
    }
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        updateCoords();
        setIsOpen(true);
        return;
      }
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => 
        prev < activeItems.length - 1 ? prev + 1 : prev
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : 0));
    } else if (e.key === 'Enter') {
      if (isOpen && highlightedIndex >= 0 && highlightedIndex < activeItems.length) {
        e.preventDefault();
        handleSelect(activeItems[highlightedIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const totalAvailable = filteredServices.length + filteredParts.length;

  const dropdownMenu = isOpen && (
    <div
      ref={dropdownRef}
      style={{
        position: 'fixed',
        top: coords.top,
        left: coords.left,
        width: coords.width,
        transform: coords.placeAbove ? 'translateY(-100%)' : 'none',
        zIndex: 99999,
      }}
      className="bg-white rounded-xl shadow-2xl border border-slate-300 py-1.5 max-h-72 overflow-y-auto animate-in fade-in zoom-in-95 duration-100"
    >
      {/* Top Filter Bar / Tabs */}
      <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setFilterTab('ALL'); }}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
              filterTab === 'ALL'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-200/80 text-slate-600 hover:bg-slate-300'
            }`}
          >
            All ({totalAvailable})
          </button>

          {services.length > 0 && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFilterTab('SERVICES'); }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                filterTab === 'SERVICES'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-200/80 text-slate-600 hover:bg-slate-300'
              }`}
            >
              <Wrench className="w-2.5 h-2.5" />
              Services ({filteredServices.length})
            </button>
          )}

          {parts.length > 0 && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFilterTab('PARTS'); }}
              className={`px-2 py-0.5 rounded text-[10px] font-bold transition flex items-center gap-1 cursor-pointer ${
                filterTab === 'PARTS'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200/80 text-slate-600 hover:bg-slate-300'
              }`}
            >
              <Package className="w-2.5 h-2.5" />
              Parts ({filteredParts.length})
            </button>
          )}
        </div>

        <span className="text-[9px] text-slate-400 lowercase font-medium hidden sm:inline">
          অটো-ফিল করতে ক্লিক করুন
        </span>
      </div>

      {activeItems.length === 0 ? (
        <div className="p-4 text-center">
          <AlertCircle className="w-4 h-4 text-slate-400 mx-auto mb-1" />
          <p className="text-xs text-slate-600 font-semibold">কোনো পার্টস বা সার্ভিস পাওয়া যায়নি</p>
          <p className="text-[10px] text-slate-400 mt-0.5">
            কাস্টম বর্ণনা হিসেবে টাইপ করে সরাসরি ব্যবহার করতে পারেন।
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {activeItems.map((entry, idx) => {
            const isHighlighted = idx === highlightedIndex;

            if (entry.kind === 'SERVICE') {
              const service = entry.item;
              const isSelected = service.name.toLowerCase() === (value || '').trim().toLowerCase();

              return (
                <button
                  key={`srv-${service.id || idx}`}
                  type="button"
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onClick={() => handleSelect(entry)}
                  className={`w-full text-left px-3 py-2 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                    isHighlighted
                      ? 'bg-indigo-50 text-indigo-900'
                      : isSelected
                      ? 'bg-slate-100 text-slate-900'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                        <Wrench className="w-2.5 h-2.5" />
                      </span>
                      <span className="text-xs font-semibold truncate text-slate-900">
                        {service.name}
                      </span>
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-indigo-100 text-indigo-700 uppercase">
                        Service
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500 pl-5.5">
                      {service.category && (
                        <span className="text-slate-500">
                          {service.category}
                        </span>
                      )}
                      {service.description && (
                        <span className="text-slate-400 truncate max-w-[200px]" title={service.description}>
                          &bull; {service.description}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-indigo-700 font-mono">
                      ৳ {Number(service.price).toLocaleString()}
                    </div>
                    <span className="text-[9px] text-slate-400">Standard Fee</span>
                  </div>
                </button>
              );
            }

            // Otherwise, Lab Spare Part
            const part = entry.item;
            const isSelected = part.name.toLowerCase() === (value || '').trim().toLowerCase();

            return (
              <button
                key={`part-${part.id || idx}`}
                type="button"
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => handleSelect(entry)}
                className={`w-full text-left px-3 py-2 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                  isHighlighted
                    ? 'bg-blue-50 text-blue-900'
                    : isSelected
                    ? 'bg-slate-100 text-slate-900'
                    : 'hover:bg-slate-50 text-slate-800'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <Package className="w-2.5 h-2.5" />
                    </span>
                    <span className="text-xs font-semibold truncate text-slate-900">
                      {part.name}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-100 text-emerald-700 uppercase">
                      Part
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                  </div>

                  <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500 pl-5.5">
                    {part.partNumber && (
                      <span className="px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-mono text-[9px] font-medium border border-slate-200">
                        #{part.partNumber}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-400" />
                      Stock:
                      <span
                        className={`font-bold ml-0.5 ${
                          Number(part.stockQuantity) > 0 ? 'text-emerald-600' : 'text-rose-500'
                        }`}
                      >
                        {part.stockQuantity} {part.unit || 'pcs'}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-blue-700 font-mono">
                    ৳ {Number(part.unitPrice).toLocaleString()}
                  </div>
                  <span className="text-[9px] text-slate-400">Unit Price</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <input
        ref={inputRef}
        type="text"
        className="w-full px-2 py-1.5 border border-slate-300 rounded text-xs focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          updateCoords();
          setIsOpen(true);
          setHighlightedIndex(0);
        }}
        onFocus={() => {
          updateCoords();
          setIsOpen(true);
          setHighlightedIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        required={required}
      />

      {dropdownMenu && createPortal(dropdownMenu, document.body)}
    </div>
  );
};
