import { DeviceItem } from '../types';

export const POPULAR_TACS = [
  { tac: '86492004', brand: 'Samsung', model: 'Galaxy Series' },
  { tac: '35918204', brand: 'Apple', model: 'iPhone Series' },
  { tac: '86719203', brand: 'OnePlus', model: 'Nord / Pro' },
  { tac: '86291004', brand: 'Xiaomi', model: 'Redmi / Mi' },
  { tac: '86928105', brand: 'Google', model: 'Pixel Series' },
  { tac: '86104928', brand: 'Realme', model: 'Narzo Series' },
  { tac: '35892011', brand: 'Lenovo', model: 'ThinkPad Cellular' },
  { tac: '35892019', brand: 'Dell', model: 'Latitude Cellular' },
  { tac: '86049281', brand: 'Lenovo', model: 'ThinkPad 5G' },
  { tac: '86510294', brand: 'Dell Technologies', model: 'Enterprise PowerEdge' },
  { tac: '86029104', brand: 'Exide', model: 'Li-Ion Smart BMS' },
  { tac: '86291048', brand: 'Tata Power Solar', model: 'PV Micro-Telemetry' },
  { tac: '35481920', brand: 'Cisco / Intel', model: 'Catalyst Network Module' }
];

export function calculateLuhnCheckDigit(digits14: string): number {
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = parseInt(digits14[i], 10);
    if (i % 2 !== 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return (10 - (sum % 10)) % 10;
}

export function generateValidImei(brand?: string, seed?: string): string {
  let tacObj = POPULAR_TACS[0];
  if (brand) {
    const found = POPULAR_TACS.find((t) => t.brand.toLowerCase() === brand.toLowerCase());
    if (found) {
      tacObj = found;
    } else {
      const hash = Math.abs(
        brand.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
      );
      tacObj = POPULAR_TACS[hash % POPULAR_TACS.length];
    }
  } else {
    tacObj = POPULAR_TACS[Math.floor(Math.random() * POPULAR_TACS.length)];
  }

  let snr = '';
  if (seed) {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash << 5) - hash + seed.charCodeAt(i);
      hash |= 0;
    }
    const absHash = Math.abs(hash).toString().padStart(6, '7');
    snr = absHash.slice(-6);
  } else {
    snr = Math.floor(100000 + Math.random() * 900000).toString();
  }

  const digits14 = `${tacObj.tac}${snr}`;
  const checkDigit = calculateLuhnCheckDigit(digits14);
  return `${digits14}${checkDigit}`;
}

export function isValidImei(imei: string): boolean {
  const clean = imei.replace(/[\s-]/g, '');
  if (!/^\d{15}$/.test(clean)) return false;
  const body14 = clean.slice(0, 14);
  const expectedCheckDigit = calculateLuhnCheckDigit(body14);
  return parseInt(clean[14], 10) === expectedCheckDigit;
}

export type ImeiValidationStatus =
  | 'empty'
  | 'invalid_chars'
  | 'invalid_length'
  | 'luhn_mismatch'
  | 'valid';

export interface ImeiValidationDetails {
  status: ImeiValidationStatus;
  clean: string;
  digitCount: number;
  is15Digits: boolean;
  isLuhnValid: boolean;
  expectedCheckDigit?: number;
  actualCheckDigit?: number;
  message: string;
}

export function getImeiValidationDetails(rawInput: string): ImeiValidationDetails {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      status: 'empty',
      clean: '',
      digitCount: 0,
      is15Digits: false,
      isLuhnValid: false,
      message: 'Enter a 15-digit numeric IMEI to query the DoT CEIR & CPCB Lifecycle Ledger.'
    };
  }

  const clean = trimmed.replace(/[\s-]/g, '');
  const digitsOnly = clean.replace(/\D/g, '');

  if (/[^0-9\s-]/.test(trimmed)) {
    return {
      status: 'invalid_chars',
      clean,
      digitCount: digitsOnly.length,
      is15Digits: false,
      isLuhnValid: false,
      message: `Invalid characters detected. An IMEI must contain only 15 numeric digits (0-9).`
    };
  }

  if (clean.length !== 15) {
    return {
      status: 'invalid_length',
      clean,
      digitCount: clean.length,
      is15Digits: false,
      isLuhnValid: false,
      message: `Invalid Format: Expected 15 digits (GSMA TAC + Serial + Check Digit), but received ${clean.length} ${clean.length === 1 ? 'digit' : 'digits'}.`
    };
  }

  const body14 = clean.slice(0, 14);
  const expectedCheckDigit = calculateLuhnCheckDigit(body14);
  const actualCheckDigit = parseInt(clean[14], 10);

  if (actualCheckDigit !== expectedCheckDigit) {
    return {
      status: 'luhn_mismatch',
      clean,
      digitCount: 15,
      is15Digits: true,
      isLuhnValid: false,
      expectedCheckDigit,
      actualCheckDigit,
      message: `Invalid Format (GSMA Luhn Check Failed): 15-digit input has check digit ${actualCheckDigit}, but expected ${expectedCheckDigit} for TAC ${clean.slice(0, 8)}.`
    };
  }

  return {
    status: 'valid',
    clean,
    digitCount: 15,
    is15Digits: true,
    isLuhnValid: true,
    expectedCheckDigit,
    actualCheckDigit,
    message: 'Valid 15-digit GSMA IMEI format (Luhn-10 checksum passed).'
  };
}

