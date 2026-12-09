# Bài tập Express Core tối 25/11

Server Express 5 đã sửa đủ 5 bug và bổ sung Morgan, Multer, `express.static`, CORS.

## Chạy dự án

Đã kiểm thử bằng Node.js **v24.19.0**, Express **5.3.0**. Nên dùng Node.js 24 để chạy cả script chấm upload (script được phát dùng `zlib.crc32`).

```powershell
npm ci
# Tạo .env theo .env.example nếu máy chưa có .env
npm start
```

`.env` nằm cạnh `package.json`, gồm:

```dotenv
MONGO_URL=mongodb://127.0.0.1:27017
DB_NAME=express-ten-em
```

Trên máy làm bài đã cấu hình URI từ bài MongoDB trước, database riêng **`express-letranngocqui`** trên cùng cluster với `mongodb_ex_1`. Không cần bật `npm run db` khi dùng Atlas. Database xuất hiện trong Compass sau khi refresh danh sách database của connection `cluster0`.

Server mặc định ở `http://localhost:3000`; có thể đổi `PORT` trong `.env`. `npm run dev` tự khởi động lại khi sửa code. Tất cả route ghi và route orders/reports cần header `Authorization: Bearer demo-token` (token demo theo đề).

## Kiểm thử

```powershell
npm test
```

Lệnh này tự mở Express và Node thuần ở port trống, chạy tuần tự **nguyên các script chấm được phát**, lưu kết quả trong `docs/verification/`, rồi đóng server và kết nối DB. Nó không cần server đang chạy ở port 3000.

| Lệnh | Nội dung | Kết quả đã đạt |
|---|---|---|
| `npm run test:core` | `kiem-tra.js` | PASS 18, FAIL 0 |
| `npm run test:homework` | `kiem-tra-btvn.js` | PASS 9, FAIL 0 |
| `npm run test:comparison` | Chấm bài 1 rồi chạy `so-sanh.js` | Giống 16, khác 0 |
| `node demo-middleware.js` | 5 tình huống middleware cố ý lỗi để quan sát | Đã chạy đủ |

**Các script chấm xoá/nạp lại collections `products`, `customers`, `orders`. Chỉ dùng database riêng của bài này.** Lệnh `npm test` yêu cầu `DB_NAME` bắt đầu bằng `express-` để giảm nguy cơ chọn nhầm database.

Nếu chạy thủ công theo đề: mở `npm start`, sau đó ở terminal khác chạy `node kiem-tra.js`, `node kiem-tra-btvn.js`. Để so sánh thủ công, bật thêm Node thuần:

```powershell
$env:PORT = '3001'
npm run start:node
```

Sau đó mở terminal khác chạy `node so-sanh.js`.

## Upload ảnh

`POST /products/:id/image`, token demo như trên, body `multipart/form-data`, file ở field **`image`**. Cho phép MIME `image/png`, `image/jpeg`, `image/gif`, `image/webp`, tối đa **1 MiB (1,048,576 byte)**. Thành công trả 200 và product có `imageUrl` dạng `/uploads/<UUID>.<đuôi ảnh>`.

- Đọc ảnh: `GET /uploads/<tên file>` không cần token.
- Thiếu/sai token: 401; thiếu file, sai field/loại hoặc quá dung lượng: 400 JSON có `message`.
- Product không có/đã xoá mềm: 404 và dọn file vừa lưu; lỗi DB cũng dọn file.
- CORS chỉ gắn `Access-Control-Allow-Origin` cho `http://localhost:5173`, preflight được xử lý trước router.

## Ghi chép và bằng chứng

- [Bảng dò 5 bug, giải thích và câu trả lời bài 2](ghi-chep.md).
- Log thực chạy: [bài 1](docs/verification/core.txt), [bài 2](docs/verification/homework.txt), [so sánh](docs/verification/comparison.txt).
- Bản HTML trình bày nguyên log: `docs/verification/core.html`, `homework.html`, `comparison.html`.
- Ảnh dựng trực tiếp từ log thực chạy (không phải ảnh chụp terminal): [PASS 18](docs/verification/pass-18.png), [PASS 9](docs/verification/pass-9.png).

Giữ nguyên lịch sử ban đầu của repo. Mỗi bug một commit, mỗi phần bài 2 một commit. `.env`, `node_modules/`, `server/uploads/` được bỏ qua bởi Git; ảnh upload test được script chấm tự dọn.

Driver MongoDB của `mongodb-memory-server-core` được override để dùng cùng driver 7.10.x trở lên với app, khắc phục cảnh báo audit của driver 7.5.x phụ thuộc gián tiếp mà không nâng major công cụ DB.
