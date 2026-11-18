import { useState, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './providers/AuthProvider';
import { router } from './router';
import { InstallPrompt } from './components/InstallPrompt';
import { SplashScreen } from './components/splash/SplashScreen';

const SPLASH_SESSION_KEY = 'bayan-splash-shown';

/** Syncs <html dir> and Arabic font with the active language */
function LanguageDirectionSync() {
  const { i18n } = useTranslation();

  useEffect(() => {
    const isRTL = i18n.language === 'ar';
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = i18n.language;
    // Switch body font for Arabic
    document.documentElement.style.setProperty(
      '--font-ui',
      isRTL ? '"Noto Naskh Arabic", serif' : '"Noto Serif SC", serif'
    );
  }, [i18n.language]);

  return null;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    return sessionStorage.getItem(SPLASH_SESSION_KEY) !== 'true';
  });

  const handleSplashComplete = () => {
    sessionStorage.setItem(SPLASH_SESSION_KEY, 'true');
    setShowSplash(false);
  };

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageDirectionSync />
        <RouterProvider router={router} />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#292B2D',
              color: '#FFFFFF',
              border: '1px solid #D8B66C33',
              borderRadius: '12px',
            },
          }}
        />
        <InstallPrompt />
      </AuthProvider>
    </QueryClientProvider>
  );
}