export function formatImei(imei: string): string {
  const clean = imei.replace(/[\s-]/g, '');
  if (clean.length !== 15) return imei;
  return `${clean.slice(0, 2)}-${clean.slice(2, 8)}-${clean.slice(8, 14)}-${clean.slice(14)}`;
}

export function findDeviceByImei(devices: DeviceItem[], query: string): DeviceItem | undefined {
  const clean = query.replace(/[\s-]/g, '').toUpperCase();
  if (!clean) return undefined;
  return devices.find(
    (d) =>
      d.imei?.replace(/[\s-]/g, '').toUpperCase() === clean ||
      d.serialNumber?.replace(/[\s-]/g, '').toUpperCase() === clean ||
      d.id.toUpperCase() === clean
  );
}

export interface CeirLookupResult {
  imei: string;
  formattedImei: string;
  brand: string;
  model: string;
  ceirStatus: 'CLEAN & GENUINE' | 'REPORTED STOLEN' | 'DUPLICATE / CLONED' | 'FLAGGED / DISCREPANCY' | 'UNREGISTERED';
  isBlacklisted: boolean;
  tacAllocationCountry: string;
  dotApprovalCode: string;
  queryTimestamp: string;
  sarHeadValue: string;
  supportedNetworks: string;
  firReference?: string;
  policeStation?: string;
  quarantineDirective?: string;
  actionRequired?: string;
  luhnValid: boolean;
}

