import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axiosClient.js";

export default function useProductSearch(params) {
  const [result, setResult] = useState({ data: [], total: 0, loading: true, error: null });
  const [version, setVersion] = useState(0);
  const requestId = useRef(0);
  const { q = "", category = "", status = "", page = 1, limit = 10 } = params;

  const refetch = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const id = ++requestId.current;
    setResult((current) => ({ ...current, data: [], loading: true, error: null }));

    api.get("/products", {
      params: { q, category, status, page, limit },
      signal: controller.signal,
    }).then((response) => {
      if (id === requestId.current && !controller.signal.aborted) {
        setResult({ data: response.data.data, total: response.data.total, loading: false, error: null });
      }
    }).catch((error) => {
      if (controller.signal.aborted || error.code === "ERR_CANCELED") return;
      if (id === requestId.current) {
        setResult({ data: [], total: 0, loading: false, error: error.response?.data?.message || error.message || "Không thể tải danh sách sản phẩm" });
      }
    });

    return () => controller.abort();
  }, [q, category, status, page, limit, version]);

  return { ...result, refetch };
}
