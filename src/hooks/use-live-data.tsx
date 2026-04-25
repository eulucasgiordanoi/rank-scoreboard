import { useEffect, useState } from "react";
import {
  EMPTY_HISTORY, ZERO_SCORES, fetchHistory, fetchScores,
  subscribeToChanges, type History, type Scores,
} from "@/lib/teams";

export function useLiveData() {
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      const [s, h] = await Promise.all([fetchScores(), fetchHistory()]);
      setScores(s);
      setHistory(h);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const unsub = subscribeToChanges(() => { refresh(); });
    return unsub;
  }, []);

  return { scores, history, loading, error, refresh };
}
