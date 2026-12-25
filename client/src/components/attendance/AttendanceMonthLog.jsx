import React, { useState } from 'react';
import { CheckSquare, MapPin } from 'lucide-react';

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });

const FILTERS = {
  All: () => true,
  Present: (d) => d.status === 'present',
  Late: (d) => d.status === 'late',
  Absent: (d) => d.status === 'absent',
  Leave: (d) => Boolean(d.leaveMeta),
  Holiday: (d) => Boolean(d.holiday),
};

function statusPill(day) {
  if (day.status === 'present') return 'pill-green';
  if (day.status === 'absent') return 'pill-red';
  if (day.status === 'late' || day.isPendingLeave) return 'pill-amber';
  return 'pill-blue-soft';
}

/** "Near Sector 24, Gurugram, Haryana" -> "Gurugram" */
function cityOf(place) {
  const parts = place.split(', ');
  return (parts.length > 1 ? parts[parts.length - 2] : place).replace(/^Near /, '');
}

const placesOf = (day) => [...new Set([day.punch?.inPlace, day.punch?.outPlace].filter(Boolean))];

/** The person's own saved attendance for one month, newest day first. */
export default function AttendanceMonthLog({ calendar, statusLabel }) {
  const [filter, setFilter] = useState('All');
  const [cityMode, setCityMode] = useState('multiple');
  const [oneCity, setOneCity] = useState('');
  const [hiddenCities, setHiddenCities] = useState([]);
  const [selected, setSelected] = useState([]);

  const recorded = calendar.days
    .filter((d) => d.punch || (!d.isFuture && !['weeklyOff', 'noRecord', 'upcoming'].includes(d.status)))
    .reverse();
  const cities = [...new Set(recorded.flatMap(placesOf).map(cityOf))].sort();
  const chosenCity = cities.includes(oneCity) ? oneCity : cities[0];

  const rows = recorded.filter((d) => {
    const dayCities = placesOf(d).map(cityOf);
    const inCity =
      cityMode === 'one' && cities.length > 1
        ? dayCities.includes(chosenCity)
        : dayCities.length === 0 || dayCities.some((city) => !hiddenCities.includes(city));
    return FILTERS[filter](d) && inCity;
  });

  const selectedRows = rows.filter((d) => selected.includes(d.ymd));
  const allSelected = rows.length > 0 && selectedRows.length === rows.length;
  const toggle = (list, item) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  const toggleAll = () => setSelected(allSelected ? [] : rows.map((d) => d.ymd));

  return (
    <div className="hrms-card">
      <div className="card-head">
        <h3>My Attendance — {calendar.meta.label}</h3>
      </div>
      <div className="viewall-toolbar">
        <div className="viewall-top-select-tab">
          <button type="button" className={`select-all-top-tab ${allSelected ? 'active' : ''}`} onClick={toggleAll}>
            <CheckSquare size={15} />
            <span>Select All ({selectedRows.length}/{rows.length})</span>
          </button>
          <div className="tab-pills">
            {Object.keys(FILTERS).map((name) => (
              <button key={name} type="button" className={filter === name ? 'active' : ''} onClick={() => setFilter(name)}>
                {name}
              </button>
            ))}
          </div>
        </div>

        {cities.length > 1 && (
          <div className="city-filter-panel">
            <div className="tab-pills">
              <button type="button" className={cityMode === 'one' ? 'active' : ''} onClick={() => setCityMode('one')}>
                One City
              </button>
              <button type="button" className={cityMode === 'multiple' ? 'active' : ''} onClick={() => setCityMode('multiple')}>
                Multiple Cities
              </button>
            </div>
            {cityMode === 'one' ? (
              <select value={chosenCity} onChange={(e) => setOneCity(e.target.value)} className="city-select" aria-label="City">
                {cities.map((city) => <option key={city}>{city}</option>)}
              </select>
            ) : (
              <div className="multi-city-checks">
                {cities.map((city) => (
                  <label key={city} className="multi-city-pill">
                    <input
                      type="checkbox"
                      checked={!hiddenCities.includes(city)}
                      onChange={() => setHiddenCities((prev) => toggle(prev, city))}
                    />
                    <span>{city}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="admin-empty-box">
          {recorded.length === 0 ? `No attendance recorded in ${calendar.meta.label}.` : 'No day matches these filters.'}
        </div>
      ) : (
        <div className="table-scroll-wrap">
          <table className="hrms-table">
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select All" />
                </th>
                <th>Date &amp; Day</th>
                <th>Holiday</th>
                <th>Location</th>
                <th>Punch In / Punch Out</th>
                <th>Hours</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.ymd} className={selected.includes(d.ymd) ? 'row-selected' : ''}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.includes(d.ymd)}
                      onChange={() => setSelected((prev) => toggle(prev, d.ymd))}
                      aria-label={`Select ${d.day} ${calendar.meta.shortLabel}`}
                    />
                  </td>
                  <td>
                    <strong>{d.day} {calendar.meta.shortLabel}</strong>
                    <div className="muted-xs">{WEEKDAY.format(new Date(d.ymd))}</div>
                  </td>
                  <td>
                    {d.holiday ? (
                      <>
                        <strong>{d.holiday.name}</strong>{' '}
                        <span className={d.holiday.type === 'Optional' ? 'pill-amber' : 'pill-green'}>{d.holiday.type}</span>
                      </>
                    ) : (
                      <span className="muted-xs">—</span>
                    )}
                  </td>
                  <td>
                    {placesOf(d).length ? (
                      placesOf(d).map((place) => (
                        <div key={place}><MapPin size={11} /> {place}</div>
                      ))
                    ) : (
                      <span className="muted-xs">—</span>
                    )}
                  </td>
                  <td>
                    {d.punch ? (
                      <div className="multi-checkin-stack">
                        <span>In: <strong>{d.punch.inTime}</strong></span>
                        <span>Out: <strong>{d.punch.outTime || (d.isToday ? 'Working now' : 'No punch out')}</strong></span>
                        {d.isCorrected && <span className="muted-xs">Corrected</span>}
                        {d.punch.isProxy && (
                          <span className="muted-xs">Proxy{d.punch.proxyByName ? ` by ${d.punch.proxyByName}` : ''}</span>
                        )}
                      </div>
                    ) : (
                      <span className="muted-xs">{d.isRegularized ? 'Regularized' : 'No punch'}</span>
                    )}
                  </td>
                  <td><strong>{d.hours}</strong></td>
                  <td><span className={statusPill(d)} style={{ textTransform: 'capitalize' }}>{statusLabel(d)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
