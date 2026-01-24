'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase } from 'lucide-react';

export default function PublicHeader() {
    const pathname = usePathname();

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-lg border-b border-slate-800">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
                <Link href="/" className="flex items-center gap-2">
                    <Briefcase className="w-8 h-8 text-blue-500" />
                    <span className="text-2xl font-bold gradient-text">SAHROS</span>
                </Link>
                <div className="flex items-center gap-4">
                    <Link href="/#features" className="text-slate-300 hover:text-white transition-colors hidden md:block">
                        Features
                    </Link>
                    <Link href="/#pricing" className="text-slate-300 hover:text-white transition-colors hidden md:block">
                        Pricing
                    </Link>
                    {pathname !== '/login' && (
                        <Link href="/login" className="btn btn-ghost">
                            Login
                        </Link>
                    )}
                    {pathname !== '/register' && (
                        <Link href="/register" className="btn btn-primary">
                            Get Started
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
}
