import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft } from 'lucide-react';
import { formatYmd, getMonthGridMeta, getMonthLabel, getTodayYmd, parseDateToYmd } from '../../utils/attendanceCalendar';

const YEARS_BACK = 100;
const USUAL_AGE = 28;

/** Date of birth field: pick the year first, then the month, then the date. Gives DD-MM-YYYY. */
export default function BirthDatePicker({ value = '', onChange, placeholder = 'Select date of birth', label = 'Date of Birth' }) {
  const [step, setStep] = useState(null); // null (closed) | 'year' | 'month' | 'day'
  const [year, setYear] = useState(null);
  const [month, setMonth] = useState(null);
  const wrapRef = useRef(null);
  const inputRef = useRef(null);
  const gridRef = useRef(null);

  const todayYmd = getTodayYmd();
  const thisYear = Number(todayYmd.slice(0, 4));
  const savedYmd = parseDateToYmd(value);
  const [savedYear, savedMonth] = savedYmd ? savedYmd.split('-').map(Number) : [];

  const pick = (date) => {
    onChange(date);
    // A picked date counts as a change by the person, like typing does.
    inputRef.current.dispatchEvent(new Event('input', { bubbles: true }));
    close();
  };

  const close = () => {
    setStep(null);
    inputRef.current?.focus();
  };

  useEffect(() => {
    if (!step) return undefined;
    const onMouseDown = (e) => {
      if (!wrapRef.current?.contains(e.target)) setStep(null);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);

    // Start at the chosen (or a usual) year, so that nobody scrolls through a hundred years.
    const grid = gridRef.current;
    const start = grid.querySelector('[data-start]') || grid.querySelector('button');
    if (step === 'year') grid.scrollTop = start.offsetTop - grid.clientHeight / 2;
    start.focus({ preventScroll: true });
    grid.parentElement.scrollIntoView({ block: 'nearest' });

    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [step]);

  const cell = (key, text, { selected, start, disabled, onPick }) => (
    <button
      key={key}
      type="button"
      className={selected ? 'selected' : ''}
      aria-pressed={selected}
      data-start={selected || start ? '' : undefined}
      disabled={disabled}
      onClick={onPick}
    >
      {text}
    </button>
  );

  const renderYears = () =>
    Array.from({ length: YEARS_BACK + 1 }, (_, i) => thisYear - YEARS_BACK + i).map((y) =>
      cell(y, y, {
        selected: y === savedYear,
        start: !savedYear && y === thisYear - USUAL_AGE,
        onPick: () => {
          setYear(y);
          setStep('month');
        },
      })
    );

  const renderMonths = () =>
    Array.from({ length: 12 }, (_, m) =>
      cell(m, getMonthLabel(year, m).shortMonth, {
        selected: year === savedYear && m + 1 === savedMonth,
        disabled: formatYmd(year, m, 1) > todayYmd,
        onPick: () => {
          setMonth(m);
          setStep('day');
        },
      })
    );

  const renderDays = () => {
    const { leadingEmpty, daysCount } = getMonthGridMeta(year, month);
    return (
      <>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
          <span key={d} className="dob-weekday">{d}</span>
        ))}
        {Array.from({ length: daysCount }, (_, i) => {
          const ymd = formatYmd(year, month, i + 1);
          const button = cell(ymd, i + 1, {
            selected: ymd === savedYmd,
            disabled: ymd > todayYmd,
            onPick: () => {
              pick(ymd.split('-').reverse().join('-'));
            },
          });
          return i === 0 && leadingEmpty
            ? [<span key="empty" style={{ gridColumn: `span ${leadingEmpty}` }} />, button]
            : button;
        })}
      </>
    );
  };

  const title =
    step === 'year' ? 'Select year' : step === 'month' ? `${year} · Select month` : step && `${getMonthLabel(year, month).full} · Select date`;

  return (
    <div className="dob-picker" ref={wrapRef}>
      <input
        ref={inputRef}
        type="text"
        readOnly
        role="combobox"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={Boolean(step)}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => setStep(step ? null : 'year')}
        onKeyDown={(e) => {
          if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
            e.preventDefault();
            setStep('year');
          }
        }}
      />
      <CalendarDays size={16} className="dob-icon" aria-hidden="true" />

      {step && (
        <div className="dob-panel" role="dialog" aria-label={title}>
          <div className="dob-panel-head">
            {step !== 'year' && (
              <button type="button" onClick={() => setStep(step === 'day' ? 'month' : 'year')} aria-label="Back">
                <ChevronLeft size={16} />
              </button>
            )}
            <strong>{title}</strong>
            {value && (
              <button
                type="button"
                className="dob-clear"
                onClick={() => {
                  pick('');
                }}
              >
                Clear
              </button>
            )}
          </div>
          <div className={`dob-grid ${step}`} ref={gridRef}>
            {step === 'year' ? renderYears() : step === 'month' ? renderMonths() : renderDays()}
          </div>
        </div>
      )}
    </div>
  );
}
