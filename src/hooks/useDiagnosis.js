import { useEffect, useState } from "react";
import { getDiagnosis } from "../api/diagnosis";

/** 진단(이수구분별 진척) 훅 (data/loading/error) */
export function useDiagnosis() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    getDiagnosis()
      .then((res) => alive && setData(res))
      .catch((err) => alive && setError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { data, loading, error };
}
