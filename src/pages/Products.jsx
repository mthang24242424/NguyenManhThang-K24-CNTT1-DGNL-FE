import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axiosClient";
import useProductSearch from "../hooks/useProductSearch";
import Header from "../components/Header";
import ProductTable from "../components/ProductTable";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";

const PAGE_SIZE = 15;

/** Đọc filter từ URL search string, xử lý cả trường hợp biên */
function readFilters(search) {
  const params = new URLSearchParams(search);

  const rawPage = params.get("page");
  const parsedPage = Number(rawPage);
  const validPage =
    rawPage !== null &&
    Number.isInteger(parsedPage) &&
    parsedPage >= 1
      ? parsedPage
      : 1;

  const rawStatus = params.get("status") || "";
  const validStatus = ["active", "inactive"].includes(rawStatus)
    ? rawStatus
    : "";

  // Từ khoá chỉ có khoảng trắng → trim thành rỗng
  const rawQ = params.get("q") || "";
  const validQ = rawQ.trim() === "" ? "" : rawQ;

  return {
    q: validQ,
    category: params.get("category") || "",
    status: validStatus,
    page: validPage,
  };
}

function Products() {
  const navigate = useNavigate();
  const location = useLocation();

  // Đọc filter từ URL mỗi khi URL thay đổi (Back/Forward đều cập nhật)
  const filters = useMemo(() => readFilters(location.search), [location.search]);

  // searchInput là giá trị tức thời hiển thị trong ô input
  const [searchInput, setSearchInput] = useState(filters.q);
  // debouncedQuery là giá trị thực sự truyền vào hook sau 450 ms
  const [debouncedQuery, setDebouncedQuery] = useState(filters.q);

  const [categories, setCategories] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(location.state?.toast || "");

  // Đồng bộ ô input khi URL thay đổi từ bên ngoài (Back/Forward, mở URL trực tiếp)
  const prevQRef = useRef(filters.q);
  useEffect(() => {
    if (filters.q !== prevQRef.current) {
      prevQRef.current = filters.q;
      setSearchInput(filters.q);
      setDebouncedQuery(filters.q);
    }
  }, [filters.q]);

  // Debounce 450 ms: chỉ gọi API sau khi người dùng ngừng gõ
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Tải danh mục từ API
  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/categories", { signal: controller.signal })
      .then((res) => setCategories(res.data))
      .catch((err) => {
        if (err.name !== "CanceledError" && err.code !== "ERR_CANCELED") {
          setCategories([]);
        }
      });
    return () => controller.abort();
  }, []);

  // Ẩn toast sau 3 giây
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Hook tải danh sách sản phẩm (đã xử lý AbortController + stale request)
  const query = useProductSearch({
    q: debouncedQuery,
    category: filters.category,
    status: filters.status,
    page: filters.page,
    limit: PAGE_SIZE,
  });

  // Tổng số trang
  const totalPages = Math.max(1, Math.ceil(query.total / PAGE_SIZE));

  // Nếu page trên URL vượt quá tổng trang, redirect về trang cuối
  useEffect(() => {
    if (query.total > 0 && filters.page > totalPages) {
      updateUrl({ page: totalPages }, { replace: true });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.page, totalPages, query.total]);

  // Trang hiện tại đảm bảo không vượt bounds
  const currentPage = Math.min(filters.page, totalPages);

  /** Cập nhật URL, merge với params hiện tại */
  function updateUrl(next, { replace = false } = {}) {
    const params = new URLSearchParams(location.search);
    Object.entries(next).forEach(([key, value]) => {
      if (value === "" || value == null || (key === "page" && Number(value) === 1)) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    const search = params.toString();
    navigate(
      { pathname: location.pathname, search: search ? `?${search}` : "" },
      { replace }
    );
  }

  /** Đổi filter (category / status) → reset về trang 1 */
  function changeFilter(key, value) {
    updateUrl({ [key]: value, page: 1 });
  }

  /** Xử lý gõ ô tìm kiếm */
  function handleSearchChange(e) {
    const value = e.target.value;
    setSearchInput(value);
    // Ghi q lên URL ngay (để Back/Forward ghi nhận), reset page về 1
    updateUrl({ q: value, page: 1 }, { replace: true });
  }

  /** Xoá sản phẩm */
  async function handleDelete() {
    if (!selectedProduct || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${selectedProduct.id}`);
      setSelectedProduct(null);
      setToast("Đã xóa sản phẩm");
      query.refetch();
    } catch {
      setSelectedProduct(null);
    } finally {
      setDeleting(false);
    }
  }

  // Hiển thị loading khi hook đang tải HOẶC debounce chưa xong
  const isPending = debouncedQuery !== searchInput.trim();
  const showLoading = query.loading || isPending;

  return (
    <>
      <Header />

      <main className="products-page">
        {/* Tiêu đề + nút thêm */}
        <div className="products-heading">
          <h1>Sản phẩm</h1>
          <button
            className="add-button"
            onClick={() => navigate("/products/new")}
          >
            Thêm sản phẩm
          </button>
        </div>

        {/* Thanh tìm kiếm + lọc */}
        <section
          className="product-filters"
          aria-label="Tìm kiếm và lọc sản phẩm"
        >
          <input
            id="search-input"
            type="search"
            placeholder="Tìm theo tên hoặc SKU"
            aria-label="Tìm theo tên hoặc SKU"
            value={searchInput}
            onChange={handleSearchChange}
          />

          <select
            id="category-filter"
            aria-label="Danh mục"
            value={filters.category}
            onChange={(e) => changeFilter("category", e.target.value)}
          >
            <option value="">Tất cả</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            id="status-filter"
            aria-label="Trạng thái"
            value={filters.status}
            onChange={(e) => changeFilter("status", e.target.value)}
          >
            <option value="">Tất cả</option>
            <option value="active">Đang bày bán</option>
            <option value="inactive">Tạm ngưng bán</option>
          </select>
        </section>

        {/* Trạng thái tải */}
        {showLoading && (
          <div className="loading-state" aria-live="polite">
            Đang tải sản phẩm...
          </div>
        )}

        {/* Trạng thái lỗi */}
        {!showLoading && query.error && (
          <div className="error-message" role="alert">
            <p>{query.error}</p>
            <button className="retry-button" onClick={query.refetch}>
              Thử lại
            </button>
          </div>
        )}

        {/* Trạng thái rỗng */}
        {!showLoading && !query.error && query.data.length === 0 && (
          <div className="empty-state">Chưa có sản phẩm nào.</div>
        )}

        {/* Bảng sản phẩm */}
        {!showLoading && !query.error && query.data.length > 0 && (
          <ProductTable
            products={query.data}
            onEdit={(id) => navigate(`/products/${id}/edit`)}
            onDelete={setSelectedProduct}
          />
        )}

        {/* Phân trang */}
        <nav className="pagination" aria-label="Phân trang">
          <button
            id="page-prev"
            disabled={currentPage <= 1 || showLoading}
            onClick={() => updateUrl({ page: currentPage - 1 })}
          >
            Trước
          </button>

          <span id="page-current" aria-live="polite">
            {currentPage} / {totalPages}
          </span>

          <button
            id="page-next"
            disabled={currentPage >= totalPages || showLoading}
            onClick={() => updateUrl({ page: currentPage + 1 })}
          >
            Sau
          </button>
        </nav>
      </main>

      <ConfirmDialog
        open={!!selectedProduct}
        onCancel={() => setSelectedProduct(null)}
        onConfirm={handleDelete}
      />

      <Toast message={toast} />
    </>
  );
}

export default Products;
