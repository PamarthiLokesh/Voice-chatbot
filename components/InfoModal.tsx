import React from 'react';
import { CANDIDATE_PROFILE } from '../constants';

interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center sticky top-0 bg-slate-900">
          <h2 className="text-2xl font-bold text-white">Candidate Profile</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 18 18"/></svg>
          </button>
        </div>
        <div className="p-6 space-y-6 text-slate-300">
          <div className="flex items-center space-x-4">
             <div className="w-16 h-16 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-bold">
               {CANDIDATE_PROFILE.name.charAt(0)}
             </div>
             <div>
               <h3 className="text-xl font-semibold text-white">{CANDIDATE_PROFILE.name}</h3>
               <p className="text-cyan-400">{CANDIDATE_PROFILE.role}</p>
             </div>
          </div>
          
          <section>
            <h4 className="text-sm uppercase tracking-wider text-slate-500 font-bold mb-2">Life Story</h4>
            <p className="leading-relaxed">{CANDIDATE_PROFILE.bio}</p>
          </section>

          <section>
            <h4 className="text-sm uppercase tracking-wider text-slate-500 font-bold mb-2">Superpower</h4>
            <div className="p-3 bg-cyan-950/30 border border-cyan-900/50 rounded-lg text-cyan-200">
              {CANDIDATE_PROFILE.superpower}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section>
              <h4 className="text-sm uppercase tracking-wider text-slate-500 font-bold mb-2">Growth Areas</h4>
              <ul className="list-disc list-inside space-y-1">
                {CANDIDATE_PROFILE.growthAreas.map((area, i) => (
                  <li key={i}>{area}</li>
                ))}
              </ul>
            </section>
             <section>
              <h4 className="text-sm uppercase tracking-wider text-slate-500 font-bold mb-2">Misconception</h4>
              <p>{CANDIDATE_PROFILE.misconception}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
