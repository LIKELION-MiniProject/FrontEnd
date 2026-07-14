import { useEffect, useState } from "react";
import { getHomeSummary } from "../api/home";

/**
 * 홈 대시보드 데이터 훅
 * data / loading / error만 노출하므로 백엔드 연동 시에도 페이지 코드는 그대로.
 */
export function useHomeData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;

    getHomeSummary()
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
