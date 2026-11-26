import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Battery,
  ShieldAlert,
  ShieldCheck,
  HardDrive,
  Smartphone,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Sparkles,
  Flame,
  ChevronRight,
  ExternalLink,
  Printer,
  Copy,
  Check,
  RotateCcw,
  Layers,
  ArrowRight,
  CheckSquare,
  Square
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CitizenRecyclingGuideDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  initialTopic?: 'batteries' | 'data' | 'packaging' | 'checklist';
}

export const CitizenRecyclingGuideDrawer: React.FC<CitizenRecyclingGuideDrawerProps> = ({
  isOpen,
  onClose,
  initialTopic = 'batteries'
}) => {
  const [activeTab, setActiveTab] = useState<'batteries' | 'data' | 'packaging' | 'checklist'>(initialTopic);
  const [selectedDeviceType, setSelectedDeviceType] = useState<'smartphone' | 'laptop' | 'desktop' | 'tablet'>('smartphone');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Interactive Checklist State
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    'chk-backup': true,
    'chk-signout': false,
    'chk-wipe': false,
    'chk-sim': false,
    'chk-battery': false,
    'chk-tape': false,
    'chk-clean': false
  });

  if (!isOpen) return null;

  const toggleCheck = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  const checklistTotal = Object.keys(checkedItems).length;
  const checklistCompleted = Object.values(checkedItems).filter(Boolean).length;
  const checklistProgressPct = Math.round((checklistCompleted / checklistTotal) * 100);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-950/80 backdrop-blur-md flex justify-end animate-in fade-in duration-200">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        className="w-full max-w-2xl bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col h-full overflow-hidden text-slate-100 font-sans"
      >
        {/* Header Bar */}
        <div className="p-5 sm:p-6 border-b border-slate-800 bg-slate-950 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Citizen&apos;s E-Waste Recycling Guide
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800 font-bold">
                  CPCB ALIGNED
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Official best practices for battery handling, data sanitization, and doorstep collection readiness
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition"
            aria-label="Close recycling guide"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-950/60 px-4 sm:px-6 overflow-x-auto no-scrollbar shrink-0">
          <button
            onClick={() => setActiveTab('batteries')}
            className={`pb-3 pt-3 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'batteries'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Battery className="w-4 h-4 text-amber-400" />
            <span>Battery Safety &amp; Removal</span>
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`pb-3 pt-3 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'data'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4 text-cyan-400" />
            <span>Data-Clearing Tutorials</span>
          </button>

          <button
            onClick={() => setActiveTab('packaging')}
            className={`pb-3 pt-3 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'packaging'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Preparation &amp; Packaging</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            className={`pb-3 pt-3 px-3 text-xs font-semibold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'checklist'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckSquare className="w-4 h-4 text-emerald-400" />
            <span>Pre-Handover Checklist</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-800 text-emerald-300 font-bold">
              {checklistCompleted}/{checklistTotal}
            </span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB 1: BATTERY REMOVAL & SAFETY */}
          {activeTab === 'batteries' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Critical Warning Alert */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/60 to-rose-950/40 border border-amber-500/40 space-y-2 shadow-lg">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                  <Flame className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>CRITICAL SAFETY: Swollen or Punctured Batteries</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Never attempt to pierce, bend, pry with metal tools, or submerge a swollen Lithium-ion battery in water. If your device battery is visibly expanding or smells chemical, do not remove it—place the whole device in a cool, non-combustible container (e.g. glass or sand bucket) and notify the collector upon arrival.
                </p>
              </div>

              {/* Step-by-Step Battery Handling */}
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Step-by-Step Battery Preparation</span>
                </h4>

                <div className="space-y-3 text-xs">
                  {/* Step 1 */}
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-400 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono text-[11px]">1</span>
                        <span>Check Battery Accessibility</span>
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">Removable vs Built-in</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      <strong>Removable batteries:</strong> (Older smartphones, power tool packs, remote controls, laptops with release latches) Slide the latch and detach the battery pack gently.
                    </p>
                    <p className="text-slate-400 leading-relaxed">
                      <strong>Internal / Sealed batteries:</strong> (Unibody smartphones, modern ultrabooks, earbuds) <strong>LEAVE THEM INSIDE THE CHASSIS.</strong> Certified CPCB disassembly engineers will safely heat-release them at the processing plant.
                    </p>
                  </div>

                  {/* Step 2 */}
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-400 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-mono text-[11px]">2</span>
                        <span>Insulate Exposed Terminals</span>
                      </span>
                      <span className="text-[10px] font-mono text-amber-400">Fire Prevention</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      Cover all exposed gold/copper contact terminals of loose batteries with standard non-conductive electrical tape (or Scotch tape). This prevents accidental short-circuits if loose batteries touch metallic keys or chassis in transit bins.
                    </p>
                  </div>

                  {/* Step 3 */}
                  <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-cyan-400 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-mono text-[11px]">3</span>
                        <span>Separate Plastic Baggie</span>
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">Segregation</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      Place detached batteries in a clear, sealable zip bag. Hand them separately to the collection engineer so they can be weighed on the calibrated Class-II hazard scale and logged into CPCB Form 6.
                    </p>
                  </div>
                </div>
              </div>

              {/* Chemical Classification Table */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-slate-200 block">Accepted Battery Chemistries &amp; Handling</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-mono">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-emerald-400 font-bold block">Li-Ion / LiPo</span>
                    <span className="text-slate-400 text-[10px]">Phones &amp; Laptops</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-cyan-400 font-bold block">Ni-MH / Ni-Cd</span>
                    <span className="text-slate-400 text-[10px]">Power Tools</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-purple-400 font-bold block">Alkaline / Zinc</span>
                    <span className="text-slate-400 text-[10px]">AA / AAA Household</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                    <span className="text-amber-400 font-bold block">Lead-Acid (VRLA)</span>
                    <span className="text-slate-400 text-[10px]">UPS &amp; Inverter</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DATA-CLEARING TUTORIALS */}
          {activeTab === 'data' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Privacy Guarantee Pill */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-cyan-950/40 border border-emerald-500/40 space-y-1.5 shadow-lg">
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Dual Privacy Protection: User Wipe + CPCB Plant Sanitization</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  While Bharat E-Waste Hub performs certified <strong>NIST SP 800-88 Revision 2 cryptographic purge</strong> at the central refinery, performing a pre-handover wipe protects your personal accounts and unlocks maximum valuation.
                </p>
              </div>

              {/* OS / Device Selector */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedDeviceType('smartphone')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    selectedDeviceType === 'smartphone'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android &amp; iOS</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDeviceType('laptop')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    selectedDeviceType === 'laptop'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>Windows &amp; macOS</span>
                </button>
              </div>

              {/* Smartphone Instructions (Android / iPhone) */}
              {selectedDeviceType === 'smartphone' ? (
                <div className="space-y-4">
                  {/* Android Card */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-white text-xs flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-emerald-400" />
                        <span>Android Devices (Samsung, Xiaomi, OnePlus, Vivo, Pixel)</span>
                      </span>
                      <span className="text-[10px] font-mono text-emerald-400">Factory Reset Protection</span>
                    </div>

                    <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4 leading-relaxed">
                      <li>
                        <strong>Remove Google FRP Account:</strong> Go to <em>Settings &gt; Accounts &gt; Google</em> &gt; Tap your account &gt; Select <em>Remove Account</em>. This prevents the phone from staying locked after wiping.
                      </li>
                      <li>
                        <strong>Eject SIM &amp; MicroSD:</strong> Use an ejection pin to remove your cellular SIM card and any expandable storage cards.
                      </li>
                      <li>
                        <strong>Factory Data Reset:</strong> Go to <em>Settings &gt; System &gt; Reset Options &gt; Erase all data (factory reset)</em>.
                      </li>
                    </ol>
                  </div>

                  {/* iOS Card */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-white text-xs flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-cyan-400" />
                        <span>Apple iPhone &amp; iPad</span>
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">iCloud Lock Removal</span>
                    </div>

                    <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4 leading-relaxed">
                      <li>
                        <strong>Unpair Apple Watch:</strong> If paired, unpair in the Watch app on iPhone.
                      </li>
                      <li>
                        <strong>Sign out of iCloud / Find My:</strong> Go to <em>Settings &gt; [Your Name] &gt; Sign Out</em>. Enter your Apple ID password when prompted to turn off Find My.
                      </li>
                      <li>
                        <strong>Erase All Content and Settings:</strong> Go to <em>Settings &gt; General &gt; Transfer or Reset iPhone &gt; Erase All Content and Settings</em>.
                      </li>
                    </ol>
                  </div>
                </div>
              ) : (
                /* Laptop / PC Instructions */
                <div className="space-y-4">
                  {/* Windows Card */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-white text-xs flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-purple-400" />
                        <span>Windows 10 / 11 Laptops &amp; Desktops</span>
                      </span>
                      <span className="text-[10px] font-mono text-purple-400">BitLocker Clean</span>
                    </div>

                    <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4 leading-relaxed">
                      <li>
                        <strong>Back up your files:</strong> Transfer important files to an external SSD or cloud storage.
                      </li>
                      <li>
                        <strong>Reset this PC:</strong> Go to <em>Settings &gt; System &gt; Recovery &gt; Reset this PC</em>.
                      </li>
                      <li>
                        <strong>Clean Drive Fully:</strong> Choose <em>Remove everything</em>, then click <em>Change settings</em> and turn ON <em>Clean data? (Clean the drive fully)</em>.
                      </li>
                    </ol>
                  </div>

                  {/* Mac Card */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="font-bold text-white text-xs flex items-center gap-1.5">
                        <Laptop className="w-4 h-4 text-cyan-400" />
                        <span>Apple Mac (MacBook, iMac, Mac Mini)</span>
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">Erase Assistant</span>
                    </div>

                    <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-4 leading-relaxed">
                      <li>
                        <strong>Sign out of Apple Account:</strong> Go to <em>System Settings &gt; [Your Name] &gt; Sign Out</em>.
                      </li>
                      <li>
                        <strong>Use Erase Assistant:</strong> Go to <em>System Settings &gt; General &gt; Transfer or Reset &gt; Erase All Content and Settings</em>.
                      </li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PACKAGING & PREPARATION */}
          {activeTab === 'packaging' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-white block">How to Box Your Consignment for Doorstep Pickup</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-emerald-400">1. Original Box Optional</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Original manufacturer boxes are welcome but not required. Any sturdy cardboard box or padded pouch is fully compliant.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-cyan-400">2. Bundle Chargers &amp; Cables</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Bundle matching power bricks and charging cables alongside the device. Accessories contain copper and earn supplementary Green Karma points.
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
                    <div className="font-bold text-amber-400">3. Dry Storage Area</div>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Store boxed electronics away from damp floors and open balconies prior to collector arrival to prevent oxidation of circuit boards.
                    </p>
                  </div>
                </div>
              </div>

              {/* What Happens At Doorstep */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-slate-200 block">The 3-Minute Doorstep Verification Process:</span>
                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">1. Handheld Scale Weighing:</strong>
                      <span className="text-slate-400 block text-[11px]">The CPCB verified collector weighs your items on an IoT-enabled certified scale.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">2. QR Tag Asset Sealing:</strong>
                      <span className="text-slate-400 block text-[11px]">A tamper-evident barcode tag is adhered to your device chassis and scanned into the national blockchain.</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-white">3. Instant UPI Payout Release:</strong>
                      <span className="text-slate-400 block text-[11px]">Your guaranteed buyback amount is transferred straight to your registered UPI ID before the collector departs.</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: INTERACTIVE PRE-HANDOVER CHECKLIST */}
          {activeTab === 'checklist' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Progress Summary */}
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Readiness Score
                    </h4>
                    <span className="text-xl font-black text-emerald-400 font-mono">
                      {checklistCompleted} of {checklistTotal} Tasks Completed
                    </span>
                  </div>
                  <span className="text-2xl font-black font-mono text-emerald-400">
                    {checklistProgressPct}%
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                    style={{ width: `${checklistProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Checklist Items */}
              <div className="space-y-2.5 text-xs">
                {[
                  { id: 'chk-backup', title: 'Backup all essential photos, contacts, and personal documents', sub: 'Save to Google Drive, iCloud, or external USB drive.' },
                  { id: 'chk-signout', title: 'Sign out of iCloud / Google / Microsoft accounts', sub: 'Disables Find My / Factory Reset Protection.' },
                  { id: 'chk-wipe', title: 'Perform factory reset / storage wipe', sub: 'Removes all local applications and stored credentials.' },
                  { id: 'chk-sim', title: 'Remove cellular SIM card and MicroSD memory card', sub: 'Eject from tray using paperclip or SIM tool.' },
                  { id: 'chk-battery', title: 'Check battery condition (no visible swelling / leaks)', sub: 'If swollen, keep intact and warn collector.' },
                  { id: 'chk-tape', title: 'Tape exposed metal contacts if loose battery is removed', sub: 'Use electrical or scotch tape over copper terminals.' },
                  { id: 'chk-clean', title: 'Collect chargers and power cables into the bundle', sub: 'Earns supplementary EPR credits and copper recycling karma.' }
                ].map((item) => {
                  const isDone = !!checkedItems[item.id];
                  return (
                    <div
                      key={item.id}
                      onClick={() => toggleCheck(item.id)}
                      className={`p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 select-none ${
                        isDone
                          ? 'bg-emerald-950/30 border-emerald-500/40 text-slate-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        className="mt-0.5 text-emerald-400 shrink-0"
                        aria-label={isDone ? 'Mark task as incomplete' : 'Mark task as complete'}
                      >
                        {isDone ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500" />
                        )}
                      </button>
                      <div className="space-y-0.5">
                        <strong className={`block text-xs font-semibold ${isDone ? 'line-through text-slate-400' : 'text-white'}`}>
                          {item.title}
                        </strong>
                        <p className="text-[11px] text-slate-400">{item.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950 flex items-center justify-between gap-3 text-xs shrink-0">
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white transition flex items-center gap-1.5 font-medium border border-slate-700"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Guide</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-950/50"
          >
            I&apos;m Ready for Collection
          </button>
        </div>
      </motion.div>
    </div>
  );
};
