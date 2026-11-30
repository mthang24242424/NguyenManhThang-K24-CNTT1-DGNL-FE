
import { categoryNames } from "../data/sample";

function ProductRow({ product, onEdit, onDelete }) {
  const formatPrice = (price) =>
    new Intl.NumberFormat("vi-VN").format(price) + " ₫";

  return (
    <tr data-testid="product-row">
      <td data-label="Tên">{product.name}</td>
      <td data-label="SKU">{product.sku}</td>
      <td data-label="Danh mục">{product.categoryName || categoryNames[product.category] || product.category}</td>
      <td data-label="Giá">{formatPrice(product.price)}</td>

      <td data-label="Tồn kho">
        {product.stock === 0 ? (
          <span className="out-of-stock">Hết hàng</span>
        ) : (
          product.stock
        )}
      </td>

      <td data-label="Trạng thái">
        <span
          data-testid="product-status"
          className={`status-badge ${
            product.status === "active"
              ? "status-active"
              : "status-inactive"
          }`}
        >
          {product.status === "active" ? "Đang bày bán" : "Tạm ngưng bán"}
        </span>
      </td>

      <td data-label="Thao tác">
        <div className="action-buttons">
          <button
            className="edit-button"
            onClick={() => onEdit(product.id)}
          >
            Sửa
          </button>

          <button
            className="delete-button"
            onClick={() => onDelete(product)}
          >
            Xoá
          </button>
        </div>
      </td>
    </tr>
  );
}

export default ProductRow;
