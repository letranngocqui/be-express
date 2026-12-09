# Ghi chép bài tập Express Core tối 25/11

Học viên: Lê Trần Ngọc Quí. Database riêng: `express-letranngocqui` trên cùng cluster với `mongodb_ex_1`. URI được lấy từ `.env` của bài MongoDB trước, đổi tên biến `MONGODB_URI` thành `MONGO_URL` cho đúng cấu hình dự án. `.env` được Git bỏ qua.

## Chuẩn bị và cách kiểm chứng

- Node.js v24.19.0; Express 5.3.0.
- Giữ nguyên hai commit đã có (`Initial commit`, `set up folder be-express`) làm bản gốc, không khởi tạo lại repo hoặc viết lại lịch sử.
- Chạy bản gốc: `node kiem-tra.js` → **PASS 9, FAIL 9**, đúng trạng thái đề mô tả.
- Các ghi chép dưới đây do Codex phân tích và kiểm chứng bằng request/script. Không có thao tác đặt breakpoint trong VS Code; cột “Dừng ở” ghi vị trí nên đặt để học viên tự thực hành. Cột “Em đoán” là giả thuyết phân tích của Codex, không phải lời khẳng định học viên đã tự đoán trước khi xem lời giải.

## Bài 1: bảng dò bug

Số dòng trong bảng là của mã gốc `47e3020`; bản cuối có thể thay đổi số dòng khi thêm bài 2.

| Bước FAIL | Em đoán (giả thuyết của Codex) | Dừng ở file:dòng (đề xuất) | Sửa ở file:dòng (bản gốc) | Cũ → mới |
|---|---|---|---|---|
| 2 | `/count` bị route động hiểu là id, nên chạy `getById` | `server/controllers/product-controller.js:46`, xem `req.params.id === 'count'` | `server/routes/product-routes.js:10` | Chuyển `router.get('/count', ...)` lên trước `router.get('/:id', ...)` |
| 7, 8, 9, 12, 13, 14 | Controller chạy trước JSON parser, `req.body` chưa có | `server/controllers/product-controller.js:55`, xem `req.body` | `server/app.js:15` | Chuyển `app.use(express.json())` lên trước các router |
| 9 (sau khi sửa parser) | Express bỏ qua error middleware vì hàm chỉ có 3 tham số | `server/middlewares/error-handler.js:6`, kiểm tra `err.type` | `server/middlewares/error-handler.js:5` | `(err, req, res)` → `(err, req, res, next)` |
| 10 | Gửi 401 chưa dừng luồng JavaScript; `next()` vẫn gọi controller xoá | `server/controllers/product-controller.js:104`; `server/middlewares/require-token.js:6` | `server/middlewares/require-token.js:6` | Thêm `return` trước `res.status(401).json(...)` |
| 15 | Mount `/orders` cộng thêm `/orders/:id` thành URL lặp | `server/routes/order-routes.js:10`, xem URL router | `server/routes/order-routes.js:10` | `router.get('/orders/:id', ...)` → `router.get('/:id', ...)` |

## Bài 1: kết quả sau từng commit

| Thay đổi | Kết quả `kiem-tra.js` |
|---|---|
| Bản gốc | PASS 9, FAIL 9 |
| Sửa thứ tự `/count` | PASS 10, FAIL 8 |
| Đưa JSON parser lên trước router | PASS 15, FAIL 3 |
| Error middleware đủ 4 tham số | PASS 16, FAIL 2 |
| Dừng sau 401 | PASS 17, FAIL 1 |
| Bỏ lặp prefix `/orders` | PASS 18, FAIL 0 |

Sau bug cuối, `so-sanh.js`: **Giống 16, khác 0**. Demo middleware đã chạy đủ 5 tình huống: treo vì thiếu `next()`, gửi hai response, lỗi async, error handler thiếu tham số, wildcard Express 5.

## Bài 2

Trước khi triển khai: `kiem-tra-btvn.js` **PASS 2, FAIL 7**, đúng đề. Cài `morgan`, `multer`, `cors`; `express.static` có sẵn.

### 1. Morgan

- `dev` in thêm status HTTP, thời gian phản hồi (ms), độ dài body response (byte) và màu theo status. Logger cũ chỉ in method và URL.
- Mặc định Morgan ghi log khi response kết thúc, lúc đó đã biết status và header độ dài. `response-time` đo từ lúc nhận request tới khi ghi header. Nếu bật `immediate: true`, Morgan ghi ngay khi request tới nên chưa có dữ liệu response.
- Thay `logRequest` bằng `app.use(morgan('dev'))` và xoá `server/middlewares/log-request.js`.

### 2. Multer