export function querySancharSaathiCeir(imei: string, device?: DeviceItem): CeirLookupResult {
  const clean = imei.replace(/[\s-]/g, '');
  const tac = clean.slice(0, 8);
  const matchedTac = POPULAR_TACS.find((t) => t.tac === tac);
  const isLuhnValid = isValidImei(clean);

  const brand = device?.brand || matchedTac?.brand || 'Unrecognized TAC / Manufacturer';
  const model = device?.model || matchedTac?.model || 'Commercial Telecom Terminal';

  // Case 2: Stolen / Blacklisted in Police FIR
  if (
    clean === '359182049182747' ||
    clean.includes('7731') ||
    clean.endsWith('999') ||
    (device && device.status === 'HOLD' && (device.holdReason?.toLowerCase().includes('icloud') || device.holdReason?.toLowerCase().includes('stolen')))
  ) {
    return {
      imei: clean,
      formattedImei: formatImei(clean),
      brand: device?.brand || 'Apple',
      model: device?.model || 'iPhone 11 64GB',
      ceirStatus: 'REPORTED STOLEN',
      isBlacklisted: true,
      tacAllocationCountry: 'United States / India (DoT GSMA Blacklisted)',
      dotApprovalCode: `DOT-CEIR-STOLEN-FIR-8821`,
      firReference: 'FIR #8821/2026 - Delhi Police Cyber Crime Unit (IPC 379/411)',
      policeStation: 'Mayur Vihar Police Station, New Delhi',
      quarantineDirective: 'MANDATORY EVIDENCE QUARANTINE: Handset confiscated into statutory tamper-evident locker. Do not process payout.',
      actionRequired: 'Notify Local SPCB Liaison & Delhi Police Cyber Cell immediately.',
      queryTimestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
      sarHeadValue: '1.09 W/kg (Compliance Checked)',
      supportedNetworks: '4G LTE (B1/B3/B5/B40/B41), GSM/EDGE',
      luhnValid: isLuhnValid
    };
  }

  // Case 8: Cloned / Duplicate IMEI Fraud
  if (clean === '862910048192030' || clean.includes('CLONED') || device?.id === 'BHW-2026-4412') {
    return {
      imei: clean,
      formattedImei: formatImei(clean),
      brand: device?.brand || 'Xiaomi',
      model: device?.model || 'Redmi Note 12 Pro 5G',
      ceirStatus: 'DUPLICATE / CLONED',
      isBlacklisted: true,
      tacAllocationCountry: 'India (TEC Counterfeit Alert)',
      dotApprovalCode: `DOT-CEIR-CLONED-ALERT-9102`,
      firReference: 'Sanchar Saathi DoT Telemetry Anomaly Alert #TAC-DUP-492',
      policeStation: 'National Cyber Crime Reporting Portal (NCRP)',
      quarantineDirective: 'CLONED HARDWARE DETECTED: 2 simultaneous active cellular registrations detected across Noida Hub #04 and Bengaluru Hub #02.',
      actionRequired: 'Immobilize handset IMEI on National EIR and hold for forensic inspection.',
      queryTimestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
      sarHeadValue: '0.86 W/kg',
      supportedNetworks: '5G SA/NSA, 4G VoLTE',
      luhnValid: isLuhnValid
    };
  }

  // Case 3: Weight Discrepancy Flag
  if (clean === '354819204819283' || (device && device.status === 'FLAGGED')) {
    return {
      imei: clean,
      formattedImei: formatImei(clean),
      brand: device?.brand || 'Cisco / Intel',
      model: device?.model || 'Catalyst 3850 Motherboard Sub-assembly',
      ceirStatus: 'FLAGGED / DISCREPANCY',
      isBlacklisted: false,
      tacAllocationCountry: 'India (TEC Authorized)',
      dotApprovalCode: `DOT-CEIR-AUDIT-FLAG-3850`,
      quarantineDirective: 'WEIGHT DISCREPANCY: Tare scale recorded 3.40 kg at intake, 2.85 kg measured at factory (-16.2% mismatch). Broken security seal.',
      actionRequired: 'Master Admin or Auditor manual resolution required prior to demanufacturing.',
      queryTimestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
      sarHeadValue: 'N/A (Enterprise Network Hardware)',
      supportedNetworks: 'Gigabit Ethernet, Optical Fiber SFP+',
      luhnValid: isLuhnValid
    };
  }

  // Unregistered in local DB (even if valid GSMA format)
  if (!device) {
    return {
      imei: clean,
      formattedImei: formatImei(clean),
      brand,
      model,
      ceirStatus: 'UNREGISTERED',
      isBlacklisted: false,
      tacAllocationCountry: matchedTac ? 'India (TEC Authorized TAC)' : 'Unknown / International GSMA TAC',
      dotApprovalCode: `DOT-CEIR-QUERY-${clean.slice(-5)}`,
      queryTimestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
      sarHeadValue: '0.84 W/kg (Standard Reference)',
      supportedNetworks: '5G NR / 4G LTE',
      actionRequired: 'Not registered in CPCB E-Waste Consignment Ledger. Register device first to begin lifecycle tracking.',
      luhnValid: isLuhnValid
    };
  }

  // Standard Clean & Genuine handset in registry
  return {
    imei: clean,
    formattedImei: formatImei(clean),
    brand,
    model,
    ceirStatus: 'CLEAN & GENUINE',
    isBlacklisted: false,
    tacAllocationCountry: 'India (TEC Approved / DoT G.S.R. 699E)',
    dotApprovalCode: `DOT-CEIR-2026-${clean.slice(-5)}`,
    queryTimestamp: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
    sarHeadValue: '0.84 W/kg (Within 1.6 W/kg CPCB/ICNIRP Limit)',
    supportedNetworks: '5G NR (n1/n3/n28/n78), 4G VoLTE, NaVIC GPS',
    actionRequired: 'Approved for intake, NIST SP 800-88 cryptographic sanitization, and direct UPI payout.',
    luhnValid: isLuhnValid
  };
}

// 10 Comprehensive Pre-recorded cases covering every possibility & role (all GSMA Luhn-valid!)
export interface PreRecordedImeiCase {
  imei: string;
  badge: string;
  badgeColor: string;
  title: string;
  category: string;
  scenario: string;
  deviceStatus: DeviceItem['status'];
  primaryRoleRelevant: string;
}

