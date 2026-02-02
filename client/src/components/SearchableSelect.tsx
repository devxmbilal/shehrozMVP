'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';

interface SearchableSelectProps {
    options: string[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    label?: string;
    className?: string;
}

export default function SearchableSelect({
    options,
    value,
    onChange,
    placeholder = 'Select an option',
    label,
    className = ''
}: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    const filteredOptions = options.filter(option =>
        option.toLowerCase().includes(search.toLowerCase())
    );

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            {label && (
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">
                    {label}
                </label>
            )
            }
            <div
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full bg-slate-500/5 border ${isOpen ? 'border-blue-500/50 ring-2 ring-blue-500/10' : 'border-slate-500/10'} rounded-xl p-3 text-sm font-bold cursor-pointer transition-all flex items-center justify-between group`}
            >
                <span className={value ? 'text-inherit' : 'opacity-40'}>
                    {value || placeholder}
                </span>
                <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180 text-blue-500' : 'opacity-40 group-hover:opacity-100'}`} />
            </div>

            {
                isOpen && (
                    <div className="absolute z-50 w-full mt-2 bg-slate-900 border border-slate-500/10 rounded-2xl shadow-2xl overflow-hidden animate-fadeIn backdrop-blur-xl">
                        <div className="p-3 border-b border-slate-500/10 sticky top-0 bg-slate-900/80 backdrop-blur-md">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 opacity-40" />
                                <input
                                    type="text"
                                    autoFocus
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search..."
                                    className="w-full bg-slate-500/10 border-none rounded-lg py-2 pl-10 pr-4 text-xs font-bold focus:ring-0 outline-none"
                                />
                                {search && (
                                    <button
                                        onClick={() => setSearch('')}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
                            {filteredOptions.length > 0 ? (
                                filteredOptions.map((option) => (
                                    <div
                                        key={option}
                                        onClick={() => {
                                            onChange(option);
                                            setIsOpen(false);
                                            setSearch('');
                                        }}
                                        className={`px-4 py-3 text-xs font-bold cursor-pointer transition-colors flex items-center justify-between ${value === option
                                            ? 'bg-blue-600 text-white'
                                            : 'hover:bg-slate-500/10'
                                            }`}
                                    >
                                        {option}
                                        {value === option && <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></div>}
                                    </div>
                                ))
                            ) : (
                                <div className="px-4 py-8 text-center text-[10px] font-black uppercase tracking-widest opacity-20">
                                    No results found
                                </div>
                            )}
                        </div>
                    </div>
                )
            }
        </div>
    );
}