- Body upload là `multipart/form-data`: nhiều phần ngăn bằng boundary, mỗi phần có header và dữ liệu riêng. `express.json()` chỉ xử lý JSON theo Content-Type nên không đọc định dạng này.
- Route dùng `requireToken` trước `uploadImage`, rồi controller. Multer `.single('image')` lưu thông tin file trong `req.file`; DiskStorage dùng tên UUID và đuôi theo MIME png/jpeg/gif/webp, không dùng đường dẫn tên file do client gửi.
- `limits.fileSize = 1024 * 1024`; vượt giới hạn sinh `MulterError`, code `LIMIT_FILE_SIZE`. `fileFilter` chuyển lỗi `INVALID_IMAGE_TYPE` qua callback. Express đưa các lỗi đó tới error middleware cuối app, trả 400 JSON có `message`.
- Nếu thiếu file hoặc gửi sai field: 400. Token thiếu/sai: 401 trước khi có file được lưu.
- Controller gọi hàm repository `updateImage`, ghi `imageUrl` và trả product 200. Product không tồn tại, id không hợp lệ hoặc đã xoá mềm: xoá file vừa lưu bằng `fs.promises.unlink(req.file.path)`, trả 404. Nếu ghi DB thất bại cũng dọn file trước khi chuyển lỗi đi.

Sau Morgan: bài 1 **PASS 18, FAIL 0**, log có status/thời gian/độ dài. Sau Multer: bài 1 vẫn **PASS 18, FAIL 0**; bài 2 **PASS 6, FAIL 3**, đạt các bước upload 1, 3, 4, 5, 6; còn static và CORS.

### 3. express.static

- `app.use('/uploads', express.static(UPLOAD_DIR))` ánh xạ `GET /uploads/a.png` tới `server/uploads/a.png`. Prefix `/uploads` là URL mount, không được cộng thêm vào đường dẫn thư mục gốc lần nữa.
- Dùng đường dẫn tuyệt đối dựa trên `__dirname`, nên chạy từ folder gốc hay `cd server` đều đúng. Middleware này đứng trước `notFound` và không yêu cầu token.
- Express chọn Content-Type theo phần mở rộng qua thư viện MIME: `.png` → `image/png`, `.jpg` → `image/jpeg`, `.gif` → `image/gif`, `.webp` → `image/webp`. Vì vậy tên file do Multer tạo phải có đuôi đúng; không chỉ giữ tên ngẫu nhiên không đuôi.

Sau static: bài 1 **PASS 18, FAIL 0**; bài 2 **PASS 7, FAIL 2**, bước 2 trả đúng file PNG 77 byte và `Content-Type: image/png`; chỉ còn CORS.

### 4. CORS

- Trình duyệt thực thi Same-Origin Policy/CORS, quyết định JavaScript phía FE có được đọc response hay không. Node `fetch` trong script chấm không áp quy tắc này. API vẫn cần token riêng để bảo vệ thao tác ghi.
- Preflight là request `OPTIONS` do trình duyệt gửi trước request thật khi dùng method/header không thuộc nhóm đơn giản, chẳng hạn `PATCH`, `DELETE`, `Authorization` hoặc `Content-Type: application/json`. Nó gửi Origin, method và danh sách header định dùng để hỏi server có cho phép không.
- Với `origin: 'http://localhost:5173'`, thư viện gắn cố định header Allow-Origin đó cả khi request đến từ origin 4000; trình duyệt vẫn không cho origin 4000 đọc vì header không khớp. Nhưng đề yêu cầu origin khác **không có header**, nên dùng `origin: ['http://localhost:5173']`: thư viện so khớp origin, chỉ gắn header khi được phép.
- CORS đặt trước JSON parser, static và các router. App-level `cors()` tự xử lý preflight 204 và các header Allow-Methods/Allow-Headers; không cần thêm wildcard route vốn khác cú pháp giữa Express 4 và 5.

Sau CORS: **PASS 18, FAIL 0**; **PASS 9, FAIL 0**; **Giống 16, khác 0**. OPTIONS trả 204, origin 5173 có header cho phép; origin 4000 không có `Access-Control-Allow-Origin`.

## Chạy lại và bằng chứng

- `npm start`: chạy server port 3000. `npm test`: tự mở server ở port trống, chạy tuần tự các script chấm gốc rồi đóng kết nối. Có thể chọn `npm run test:core`, `npm run test:homework`, `npm run test:comparison`.
- Log và bản HTML nguyên kết quả thực chạy nằm trong `docs/verification/`; ảnh dựng từ chính log được lưu thành `pass-18.png`, `pass-9.png`. Đây không phải ảnh chụp terminal: trình duyệt tự động chặn mở file báo cáo cục bộ nên dùng cách dựng ảnh từ văn bản log.
- Khi cài dependency, npm báo 3 cảnh báo từ MongoDB driver 7.5.x bên trong `mongodb-memory-server-core`. Đã dùng override để công cụ này dùng chung MongoDB driver 7.10.0 với app, giữ major version của công cụ. Cài sạch xác nhận **0 vulnerabilities**.
- Không thay đổi các script chấm, dữ liệu mẫu hoặc server Node thuần. Các script chấm trả dữ liệu về 12 product (11 active), 3 customer, 6 order, và dọn ảnh upload của chúng.
- `.env` và ảnh upload được Git bỏ qua. Các commit ở repo cục bộ; việc đăng tin Discord do học viên thực hiện.

## Tài liệu đã đối chiếu

- [Express routing](https://expressjs.com/en/guide/routing/)
- [Using middleware](https://expressjs.com/en/guide/using-middleware/)
- [Error handling](https://expressjs.com/en/guide/error-handling/)
- [Morgan](https://github.com/expressjs/morgan)
- [Multer](https://github.com/expressjs/multer)
- [Static files](https://expressjs.com/en/starter/static-files/)
- [CORS middleware](https://github.com/expressjs/cors)
