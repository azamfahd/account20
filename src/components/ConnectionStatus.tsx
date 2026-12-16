import React, { useEffect, useState } from 'react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

function readPendingCountFromStorage(): number {
  if (typeof localStorage === 'undefined') return 0;
  try {
    const raw = localStorage.getItem('__WS_PENDING_SYNC_QUEUE__');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export const ConnectionStatus = () => {
  const isOnline = useNetworkStatus();
  const [pendingCount, setPendingCount] = useState<number>(() => readPendingCountFromStorage());
  const [isFlushing, setIsFlushing] = useState(false);

  useEffect(() => {
    const refresh = () => setPendingCount(readPendingCountFromStorage());
    window.addEventListener('ws-sync-queue-changed', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('online', refresh);
    return () => {
      window.removeEventListener('ws-sync-queue-changed', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('online', refresh);
    };
  }, []);

  const handleManualFlush = async () => {
    if (!isOnline || pendingCount === 0 || isFlushing) return;
    setIsFlushing(true);
    try {
      const { syncPendingWorkspaceQueue } = await import('../services/workspaceCloud');
      await syncPendingWorkspaceQueue();
      setPendingCount(readPendingCountFromStorage());
    } catch {
      // keep silent; retry on next online event
    } finally {
      setIsFlushing(false);
    }
  };

  if (isOnline && pendingCount > 0) {
    return (
      <button
        type="button"
        onClick={handleManualFlush}
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full shadow-md text-xs font-bold transition-all backdrop-blur-md border bg-indigo-600/95 hover:bg-indigo-700 text-white border-indigo-400/50 cursor-pointer"
        title="اضغط لمزامنة العمليات المعلقة الآن"
      >
        <RefreshCw className={`w-3.5 h-3.5 text-indigo-100 ${isFlushing ? 'animate-spin' : ''}`} />
        <span>{isFlushing ? 'جاري المزامنة...' : `مزامنة ${pendingCount} عملية معلقة`}</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-4 left-4 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full shadow-md text-xs font-bold transition-all backdrop-blur-md border ${
        isOnline
          ? 'bg-emerald-500/90 text-white border-emerald-400/50'
          : 'bg-slate-800/95 text-slate-200 border-slate-700/80'
      }`}
    >
      {isOnline ? (
        <>
          <Wifi className="w-3.5 h-3.5 text-emerald-200 animate-pulse" />
          <span>متصل بالإنترنت</span>
        </>
      ) : (
        <>
          <WifiOff className="w-3.5 h-3.5 text-amber-400" />
          <span>
            {pendingCount > 0
              ? `أوفلاين (${pendingCount} بانتظار المزامنة)`
              : 'وضع أوفلاين محلي (متاح بالكامل)'}
          </span>
        </>
      )}
    </div>
  );
};

