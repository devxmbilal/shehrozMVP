import React, { useState } from 'react';
import type { UserProfile } from '../types';
import { SahrosLogoIcon } from './icons/SahrosLogoIcon';

interface UserSetupPanelProps {
  userProfile: UserProfile | null;
  onProfileSave: (profile: UserProfile) => void;
}

export const UserSetupPanel: React.FC<UserSetupPanelProps> = ({ userProfile, onProfileSave }) => {
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [companyName, setCompanyName] = useState(userProfile?.companyName || '');
  const [role, setRole] = useState(userProfile?.role || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName && companyName && role) {
      onProfileSave({ fullName, companyName, role });
    }
  };

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
        <div className="bg-white dark:bg-slate-800/50 p-8 rounded-2xl shadow-lg border border-slate-200 dark:border-slate-700">
            <div className="text-center mb-8">
                <SahrosLogoIcon className="w-12 h-12 text-blue-500 mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Welcome to SAHROS</h2>
                <p className="text-slate-500 dark:text-slate-400 mt-2">
                    {userProfile ? 'Update your profile information below.' : 'Please set up your user profile to get started.'}
                </p>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Full Name</label>
                    <input 
                        type="text" 
                        id="fullName" 
                        value={fullName} 
                        onChange={(e) => setFullName(e.target.value)} 
                        placeholder="e.g., Jane Doe" 
                        required 
                        className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                 <div>
                    <label htmlFor="companyName" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Company Name</label>
                    <input 
                        type="text" 
                        id="companyName" 
                        value={companyName} 
                        onChange={(e) => setCompanyName(e.target.value)} 
                        placeholder="e.g., Acme Corporation" 
                        required 
                        className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                    />
                </div>
                 <div>
                    <label htmlFor="role" className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-1">Your Role</label>
                    <input 
                        type="text" 
                        id="role" 
                        value={role} 
                        onChange={(e) => setRole(e.target.value)} 
                        placeholder="e.g., HR Manager" 
                        required 
                        className="w-full bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg p-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-blue-500"
                    />
                </div>

                <button 
                    type="submit" 
                    className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 transition-colors"
                >
                    {userProfile ? 'Update Profile' : 'Save & Continue'}
                </button>
            </form>
        </div>
    </div>
  );
};
