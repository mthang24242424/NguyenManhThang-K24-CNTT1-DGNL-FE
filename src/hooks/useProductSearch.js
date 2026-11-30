import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axiosClient.js";

/**
 * Hook tải danh sách sản phẩm theo từ khoá, danh mục, trạng thái và trang.
 *
 * Sửa lỗi so với useProductSearch_ai.js:
 * - Dùng AbortController để huỷ request cũ khi params thay đổi.
 * - Dùng requestId ref để bỏ qua kết quả của các request đến sau nhưng
 *   hoàn thành trước (race condition khi mạng chậm).
 */
export default function useProductSearch(params) {
  const [result, setResult] = useState({
    data: [],
    total: 0,
    loading: true,
    error: null,
  });

  // Đếm thứ tự request; chỉ chấp nhận kết quả của request mới nhất
  const requestId = useRef(0);

  // Tăng version để trigger refetch thủ công (sau khi thêm/xoá)
  const [version, setVersion] = useState(0);
  const refetch = useCallback(() => setVersion((v) => v + 1), []);

  const { q = "", category = "", status = "", page = 1, limit = 15 } = params;

  useEffect(() => {
    const controller = new AbortController();
    const id = ++requestId.current;

    // Báo đang tải ngay khi params thay đổi
    setResult((prev) => ({ ...prev, loading: true, error: null }));

    api
      .get("/products", {
        params: { q, category, status, page, limit },
        signal: controller.signal,
      })
      .then((res) => {
        // Bỏ qua nếu đây không phải request mới nhất
        if (id !== requestId.current) return;
        setResult({
          data: res.data.data,
          total: res.data.total,
          loading: false,
          error: null,
        });
      })
      .catch((err) => {
        // Bỏ qua lỗi do chính ta huỷ (AbortController)
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        if (id !== requestId.current) return;
        setResult({
          data: [],
          total: 0,
          loading: false,
          error:
            err.response?.data?.message ||
            err.message ||
            "Không thể tải danh sách sản phẩm",
        });
      });

    // Cleanup: huỷ request cũ khi effect chạy lại hoặc component unmount
    return () => {
      controller.abort();
    };
  }, [q, category, status, page, limit, version]);

  return { ...result, refetch };
}
