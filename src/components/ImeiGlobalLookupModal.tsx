import React, { useEffect } from 'react';
import { Smartphone, X, ShieldCheck } from 'lucide-react';
import { DeviceItem } from '../types';
import { ImeiDeviceLookupCard } from './ImeiDeviceLookupCard';

interface ImeiGlobalLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  devices: DeviceItem[];
  initialImei?: string;
  onOpenDeviceDetail?: (device: DeviceItem) => void;
}

export const ImeiGlobalLookupModal: React.FC<ImeiGlobalLookupModalProps> = ({
  isOpen,
  onClose,
  devices,
  initialImei,
  onOpenDeviceDetail
}) => {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Statutory IMEI Device Verification Dossier"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in duration-200"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                  Statutory IMEI &amp; Device Lifecycle Dossier
                </h3>
                <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800/60">
                  DoT CEIR • CPCB Form-6
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                Official Central Equipment Identity Register check &amp; cryptographic chain of custody audit
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close IMEI verification modal"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition border border-slate-700 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <ImeiDeviceLookupCard
            devices={devices}
            initialImei={initialImei}
            embedded={true}
            showLifecycleSparkline={true}
            title="Search Any 15-Digit IMEI or Select Pre-Recorded Case"
            subtitle="Input any IMEI number to retrieve complete handset telemetry, visual lifecycle timeline with stage transition sparkline, Sanchar Saathi clearance, NIST sanitization ledger, and environmental yields."
            onOpenDeviceDetail={(dev) => {
              if (onOpenDeviceDetail) {
                onOpenDeviceDetail(dev);
              }
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};
