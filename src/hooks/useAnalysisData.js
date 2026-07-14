import { useEffect, useState } from "react";
import { getAnalysis } from "../api/analysis";

/**
 * AI 분석(B안) 데이터 훅
 * data / loading / error만 노출 → 백엔드 연동 시에도 페이지 코드는 그대로.
 */
export function useAnalysisData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;

    getAnalysis()
      .then((res) => {
        if (alive) setData(res);
      })
      .catch((err) => {
        if (alive) setError(err);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  return { data, loading, error };
}
