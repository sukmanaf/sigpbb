import { useState, useEffect } from 'react';
import { NopDetail } from '@/types/map';

export function useNopDetail(nop: string | null) {
  const [data, setData] = useState<NopDetail | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!nop) {
      setData(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    const apiRoute = `/api/nops/${encodeURIComponent(nop)}/detail`;
    console.log(`[useNopDetail] 🔍 Requesting detail for NOP: "${nop}" -> ${apiRoute}`);

    fetch(apiRoute)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (json?.sismiop_url) {
          try {
            const parsed = new URL(json.sismiop_url);
            console.log(`[useNopDetail] 🌐 Path SISMIOP: ${parsed.pathname}`);
            console.log(`[useNopDetail] 🌐 Full URL SISMIOP: ${json.sismiop_url}`);
          } catch {
            console.log(`[useNopDetail] 🌐 Target SISMIOP: ${json.sismiop_url}`);
          }
        }
        if (!res.ok) {
          throw new Error(json.error || 'Data NOP tidak ditemukan');
        }
        return json;
      })
      .then((json) => {
        console.log(`[useNopDetail] ✅ Data received:`, json);
        setData(json);
      })
      .catch((err) => {
        console.error(`[useNopDetail] ❌ Error:`, err.message);
        setError(err.message);
      })
      .finally(() => setIsLoading(false));
  }, [nop]);

  return { data, isLoading, error };
}
