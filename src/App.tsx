import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { queryClient } from './lib/queryClient';
import { AuthProvider } from './providers/AuthProvider';
import { router } from './router';
import { InstallPrompt } from './components/InstallPrompt';

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#111827',
              color: '#f9fafb',
              border: '1px solid #374151',
              borderRadius: '12px',
            },
          }}
        />
        <InstallPrompt />
      </AuthProvider>
    </QueryClientProvider>
  );
}
