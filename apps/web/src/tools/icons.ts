// Icône de chaque outil (clé `icon` du registre) : partagée par la page « Outils » et l'accueil.
import {
  Binary,
  Braces,
  Calculator,
  Diff,
  Gauge,
  Globe,
  KeyRound,
  Mail,
  Network,
  Ruler,
  ListTree,
  QrCode,
  Regex,
  ScanSearch,
  Scissors,
  ShieldCheck,
} from 'lucide-preact';
import type { ToolIcon } from './types';

export const TOOL_ICONS = {
  network: Network,
  scissors: Scissors,
  diff: Diff,
  mail: Mail,
  calculator: Calculator,
  binary: Binary,
  key: KeyRound,
  gauge: Gauge,
  braces: Braces,
  ruler: Ruler,
  globe: Globe,
  search: ScanSearch,
  sitemap: ListTree,
  qr: QrCode,
  regex: Regex,
  certificate: ShieldCheck,
} as const satisfies Record<ToolIcon, unknown>;
