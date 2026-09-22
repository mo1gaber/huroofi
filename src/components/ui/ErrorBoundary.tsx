import { useRouteError, Link } from 'react-router-dom';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';
import { Button } from './Button';

export function ErrorBoundary() {
  const error: any = useRouteError();
  console.error('Route error caught by ErrorBoundary:', error);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center p-6 text-center">
      <div className="p-4 rounded-2xl bg-red-500/10 text-red-400 mb-4">
        <AlertCircle className="h-12 w-12" />
      </div>
      <h1 className="text-2xl font-bold text-gray-100 mb-2">Something went wrong</h1>
      <p className="text-sm text-gray-400 max-w-md mb-6">
        {error?.message || error?.statusText || 'An unexpected error occurred in this module.'}
      </p>

      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => window.location.reload()}
        >
          Reload Page
        </Button>
        <Link to="/login">
          <Button variant="primary" leftIcon={<Home className="h-4 w-4" />}>
            Back to Home
          </Button>
        </Link>
      </div>
    </div>
  );
}
