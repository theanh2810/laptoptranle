# Laptop Trần Lê

Website danh mục tĩnh bằng Astro, TypeScript và Tailwind CSS. Trang công khai và CMS dùng cùng tên miền. Mở CMS trực tiếp tại `/quan-tri/`. Dữ liệu và ảnh nằm trong repo GitHub theo [đặc tả 2.5](laptop-web-fullspec.md).

## Chạy tại máy

Dùng Node.js theo [.nvmrc](.nvmrc).

```sh
npm ci
npm run validate:catalog
npm run dev
```

`npm run build` sinh bản tĩnh vào `dist/`. Chạy `npm run preview` để kiểm tra bản build. Danh mục mới bắt đầu trống. Xem [mẫu JSON trong đặc tả](laptop-web-fullspec.md#81-nguồn-dữ-liệu-và-định-dạng).

### Đưa dữ liệu vào demo tại máy

Để xem danh mục minh họa có sẵn, chạy `npm run dev:demo` rồi mở URL ở dòng **Local**. Bộ mẫu gồm 6 laptop và 12 ảnh do ImageGen tạo. Mở [Acer Nitro V 15](http://localhost:4321/laptops/33ac5403-4b11-455f-9cbf-8725af63432e/) để thử với 5 ảnh hoặc [Lenovo ThinkPad T14](http://localhost:4321/laptops/b9cc573b-ed3e-47f6-93c1-143038edb4c1/) để thử với 3 ảnh khi dùng cổng mặc định. JSON nằm trong `demo-data/laptops/` và ảnh WebP nằm trong `demo-data/public/images/laptops/`. Dùng `npm run validate:demo` để kiểm tra riêng bộ mẫu. Chế độ này dùng danh sách so sánh riêng và tắt kết nối CMS.

Lệnh `npm run dev` và workflow GitHub Pages dùng dữ liệu của cửa hàng trong `data/laptops/`.

Để xem sản phẩm cục bộ trước khi có repo GitHub, tạo một tệp `data/laptops/<UUID>.json` cho mỗi laptop theo [mẫu JSON](laptop-web-fullspec.md#81-nguồn-dữ-liệu-và-định-dạng). Tên tệp trùng với trường `id`. Đặt ảnh tại `public/images/laptops/` và điền tên theo thứ tự vào `images`. Dùng `"images": []` khi sản phẩm chưa có ảnh. Chạy `npm run validate:catalog` rồi tải lại trang demo.

### Nhập dữ liệu bằng CMS

CMS hoạt động với một repo GitHub đã được cấu hình. Khi dùng bản local, đặt biến môi trường trước khi khởi động Astro:

```powershell
$env:GITHUB_REPOSITORY = 'ten-tai-khoan/ten-repo'
npm run dev
```

Mở `http://127.0.0.1:4321/quan-tri/`. Trong GitHub Actions, `GITHUB_REPOSITORY` có sẵn. Nhập token trong màn hình kết nối. Một lần lưu khi kết nối tới repo thật sẽ tạo nhánh và pull request trên repo đó. [Quyền cần cho token](#sử-dụng-cms)

## Cấu hình GitHub Pages

1. Trước khi xuất bản, đối chiếu mục đích sử dụng với [chính sách GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
2. Đưa mã nguồn vào repo công khai, dùng nhánh `main`. Chọn **Settings → Pages → GitHub Actions** và cho phép squash merge trong cài đặt repo.
3. Chạy workflow **GitHub Pages** lần đầu. Với URL mặc định, workflow suy ra site và base từ repo. Có thể đặt repository variables `SITE_URL=https://<owner>.github.io` và `SITE_BASE=/<repo>` nếu cần. Với site ở gốc, dùng `SITE_BASE=/`.
4. Bảo vệ `main` bằng pull request và kiểm tra **Kiểm tra và build** bắt buộc. Bật **Require branches to be up to date before merging** để GitHub chặn merge nếu `main` thay đổi sau khi CMS đã kiểm tra. Nếu cập nhật bị chặn, tải trạng thái trên GitHub hoặc mở bản dữ liệu mới trong CMS trước khi tạo lại cập nhật. GitHub sẽ áp dụng quy tắc phê duyệt nếu repo có yêu cầu.
5. Mở URL Pages và chạy checklist cuối đặc tả bằng repo và tài khoản có quyền.

## Sử dụng CMS

- Tạo [fine-grained personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) có ngày hết hạn, chỉ dành cho repo. Chọn **Contents: Read and write**, **Pull requests: Read and write**, **Actions: Read-only**. Với repo cá nhân, dùng tài khoản chủ repo. Nếu dùng Organization, tài khoản phải là thành viên được cấp quyền ghi và tuân thủ chính sách token của tổ chức.
- Mở trực tiếp **`/quan-tri/`**, nhập token rồi chọn **Kết nối**. Dùng **Thêm laptop**, **Sửa** hoặc **Xóa**. Bấm **Lưu và xuất bản** để kiểm tra và gộp JSON và ảnh vào một commit. Nếu đã có cập nhật chờ xử lý, chọn **Tiếp tục**. Token được bỏ khi ngắt kết nối hoặc tải lại.
- Để sản phẩm xuất hiện trong bộ lọc mới, chọn **Nhu cầu sử dụng** và điền GPU, kích thước màn hình trong CMS. Điền mã model, bảo hành và tình trạng máy khi đã xác nhận. Thẻ laptop hiện tình trạng và bảo hành nếu có dữ liệu.
- Để đưa máy còn hàng vào **Deal sốc**, nhập **Giá (VNĐ)** là giá ưu đãi hiện tại và **Giá trước ưu đãi (VNĐ)** là giá đã xác nhận, lớn hơn giá hiện tại. Có thể xóa giá trước ưu đãi khi kết thúc chương trình.
- Trang công khai không đặt liên kết đến CMS. GitHub Pages công khai vẫn phục vụ màn hình kết nối nếu mở trực tiếp URL. GitHub kiểm tra quyền ghi khi CMS gọi API.
- Thư mục dữ liệu là `data/laptops/`. Ảnh nằm tại `public/images/laptops/`. Khi cần khôi phục nội dung đã xuất bản, dùng revert pull request trong GitHub và kiểm tra lần deploy mới.

## Thông tin cửa hàng

Điền `openingHours`, `warrantyPolicy` hoặc `returnPolicy` trong `storeInformation` khi cửa hàng đã xác nhận nội dung. Mỗi chính sách có thể dùng `text` cho nội dung hoặc `url` cho liên kết chính thức. Trang chi tiết và chân trang hiển thị các mục đã điền. [Cấu hình cửa hàng](src/lib/store.ts)

## Gắn hoặc đổi tên miền

Xác minh domain rồi thêm vào **Settings → Pages → Custom domain**. Cập nhật DNS theo [hướng dẫn GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Khi có chứng chỉ, bật **Enforce HTTPS**. Đặt `SITE_URL` bằng URL HTTPS chính và `SITE_BASE=/`, rồi chạy lại workflow **GitHub Pages**. Dữ liệu và ảnh tiếp tục dùng cùng repo.
