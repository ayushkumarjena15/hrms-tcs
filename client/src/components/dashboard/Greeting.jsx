import React, { useEffect, useState } from 'react';
import { greetingFor } from '../../utils/greeting';

/** Follows the clock, also while the page stays open. */
export default function Greeting({ name }) {
  const [text, setText] = useState(() => greetingFor(new Date()));

  useEffect(() => {
    const timer = setInterval(() => setText(greetingFor(new Date())), 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <h1 className="dash-greeting">
      {text}, {name}!
    </h1>
  );
}
