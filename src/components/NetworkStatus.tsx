import { useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import '../styles/pwa.css';
export function NetworkStatus() {
  const online = useOnlineStatus();
  const wasOnline = useRef(online);
  const [showBack, setShowBack] = useState(false);
  useEffect(() => {
    if (!wasOnline.current && online) {
      setShowBack(true);
      const id = window.setTimeout(() => setShowBack(false), 3500);
      wasOnline.current = true;
      return () => window.clearTimeout(id);
    }
    wasOnline.current = online;
    setShowBack(false);
  }, [online]);
  if (!online)
    return (
      <div className="network-banner offline" role="status">
        Du er offline
      </div>
    );
  if (showBack)
    return (
      <div className="network-banner online" role="status">
        Du er online igen
      </div>
    );
  return null;
}
