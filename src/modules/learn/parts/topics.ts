import { BriefcaseBusiness, Calculator, HeartPulse, Landmark, ShieldCheck, Smartphone, SpellCheck, Wallet } from 'lucide-react';
import type { IconType } from '@/ui';
import type { TopicId } from '../types';

export const topicIcons: Record<TopicId, IconType> = {
  devices: Smartphone,
  safety: ShieldCheck,
  english: SpellCheck,
  maths: Calculator,
  money: Wallet,
  work: BriefcaseBusiness,
  health: HeartPulse,
  services: Landmark,
};
