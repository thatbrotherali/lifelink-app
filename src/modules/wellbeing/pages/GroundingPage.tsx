import { useEffect, useRef, useState } from 'react';
import { useT } from '@/core';
import { Button, ButtonLink, Card, Listen, PageHeader } from '@/ui';
import { Support } from '../parts/Support';
import '../wellbeing.css';

const STEPS = ['see', 'hear', 'feel', 'breath', 'place'];

export default function GroundingPage() {
  const t = useT();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [step]);
  const last = step === STEPS.length - 1;
  return (
    <>
      <PageHeader title={t('wellbeing.grounding')} intro={t('wellbeing.grounding.intro')} back={{ to: '/wellbeing', label: t('wellbeing.name') }} />
      <div className="wellbeing-tool">
        <Card>
          <div className="wellbeing-step">
            <p className="ll-muted">{t('wellbeing.grounding.step', { step: step + 1, of: STEPS.length })}</p>
            <h2 ref={heading} tabIndex={-1}>{t(`wellbeing.grounding.${STEPS[step]}`)}</h2>
            <p>{t(`wellbeing.grounding.${STEPS[step]}.more`)}</p>
            <div className="wellbeing-listen"><Listen key={step} parts={() => [t(`wellbeing.grounding.${STEPS[step]}`), t(`wellbeing.grounding.${STEPS[step]}.more`)]} /></div>
            <div className="ll-row">
              {step > 0 && <Button onClick={() => setStep(step - 1)}>{t('common.back')}</Button>}
              {last ? <ButtonLink to="/wellbeing" variant="primary">{t('wellbeing.grounding.done')}</ButtonLink> : <Button variant="primary" onClick={() => setStep(step + 1)}>{t('wellbeing.grounding.next')}</Button>}
            </div>
          </div>
        </Card>
        <Support />
      </div>
    </>
  );
}
