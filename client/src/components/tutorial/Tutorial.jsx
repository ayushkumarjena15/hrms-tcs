import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { getTutorialSteps } from '../../data/tutorialSteps';

const GAP = 16;
const CARD_WIDTH = 380;

/** The highlighted part of the page. Null on phones, where the menu is closed. */
function findTarget(name) {
  const box = document.querySelector(`[data-tour="${name}"]`)?.getBoundingClientRect();
  const visible = box && box.width > 0 && box.left >= 0 && box.right <= window.innerWidth;
  return visible ? { top: box.top, left: box.left, width: box.width, height: box.height } : null;
}

function placeCard(target, cardHeight) {
  if (!target || window.innerWidth <= 960) return undefined;
  const fits = (value, max) => Math.max(GAP, Math.min(value, max - GAP));
  const besideIt = target.left + target.width + GAP + CARD_WIDTH <= window.innerWidth;
  return {
    left: besideIt ? target.left + target.width + GAP : fits(target.left + target.width - CARD_WIDTH, window.innerWidth - CARD_WIDTH),
    top: fits(besideIt ? target.top : target.top + target.height + GAP, window.innerHeight - cardHeight),
  };
}

/** Opens every page one by one and explains it. onClose gets true when the person skipped it. */
export default function Tutorial({ role, name, onOpenPage, onClose }) {
  const steps = getTutorialSteps(role);
  const [index, setIndex] = useState(-1);
  const [target, setTarget] = useState(null);
  const [cardHeight, setCardHeight] = useState(260);
  const card = useRef(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  const goTo = (next) => {
    setIndex(next);
    if (steps[next]) onOpenPage(steps[next].menu);
  };

  useLayoutEffect(() => {
    if (step) document.querySelector(`[data-tour="${step.target}"]`)?.scrollIntoView({ block: 'nearest' });
    const measure = () => {
      setTarget(step ? findTarget(step.target) : null);
      if (card.current) setCardHeight(card.current.offsetHeight);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [step?.target]);

  useEffect(() => {
    card.current?.focus();
  }, [index]);

  // Keeps the Tab key inside the tutorial while the page behind it is covered.
  const handleKeyDown = (e) => {
    if (e.key !== 'Tab') return;
    const buttons = [...card.current.querySelectorAll('button')];
    const edge = e.shiftKey ? buttons[0] : buttons.at(-1);
    if (document.activeElement === edge || (e.shiftKey && document.activeElement === card.current)) {
      e.preventDefault();
      (e.shiftKey ? buttons.at(-1) : buttons[0]).focus();
    }
  };

  return (
    <div className={`tour ${step ? '' : 'is-welcome'} ${target ? '' : 'no-target'}`}>
      {target && (
        <div
          className="tour-spot"
          style={{ top: target.top - 4, left: target.left - 4, width: target.width + 8, height: target.height + 8 }}
        />
      )}
      <div
        ref={card}
        className="tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        tabIndex={-1}
        style={placeCard(target, cardHeight)}
        onKeyDown={handleKeyDown}
      >
        {step ? (
          <>
            <div className="tour-count">
              <span>Step {index + 1} of {steps.length}</span>
              <button type="button" className="tour-skip" onClick={() => onClose(true)}>Skip tutorial</button>
            </div>
            <div className="tour-bar"><span style={{ width: `${((index + 1) / steps.length) * 100}%` }} /></div>
            <h3 id="tour-title">{step.title}</h3>
            <ul>
              {step.points.map((point) => <li key={point}>{point}</li>)}
            </ul>
            <div className="tour-actions">
              <button type="button" className="btn-outline" onClick={() => goTo(index - 1)}>
                <ArrowLeft size={14} /> Back
              </button>
              <button type="button" className="btn-primary" onClick={() => (isLast ? onClose(false) : goTo(index + 1))}>
                {isLast ? <><Check size={14} /> Finish</> : <>Next <ArrowRight size={14} /></>}
              </button>
            </div>
          </>
        ) : (
          <>
            <Sparkles size={26} className="txt-blue" />
            <h3 id="tour-title">Welcome, {name}!</h3>
            <p>This short tutorial shows you every page and what you can do there. It has {steps.length} steps.</p>
            <div className="tour-actions">
              <button type="button" className="btn-outline" onClick={() => onClose(true)}>Skip tutorial</button>
              <button type="button" className="btn-primary" onClick={() => goTo(0)}>
                Start tutorial <ArrowRight size={14} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
