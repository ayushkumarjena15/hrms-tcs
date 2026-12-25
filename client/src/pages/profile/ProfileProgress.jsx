import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { getProfileProgress } from '../../utils/profileDetails';

/** Bar with the filled part of the saved profile. Each section opens with a click. */
export default function ProfileProgress({ person, verifiedContact, onOpenSection }) {
  const { sections, total, done, percent, missing } = getProfileProgress(person, verifiedContact);
  const complete = done === total;

  return (
    <section className={`hrms-card pf-progress ${complete ? 'complete' : ''}`} aria-label="Profile completion">
      <div className="pf-progress-head">
        <h3>{complete ? 'Your profile is complete' : 'Complete your profile'}</h3>
        <span>{done} of {total} details filled</span>
        <strong>{percent}%</strong>
      </div>
      <div
        className="pf-progress-track"
        role="progressbar"
        aria-label="Profile completed"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <div className="pf-progress-sections">
        {sections.map((section) => {
          const filled = section.done === section.total;
          return (
            <button
              key={section.id}
              type="button"
              className={filled ? 'done' : ''}
              onClick={() => onOpenSection(section.id)}
              title={filled ? 'All filled' : `Missing: ${section.missing.join(', ')}`}
            >
              {filled ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {section.label} {section.done}/{section.total}
            </button>
          );
        })}
      </div>
      {!complete && <p>Still missing: {missing.join(', ')}</p>}
    </section>
  );
}
