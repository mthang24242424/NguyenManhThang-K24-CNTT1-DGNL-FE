
import { useEffect, useRef, useState } from "react";

const initialForm = {
  name: "",
  sku: "",
  category: "",
  price: "",
  stock: "",
  status: "active",
};

function ProductForm({
  categories,
  initialData,
  onSubmit,
  notFound,
}) {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name || "",
        sku: initialData.sku || "",
        category: initialData.category || "",
        price: String(initialData.price ?? ""),
        stock: String(initialData.stock ?? ""),
        status: initialData.status || "active",
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setErrors((current) => ({
      ...current,
      [name]: "",
    }));
  };

  const validate = () => {
    const newErrors = {};
    const name = form.name.trim();

    if (name.length < 3 || name.length > 100) {
      newErrors.name = "Tên sản phẩm phải từ 3 đến 100 ký tự.";
    }

    if (!/^[A-Z]{3}\d{5}$/.test(form.sku)) {
      newErrors.sku = "SKU phải có dạng ABC12345, gồm 3 chữ in hoa và 5 số.";
    }

    if (!form.category) {
      newErrors.category = "Vui lòng chọn danh mục sản phẩm.";
    }

    if (
      form.price === "" ||
      !Number.isFinite(Number(form.price)) ||
      Number(form.price) <= 0
    ) {
      newErrors.price = "Giá sản phẩm phải là số lớn hơn 0.";
    }

    if (
      form.stock === "" ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      newErrors.stock = "Tồn kho phải là số nguyên không âm.";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current || notFound) return;

    const newErrors = validate();
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);

    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        price: Number(form.price),
        stock: Number(form.stock),
      });
    } catch (err) {
      const field = err.response?.data?.field;
      const message =
        err.response?.data?.message || "Có lỗi xảy ra, vui lòng thử lại.";

      if (field) {
        setErrors((current) => ({
          ...current,
          [field]: message,
        }));
      } else if (err.response?.status === 404) {
        setErrors((current) => ({
          ...current,
          form: "Không tìm thấy sản phẩm",
        }));
      } else {
        setErrors((current) => ({
          ...current,
          form: message,
        }));
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form className="product-form" onSubmit={handleSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="name">Tên sản phẩm</label>
        <input
          id="name"
          name="name"
          value={form.name}
          onChange={handleChange}
          disabled={submitting}
        />
        {errors.name && (
          <p className="field-error-name">{errors.name}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="sku">SKU</label>
        <input
          id="sku"
          name="sku"
          value={form.sku}
          onChange={handleChange}
          disabled={submitting}
        />
        {errors.sku && (
          <p className="field-error-sku">{errors.sku}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="category">Danh mục</label>
        <select
          id="category"
          name="category"
          value={form.category}
          onChange={handleChange}
          disabled={submitting}
        >
          <option value="">-- Chọn danh mục --</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="field-error-category">{errors.category}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="price">Giá</label>
        <input
          id="price"
          name="price"
          type="number"
          min="0"
          value={form.price}
          onChange={handleChange}
          disabled={submitting}
        />
        {errors.price && (
          <p className="field-error-price">{errors.price}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="stock">Tồn kho</label>
        <input
          id="stock"
          name="stock"
          type="number"
          min="0"
          step="1"
          value={form.stock}
          onChange={handleChange}
          disabled={submitting}
        />
        {errors.stock && (
          <p className="field-error-stock">{errors.stock}</p>
        )}
      </div>

      <div className="form-group">
        <label htmlFor="status">Trạng thái</label>
        <select
          id="status"
          name="status"
          value={form.status}
          onChange={handleChange}
          disabled={submitting}
        >
          <option value="active">Đang bán</option>
          <option value="inactive">Ngừng bán</option>
        </select>
        {errors.status && (
          <p className="field-error-status">{errors.status}</p>
        )}
      </div>

      {errors.form && (
        <p className="form-error">{errors.form}</p>
      )}

      {notFound && (
        <p className="form-error">Không tìm thấy sản phẩm</p>
      )}

      <button
        type="submit"
        className="submit-button"
        disabled={submitting || notFound}
      >
        {submitting ? "Đang lưu..." : "Lưu"}
      </button>
    </form>
  );
}

export default ProductForm;
