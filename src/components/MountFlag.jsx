import { useLayoutEffect } from 'react';

/**
 * Tells the failsafe in index.html that React has taken over (committed to the page), so a later
 * error is the app's business, not a "late edition". Renders nothing.
 */
const MountFlag = () => {
  useLayoutEffect(() => {
    window.__edMounted = true;
  }, []);
  return null;
};

export default MountFlag;
