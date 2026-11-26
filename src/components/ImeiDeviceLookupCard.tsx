import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Search,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Copy,
  CheckCheck,
  Scale,
  CreditCard,
  Lock,
  RefreshCw,
  Tag,
  Radio,
  Printer,
  Layers,
  Flame,
  Award,
  Truck,
  ShieldAlert,
  Info,
  XCircle,
  SearchX,
  Calendar,
  Factory,
  FileCheck2,
  Activity
} from 'lucide-react';
import { DeviceItem } from '../types';
import {
  formatImei,
  generateValidImei,
  getImeiValidationDetails,
  findDeviceByImei,
  querySancharSaathiCeir,
  CeirLookupResult,
  PRE_RECORDED_IMEI_CASES,
  PreRecordedImeiCase,
  POPULAR_TACS
} from '../utils/imeiUtils';

interface ImeiDeviceLookupCardProps {
  devices: DeviceItem[];
  initialImei?: string;
  onOpenDeviceDetail?: (device: DeviceItem) => void;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  embedded?: boolean;
  showLifecycleSparkline?: boolean;
}

interface LifecycleStep {
  id: string;
  label: string;
  dateText: string;
  subText: string;
  state: 'completed' | 'active' | 'blocked' | 'pending';
  icon: React.ComponentType<{ className?: string }>;
}

interface StageTransitionPoint {
  id: string;
  shortLabel: string;
  fullLabel: string;
  durationHours: number | null;
  status: 'completed' | 'active' | 'blocked' | 'pending';
  fromTimeLabel: string;
  toTimeLabel: string;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11
};

function parseLifecycleTimestamp(raw?: string, fallbackYear = 2026): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  // ISO-like format: "2026-10-15 09:30:00 IST" or "2026-10-15"
  const isoMatch = trimmed.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (isoMatch) {
    return new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
      Number(isoMatch[4] || 10),
      Number(isoMatch[5] || 0),
      Number(isoMatch[6] || 0)
    ).getTime();
  }

  // Human format: "Completed on Oct 15 at 11:45 AM"
  const etaMatch = trimmed.match(
    /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s+at\s+(\d{1,2}):(\d{2})\s*(AM|PM)/i
  );
  if (etaMatch) {
    const month = MONTH_INDEX[etaMatch[1].toLowerCase()];
    let hour = Number(etaMatch[3]);
    const minute = Number(etaMatch[4]);
    const ampm = etaMatch[5].toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    return new Date(fallbackYear, month, Number(etaMatch[2]), hour, minute, 0).getTime();
  }

  const parsed = Date.parse(trimmed.replace(/\s*IST\s*$/i, ''));
  return Number.isFinite(parsed) ? parsed : null;
}

function parseSlotTimeOnDate(dateStr?: string, slotStr?: string, useEnd = true): number | null {
  if (!dateStr) return null;
  const baseMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!baseMatch) return null;
  const year = Number(baseMatch[1]);
  const month = Number(baseMatch[2]) - 1;
  const day = Number(baseMatch[3]);

  if (slotStr) {
    const matches = Array.from(slotStr.matchAll(/(\d{1,2}):(\d{2})\s*(AM|PM)/gi));
    const chosen = useEnd && matches.length > 1 ? matches[matches.length - 1] : matches[0];
    if (chosen) {
      let hour = Number(chosen[1]);
      const minute = Number(chosen[2]);
      const ampm = chosen[3].toUpperCase();
      if (ampm === 'PM' && hour < 12) hour += 12;
      if (ampm === 'AM' && hour === 12) hour = 0;
      return new Date(year, month, day, hour, minute, 0).getTime();
    }
  }
  return new Date(year, month, day, useEnd ? 17 : 10, 0, 0).getTime();
}

