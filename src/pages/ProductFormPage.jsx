
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/axiosClient";
import Header from "../components/Header";
import ProductForm from "../components/ProductForm";

function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isEdit = Boolean(id);

  const [categories, setCategories] = useState([]);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      setLoading(true);
      setError("");
      setNotFound(false);

      try {
        const requests = [
          api.get("/categories"),
        ];

        if (isEdit) {
          requests.push(api.get(`/products/${id}`));
        }

        const responses = await Promise.all(requests);

        if (!active) return;

        setCategories(responses[0].data);

        if (isEdit) {
          setProduct(responses[1].data);
        }
      } catch (err) {
        if (!active) return;

        if (err.response?.status === 404 && isEdit) {
          setNotFound(true);
          setError("Không tìm thấy sản phẩm");
        } else {
          setError(
            err.response?.data?.message ||
            "Không thể tải dữ liệu. Vui lòng thử lại."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();

    return () => {
      active = false;
    };
  }, [id, isEdit]);

  const handleSubmit = async (formData) => {
    if (isEdit) {
      await api.put(`/products/${id}`, formData);

      navigate("/products", {
        replace: true,
        state: { toast: "Đã cập nhật sản phẩm" },
      });
    } else {
      await api.post("/products", formData);

      navigate("/products", {
        replace: true,
        state: { toast: "Đã thêm sản phẩm" },
      });
    }
  };

  return (
    <>
      <Header />

      <main className="products-page">
        <div className="form-heading">
          <h1>{isEdit ? "Sửa sản phẩm" : "Thêm sản phẩm"}</h1>
        </div>

        {loading && (
          <div className="loading-state">
            Đang tải dữ liệu...
          </div>
        )}

        {!loading && error && (
          <div className="error-message">
            {error}

            {!notFound && (
              <button
                className="retry-button"
                onClick={() => window.location.reload()}
              >
                Thử lại
              </button>
            )}

            {notFound && (
              <button
                className="retry-button"
                onClick={() => navigate("/products")}
              >
                Quay lại danh sách
              </button>
            )}
          </div>
        )}

        {!loading && !error && (
          <ProductForm
            categories={categories}
            initialData={product}
            onSubmit={handleSubmit}
            notFound={notFound}
          />
        )}
      </main>
    </>
  );
}

export default ProductFormPage;
