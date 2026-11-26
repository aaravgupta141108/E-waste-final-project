import React, { useState, useEffect } from 'react';
import {
  X,
  Award,
  Leaf,
  Sparkles,
  TreePine,
  Car,
  Zap,
  Share2,
  Download,
  RotateCcw,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Flame,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface MilestoneTier {
  id: string;
  level: number;
  name: string;
  title: string;
  co2ThresholdKg: number;
  badgeColor: string;
  badgeBg: string;
  badgeBorder: string;
  glowColor: string;
  icon: string;
  quote: string;
  perks: string[];
}

export const CARBON_MILESTONES: MilestoneTier[] = [
  {
    id: 'tier-1',
    level: 1,
    name: 'Sprout Pioneer',
    title: 'Statutory E-Waste Contributor',
    co2ThresholdKg: 25,
    badgeColor: 'text-emerald-400',
    badgeBg: 'from-emerald-900/60 to-emerald-950/80',
    badgeBorder: 'border-emerald-500/50',
    glowColor: 'rgba(16, 185, 129, 0.4)',
    icon: '🌱',
    quote: 'First statutory consignment diverted from unorganized informal dumping.',
    perks: ['Official CPCB Form-6 Certificate', 'Priority doorstep collection queue', '+100 bonus Green Karma points']
  },
  {
    id: 'tier-2',
    level: 2,
    name: 'Eco Guardian',
    title: 'Active Urban Circular Steward',
    co2ThresholdKg: 50,
    badgeColor: 'text-teal-300',
    badgeBg: 'from-teal-900/60 to-cyan-950/80',
    badgeBorder: 'border-teal-400/60',
    glowColor: 'rgba(20, 184, 166, 0.45)',
    icon: '🛡️',
    quote: 'Directly prevented toxic lead and lithium leachates in community groundwater.',
    perks: ['Zero-fee expedited NIST wiping', 'National Green Leaderboard badge', '+250 bonus Green Karma points']
  },
  {
    id: 'tier-3',
    level: 3,
    name: 'Green Champion',
    title: 'Distinguished Resource Recoverer',
    co2ThresholdKg: 100,
    badgeColor: 'text-amber-300',
    badgeBg: 'from-amber-900/60 to-emerald-950/80',
    badgeBorder: 'border-amber-400/60',
    glowColor: 'rgba(245, 158, 11, 0.5)',
    icon: '🏆',
    quote: '100 kg CO₂ avoided — equivalent to carbon sequestered by 5 fully grown neem trees over a year.',
    perks: ['Special MoEFCC commendation voucher', 'Instant 100% upfront UPI settlement', '+500 bonus Green Karma points']
  },
  {
    id: 'tier-4',
    level: 4,
    name: 'Circular Warrior',
    title: 'Master Demanufacturing Patron',
    co2ThresholdKg: 250,
    badgeColor: 'text-cyan-300',
    badgeBg: 'from-cyan-900/60 to-blue-950/80',
    badgeBorder: 'border-cyan-400/70',
    glowColor: 'rgba(6, 182, 212, 0.55)',
    icon: '⚡',
    quote: 'Quarter-ton carbon mitigation milestone achieved under India E-Waste Rules 2022.',
    perks: ['Permanent VIP logistics routing', 'Exclusive invitation to Circular Economy Summit', '+1,200 bonus Green Karma points']
  },
  {
    id: 'tier-5',
    level: 5,
    name: 'Planet Sovereign',
    title: 'Net-Zero Vanguard Champion',
    co2ThresholdKg: 500,
    badgeColor: 'text-purple-300',
    badgeBg: 'from-purple-900/60 to-emerald-950/80',
    badgeBorder: 'border-purple-400/80',
    glowColor: 'rgba(168, 85, 247, 0.6)',
    icon: '👑',
    quote: 'Supreme statutory circularity ranking. Over 500 kg CO₂ avoided through formal e-waste recovery.',
    perks: ['National Green Citizen of the Year nominee', 'Lifetime statutory priority handling', '+2,500 bonus Green Karma points']
  }
];

interface CarbonMilestoneCelebrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCo2Kg: number;
  userName?: string;
}

