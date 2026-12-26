import { BriefcaseBusiness, Calculator, FlaskConical, Globe, HeartPulse, Landmark, ShieldCheck, Smartphone, SpellCheck, Wallet } from 'lucide-react';
import type { IconType } from '@/ui';
import type { TopicId } from '../types';

export const topicIcons: Record<TopicId, IconType> = {
  devices: Smartphone,
  safety: ShieldCheck,
  english: SpellCheck,
  maths: Calculator,
  science: FlaskConical,
  world: Globe,
  money: Wallet,
  work: BriefcaseBusiness,
  health: HeartPulse,
  services: Landmark,
};
