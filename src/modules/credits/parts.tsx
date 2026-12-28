import { FileText, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { formatNumber, useT } from '@/core';
import { DemoTag, PageHeader } from '@/ui';
import { papers } from './content';
import type { Rule } from './engine/rules';
import './credits.css';

export const amount = (c: number) => formatNumber(c / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Every page of this module says that it is practice, in the same place. */
export function Header({ title, intro, front }: { title: string; intro?: string; front?: boolean }) {
  const t = useT();
  return <PageHeader title={title} intro={intro} actions={<DemoTag />} {...(front ? {} : { back: { to: '/credits', label: t('credits.name') } })} />;
}
export function PaperLink({ id }: { id: string }) {
  const paper = papers.find((p) => p.id === id);
  return paper ? <Link className="credits-paper" to={`/credits/papers/${id}`}><FileText size={18} aria-hidden />{paper.title}</Link> : null;
}
export function Refused({ rule }: { rule: Rule }) {
  const t = useT();
  return <p className="credits-refused" role="alert"><TriangleAlert size={20} aria-hidden /><span>{t(`credits.rule.${rule}`)}</span></p>;
}