export const CarbonMilestoneCelebrationModal: React.FC<CarbonMilestoneCelebrationModalProps> = ({
  isOpen,
  onClose,
  currentCo2Kg,
  userName = 'Citizen Consignor'
}) => {
  // Determine highest reached milestone
  const achievedTier = [...CARBON_MILESTONES].reverse().find((t) => currentCo2Kg >= t.co2ThresholdKg) || CARBON_MILESTONES[0];
  const previousTier = CARBON_MILESTONES.find((t) => t.level === Math.max(1, achievedTier.level - 1)) || CARBON_MILESTONES[0];

  const [activeTier, setActiveTier] = useState<MilestoneTier>(achievedTier);
  const [animationStep, setAnimationStep] = useState<'intro' | 'burst' | 'transition' | 'completed'>('intro');
  const [showShareToast, setShowShareToast] = useState(false);

  // Sync when currentCo2Kg changes
  useEffect(() => {
    setActiveTier(achievedTier);
  }, [achievedTier]);

  // Run celebration animation progression
  useEffect(() => {
    if (isOpen) {
      setAnimationStep('intro');
      const t1 = setTimeout(() => setAnimationStep('burst'), 600);
      const t2 = setTimeout(() => setAnimationStep('transition'), 1300);
      const t3 = setTimeout(() => setAnimationStep('completed'), 2100);

      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
      };
    }
  }, [isOpen, activeTier.level]);

  if (!isOpen) return null;

  const replayAnimation = () => {
    setAnimationStep('intro');
    setTimeout(() => setAnimationStep('burst'), 500);
    setTimeout(() => setAnimationStep('transition'), 1200);
    setTimeout(() => setAnimationStep('completed'), 2000);
  };

  // Environmental equivalence metrics
  const treesEquiv = (currentCo2Kg / 21).toFixed(1);
  const carKmEquiv = Math.round(currentCo2Kg / 0.12);
  const smartphonesCharged = Math.round(currentCo2Kg * 122);

  // Simulated confetti particles
  const particles = Array.from({ length: 24 }).map((_, i) => ({
    id: i,
    angle: (i / 24) * 360,
    distance: 120 + (i % 4) * 45,
    size: 4 + (i % 3) * 3,
    color: i % 3 === 0 ? '#10b981' : i % 3 === 1 ? '#06b6d4' : '#f59e0b',
    delay: (i % 5) * 0.05
  }));

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(
        `🌱 I just unlocked the ${activeTier.name} Carbon Milestone on the Bharat E-Waste National Registry! Prevented ${currentCo2Kg.toFixed(1)} kg of CO₂ from entering our atmosphere under CPCB Form-6 statutory guidelines. #CircularIndia #EwasteHub`
      );
      setShowShareToast(true);
      setTimeout(() => setShowShareToast(false), 3000);
    }
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 rounded-3xl border border-emerald-500/40 shadow-2xl overflow-hidden my-auto">
        {/* Subtle decorative glowing mesh */}
        <div
          className="absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-40"
          style={{ background: activeTier.glowColor }}
        />
        <div
          className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none opacity-30"
          style={{ background: activeTier.glowColor }}
        />

        {/* Header Bar */}
        <div className="relative z-10 px-6 py-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-950/60 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                  Carbon Milestone Celebration
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Tier {activeTier.level} of 5
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Central Pollution Control Board • MoEFCC Statutory Carbon Accounting
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={replayAnimation}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition text-xs flex items-center gap-1"
              title="Replay Celebration Animation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-[11px] hidden sm:inline">Replay</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Milestone Progression Bar Selector */}
        <div className="relative z-10 px-6 pt-4 pb-2 bg-slate-950/40 border-b border-slate-800/50">
          <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
            {CARBON_MILESTONES.map((tier) => {
              const isAchieved = currentCo2Kg >= tier.co2ThresholdKg;
              const isSelected = activeTier.id === tier.id;
              return (
                <button
                  key={tier.id}
                  onClick={() => {
                    setActiveTier(tier);
                    replayAnimation();
                  }}
                  className={`flex-1 min-w-[90px] py-2 px-2 rounded-xl text-center transition flex flex-col items-center gap-1 border ${
                    isSelected
                      ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-lg shadow-emerald-950/40'
                      : isAchieved
                      ? 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                      : 'bg-slate-950/50 border-slate-900 text-slate-600 opacity-60'
                  }`}
                >
                  <span className="text-base">{tier.icon}</span>
                  <div className="text-[10px] font-bold truncate max-w-[85px]">{tier.name}</div>
                  <span className="text-[9px] font-mono text-emerald-400">{tier.co2ThresholdKg} kg</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Central Stage: Animated Badge Transition */}
        <div className="relative z-10 px-6 py-8 flex flex-col items-center text-center overflow-hidden">
          {/* Confetti Particles Burst */}
          <AnimatePresence>
            {(animationStep === 'burst' || animationStep === 'transition') && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                {particles.map((p) => {
                  const rad = (p.angle * Math.PI) / 180;
                  const x = Math.cos(rad) * p.distance;
                  const y = Math.sin(rad) * p.distance;
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                      animate={{
                        x,
                        y,
                        scale: [0, 1.4, 0.8],
                        opacity: [1, 1, 0]
                      }}
                      transition={{
                        duration: 1.2,
                        delay: p.delay,
                        ease: 'easeOut'
                      }}
                      className="absolute rounded-full"
                      style={{
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.color,
                        boxShadow: `0 0 10px ${p.color}`
                      }}
                    />
                  );
                })}
              </div>
            )}
          </AnimatePresence>

          {/* Badge Transition Animation Container */}
          <div className="relative w-44 h-44 flex items-center justify-center my-3">
            {/* Spinning Aura Rings */}
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 20, ease: 'linear' }}
              className="absolute inset-0 rounded-full border border-dashed border-emerald-500/30"
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
              className="absolute inset-2 rounded-full border border-dotted border-cyan-400/25"
            />

            {/* Previous Badge (shrinks/fades away in transition) */}
            {animationStep === 'intro' && (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.3, opacity: 0 }}
                className="absolute w-28 h-28 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 flex flex-col items-center justify-center shadow-xl"
              >
                <span className="text-3xl">{previousTier.icon}</span>
                <span className="text-[10px] font-bold text-slate-400 mt-1">{previousTier.name}</span>
                <span className="text-[9px] font-mono text-slate-500">{previousTier.co2ThresholdKg} kg</span>
              </motion.div>
            )}

            {/* New Unlocked Badge (Zooms in with glowing halo) */}
            {animationStep !== 'intro' && (
              <motion.div
                initial={{ scale: 0.2, opacity: 0, rotate: -25 }}
                animate={{
                  scale: animationStep === 'burst' ? [0.2, 1.2, 1.05] : 1,
                  opacity: 1,
                  rotate: 0
                }}
                transition={{
                  duration: 0.8,
                  ease: [0.16, 1, 0.3, 1]
                }}
                className={`relative w-36 h-36 rounded-3xl bg-gradient-to-br ${activeTier.badgeBg} border-2 ${activeTier.badgeBorder} flex flex-col items-center justify-center shadow-2xl backdrop-blur-md group`}
                style={{
                  boxShadow: `0 0 35px ${activeTier.glowColor}, inset 0 0 20px rgba(255,255,255,0.15)`
                }}
              >
                {/* Floating crown / star */}
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
                  className="absolute -top-3 px-3 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] tracking-wider uppercase shadow-md flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  LEVEL {activeTier.level}
                </motion.div>

                <span className="text-5xl my-1 filter drop-shadow-lg">{activeTier.icon}</span>
                <span className={`text-xs font-black tracking-wide ${activeTier.badgeColor}`}>
                  {activeTier.name}
                </span>
                <span className="text-[10px] font-mono text-slate-300 opacity-90">
                  {activeTier.co2ThresholdKg} KG CO₂
                </span>
              </motion.div>
            )}
          </div>

          {/* Title & Statutory Proclamation */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-3 space-y-1.5"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Statutory Milestone Unlocked</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {activeTier.name}
            </h2>
            <p className="text-xs text-slate-400 max-w-lg mx-auto">
              {activeTier.quote}
            </p>
          </motion.div>

          {/* Environmental Equivalents 3-Column Grid */}
          <div className="w-full mt-6 grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-1.5">
                <TreePine className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-black text-white font-mono">{treesEquiv}</div>
              <div className="text-[10px] text-slate-400 text-center leading-tight">Trees Sequestered/Yr</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-1.5">
                <Car className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-black text-white font-mono">{carKmEquiv.toLocaleString()}</div>
              <div className="text-[10px] text-slate-400 text-center leading-tight">Passenger Car Km</div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col items-center">
              <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-1.5">
                <Zap className="w-4 h-4" />
              </div>
              <div className="text-base sm:text-lg font-black text-white font-mono">{smartphonesCharged.toLocaleString()}</div>
              <div className="text-[10px] text-slate-400 text-center leading-tight">Mobiles Powered</div>
            </div>
          </div>

          {/* Unlocked Perks List */}
          <div className="w-full mt-5 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-left">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-400" />
                Unlocked Statutory Privileges
              </span>
              <span className="text-[10px] font-mono text-emerald-400">Certified by MoEFCC</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {activeTier.perks.map((perk, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/60">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="text-[11px] leading-snug">{perk}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="relative z-10 px-6 py-4 bg-slate-950 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-400 text-center sm:text-left">
            <span>Consignor: </span>
            <strong className="text-white">{userName}</strong>
            <span className="text-slate-500"> • CPCB Certificate #{Date.now().toString().slice(-8)}</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleShare}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Share</span>
            </button>

            <button
              onClick={handlePrintCertificate}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold transition flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Certificate</span>
            </button>

            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold transition shadow-lg shadow-emerald-950/40"
            >
              Continue
            </button>
          </div>
        </div>

        {/* Copy Share Toast */}
        {showShareToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-500 text-slate-950 font-bold text-xs shadow-xl animate-in fade-in slide-in-from-top duration-200 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>Achievement copied to clipboard for sharing!</span>
          </div>
        )}
      </div>
    </div>
  );
};
