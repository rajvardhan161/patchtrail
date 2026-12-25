import { useState } from 'react';

const KEY = 'patchtrail.name';

/** Remembers the person's name in this browser so they type it only once. */
export function useStoredName() {
  const [name, setName] = useState(() => localStorage.getItem(KEY) ?? '');
  const update = (value) => {
    setName(value);
    localStorage.setItem(KEY, value);
  };
  return [name, update];
}
