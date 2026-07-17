import { useEffect, useState } from "react";
import { getGpaTrend } from "../api/gpaTrend";

/** GPA 추이 / 영역별 GPA 훅 (data/loading/error) */
export function useGpaTrend() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    getGpaTrend()
      .then((res) => alive && setData(res))
      .catch((err) => alive && setError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { data, loading, error };
}
