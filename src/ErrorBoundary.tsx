import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  public render() {
    if (this.state.hasError) {
      const errStr = (this.state.error?.message || this.state.error?.toString() || '').toLowerCase();
      const isDynamicImportError =
        errStr.includes('failed to fetch dynamically imported module') ||
        errStr.includes('dynamically imported module') ||
        errStr.includes('chunkloaderror') ||
        errStr.includes('loading chunk');

      return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-right" dir="rtl">
          <div className="bg-slate-800 border border-slate-700 max-w-md w-full rounded-3xl p-6 sm:p-8 shadow-2xl text-white space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-2xl mx-auto">
              ⚠️
            </div>

            <div className="text-center space-y-2">
              <h2 className="text-xl font-black text-slate-100">
                {isDynamicImportError ? 'تحديث أو استئناف ملفات النظام' : 'تنبيه استقرار النظام'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                {isDynamicImportError
                  ? 'تعذر تحميل أحد ملفات الواجهة مؤقتاً بسبب انقطاع الاتصال أو تحديث حزمة البرنامج على الخادم. بياناتك مخزنة محلياً بأمان تام 100%.'
                  : 'حدث خطأ مؤقت في واجهة المستخدم. كافة سجلاتك وبياناتك المالية مخزنة ومحمية محلياً.'}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.location.reload();
                  }
                }}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-sm transition-all shadow-lg shadow-emerald-900/30 cursor-pointer flex items-center justify-center gap-2 active:scale-98"
              >
                <span>إعادة تحميل البرنامج وتحديث الواجهة 🔄</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                }}
                className="w-full py-2.5 px-4 bg-slate-700/60 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs transition-all border border-slate-600/50 cursor-pointer"
              >
                محاولة المتابعة بدون إعادة تحميل
              </button>
            </div>

            <details className="mt-4 pt-3 border-t border-slate-700/60 text-left" dir="ltr">
              <summary className="text-[10px] text-slate-500 font-mono cursor-pointer hover:text-slate-400">
                Technical Details
              </summary>
              <pre className="text-[10px] text-rose-400/90 font-mono mt-2 overflow-x-auto p-2 bg-slate-900 rounded-lg max-h-32">
                {this.state.error?.toString()}
              </pre>
            </details>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
