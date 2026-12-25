import React from 'react';
import { MapPin } from 'lucide-react';
import { accuracyText, hasExactPlace, isRoughPlace, mapLink } from '../../utils/location';

/** Where a punch was made, with a link to the map. Punches from before location was saved show their old text. */
export default function PunchPlace({ log }) {
  if (!hasExactPlace(log)) {
    return (
      <span className="punch-place">
        <MapPin size={12} /> {log.location}
      </span>
    );
  }
  return (
    <span className="punch-place">
      <a href={mapLink(log)} target="_blank" rel="noopener noreferrer" title={`${accuracyText(log)}. Open the exact spot on the map.`}>
        <MapPin size={12} /> {log.location}
      </a>
      {isRoughPlace(log) && <span className="pill-amber">Approximate</span>}
    </span>
  );
}
