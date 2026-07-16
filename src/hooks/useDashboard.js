import { useEffect, useState } from "react";
import { getDashboard } from "../api/dashboard";

/**
 * 대시보드 데이터 훅
 * data(원본 대시보드 응답) / loading / error 를 노출한다.
 * 여러 화면(홈·성적·진단)이 같은 대시보드를 재사용한다.
 */
export function useDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;

    getDashboard()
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
