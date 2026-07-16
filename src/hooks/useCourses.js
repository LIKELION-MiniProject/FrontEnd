import { useEffect, useState } from "react";
import { getCourses } from "../api/courses";

/** 전체 수강 내역 훅 (courses/loading/error) */
export function useCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    getCourses()
      .then((res) => alive && setCourses(res))
      .catch((err) => alive && setError(err))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return { courses, loading, error };
}