export const PRE_RECORDED_IMEI_CASES: PreRecordedImeiCase[] = [
  {
    imei: '864920048192839',
    badge: 'Clean & Certified',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    title: 'Samsung Galaxy S20 FE 5G',
    category: 'Smartphone',
    scenario: 'Fully compliant lifecycle. 10/10 stages complete, NIST wipe verified, Form-6 certificate issued, ₹2,850 UPI paid.',
    deviceStatus: 'CERTIFIED',
    primaryRoleRelevant: 'Citizen / Auditor / All'
  },
  {
    imei: '359182049182747',
    badge: 'Blacklisted / Stolen (FIR)',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    title: 'Apple iPhone 11 64GB',
    category: 'Smartphone',
    scenario: 'Flagged on CEIR Sanchar Saathi. Reported stolen under Delhi Police FIR #8821/2026. Quarantined in evidence locker.',
    deviceStatus: 'HOLD',
    primaryRoleRelevant: 'Collection Engineer / Auditor'
  },
  {
    imei: '354819204819283',
    badge: 'Scale Weight Discrepancy',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    title: 'Cisco Catalyst 3850 Mainboard',
    category: 'PCB & Component Board',
    scenario: 'Tare scale mismatch of -16.2% between intake (3.40kg) and factory (2.85kg). Heat sink stripped; broken security seal.',
    deviceStatus: 'FLAGGED',
    primaryRoleRelevant: 'Auditor / Master Admin'
  },
  {
    imei: '358920114920199',
    badge: 'Swollen Li-Ion Hazard',
    badgeColor: 'bg-red-500/20 text-red-300 border-red-500/40',
    title: 'Lenovo ThinkPad T480 Core i5',
    category: 'Laptop',
    scenario: 'Critical thermal swelling (>15mm distension). Extracted into flameproof Argon container. Class 9 Hazmat isolation.',
    deviceStatus: 'FACTORY_INSPECTION',
    primaryRoleRelevant: 'Factory Engineer'
  },
  {
    imei: '860291048192045',
    badge: 'Battery Energy Cascade',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    title: 'Exide Li-Ion PowerWall 48V',
    category: 'Lithium Battery Pack',
    scenario: '62% SOH health. Viable for secondary solar agricultural pumping cascade. Re-routed from shredder to energy storage.',
    deviceStatus: 'READY_FOR_DISPATCH',
    primaryRoleRelevant: 'Logistics / Factory'
  },
  {
    imei: '862910481928379',
    badge: 'Solar PV Module RoHS',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    title: 'Tata Power Solar TP330 330W',
    category: 'Solar PV Panel',
    scenario: 'Thermal EVA delamination chamber operating at 98.4% efficiency without toxic emissions. 310 kg CO₂ avoided.',
    deviceStatus: 'ACCEPTED',
    primaryRoleRelevant: 'Factory Engineer / Auditor'
  },
  {
    imei: '865102948192016',
    badge: 'Enterprise Server NVMe Purge',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    title: 'Dell PowerEdge R740 2U Server',
    category: 'Server & Network',
    scenario: '1.92TB NVMe cryptographic scramble + 3-pass DoD sanitization. ₹22,000 corporate buyback value settled.',
    deviceStatus: 'WIPING',
    primaryRoleRelevant: 'Collection / Factory'
  },
  {
    imei: '862910048192030',
    badge: 'Cloned IMEI Fraud Alert',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    title: 'Redmi Note 12 Pro 5G',
    category: 'Smartphone',
    scenario: 'Simultaneous duplicate network beacon detected at Hub #04 and Hub #02. Handset IMEI cloned. Immobilized on EIR.',
    deviceStatus: 'FLAGGED',
    primaryRoleRelevant: 'Auditor / Master Admin'
  },
  {
    imei: '869281058192481',
    badge: 'New Citizen Doorstep Intake',
    badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    title: 'Google Pixel 8 Pro 128GB',
    category: 'Smartphone',
    scenario: 'Consignment booked online. Electric eco-van dispatched. Awaiting calibrated scale weighbridge reading at doorstep.',
    deviceStatus: 'REGISTERED',
    primaryRoleRelevant: 'Citizen / Collection'
  },
  {
    imei: '867192038192552',
    badge: 'Live GPS Fleet Corridor',
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
    title: 'OnePlus 11 5G Dual-SIM',
    category: 'Smartphone',
    scenario: 'En route in vehicle DL-01-EV-4491 in monitored transit corridor with live geo-tag and digital tare seal SEAL-CPCB-2026.',
    deviceStatus: 'READY_FOR_DISPATCH',
    primaryRoleRelevant: 'Logistics / Fleet'
  }
];

export function ensureDeviceImeis(devices: DeviceItem[]): DeviceItem[] {
  const assigned = new Set<string>();

  return devices.map((d, idx) => {
    let imei = d.imei?.replace(/[\s-]/g, '');
    if (!imei || !isValidImei(imei) || assigned.has(imei)) {
      imei = generateValidImei(d.brand, `${d.id}-${d.serialNumber || idx}`);
    }
    assigned.add(imei);
    return {
      ...d,
      imei
    };
  });
}
