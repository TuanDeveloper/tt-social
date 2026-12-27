import { useEffect, useState } from 'react';

// Wider than the "mobile" screens of tailwind.config
export const useWideScreen = () => {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1026px)');
    const update = () => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return wide;
};
