# Bài 01: Catalogue trực tuyến

Chạy trên Node.js 16 (từ 16.17), dùng Express 4 và EJS.

```bash
npm install
npm start        # http://localhost:3000
npm test
```

Đổi cổng: `PORT=3001 npm start`. Sửa dữ liệu xong cần khởi động lại.

## Sửa nội dung

- `data/store.json`: tên cửa hàng, điện thoại, email, loại sản phẩm.
- `data/products.json`: sản phẩm. `price` tính bằng đồng, `specs` là thông số tóm tắt, `details` là bảng thông số đầy đủ theo nhóm, `tint` là màu nền sau ảnh, `cropped: true` dùng cho ảnh bị cắt chân để đặt sát mép dưới khung.
- Ảnh nằm trong `public/images/`, nên dùng ảnh `.webp` hoặc `.png` nền trong suốt.

## Nguồn dữ liệu

Ảnh, tên máy và giá gốc USD lấy từ [DummyJSON](https://dummyjson.com/products), giá đổi theo tỉ giá 26.000 đ và làm tròn. Đây là giá mẫu. Thông số máy được nhập tay, cần đối chiếu với trang của hãng trước khi dùng thật.

## Cấu trúc

- `app.js`: các đường dẫn; `server.js`: mở cổng
- `lib/catalog.js`: tìm, lọc, sắp xếp, phân trang, so sánh
- `views/`, `public/`: giao diện

## Giao diện

Màu, cỡ chữ, khoảng cách và bo góc khai báo một chỗ ở `:root` đầu file `public/style.css`. Máy nổi bật ở đầu trang và ảnh nhóm hàng sửa trong `app.js` (`FRONT`, `TILES`).