function formatDurationShort(hours: number): string {
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function buildDeviceLifecycleSteps(device: DeviceItem): {
  steps: LifecycleStep[];
  progressPct: number;
  completedCount: number;
  transitions: StageTransitionPoint[];
} {
  const isHold = device.status === 'HOLD';
  const isFlagged = device.status === 'FLAGGED';
  const isCertified = device.status === 'CERTIFIED' || device.status === 'RECYCLED';
  const isAccepted = device.status === 'ACCEPTED' || isCertified;
  const isFactoryStage =
    device.status === 'FACTORY_INSPECTION' || isAccepted;
  const isDispatched =
    device.status === 'READY_FOR_DISPATCH' || isFactoryStage;
  const isPaid =
    Boolean(device.payoutSentAt || device.payoutAcknowledgedAt) ||
    device.status === 'PAYMENT_SENT' ||
    device.status === 'PAYMENT_ACKNOWLEDGED' ||
    isDispatched;
  const isWiped =
    Boolean(device.wipeRecord && device.wipeRecord.status === 'Pass') ||
    device.status === 'WIPE_VERIFIED' ||
    isPaid;
  const isWiping = device.status === 'WIPING';
  const isPickedUp =
    device.pickupInfo?.status === 'Collected' ||
    device.pickupInfo?.status === 'In Transit to Hub' ||
    device.pickupInfo?.status === 'Reached Hub & Received by Engineer' ||
    device.status !== 'REGISTERED';

  const steps: LifecycleStep[] = [
    {
      id: 'registration',
      label: 'Registered',
      dateText: device.registeredAt || 'Recorded in Ledger',
      subText: `${device.city}, ${device.state}`,
      state: 'completed',
      icon: Calendar
    },
    {
      id: 'pickup',
      label: 'Pickup & Hub Intake',
      dateText: device.pickupInfo
        ? `${device.pickupInfo.scheduledDate} (${device.pickupInfo.timeSlot})`
        : device.registeredAt,
      subText: device.pickupInfo
        ? device.pickupInfo.reachesEngineerEta
        : device.hubLocation,
      state: isPickedUp ? 'completed' : 'active',
      icon: Truck
    },
    {
      id: 'wipe',
      label: 'CEIR & NIST Erasure',
      dateText:
        device.wipeRecord?.endTime ||
        device.wipeRecord?.startTime ||
        (isHold
          ? 'Locked on CEIR Hold'
          : isFlagged
          ? 'Paused on Audit Flag'
          : 'Awaiting Wiping Dock'),
      subText: device.wipeRecord
        ? `${device.wipeRecord.standard} (${device.wipeRecord.status})`
        : device.storageType === 'None'
        ? 'No Flash Storage (Hardware Triage)'
        : isHold
        ? 'Police FIR / iCloud Lock'
        : 'Pending Sanitization',
      state: isHold
        ? 'blocked'
        : isWiped || (device.storageType === 'None' && isPaid)
        ? 'completed'
        : isWiping
        ? 'active'
        : 'pending',
      icon: Lock
    },
    {
      id: 'payout',
      label: 'DBT Payout Settled',
      dateText:
        device.payoutAcknowledgedAt ||
        device.payoutSentAt ||
        (isHold || (isFlagged && device.payoutAmount === 0)
          ? 'Settlement Frozen'
          : 'Pending Verification'),
      subText:
        device.payoutAmount > 0
          ? `₹${device.payoutAmount.toLocaleString()} (${device.payoutMethod})`
          : 'Payout Blocked (₹0)',
      state: isHold || (isFlagged && device.payoutAmount === 0)
        ? 'blocked'
        : isPaid
        ? 'completed'
        : 'pending',
      icon: CreditCard
    },
    {
      id: 'factory',
      label: 'Factory Dismantling',
      dateText:
        device.interventions?.[0]?.timestamp ||
        (isFactoryStage ? device.updatedAt : isDispatched ? 'In Transit to Plant' : 'Scheduled'),
      subText: device.recyclerName || 'CPCB Authorized Plant',
      state: isFlagged
        ? 'blocked'
        : isAccepted
        ? 'completed'
        : isFactoryStage || isDispatched
        ? 'active'
        : 'pending',
      icon: Factory
    },
    {
      id: 'recycling',
      label: 'Recycled & Form-6 Cert',
      dateText: isCertified
        ? device.updatedAt
        : isAccepted
        ? 'Delamination / Recovery Active'
        : 'Pending Final Recycling',
      subText: device.certificateId
        ? `Cert: ${device.certificateId}`
        : isHold || isFlagged
        ? 'Halted Pending Clearance'
        : 'Final CPCB Certificate Pending',
      state: isHold || isFlagged
        ? 'blocked'
        : isCertified
        ? 'completed'
        : isAccepted
        ? 'active'
        : 'pending',
      icon: FileCheck2
    }
  ];

  const completedCount = steps.filter((s) => s.state === 'completed').length;
  const activeBonus = steps.some((s) => s.state === 'active') ? 0.5 : 0;
  const progressPct = Math.min(
    100,
    Math.round(((completedCount + activeBonus) / steps.length) * 100)
  );

  // Derive stage-to-stage elapsed durations (in hours) from the device's actual timeline dates
  const regTs = parseLifecycleTimestamp(device.registeredAt) ?? Date.now();
  const regYear = new Date(regTs).getFullYear();

  const pickupTs =
    parseLifecycleTimestamp(device.pickupInfo?.reachesEngineerEta, regYear) ??
    parseSlotTimeOnDate(
      device.pickupInfo?.scheduledDate,
      device.pickupInfo?.timeSlot,
      device.pickupInfo?.status !== 'Scheduled'
    );

  const payoutTs =
    parseLifecycleTimestamp(device.payoutAcknowledgedAt, regYear) ??
    parseLifecycleTimestamp(device.payoutSentAt, regYear);

  const updatedTs = parseLifecycleTimestamp(device.updatedAt, regYear);

  let wipeTs =
    parseLifecycleTimestamp(device.wipeRecord?.endTime, regYear) ??
    parseLifecycleTimestamp(device.wipeRecord?.startTime, regYear);
  if (!wipeTs && (device.storageType === 'None' || isFlagged) && pickupTs && payoutTs) {
    wipeTs = pickupTs + Math.min(4 * 3600000, Math.max(3600000, (payoutTs - pickupTs) * 0.25));
  } else if (!wipeTs && (isHold || isFlagged || isWiping)) {
    wipeTs = updatedTs;
  }

  const factoryTs =
    parseLifecycleTimestamp(device.interventions?.[0]?.timestamp, regYear) ??
    (isFactoryStage || isDispatched ? updatedTs : null);

  const recycledTs = isCertified || isAccepted ? updatedTs : null;

  const stageTimestamps: Array<number | null> = [
    regTs,
    pickupTs,
    wipeTs,
    payoutTs,
    factoryTs,
    recycledTs
  ];

  const transitionPairs = [
    { id: 's1-s2', shortLabel: 'S1→S2', fullLabel: 'Registration → Pickup & Hub' },
    { id: 's2-s3', shortLabel: 'S2→S3', fullLabel: 'Hub Intake → CEIR & NIST Wipe' },
    { id: 's3-s4', shortLabel: 'S3→S4', fullLabel: 'Sanitization → DBT Payout' },
    { id: 's4-s5', shortLabel: 'S4→S5', fullLabel: 'Payout → Factory Dismantling' },
    { id: 's5-s6', shortLabel: 'S5→S6', fullLabel: 'Dismantling → Form-6 Recycled' }
  ];

  const transitions: StageTransitionPoint[] = transitionPairs.map((pair, i) => {
    const startStep = steps[i];
    const endStep = steps[i + 1];
    const tStart = stageTimestamps[i];
    const tEnd = stageTimestamps[i + 1];

    const hasRealTransition =
      endStep.state !== 'pending' && tStart !== null && tEnd !== null;

    let durationHours: number | null = null;
    if (hasRealTransition && tStart !== null && tEnd !== null) {
      const diffHrs = (tEnd - tStart) / 3600000;
      durationHours = Number(Math.max(0.2, diffHrs).toFixed(1));
    }

    return {
      id: pair.id,
      shortLabel: pair.shortLabel,
      fullLabel: pair.fullLabel,
      durationHours,
      status: endStep.state,
      fromTimeLabel: startStep.dateText,
      toTimeLabel: endStep.dateText
    };
  });

  return { steps, progressPct, completedCount, transitions };
}

export const ImeiDeviceLookupCard: React.FC<ImeiDeviceLookupCardProps> = ({
  devices,
  initialImei,
  onOpenDeviceDetail,
  title = 'Sanchar Saathi CEIR & Device IMEI Verification Terminal',
  subtitle = 'Query Central Equipment Identity Register (CEIR) by 15-digit IMEI. Verifies handset authenticity, theft clearance, and traces physical chain of custody through NIST wiping and calibrated dispatch.',
  embedded = false,
  showLifecycleSparkline = false
}) => {
  const defaultImei = initialImei || PRE_RECORDED_IMEI_CASES[0].imei;
  const [inputImei, setInputImei] = useState<string>(defaultImei);
  const [searchedImei, setSearchedImei] = useState<string>(defaultImei);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [generatedToast, setGeneratedToast] = useState<string | null>(null);
  const [hoveredStageIdx, setHoveredStageIdx] = useState<number | null>(null);
  const [activeDossierTab, setActiveDossierTab] = useState<
    'overview' | 'ceir' | 'custody' | 'wipe' | 'financial' | 'materials'
  >('overview');

  useEffect(() => {
    if (initialImei && initialImei.trim()) {
      setInputImei(initialImei);
      setSearchedImei(initialImei);
    }
  }, [initialImei]);

  useEffect(() => {
    setHoveredStageIdx(null);
  }, [searchedImei]);

  const cleanSearch = searchedImei.replace(/[\s-]/g, '');
  const matchedDevice = findDeviceByImei(devices, searchedImei);
  const searchValidation = getImeiValidationDetails(searchedImei);
  const inputValidation = getImeiValidationDetails(inputImei);

  // Determine exact lookup state
  const isInvalidFormat =
    searchValidation.status !== 'empty' &&
    searchValidation.status !== 'valid' &&
    !matchedDevice;
  const isNotFound =
    searchValidation.status === 'valid' && !matchedDevice;
  const isEmptySearch = searchValidation.status === 'empty';

  const ceirInfo: CeirLookupResult = querySancharSaathiCeir(cleanSearch, matchedDevice);

  const handleSearch = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setSearchedImei(inputImei.trim());
      setIsVerifying(false);
    }, 250);
  };

  const handleSelectPreset = (preset: PreRecordedImeiCase) => {
    setInputImei(preset.imei);
    setSearchedImei(preset.imei);
  };

  const handleGenerateValidRandomUnregistered = () => {
    const brands = ['Samsung', 'Apple', 'OnePlus', 'Google', 'Xiaomi', 'Dell', 'Lenovo'];
    const randomBrand = brands[Math.floor(Math.random() * brands.length)];
    const newImei = generateValidImei(randomBrand);
    setInputImei(newImei);
    setSearchedImei(newImei);
    setGeneratedToast(
      `Generated valid 15-digit IMEI (${randomBrand} TAC) with passing Luhn checksum — queried against National Registry.`
    );
    setTimeout(() => setGeneratedToast(null), 4000);
  };

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusBadge = () => {
    if (ceirInfo.ceirStatus === 'REPORTED STOLEN') {
      return {
        label: 'STOLEN IN POLICE FIR (QUARANTINED)',
        classes: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
        icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
      };
    }
    if (ceirInfo.ceirStatus === 'DUPLICATE / CLONED') {
      return {
        label: 'CLONED IMEI ANOMALY (EIR BLOCKED)',
        classes: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
      };
    }
    if (ceirInfo.ceirStatus === 'FLAGGED / DISCREPANCY') {
      return {
        label: 'SCALE DISCREPANCY (-16.2%)',
        classes: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
        icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
      };
    }
    return {
      label: 'SANCHAR SAATHI: CLEAN & GENUINE',
      classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
    };
  };

  const statusBadge = getStatusBadge();

  const LIFECYCLE_STAGES = [
    { num: 1, name: 'Doorstep Registered', code: 'REGISTERED' },
    { num: 2, name: 'CEIR Sanchar Saathi', code: 'CEIR_VERIFIED' },
    { num: 3, name: 'IoT Calibrated Tare', code: 'SCALE_WEIGHED' },
    { num: 4, name: 'NIST SP 800-88 Purge', code: 'WIPING' },
    { num: 5, name: 'Wipe Hash Verified', code: 'WIPE_VERIFIED' },
    { num: 6, name: 'UPI DBT Payout', code: 'PAYMENT_SENT' },
    { num: 7, name: 'Electric Fleet Transit', code: 'READY_FOR_DISPATCH' },
    { num: 8, name: 'Factory Inward Triage', code: 'FACTORY_INSPECTION' },
    { num: 9, name: 'Material Dismantling', code: 'ACCEPTED' },
    { num: 10, name: 'CPCB Form-6 Cert', code: 'CERTIFIED' }
  ];

  const getStageIndex = (status?: string) => {
    switch (status) {
      case 'REGISTERED':
        return 1;
      case 'WIPING':
        return 4;
      case 'WIPE_VERIFIED':
      case 'PURGED_NIST':
        return 5;
      case 'PAYMENT_SENT':
      case 'PAYMENT_ACKNOWLEDGED':
        return 6;
      case 'READY_FOR_DISPATCH':
        return 7;
      case 'FACTORY_INSPECTION':
        return 8;
      case 'ACCEPTED':
        return 9;
      case 'CERTIFIED':
      case 'RECYCLED':
        return 10;
      case 'HOLD':
        return 2;
      case 'FLAGGED':
        return 3;
      default:
        return 1;
    }
  };

  const currentStageNum = getStageIndex(matchedDevice?.status);
  const timelineSummary = matchedDevice ? buildDeviceLifecycleSteps(matchedDevice) : null;
  const recognizedTac = cleanSearch.length >= 8
    ? POPULAR_TACS.find((t) => t.tac === cleanSearch.slice(0, 8))
    : undefined;

  return (
    <div
      className={
        embedded
          ? 'space-y-6'
          : 'bg-slate-900 border border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-6'
      }
    >
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div className="flex items-start gap-3">
          <span className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shrink-0 mt-0.5">
            <Smartphone className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                {title}
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-cyan-950 text-cyan-300 border border-cyan-800 font-bold uppercase">
                DoT • CEIR Gateway
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed max-w-3xl">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleGenerateValidRandomUnregistered}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-xs font-bold text-white transition flex items-center gap-1.5 shadow-md shadow-purple-950/40"
            title="Generate a brand new authentic 15-digit IMEI with Luhn checksum"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Generate Unique IMEI</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition"
            title="Print Official IMEI Dossier"
            aria-label="Print Official IMEI Dossier"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {generatedToast && (
        <div className="p-3.5 rounded-xl bg-purple-950/80 border border-purple-600/60 text-purple-200 text-xs flex items-center gap-2.5 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
          <span>{generatedToast}</span>
        </div>
      )}

      {/* Input Field & Search Action */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div
            className={`flex-1 flex items-center gap-2.5 bg-slate-950 border rounded-2xl px-3.5 py-2.5 transition focus-within:ring-1 ${
              inputImei.trim().length > 0 && inputValidation.status !== 'valid'
                ? 'border-amber-500/70 focus-within:border-amber-400 focus-within:ring-amber-500/30'
                : 'border-slate-800 focus-within:border-cyan-500 focus-within:ring-cyan-500/30'
            }`}
          >
            <Radio className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={inputImei}
              onChange={(e) => setInputImei(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Enter 15-digit device IMEI (e.g., 864920048192839)..."
              maxLength={22}
              aria-label="15-digit IMEI number input"
              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-mono text-white placeholder-slate-500 focus:outline-none"
            />
            {inputImei.trim().length > 0 && (
              <span
                className={`px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold shrink-0 whitespace-nowrap ${
                  inputValidation.status === 'valid'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : inputValidation.status === 'invalid_chars'
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                }`}
              >
                {inputValidation.status === 'valid'
                  ? '15/15 • LUHN OK'
                  : inputValidation.status === 'invalid_chars'
                  ? 'INVALID CHARS'
                  : inputValidation.status === 'luhn_mismatch'
                  ? 'LUHN MISMATCH'
                  : `${inputValidation.digitCount}/15 DIGITS`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSearch}
            disabled={isVerifying}
            className="px-5 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-950/50 shrink-0"
          >
            {isVerifying ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            <span>{isVerifying ? 'Querying CEIR...' : 'Query Device Dossier'}</span>
          </button>
        </div>

        {/* Quick Diagnostic Scenarios Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2">
          <span className="text-slate-400">
            Quick Diagnostics: Test validation &amp; registry edge cases
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setInputImei('86492004ABC');
                setSearchedImei('86492004ABC');
              }}
              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-mono transition"
            >
              Test Invalid Format
            </button>
            <button
              type="button"
              onClick={() => {
                const unregistered = generateValidImei('Realme', 'UNREG-9988');
                setInputImei(unregistered);
                setSearchedImei(unregistered);
              }}
              className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono transition"
            >
              Test Valid Not-Found IMEI
            </button>
          </div>
        </div>

        {/* 10 Pre-recorded Cases Quick-Select Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
            <span className="flex items-center gap-1.5 text-[11px]">
              <Tag className="w-3.5 h-3.5 text-cyan-400" />
              <strong>10 Pre-Recorded Cases &amp; Possibilities (Click to Inspect Full Timeline):</strong>
            </span>
            <span className="text-[10px] text-slate-500 hidden sm:inline">
              Covering every role &amp; statutory outcome
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-1">
            {PRE_RECORDED_IMEI_CASES.map((preset, idx) => {
              const isSelected = cleanSearch === preset.imei;
              return (
                <button
                  key={preset.imei}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-3 rounded-xl text-left border transition flex flex-col justify-between gap-1.5 h-full group ${
                    isSelected
                      ? 'bg-cyan-950/70 border-cyan-400 text-white shadow-lg shadow-cyan-950/40 ring-1 ring-cyan-400'
                      : 'bg-slate-950/80 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                  }`}
                  title={`${preset.title}: ${preset.scenario}`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono text-slate-400">#{idx + 1}</span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded border font-semibold truncate ${preset.badgeColor}`}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <div className="text-xs font-bold truncate group-hover:text-cyan-300 transition">
                    {preset.title}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 truncate tabular-nums">
                    IMEI: {preset.imei.slice(0, 4)}...{preset.imei.slice(-4)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* STATE A: Empty Input */}
      {isEmptySearch && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center mx-auto">
            <Search className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-white">Enter a 15-Digit IMEI Number</h4>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Type any 15-digit GSMA IMEI above or click one of the 10 pre-recorded device scenarios to inspect its lifecycle timeline and statutory dossier.
          </p>
        </div>
      )}

      {/* STATE B: Invalid Format Warning State */}
      {isInvalidFormat && (
        <div
          role="alert"
          className="bg-rose-950/30 border-2 border-rose-500/50 rounded-2xl p-6 space-y-4 animate-in fade-in"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-mono font-bold uppercase">
                    Invalid Format
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Input: &ldquo;{searchedImei}&rdquo;
                  </span>
                </div>
                <h4 className="text-base font-bold text-white">
                  IMEI Structure Validation Failed
                </h4>
                <p className="text-xs text-rose-200/90 leading-relaxed">
                  {searchValidation.message}
                </p>
              </div>
            </div>
          </div>

          {/* Expected Structure Diagnostic Box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-950/90 border border-rose-900/50 rounded-xl p-4">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                Expected Structure
              </span>
              <span className="font-mono font-bold text-slate-200">
                15 Numeric Digits (AA-BBBBBB-CCCCCC-D)
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                Digits Detected
              </span>
              <span className="font-mono font-bold text-amber-300">
                {searchValidation.digitCount} / 15 digits
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                GSMA Luhn-10 Checksum
              </span>
              <span className="font-mono font-bold text-rose-400">
                {searchValidation.status === 'luhn_mismatch'
                  ? `Mismatch (Expected ${searchValidation.expectedCheckDigit}, Got ${searchValidation.actualCheckDigit})`
                  : 'Incomplete / Non-Numeric'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleSelectPreset(PRE_RECORDED_IMEI_CASES[0])}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Load Valid Sample Device ({PRE_RECORDED_IMEI_CASES[0].imei})</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateValidRandomUnregistered}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Generate Valid 15-Digit IMEI</span>
            </button>
          </div>
        </div>
      )}

      {/* STATE C: Valid 15-Digit Format, But Not Found in Registry Database */}
      {isNotFound && (
        <div
          role="status"
          className="bg-amber-950/20 border-2 border-amber-500/40 rounded-2xl p-6 space-y-4 animate-in fade-in"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                <SearchX className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold uppercase">
                    Not Found
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                    15-DIGIT LUHN VALID ✓
                  </span>
                </div>
                <h4 className="text-base font-bold text-white">
                  IMEI Not Registered in National CPCB E-Waste Database
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                  The IMEI <strong className="font-mono text-amber-300">{formatImei(cleanSearch)}</strong> has a valid 15-digit GSMA structure and passes the Luhn check digit, but no registration, pickup, sanitization, or recycling record exists in the portal database.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-950/90 border border-slate-800 rounded-xl p-4">
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                GSMA TAC Prefix
              </span>
              <span className="font-mono font-bold text-cyan-400">
                {cleanSearch.slice(0, 8)}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                Detected Manufacturer
              </span>
              <span className="font-semibold text-white">
                {recognizedTac ? `${recognizedTac.brand} (${recognizedTac.model})` : 'Unmapped GSMA TAC'}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase text-slate-500 block">
                Registry Lifecycle Status
              </span>
              <span className="font-mono font-bold text-amber-400">
                NO RECORD FOUND (0/6 Stages)
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleSelectPreset(PRE_RECORDED_IMEI_CASES[0])}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white transition flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>View Registered Sample Device</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset(PRE_RECORDED_IMEI_CASES[8])}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition"
            >
              View New Doorstep Booking Sample
            </button>
          </div>
        </div>
      )}

      {/* STATE D: Device Found in Database — Full Visual Lifecycle Timeline + Complete Dossier */}
      {matchedDevice && timelineSummary && (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6 animate-in fade-in">
          {/* Top Identification Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${statusBadge.classes}`}
                >
                  {statusBadge.icon}
                  <span>{statusBadge.label}</span>
                </span>
                <span className="text-xs font-mono text-cyan-400 bg-cyan-950/70 px-2.5 py-1 rounded-md border border-cyan-800/80 font-bold">
                  {ceirInfo.dotApprovalCode}
                </span>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-md border border-emerald-800/60">
                  Luhn: {ceirInfo.luhnValid ? 'PASS ✓' : 'CHECKED'}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  {matchedDevice.brand} {matchedDevice.model}
                </h2>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                  {matchedDevice.id}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                  STATUS: {matchedDevice.status}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>
                  Category: <strong className="text-slate-200">{matchedDevice.category}</strong>
                </span>
                <span>•</span>
                <span>
                  Condition: <strong className="text-slate-200">{matchedDevice.condition}</strong>
                </span>
                <span>•</span>
                <span>
                  Serial: <strong className="font-mono text-slate-300">{matchedDevice.serialNumber}</strong>
                </span>
                <span>•</span>
                <span>
                  Hub: <strong className="text-slate-200">{matchedDevice.hubLocation}</strong>
                </span>
              </div>
            </div>

            {/* Formatted IMEI Display Box */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 self-start lg:self-auto flex items-center gap-3">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-mono block">
                  15-Digit Universal IMEI
                </span>
                <span className="text-sm sm:text-base font-mono font-black text-cyan-400 tracking-wider">
                  {formatImei(matchedDevice.imei || cleanSearch)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(matchedDevice.imei || cleanSearch, 'imei')}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                title="Copy 15-digit IMEI to clipboard"
              >
                {copiedField === 'imei' ? (
                  <CheckCheck className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              {onOpenDeviceDetail && (
                <button
                  type="button"
                  onClick={() => onOpenDeviceDetail(matchedDevice)}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white transition whitespace-nowrap"
                >
                  Open in Console
                </button>
              )}
            </div>
          </div>

          {/* Visual Device Lifecycle History Timeline (Progress Bar + Stage Sparkline + Key Dates Stepper) */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
                <h4 className="text-xs sm:text-sm font-bold text-white tracking-tight">
                  Device Lifecycle History Timeline (Registration → Pickup → Recycling)
                </h4>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] font-mono tabular-nums">
                <span className="text-slate-400">
                  {timelineSummary.completedCount} / {timelineSummary.steps.length} Milestones
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span
                  className={`font-bold ${
                    matchedDevice.status === 'HOLD' || matchedDevice.status === 'FLAGGED'
                      ? 'text-rose-400'
                      : timelineSummary.progressPct === 100
                      ? 'text-emerald-400'
                      : 'text-cyan-400'
                  }`}
                >
                  {timelineSummary.progressPct}% Complete
                </span>
              </div>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  matchedDevice.status === 'HOLD' || matchedDevice.status === 'FLAGGED'
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                    : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400'
                }`}
                style={{ width: `${timelineSummary.progressPct}%` }}
              />
            </div>

            {/* Small Stage-to-Stage Transition Duration Sparkline (rendered inside ImeiGlobalLookupModal) */}
            {showLifecycleSparkline && (() => {
              const recordedTransitions = timelineSummary.transitions.filter(
                (t) => t.durationHours !== null
              );
              const totalHours = recordedTransitions.reduce(
                (sum, t) => sum + (t.durationHours || 0),
                0
              );
              const avgHours =
                recordedTransitions.length > 0
                  ? totalHours / recordedTransitions.length
                  : 0;
              const peakTransition = recordedTransitions.reduce<StageTransitionPoint | null>(
                (max, t) =>
                  !max || (t.durationHours || 0) > (max.durationHours || 0) ? t : max,
                null
              );
              const maxDuration = Math.max(
                10,
                ...recordedTransitions.map((t) => t.durationHours || 0)
              );

              const width = 560;
              const height = 88;
              const padX = 44;
              const padTop = 20;
              const padBottom = 18;
              const plotHeight = height - padTop - padBottom;
              const xStep = (width - padX * 2) / (timelineSummary.transitions.length - 1);

              const coords = timelineSummary.transitions.map((t, idx) => {
                const x = padX + idx * xStep;
                const y =
                  t.durationHours !== null
                    ? padTop + plotHeight - (t.durationHours / maxDuration) * plotHeight
                    : padTop + plotHeight;
                return { x, y, item: t, idx };
              });

              const recordedCoords = coords.filter((c) => c.item.durationHours !== null);
              const linePath =
                recordedCoords.length > 1
                  ? recordedCoords
                      .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
                      .join(' ')
                  : '';
              const areaPath =
                recordedCoords.length > 1
                  ? `${linePath} L ${recordedCoords[recordedCoords.length - 1].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} L ${recordedCoords[0].x.toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
                  : '';

              const strokeColor =
                matchedDevice.status === 'HOLD' || matchedDevice.status === 'FLAGGED'
                  ? '#fb7185'
                  : '#22d3ee';
              const gradId = `imei-spark-${matchedDevice.id.replace(/[^a-zA-Z0-9]/g, '')}`;
              const inspected =
                hoveredStageIdx !== null ? timelineSummary.transitions[hoveredStageIdx] : null;

              return (
                <div
                  aria-label="Stage-to-stage lifecycle duration sparkline"
                  className="p-4 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2">
                      <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="font-semibold text-slate-200">
                        Time Between Lifecycle Stages
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums text-[11px] text-slate-400">
                      <span>
                        Elapsed:{' '}
                        <strong className="text-white">
                          {recordedTransitions.length > 0 ? formatDurationShort(totalHours) : '0h'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Avg/Stage:{' '}
                        <strong className="text-cyan-300">
                          {recordedTransitions.length > 0 ? formatDurationShort(avgHours) : '—'}
                        </strong>
                      </span>
                      {peakTransition && peakTransition.durationHours !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            Peak:{' '}
                            <strong className="text-amber-300">
                              {formatDurationShort(peakTransition.durationHours)} ({peakTransition.shortLabel})
                            </strong>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Interactive SVG Sparkline */}
                  <div className="w-full">
                    <svg
                      viewBox={`0 0 ${width} ${height}`}
                      className="w-full h-24 overflow-visible select-none"
                      role="img"
                      aria-label={`Sparkline showing elapsed hours between lifecycle stages for ${matchedDevice.brand} ${matchedDevice.model}`}
                    >
                      <defs>
                        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                        </linearGradient>
                      </defs>

                      {/* Baseline reference track */}
                      <line
                        x1={padX}
                        y1={padTop + plotHeight}
                        x2={width - padX}
                        y2={padTop + plotHeight}
                        stroke="#1e293b"
                        strokeWidth="1.5"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1={padX}
                        y1={padTop + plotHeight * 0.5}
                        x2={width - padX}
                        y2={padTop + plotHeight * 0.5}
                        stroke="#1e293b"
                        strokeWidth="1"
                        strokeDasharray="2 4"
                      />

                      {/* Area & Stroke for recorded intervals */}
                      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
                      {linePath && (
                        <path
                          d={linePath}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Data Point Markers & Duration Labels */}
                      {coords.map((pt) => {
                        const isRecorded = pt.item.durationHours !== null;
                        const isBlocked = pt.item.status === 'blocked';
                        const isActive = pt.item.status === 'active';
                        const isHovered = hoveredStageIdx === pt.idx;

                        const dotFill = !isRecorded
                          ? '#0f172a'
                          : isBlocked
                          ? '#f43f5e'
                          : isActive
                          ? '#22d3ee'
                          : '#10b981';
                        const dotStroke = !isRecorded
                          ? '#475569'
                          : isBlocked
                          ? '#fda4af'
                          : isActive
                          ? '#a5f3fc'
                          : '#6ee7b7';

                        return (
                          <g
                            key={pt.item.id}
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredStageIdx(pt.idx)}
                            onMouseLeave={() => setHoveredStageIdx(null)}
                            onClick={() =>
                              setHoveredStageIdx((prev) => (prev === pt.idx ? null : pt.idx))
                            }
                          >
                            {/* Value label above point */}
                            <text
                              x={pt.x}
                              y={Math.max(10, pt.y - 9)}
                              textAnchor="middle"
                              className="fill-slate-300 font-mono text-[10px] font-bold"
                            >
                              {isRecorded && pt.item.durationHours !== null
                                ? formatDurationShort(pt.item.durationHours)
                                : '—'}
                            </text>

                            {/* Vertical guide on hover */}
                            {isHovered && (
                              <line
                                x1={pt.x}
                                y1={padTop}
                                x2={pt.x}
                                y2={padTop + plotHeight}
                                stroke={strokeColor}
                                strokeWidth="1"
                                strokeOpacity="0.45"
                              />
                            )}

                            {/* Outer halo */}
                            {isRecorded && (
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={isHovered ? 8 : 5.5}
                                fill={dotFill}
                                fillOpacity="0.22"
                              />
                            )}

                            {/* Core point */}
                            <circle
                              cx={pt.x}
                              cy={pt.y}
                              r={isHovered ? 5 : 4}
                              fill={dotFill}
                              stroke={dotStroke}
                              strokeWidth="1.75"
                            />

                            {/* Bottom axis label */}
                            <text
                              x={pt.x}
                              y={height - 1}
                              textAnchor="middle"
                              className={`font-mono text-[9.5px] ${
                                isHovered
                                  ? 'fill-white font-bold'
                                  : isRecorded
                                  ? 'fill-slate-400'
                                  : 'fill-slate-600'
                              }`}
                            >
                              {pt.item.shortLabel}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Detail readout bar for hovered/selected transition */}
                  <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-slate-400">
                    {inspected ? (
                      <>
                        <span className="text-slate-200 font-medium">
                          {inspected.fullLabel}:{' '}
                          <strong className="font-mono text-cyan-300">
                            {inspected.durationHours !== null
                              ? `${inspected.durationHours} hrs (${formatDurationShort(inspected.durationHours)})`
                              : 'Pending'}
                          </strong>
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {inspected.fromTimeLabel} → {inspected.toTimeLabel}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          Hover or tap any node to inspect exact inter-stage latency from recorded timestamps.
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">
                          {recordedTransitions.length} of {timelineSummary.transitions.length} transitions measured
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* 6-Step Key Milestone Cards with Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {timelineSummary.steps.map((step, index) => {
                const StepIcon = step.icon;
                const badgeClasses =
                  step.state === 'completed'
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : step.state === 'active'
                    ? 'bg-cyan-950/60 border-cyan-400/60 text-white shadow-md shadow-cyan-950/30'
                    : step.state === 'blocked'
                    ? 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400';

                return (
                  <div
                    key={step.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2 transition ${badgeClasses}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-mono font-bold uppercase opacity-80">
                        Step {index + 1}
                      </span>
                      {step.state === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : step.state === 'blocked' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      ) : step.state === 'active' ? (
                        <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin shrink-0" />
                      ) : (
                        <StepIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white leading-snug">
                        {step.label}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-300 mt-1 break-words">
                        {step.dateText}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5 leading-tight">
                      {step.subText}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* If Blacklisted / Stolen FIR or Flagged: Show Warning Banner */}
          {(ceirInfo.isBlacklisted || matchedDevice.status === 'FLAGGED' || matchedDevice.status === 'HOLD') && (
            <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/60 text-rose-200 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <span>
                  {ceirInfo.isBlacklisted
                    ? 'Sanchar Saathi DoT Blacklist Alert — Central Police / EIR Hold Active'
                    : `Statutory Compliance Alert — ${matchedDevice.status}`}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-rose-400 font-semibold block">Primary Reason / Reference:</span>
                  <p className="font-mono text-slate-200">
                    {matchedDevice.holdReason ||
                      matchedDevice.flagReason ||
                      ceirInfo.firReference}
                  </p>
                  {ceirInfo.policeStation && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Jurisdiction: {ceirInfo.policeStation}
                    </p>
                  )}
                </div>
                <div>
                  <span className="text-rose-400 font-semibold block">Statutory Handling Protocol:</span>
                  <p className="text-slate-200 font-medium">
                    {matchedDevice.flagNotes || ceirInfo.quarantineDirective || ceirInfo.actionRequired}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Dossier Tabs Navigation */}
          <div className="flex items-center gap-2 border-b border-slate-800 overflow-x-auto pb-2">
            {[
              { id: 'overview', label: 'Device Overview', icon: Info },
              { id: 'ceir', label: 'CEIR Telecom Specs', icon: Radio },
              { id: 'custody', label: '10-Step Chain of Custody', icon: Layers },
              { id: 'wipe', label: 'NIST 800-88 Sanitization', icon: Lock },
              { id: 'financial', label: 'Payout & Consignor', icon: CreditCard },
              { id: 'materials', label: 'Material Yield & ESG', icon: Award }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeDossierTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveDossierTab(tab.id as typeof activeDossierTab)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab 1: Device Overview */}
          {activeDossierTab === 'overview' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Gross Scale Weight</span>
                  <div className="text-lg font-bold font-mono text-emerald-400 flex items-center gap-1">
                    <Scale className="w-4 h-4" />
                    <span>{matchedDevice.intakeWeightKg} kg</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {matchedDevice.factoryWeightKg !== undefined
                      ? `Factory: ${matchedDevice.factoryWeightKg} kg (${matchedDevice.weightDiscrepancyPct ?? 0}%)`
                      : 'IoT NABL Scale Calibrated'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Total Consignor Payout</span>
                  <div className="text-lg font-bold font-mono text-white flex items-center gap-1">
                    <CreditCard className="w-4 h-4 text-purple-400" />
                    <span>₹{matchedDevice.payoutAmount.toLocaleString()}</span>
                  </div>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    {matchedDevice.payoutTxnRef
                      ? `Settled (${matchedDevice.payoutMethod})`
                      : matchedDevice.payoutAmount === 0
                      ? 'Frozen / Hold'
                      : 'Pending Settlement'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Battery / Energy Health</span>
                  <div className="text-sm font-bold text-slate-200 flex items-center gap-1 mt-0.5">
                    <Flame className="w-4 h-4 text-amber-400" />
                    <span>
                      {matchedDevice.batteryPresent
                        ? matchedDevice.batteryHealth || 'Inspected'
                        : 'No Battery Module'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {matchedDevice.batteryDecayModel?.healthPct
                      ? `${matchedDevice.batteryDecayModel.healthPct}% Capacity SOH`
                      : matchedDevice.batteryPresent
                      ? 'Evaluated at Intake'
                      : 'Passive / AC Powered'}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                  <span className="text-[10px] text-slate-500 uppercase font-mono">Carbon CO₂ Avoided</span>
                  <div className="text-lg font-bold font-mono text-cyan-400 flex items-center gap-1">
                    <Award className="w-4 h-4" />
                    <span>{matchedDevice.co2SavedKg.toFixed(1)} kg</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {matchedDevice.certificateId ? 'Form-6 Certified' : 'Projected Circular Offset'}
                  </span>
                </div>
              </div>

              {/* Quick Metadata Matrix */}
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-mono">Consignor Name:</span>
                  <strong className="text-white text-xs">{matchedDevice.userName}</strong>
                  <span className="text-slate-400 font-mono text-[11px] block">{matchedDevice.userPhone}</span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-mono">Storage Architecture:</span>
                  <strong className="text-white text-xs">
                    {matchedDevice.storageType || 'None'}
                    {matchedDevice.storageSizeGb ? ` (${matchedDevice.storageSizeGb} GB)` : ''}
                  </strong>
                  <span className="text-slate-400 font-mono text-[11px] block">
                    {matchedDevice.uefiVersion || 'Hardware Telemetry Recorded'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-mono">
                    Assigned Logistics Transit Batch:
                  </span>
                  <strong className="text-white font-mono text-xs">
                    {matchedDevice.batchId || 'Awaiting Batch Assignment'}
                  </strong>
                  <span className="text-slate-400 text-[11px] block">
                    {matchedDevice.recyclerName || 'CPCB Authorized Partner'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: CEIR Telecom & Police Specs */}
          {activeDossierTab === 'ceir' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-cyan-400" />
                    <span>Department of Telecommunications (DoT) Sanchar Saathi Technical Clearance</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400">LIVE GATEWAY SYNC</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2 font-mono text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[10px]">GSMA Type Allocation Code (TAC):</span>
                      <strong className="text-white text-xs">
                        {(matchedDevice.imei || cleanSearch).slice(0, 8)} ({ceirInfo.brand})
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">SAR Radiation Emission (Head):</span>
                      <strong className="text-slate-200">{ceirInfo.sarHeadValue}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Supported Cellular &amp; Hardware Interface:</span>
                      <span className="text-slate-300">{ceirInfo.supportedNetworks}</span>
                    </div>
                  </div>

                  <div className="space-y-2 font-mono text-[11px]">
                    <div>
                      <span className="text-slate-500 block text-[10px]">DoT TEC Authorization Code:</span>
                      <strong className="text-cyan-400 text-xs">{ceirInfo.dotApprovalCode}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">CEIR Central Stolen Database Status:</span>
                      <strong className={ceirInfo.isBlacklisted ? 'text-rose-400' : 'text-emerald-400'}>
                        {ceirInfo.ceirStatus}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Statutory Action Directive:</span>
                      <span className="text-slate-300">{ceirInfo.actionRequired}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: 10-Step Chain of Custody */}
          {activeDossierTab === 'custody' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>Statutory 10-Step Chain of Custody Telemetry</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    Step {currentStageNum} of 10 Reached
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {LIFECYCLE_STAGES.map((step) => {
                    const isDone = currentStageNum >= step.num;
                    const isCurrent = currentStageNum === step.num;
                    return (
                      <div
                        key={step.num}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-1 text-xs transition ${
                          isCurrent
                            ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-md'
                            : isDone
                            ? 'bg-slate-950 border-emerald-500/40 text-slate-300'
                            : 'bg-slate-950/40 border-slate-800 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-bold">Stage {step.num}</span>
                          {isDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <span className="w-2 h-2 rounded-full bg-slate-700" />
                          )}
                        </div>
                        <div className="font-bold text-[11px] leading-tight mt-1">{step.name}</div>
                        <span className="text-[9px] font-mono text-slate-500">{step.code}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 flex items-center gap-2">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    {matchedDevice.pickupInfo?.currentStageDescription ||
                      `Asset currently active in Stage ${currentStageNum}: verified against National CPCB Registry under G.S.R. 699(E).`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: NIST SP 800-88 Sanitization */}
          {activeDossierTab === 'wipe' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-emerald-400" />
                    <span>NIST SP 800-88 Rev. 2 &amp; IEEE 2883-2022 Cryptographic Data Sanitization Record</span>
                  </span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      matchedDevice.wipeRecord?.status === 'Pass'
                        ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                        : matchedDevice.wipeRecord?.status === 'In Progress'
                        ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                        : 'bg-slate-950 text-slate-400 border-slate-700'
                    }`}
                  >
                    {matchedDevice.wipeRecord
                      ? `${matchedDevice.wipeRecord.status.toUpperCase()} — ${matchedDevice.wipeRecord.recoverySampleTest}`
                      : matchedDevice.storageType === 'None'
                      ? 'NON-STORAGE HARDWARE'
                      : 'AWAITING SANITIZATION DOCK'}
                  </span>
                </div>

                {matchedDevice.wipeRecord ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                    <div className="space-y-2">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Sanitization Standard:</span>
                        <strong className="text-white">{matchedDevice.wipeRecord.standard}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Sanitization Method:</span>
                        <span className="text-slate-300">{matchedDevice.wipeRecord.method}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Verification SHA-256 Merkle Hash:</span>
                        <span className="text-cyan-400 break-all text-[10px]">
                          {matchedDevice.wipeRecord.verificationHash}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <span className="text-slate-500 block text-[10px]">Executing Engineer:</span>
                        <strong className="text-white">{matchedDevice.wipeRecord.engineerName}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Sanitization Tool &amp; Window:</span>
                        <span className="text-slate-300">
                          {matchedDevice.wipeRecord.toolName} {matchedDevice.wipeRecord.toolVersion} ({matchedDevice.wipeRecord.startTime} → {matchedDevice.wipeRecord.endTime})
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[10px]">Forensic Verification Notes:</span>
                        <span className="text-emerald-400 font-bold">{matchedDevice.wipeRecord.notes}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                    {matchedDevice.storageType === 'None'
                      ? 'This hardware unit contains no persistent user storage media (Powerwall / Solar PV module). Exempt from NIST SP 800-88 storage purge.'
                      : `Unit is currently in ${matchedDevice.status} status. NIST SP 800-88 cryptographic sanitization has not yet completed for this asset.`}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tab 5: Financial & Consignor Details */}
          {activeDossierTab === 'financial' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4 text-purple-400" />
                    <span>Direct Benefit Transfer (DBT) Payout &amp; Consignor Audit</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {matchedDevice.payoutTxnRef ? 'SETTLEMENT CONFIRMED' : 'ESCROW / STATUS LINKED'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] block font-mono">Consignor Payout ({matchedDevice.payoutMethod}):</span>
                    <div className="text-base font-bold text-white font-mono mt-0.5">
                      ₹{matchedDevice.payoutAmount.toLocaleString()}
                    </div>
                    <span className="text-[10px] text-emerald-400 font-mono break-all">
                      {matchedDevice.payoutTxnRef || (matchedDevice.payoutAmount === 0 ? 'Hold / Blocked' : 'Pending Remittance')}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] block font-mono">Govt EPR Subsidy:</span>
                    <div className="text-base font-bold text-emerald-400 font-mono mt-0.5">
                      ₹{(matchedDevice.financialBenefits?.eprSubsidyBonusInr ?? 0).toLocaleString()}
                    </div>
                    <span className="text-[10px] text-slate-400">CPCB Incentive Credit</span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] block font-mono">Green Tax Rebate:</span>
                    <div className="text-base font-bold text-cyan-400 font-mono mt-0.5">
                      ₹{(matchedDevice.financialBenefits?.greenTaxRebateInr ?? 0).toLocaleString()}
                    </div>
                    <span className="text-[10px] text-slate-400">Section 80GGC Eligible</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 6: Material Yield & ESG */}
          {activeDossierTab === 'materials' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Urban Mining Secondary Material Yield &amp; CPCB Circular Recovery</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">
                    {matchedDevice.materialYield ? 'ASSAYED MATERIAL LEDGER' : 'AWAITING FACTORY ASSAY'}
                  </span>
                </div>

                {matchedDevice.materialYield ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-500 font-mono">Pure Gold (Au):</span>
                      <div className="text-base font-bold text-amber-300 font-mono mt-0.5">
                        {matchedDevice.materialYield.goldGrams} g
                      </div>
                      <span className="text-[9px] text-slate-500">Refined at 99.9%</span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-500 font-mono">Electrolytic Copper (Cu):</span>
                      <div className="text-base font-bold text-orange-400 font-mono mt-0.5">
                        {matchedDevice.materialYield.copperGrams} g
                      </div>
                      <span className="text-[9px] text-slate-500">Cathode Grade A</span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-500 font-mono">Aluminum (Al):</span>
                      <div className="text-base font-bold text-slate-300 font-mono mt-0.5">
                        {matchedDevice.materialYield.aluminumGrams} g
                      </div>
                      <span className="text-[9px] text-slate-500">6063 Alloy Recycled</span>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-center">
                      <span className="text-[10px] text-slate-500 font-mono">Rare Earth Elements:</span>
                      <div className="text-base font-bold text-purple-400 font-mono mt-0.5">
                        {matchedDevice.materialYield.rareEarthGrams} g
                      </div>
                      <span className="text-[9px] text-slate-500">Neodymium / Dysprosium</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300">
                    Material recovery assay will be generated once this unit clears {matchedDevice.status} quarantine and enters the factory urban mining line.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
