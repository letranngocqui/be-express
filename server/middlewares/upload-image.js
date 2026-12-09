const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const IMAGE_TYPES = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename(req, file, done) {
    done(null, `${randomUUID()}${IMAGE_TYPES[file.mimetype]}`);
  },
});

const uploadImage = multer({
  storage,
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter(req, file, done) {
    if (!Object.hasOwn(IMAGE_TYPES, file.mimetype)) {
      const err = new Error('Chỉ nhận ảnh png, jpg, gif hoặc webp');
      err.code = 'INVALID_IMAGE_TYPE';
      return done(err);
    }
    done(null, true);
  },
}).single('image');

module.exports = { uploadImage, UPLOAD_DIR };
