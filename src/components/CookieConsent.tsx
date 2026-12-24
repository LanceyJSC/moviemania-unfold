import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

const COOKIE_CONSENT_KEY = 'sceneburn_cookie_consent';

export const CookieConsent = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      // Small delay so it doesn't flash on load
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-3 right-3 md:right-auto md:max-w-xl z-50 flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2 shadow-lg">
      <p className="flex-1 text-xs text-muted-foreground">
        We only store what's needed to keep you signed in and remember your settings.{' '}
        <a href="/privacy" className="text-foreground underline underline-offset-2">Privacy</a>
      </p>
      <Button size="sm" onClick={handleAccept} className="h-10 px-5">OK</Button>
    </div>
  );
};
