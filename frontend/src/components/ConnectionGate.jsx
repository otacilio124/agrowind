import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { checkConnection, onConnectionChange } from "../api/client";
import Logo from "./Logo";

export default function ConnectionGate({ children }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => onConnectionChange((isOnline) => setOffline(!isOnline)), []);

  useEffect(() => {
    if (!offline) return;

    let cancelled = false;
    const interval = setInterval(async () => {
      const online = await checkConnection();
      if (online && !cancelled) {
        window.location.reload();
      }
    }, 2000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [offline]);

  if (!offline) {
    return children;
  }

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-surfaceLight text-slate-800 dark:bg-surfaceDark dark:text-slate-100">
      <Logo className="h-10 w-10" labelClassName="text-xl" />
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Loader2 size={18} className="animate-spin" />
        Conectando ao servidor, aguarde...
      </div>
      <p className="max-w-sm text-center text-xs text-slate-400 dark:text-slate-500">
        O backend ainda está iniciando (migrations/configuração). A página será recarregada
        automaticamente quando estiver pronto.
      </p>
    </div>
  );
}
