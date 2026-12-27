import { Accessibility, Baby, BriefcaseBusiness, CloudLightning, FileText, Flower2, Gavel, GraduationCap, HandCoins, Heart, HeartHandshake, House, IdCard, Landmark, MessageSquareWarning, Plane, Scale, ShieldAlert, Stethoscope, Store, UserRound, Utensils, Vote } from 'lucide-react';
import type { LifeEvent } from '../events';
import type { Topic } from '../places';

export const TOPIC_ICONS: Record<Topic, typeof House> = {
  start: Landmark, money: HandCoins, food: Utensils, housing: House, health: Heart, safety: ShieldAlert, legal: Scale, work: BriefcaseBusiness, family: Baby, documents: IdCard,
  disability: Accessibility, older: UserRound, migration: Plane, disaster: CloudLightning, complaint: MessageSquareWarning, tax: FileText, vote: Vote, learning: GraduationCap, business: Store,
};
export const EVENT_ICONS: Record<LifeEvent['id'], typeof House> = { home: House, baby: Baby, work: BriefcaseBusiness, support: HeartHandshake, death: Flower2, ill: Stethoscope };
export const LAWS_ICON = Gavel;
