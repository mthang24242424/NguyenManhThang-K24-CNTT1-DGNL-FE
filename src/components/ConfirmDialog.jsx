
function ConfirmDialog({ open, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div className="dialog-overlay">
      <div className="confirm-dialog">
        <h2>Xác nhận xóa</h2>
        <p>Bạn có chắc chắn muốn xóa sản phẩm này không?</p>

        <div className="dialog-actions">
          <button className="confirm-no" onClick={onCancel}>
            Hủy
          </button>

          <button className="confirm-yes" onClick={onConfirm}>
            Đồng ý
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
