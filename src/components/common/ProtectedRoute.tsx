import React from 'react';
import { Navigate, Outlet, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { usePermission } from '../../hooks/usePermission';
import { Loader2, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  requiredPermission?: string | string[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermission,
}) => {
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const { hasPermission, hasAnyPermission, getFirstPermittedRoute } = usePermission();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium">Verifying authentication session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requiredPermission) {
    const allowed = Array.isArray(requiredPermission)
      ? hasAnyPermission(requiredPermission)
      : hasPermission(requiredPermission);

    if (!allowed) {
      const firstRoute = getFirstPermittedRoute();

      // If user landed on /dashboard right after login without dashboard permission,
      // seamlessly redirect them to their first permitted workspace module.
      if (location.pathname === '/dashboard' && firstRoute && firstRoute !== '/dashboard') {
        return <Navigate to={firstRoute} replace />;
      }

      return (
        <div className="min-h-[65vh] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white/95 backdrop-blur-md rounded-2xl border border-rose-200 shadow-lg p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-black text-slate-900">Access Denied (403)</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              দুঃখিত, আপনার রোল (<span className="font-bold text-slate-800">{user?.role}</span>)-এ এই পেজ বা ফাংশনটি দেখার অনুমতি নেই।
            </p>
            <p className="text-xs text-slate-400 mt-1">
              You do not have permission to view or access this module. Contact your administrator if you need access.
            </p>

            <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
              {firstRoute ? (
                <Link
                  to={firstRoute}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Go to Permitted Workspace
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }
  }

  return children ? <>{children}</> : <Outlet />;
};
