import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { Button } from './ui/Button';

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-50 p-4 rounded-2xl bg-indigo-900/90 backdrop-blur-md border border-indigo-500/40 shadow-2xl animate-in">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <div className="p-2.5 rounded-xl bg-white/10 text-white">
            <Download className="h-6 w-6" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">Install بيان (Bayan) App</h4>
            <p className="text-indigo-200 text-xs mt-0.5">
              Install on your home screen for offline access and faster loading.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowPrompt(false)}
          className="text-indigo-300 hover:text-white p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setShowPrompt(false)}>
          Not now
        </Button>
        <Button size="sm" variant="primary" onClick={handleInstall}>
          Install App
        </Button>
      </div>
    </div>
  );
}
