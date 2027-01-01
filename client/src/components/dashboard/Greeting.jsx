import React, { useEffect, useState } from 'react';
import { greetingFor } from '../../utils/greeting';

/** Follows the clock, also while the page stays open. */
export default function Greeting({ name, withNight = false }) {
  const [text, setText] = useState(() => greetingFor(new Date(), withNight));

  useEffect(() => {
    const timer = setInterval(() => setText(greetingFor(new Date(), withNight)), 15000);
    return () => clearInterval(timer);
  }, [withNight]);

  return (
    <h1 className="dash-greeting">
      {text}, {name}!
    </h1>
  );
}
