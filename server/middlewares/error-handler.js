const multer = require('multer');

function notFound(req, res) {
  res.status(404).json({ message: 'Không tìm thấy route' });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof multer.MulterError || err.code === 'INVALID_IMAGE_TYPE') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh tối đa 1MB' : err.message;
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Body không phải JSON hợp lệ' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Lỗi server' });
}

module.exports = { notFound, errorHandler };
