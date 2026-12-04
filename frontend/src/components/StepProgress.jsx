import React from 'react';
import { UploadCloud, CheckCircle2, FileCheck, ArrowRight, Download } from 'lucide-react';

export default function StepProgress({ currentStep, onSelectStep, counts }) {
  const steps = [
    {
      id: 1,
      title: "1. Upload Documents",
      sub: "Shipping Bills, Bank Inward, Settlements",
      icon: UploadCloud,
      completed: counts.hasUploads
    },
    {
      id: 2,
      title: "2. Auto-Reconcile & Review",
      sub: `${counts.reconciledCount || 0} Bills Evaluated`,
      icon: FileCheck,
      completed: counts.reconciledCount > 0
    },
    {
      id: 3,
      title: "3. Export Bank Packet",
      sub: "Excel Audit & Pre-Filled IRM Letters",
      icon: Download,
      completed: false
    }
  ];

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <nav aria-label="Progress">
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-6">
            {steps.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isDone = step.completed && currentStep > step.id;

              return (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => onSelectStep(step.id)}
                    className={`w-full text-left p-3 rounded-md border transition-all flex items-start gap-3 ${
                      isActive
                        ? "border-slate-900 bg-slate-900 text-white shadow-sm ring-1 ring-slate-900"
                        : isDone
                        ? "border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 text-slate-800"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded flex items-center justify-center shrink-0 text-sm font-semibold ${
                        isActive
                          ? "bg-slate-800 text-white"
                          : isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isDone ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-xs font-semibold ${isActive ? "text-white" : "text-slate-900"}`}>
                        {step.title}
                      </div>
                      <div className={`text-[11px] truncate ${isActive ? "text-slate-300" : "text-slate-500"}`}>
                        {step.sub}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </div>
  );
}
