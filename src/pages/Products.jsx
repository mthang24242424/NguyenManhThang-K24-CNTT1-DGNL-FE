import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api/axiosClient";
import useProductSearch from "../hooks/useProductSearch";
import Header from "../components/Header";
import ProductTable from "../components/ProductTable";
import ConfirmDialog from "../components/ConfirmDialog";
import Toast from "../components/Toast";

const PAGE_SIZE = 10;

function readFilters(search) {
  const params = new URLSearchParams(search);
  const parsedPage = Number(params.get("page") || 1);
  const status = params.get("status") || "";
  return {
    q: params.get("q") || "",
    category: params.get("category") || "",
    status: ["active", "inactive"].includes(status) ? status : "",
    page: Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
}

function Products() {
  const navigate = useNavigate();
  const location = useLocation();
  const filters = useMemo(() => readFilters(location.search), [location.search]);
  const inputQueryRef = useRef(filters.q);
  const [searchInput, setSearchInput] = useState(filters.q);
  const [debouncedQuery, setDebouncedQuery] = useState(filters.q);
  const [categories, setCategories] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(location.state?.toast || "");
  const query = useProductSearch({ ...filters, q: debouncedQuery, limit: PAGE_SIZE });
  const queryPending = debouncedQuery !== filters.q;

  useEffect(() => {
    if (filters.q !== inputQueryRef.current) {
      inputQueryRef.current = filters.q;
      setSearchInput(filters.q);
      setDebouncedQuery(filters.q);
    }
  }, [filters.q]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/categories", { signal: controller.signal })
      .then((response) => setCategories(response.data))
      .catch((error) => { if (error.name !== "CanceledError") setCategories([]); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  function updateUrl(next, { replace = false } = {}) {
    const params = new URLSearchParams(location.search);
    Object.entries(next).forEach(([key, value]) => {
      if (value === "" || value == null || (key === "page" && value === 1)) params.delete(key);
      else params.set(key, String(value));
    });
    const search = params.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "" }, { replace });
  }

  function changeFilter(key, value) {
    updateUrl({ [key]: value, page: 1 });
  }

  async function handleDelete() {
    if (!selectedProduct || deleting) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${selectedProduct.id}`);
      setSelectedProduct(null);
      setToast("Đã xóa sản phẩm");
      query.refetch();
    } catch (error) {
      setSelectedProduct(null);
    } finally {
      setDeleting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(query.total / PAGE_SIZE));
  const page = Math.min(filters.page, totalPages);
  useEffect(() => {
    if (filters.page > totalPages) updateUrl({ page: totalPages }, { replace: true });
  }, [filters.page, totalPages]);

  return (
    <>
      <Header />
      <main className="products-page">
        <div className="products-heading">
          <h1>Sản phẩm</h1>
          <button className="add-button" onClick={() => navigate("/products/new")}>Thêm sản phẩm</button>
        </div>

        <section className="product-filters" aria-label="Tìm kiếm và lọc sản phẩm">
          <input
            id="search-input"
            type="search"
            placeholder="Tìm theo tên hoặc SKU"
            aria-label="Tìm theo tên hoặc SKU"
            value={searchInput}
            onChange={(event) => {
              const value = event.target.value;
              inputQueryRef.current = value;
              setSearchInput(value);
              updateUrl({ q: value, page: 1 }, { replace: true });
            }}
          />
          <select id="category-filter" aria-label="Danh mục" value={filters.category} onChange={(event) => changeFilter("category", event.target.value)}>
            <option value="">Tất cả danh mục</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <select id="status-filter" aria-label="Trạng thái" value={filters.status} onChange={(event) => changeFilter("status", event.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang bán</option>
            <option value="inactive">Ngừng bán</option>
          </select>
        </section>

        {(query.loading || queryPending) && <div className="loading-state">Đang tải sản phẩm...</div>}
        {!query.loading && !queryPending && query.error && (
          <div className="error-message"><p>{query.error}</p><button className="retry-button" onClick={query.refetch}>Thử lại</button></div>
        )}
        {!query.loading && !queryPending && !query.error && query.data.length === 0 && <div className="empty-state">Chưa có sản phẩm nào.</div>}
        {!query.loading && !queryPending && !query.error && query.data.length > 0 && (
          <ProductTable products={query.data} onEdit={(id) => navigate(`/products/${id}/edit`)} onDelete={setSelectedProduct} />
        )}

        <nav className="pagination" aria-label="Phân trang">
          <button id="page-prev" disabled={page <= 1 || query.loading} onClick={() => updateUrl({ page: page - 1 })}>Trước</button>
          <span id="page-current" aria-live="polite">{page} / {totalPages}</span>
          <button id="page-next" disabled={page >= totalPages || query.loading} onClick={() => updateUrl({ page: page + 1 })}>Sau</button>
        </nav>
      </main>
      <ConfirmDialog open={!!selectedProduct} onCancel={() => setSelectedProduct(null)} onConfirm={handleDelete} />
      <Toast message={toast} />
    </>
  );
}

export default Products;
