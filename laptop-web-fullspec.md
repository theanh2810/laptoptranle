# 🖥️ Đặc Tả Đầy Đủ — Web Laptop Trần Lê

> **Domain**: laptoptranle.vn  
> **Phiên bản tài liệu**: 2.5\
> **Ngày**: 14/12/2026\
> **Trạng thái**: Chờ duyệt ✍️

---

## MỤC LỤC

1. [Tổng Quan & Mục Tiêu](#1-tổng-quan--mục-tiêu)
2. [Nghiệp Vụ Hệ Thống](#2-nghiệp-vụ-hệ-thống)
3. [Luồng Người Dùng](#3-luồng-người-dùng)
4. [Thiết Kế Giao Diện Chi Tiết](#4-thiết-kế-giao-diện-chi-tiết)
5. [Design System — Style Guide](#5-design-system--style-guide)
6. [Responsive Design](#6-responsive-design)
7. [Trạng Thái & Tương Tác](#7-trạng-thái--tương-tác)
8. [Dữ Liệu & Nghiệp Vụ CRUD](#8-dữ-liệu--nghiệp-vụ-crud)
9. [Nghiệp Vụ Tìm Kiếm & Lọc](#9-nghiệp-vụ-tìm-kiếm--lọc)
10. [Nghiệp Vụ So Sánh Laptop](#10-nghiệp-vụ-so-sánh-laptop)
11. [Kết nối CMS với GitHub](#11-kết-nối-cms-với-github)
12. [Kiến trúc và triển khai](#12-kiến-trúc-và-triển-khai)
13. [Checklist nghiệm thu](#13-checklist-nghiệm-thu)

---

## 1. Tổng Quan & Mục Tiêu

### 1.1 Giới Thiệu
Web **Laptop Trần Lê** là trang hiển thị và quản lý sản phẩm laptop. Hệ thống gồm 2 phần:
- **Phía khách hàng (Public)**: Xem danh sách, tìm kiếm, so sánh laptop
- **Phía quản trị (CMS)**: Mở trực tiếp đường dẫn `/quan-tri/` trên cùng website để nhập liệu, thêm, sửa, xóa laptop và ảnh. Mục quản trị không xuất hiện trên trang chủ hoặc điều hướng công khai. CMS ghi dữ liệu vào repo thông qua GitHub API.
- **Phạm vi**: Danh mục công khai để tìm, xem, so sánh và liên hệ cửa hàng. Liên hệ bằng điện thoại hoặc Zalo, xem chỉ đường qua Google Maps. Đối chiếu mục đích vận hành với chính sách GitHub Pages tại mục 12.1.

### 1.2 Mục Tiêu
| Mục tiêu | Mô tả |
|---|---|
| Hiển thị sản phẩm | Trình bày laptop đẹp, rõ ràng, dễ so sánh |
| Quản lý nội dung | Quản trị viên nhập liệu bằng form trên website. CMS xử lý JSON, ảnh và luồng xuất bản. |
| Trải nghiệm mượt | Tải nhanh, responsive mọi thiết bị |
| Dễ bảo trì | Một repo lưu mã nguồn, JSON và ảnh. GitHub Pages xuất bản tệp tĩnh. |

### 1.3 Phân Nhóm Người Dùng

```
Khách hàng (Visitor)
├── Xem danh sách laptop
├── Tìm kiếm & lọc
├── Xem chi tiết sản phẩm
└── So sánh tối đa 3 laptop

Quản trị viên (kết nối CMS bằng tài khoản có quyền ghi repo)
├── Tất cả quyền của khách hàng
├── Thêm laptop mới
├── Sửa thông tin laptop
├── Xóa laptop
└── Upload/xóa ảnh sản phẩm
```

---

## 2. Nghiệp Vụ Hệ Thống

### 2.1 Quy Tắc Dữ Liệu

| Trường | Bắt buộc | Quy tắc |
|---|---|---|
| Tên laptop | ✅ | Không để trống, tối đa 200 ký tự |
| Hãng | ✅ | Phải thuộc danh sách định sẵn |
| Giá | ✅ | Số nguyên dương, đơn vị VNĐ |
| CPU | ✅ | Không để trống |
| RAM | ✅ | Phải là: 4 / 8 / 16 / 32 / 64 GB |
| Ổ cứng | ✅ | Dung lượng + loại |
| Màn hình | ✅ | Mô tả chuỗi |
| Ảnh | ❌ | Tối đa 5 ảnh, mỗi ảnh ≤ 5MB, định dạng JPG/PNG/WebP |
| Mô tả | ❌ | Tối đa 2000 ký tự |
| Tồn kho | ✅ | Số nguyên ≥ 0 |
| Trạng thái hiển thị | ✅ | Tính từ tồn kho và cờ ngừng kinh doanh |

### 2.2 Danh Sách Hãng Hỗ Trợ
```
Apple | Dell | Lenovo | HP | Asus | Acer | MSI | Samsung | Razer | LG | Khác
```

### 2.3 Quy Tắc Trạng Thái Sản Phẩm

| Trạng thái | Hiển thị | Điều kiện |
|---|---|---|
| **Còn hàng** | Badge xanh lá | Tồn kho > 0 và chưa ngừng kinh doanh |
| **Hết hàng** | Badge đỏ | Tồn kho = 0 và chưa ngừng kinh doanh |
| **Ngừng kinh doanh** | Badge xám | Cờ ngừng kinh doanh bật, ưu tiên hơn tồn kho |

> Laptop "Ngừng kinh doanh" vẫn hiển thị trên trang chủ nhưng có nhãn rõ ràng.

### 2.4 Quy Tắc Upload Ảnh
- Mỗi sản phẩm có **0–5 ảnh**. Quản trị viên chọn hoặc kéo thả ảnh trong CMS.
- Ảnh đầu tiên = **ảnh đại diện** (hiển thị trên card)
- Kéo thả hoặc dùng nút lên/xuống để đổi thứ tự ảnh. CMS lưu thứ tự vào mảng `images`.
- Ảnh chưa có → hiển thị ảnh placeholder mặc định
- Khi xóa sản phẩm, xóa tệp ảnh hết tham chiếu trong cùng pull request.

### 2.5 Quy Tắc Phân Trang
- Trang chủ: **12 laptop / trang**
- Có nút Trước / Tiếp theo + số trang

---

## 3. Luồng Người Dùng

### 3.1 Luồng Khách Hàng

```mermaid
flowchart TD
    A([Vào laptoptranle.vn]) --> B[Trang chủ\nDanh sách laptop]
    B --> C{Hành động}
    C -->|Tìm kiếm| D[Nhập từ khóa\nkết quả lọc real-time]
    C -->|Dùng bộ lọc| E[Chọn hãng / giá / RAM\nGrid cập nhật]
    C -->|Click card| F[Trang chi tiết laptop]
    C -->|Tick so sánh| G[Thanh so sánh nổi xuất hiện]
    D --> F
    E --> F
    F --> H{Hành động}
    H -->|Thêm vào so sánh| G
    H -->|Quay lại| B
    G -->|Đủ 2-3 laptop| I[Vào trang So Sánh]
    I -->|Xóa 1 laptop| G
    I -->|Xóa hết| B
```

### 3.2 Luồng quản trị

1. Mở trực tiếp `/quan-tri/` trên website và kết nối GitHub theo mục 11.
2. Chọn **Thêm laptop** hoặc tìm laptop đang có để **Sửa** hoặc **Xóa**. Form có trường thông tin sản phẩm, thông số kỹ thuật, mô tả và ảnh.
3. Bấm **Lưu và xuất bản**. CMS kiểm tra dữ liệu, tạo hoặc cập nhật JSON và ảnh trong một commit rồi mở pull request. Khi các kiểm tra bắt buộc thành công, CMS yêu cầu GitHub merge để chạy deploy.
4. Theo dõi trạng thái ngay trong CMS. Nếu rời trang sau khi đã mở pull request, lần kết nối tiếp theo có thể mở lại cập nhật đang xử lý và tiếp tục.

---

## 4. Thiết Kế Giao Diện Chi Tiết

### 4.1 Trang Chủ `/` — Layout Tổng Thể

- Phía trên danh mục có banner giới thiệu laptop tại Huế và nút đến danh mục hoặc khu **Deal sốc**. Bản chính và bản demo dùng chung ảnh banner do dự án tạo.
- Khu **Deal sốc** hiển thị tối đa 4 máy còn hàng có giá trước ưu đãi hợp lệ. Ưu tiên mức giảm phần trăm cao hơn, sau đó xét số tiền tiết kiệm. Thẻ hiển thị giá hiện tại, giá trước ưu đãi và số tiền tiết kiệm. Trang chi tiết cũng hiển thị thông tin giá này.
- Trường `originalPrice` tùy chọn lưu giá trước ưu đãi theo VNĐ, là số nguyên lớn hơn `price`. Quản trị viên có thể bổ sung hoặc xóa trường trong CMS. Bản demo có giá minh họa, còn bản chính chỉ mở khu ưu đãi khi có ít nhất một máy đủ điều kiện.

```
┌─────────────────────────────────────────────────────┐
│                      HEADER                         │
│ Laptop Trần Lê   [Tìm laptop…]   [Gọi] [Zalo]        │
├─────────────────────────────────────────────────────┤
│ Banner giới thiệu          [Xem deal] [Danh mục]    │
│ Deal sốc                   [Các máy có ưu đãi]      │
├─────────────────────────────────────────────────────┤
│ [Giá ▾] [Hãng ▾] [RAM ▾] [GPU ▾] [SSD ▾] [Màn hình ▾]│
│ [Ổ cứng ▾] [Hệ điều hành ▾] …       [Sắp xếp ▾]    │
│ Hiển thị 12 / 35 laptop                             │
│ [10–15 triệu ×] [Dell ×] [Xóa tất cả]                │
│       ┌────────┐ ┌────────┐ ┌────────┐             │
│       │ CARD 1 │ │ CARD 2 │ │ CARD 3 │             │
│       └────────┘ └────────┘ └────────┘             │
│                      ← 1  2  3  →                  │
├─────────────────────────────────────────────────────┤
│              FOOTER                                  │
└─────────────────────────────────────────────────────┘
```

---

### 4.2 Header Component

```
┌─────────────────────────────────────────────────────────────────────┐
│ Laptop Trần Lê     [Tìm theo tên hoặc mã máy…]    Gọi cửa hàng [Zalo] │
└─────────────────────────────────────────────────────────────────────┘
```

- Logo thương hiệu dùng `src/assets/image/logo.jfif` ở đầu trang, chân trang công khai và biểu tượng tab. Bấm logo trong trang để về trang chủ.
- Trang danh mục đặt ô tìm kiếm ở giữa đầu trang trên máy tính. Trên màn hình từ 960 px trở xuống, ô tìm kiếm chiếm trọn hàng dưới.
- “Gọi cửa hàng” và “Tư vấn Zalo” dùng số liên hệ ở mục 4.4 trên các trang công khai. Trên điện thoại dưới 640 px, đầu trang ưu tiên nút Zalo và chân trang có số gọi điện.
- Đầu trang dùng nền trắng, viền dưới mảnh và nằm cố định phía trên khi cuộn. Hàng chính cao tối thiểu 64 px trên máy tính và 56 px trên điện thoại.

---

### 4.3 Card Laptop Component

```
┌──────────────────────────┐
│                          │
│      [ẢNH SẢN PHẨM]     │  ← 200px height, object-cover
│                          │
│  ┌──────────────────────┐│
│  │ 🟢 Còn hàng          ││  ← Badge trạng thái (góc trên phải ảnh)
│  └──────────────────────┘│
├──────────────────────────┤
│ Apple                    │  ← Hãng: chữ nhỏ, màu xám
│ MacBook Air 15 M3        │  ← Tên: đậm, 2 dòng max, ellipsis
│                          │
│ CPU:  Apple M3           │  ← Specs nhanh: icon + text
│ RAM:  16 GB              │
│ SSD:  512 GB             │
│ MH:   15.3 inch          │
│                          │
│ 32.990.000 ₫             │  ← Giá: đậm, đỏ, to
│ Mới · Bảo hành 12 tháng  │
│ [+ So sánh] [Xem chi tiết▶]│  ← 2 nút
└──────────────────────────┘
```

**Chi tiết Card:**
- Bo góc: `rounded-xl` (12px)
- Shadow: `shadow-md hover:shadow-xl`
- Hover effect: nâng lên `translateY(-4px)` + shadow lớn hơn
- Transition: `0.2s ease`
- Dưới giá, hiển thị tình trạng máy và bảo hành từ CMS khi có dữ liệu. Giá trị bảo hành 0 tháng hiển thị “Không bảo hành”.
- Nút "Xem chi tiết": full width, nền xanh `#2563EB`, chữ trắng
- Nút "+ So sánh": outline, border xanh, chữ xanh → khi đã chọn: nền xanh nhạt

---

### 4.4 Trang Chi Tiết `/laptops/[id]`

- Hiển thị mã model và nút **Sao chép mã máy** khi sản phẩm có mã. Đặt thông tin bảo hành, tình trạng máy, tình trạng pin đã kiểm tra và ghi chú ngoại hình ngay dưới giá và trạng thái hàng khi có dữ liệu.
- Trang chi tiết đặt khối **Liên hệ cửa hàng** gần thông tin sản phẩm. Footer công khai cũng có địa chỉ **123 Trường Chinh, TP. Huế** và số điện thoại/Zalo **0909 903 678**. Các liên kết mở gọi điện, Zalo hoặc chỉ đường trên Google Maps.
- Nút **Hỏi còn hàng qua Zalo** mở kênh liên hệ. Nút **Sao chép thông tin máy** chuẩn bị tin nhắn có tên, mã máy nếu có và liên kết chi tiết. Khách dán nội dung vào Zalo rồi gửi. Khi trình duyệt chặn sao chép, trang mở ô văn bản để khách tự sao chép.
- Giờ mở cửa và chính sách bảo hành, đổi trả dùng chung cấu hình trong `src/lib/store.ts`. Khi có thông tin đã xác nhận, hiển thị giờ bên dưới địa chỉ và nội dung hoặc liên kết chính sách trong khối liên hệ sản phẩm và chân trang.
- Giữ ảnh và phần thông tin xếp dọc trên mobile. Các nút liên hệ tự xuống dòng khi thiếu chiều ngang.
- Hiển thị ảnh chính và toàn bộ ảnh thu nhỏ khi có nhiều ảnh. Khách chuyển qua lại bằng nút **Ảnh trước**, **Ảnh tiếp**, phím mũi tên hoặc thao tác vuốt ngang trên màn hình cảm ứng.
- Bấm ảnh chính để mở bộ xem ảnh. Nút **Phóng to 2×** cho phép cuộn hoặc kéo để xem chi tiết. Bộ xem có nút chuyển ảnh và hỗ trợ vuốt ngang ở mức xem vừa khung. Khi chuyển ảnh, ảnh mới hiển thị vừa khung. Bấm **Đóng** hoặc phím Esc để quay lại trang chi tiết.

```
┌─────────────────────────────────────────────────────┐
│ HEADER                                              │
├─────────────────────────────────────────────────────┤
│ 🏠 Trang chủ > Apple > MacBook Air 15 M3           │  ← Breadcrumb
├──────────────────────┬──────────────────────────────┤
│                      │  Apple                       │
│   [ẢNH CHÍNH]        │  MacBook Air 15 M3           │
│   400×300px          │                              │
│                      │  32.990.000 ₫               │
│ [img1][img2][img3]   │  🟢 Còn hàng                 │
│  thumbnails          │                              │
│                      │  ┌───────────────────────┐   │
│                      │  │  CPU    │ Apple M3     │   │
│                      │  │  RAM    │ 16 GB        │   │
│                      │  │  SSD    │ 512 GB NVMe  │   │
│                      │  │  Màn h  │ 15.3" Retina │   │
│                      │  │  GPU    │ 10-core GPU  │   │
│                      │  │  Pin    │ ~18 giờ      │   │
│                      │  │  KL     │ 1.51 kg      │   │
│                      │  │  OS     │ macOS Sonoma │   │
│                      │  └───────────────────────┘   │
│                      │                              │
│                      │  [+ Thêm vào so sánh]        │
├──────────────────────┴──────────────────────────────┤
│  MÔ TẢ SẢN PHẨM                                    │
│  Lorem ipsum mô tả chi tiết...                      │
└─────────────────────────────────────────────────────┘
```

---

### 4.5 Trang So Sánh `/laptops/so-sanh`

```
┌─────────────────────────────────────────────────────────────┐
│  ⚖️ So sánh laptop                                          │
├──────────────┬──────────────────┬──────────────────┬────────┤
│              │  MacBook Air M3  │  Dell XPS 15     │  [+]  │
│              │  [ảnh]           │  [ảnh]           │       │
│              │  32.990.000 ₫    │  45.000.000 ₫    │       │
│              │  [✕ Xóa]         │  [✕ Xóa]         │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ CPU          │ Apple M3         │ Intel i9-13900H  │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ RAM          │ 16 GB            │ ✨ 32 GB ✨       │       │  ← highlight khác biệt
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Ổ cứng       │ 512 GB SSD       │ ✨ 1TB SSD ✨     │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Màn hình     │ 15.3" Retina     │ 15.6" OLED       │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ GPU          │ 10-core GPU      │ RTX 4070         │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Pin          │ ✨ ~18 giờ ✨     │ ~8 giờ           │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Khối lượng   │ ✨ 1.51 kg ✨     │ 1.86 kg          │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Hệ điều hành │ macOS Sonoma     │ Windows 11       │       │
├──────────────┼──────────────────┼──────────────────┼────────┤
│ Trạng thái   │ 🟢 Còn hàng      │ 🟢 Còn hàng      │       │
└──────────────┴──────────────────┴──────────────────┴────────┘
```

**Thanh So Sánh Nổi (Floating Compare Bar):**
```
┌──────────────────────────────────────────────────┐
│ ⚖️ So sánh (2/3)  [MacBook][Dell]  [So sánh ngay▶]│  ← Fixed bottom
└──────────────────────────────────────────────────┘
```

---

### 4.6 Giao diện quản trị nội dung

- Trang chủ, trang chi tiết và trang so sánh phục vụ khách. CMS có đường dẫn riêng `/quan-tri/` trên cùng website, truy cập bằng cách nhập URL. Không đặt đường dẫn này trong điều hướng, footer hoặc sitemap công khai. Đặt `noindex` cho trang quản trị.
- Trước khi kết nối, trang quản trị hiển thị màn hình kết nối GitHub. Sau khi kết nối, hiển thị danh sách laptop, ô tìm nhanh, nút **Thêm laptop** và thao tác **Sửa**, **Xóa**.
- Form dùng các trường ở mục 8.1, nhóm theo thông tin chung, thông số, tồn kho và ảnh. Hiển thị ảnh xem trước, cho đổi thứ tự và xóa ảnh. Báo lỗi ngay gần trường nhập. Khi xóa sản phẩm, yêu cầu xác nhận có tên laptop.
- Hiển thị trạng thái **Đang gửi**, **Đang kiểm tra**, **Đang xuất bản**, **Đã xuất bản** hoặc **Cần xử lý**. Khi có lỗi, giữ nguyên dữ liệu chưa gửi trong phiên và cho thử lại hoặc mở cập nhật đã có.

---

### 4.7 Chân trang công khai

- Nền xanh navy, bố cục ba cột từ 768 px gồm nhận diện Laptop Trần Lê, địa chỉ kèm giờ mở cửa và chỉ đường, liên hệ qua Zalo và điện thoại. Dưới 768 px, các nhóm xếp dọc và hai nút liên hệ nằm cạnh nhau khi đủ chỗ.
- Mục bảo hành và đổi trả nằm dưới đường phân cách. Nội dung văn bản mở trong hộp thoại có thể đóng bằng nút **Đóng**, phím Esc hoặc bấm ra ngoài. Các chính sách có liên kết riêng dẫn thẳng đến trang được cấu hình.

---

## 5. Design System — Style Guide

### 5.1 Bảng Màu (Color Palette)

```
PRIMARY
├── Blue 600:  #2563EB  → Màu chủ đạo, nút chính, header, link
├── Blue 700:  #1D4ED8  → Hover state nút chính
├── Blue 50:   #EFF6FF  → Nền nhạt, hover row bảng
└── Blue 100:  #DBEAFE  → Background chip/badge

NEUTRAL
├── Gray 900:  #111827  → Text tiêu đề chính
├── Gray 700:  #374151  → Text body
├── Gray 500:  #6B7280  → Text phụ, placeholder
├── Gray 300:  #D1D5DB  → Border, divider
├── Gray 100:  #F3F4F6  → Background section nhạt
└── White:     #FFFFFF  → Background card, page

SEMANTIC
├── Green 500: #22C55E  → Còn hàng
├── Green 100: #DCFCE7  → Badge còn hàng (nền)
├── Red 500:   #EF4444  → Hết hàng, giá, lỗi
├── Red 100:   #FEE2E2  → Badge hết hàng (nền)
├── Gray 500:  #6B7280  → Ngừng kinh doanh
└── Yellow 400:#FBBF24  → Cảnh báo, highlight so sánh

```

### 5.2 Typography

```
FONT FAMILY
└── Inter (tệp font phục vụ từ cùng website)
    ├── Tiêu đề trang:  font-bold, 30px (1.875rem)
    ├── Tiêu đề section: font-semibold, 24px (1.5rem)
    ├── Tiêu đề card:   font-semibold, 16px (1rem)
    ├── Body text:      font-normal, 14px (0.875rem)
    ├── Text phụ:       font-normal, 12px (0.75rem)
    └── Giá:            font-bold, 20px (1.25rem), màu đỏ

LINE HEIGHT
├── Tiêu đề: 1.2
└── Body:    1.6
```

### 5.3 Spacing System (Tailwind)

```
4px   = 1 unit  (p-1, m-1)
8px   = 2 units (p-2, m-2)
12px  = 3 units (p-3, gap-3)
16px  = 4 units (p-4, m-4)   ← Padding card
24px  = 6 units (p-6, gap-6)  ← Khoảng cách section
32px  = 8 units (p-8)
48px  = 12 units
64px  = 16 units              ← Height header
```

### 5.4 Border & Shadow

```
BORDER RADIUS
├── Button:    rounded-lg   (8px)
├── Card:      rounded-xl   (12px)
├── Input:     rounded-md   (6px)
├── Badge:     rounded-full
└── Modal:     rounded-2xl  (16px)

SHADOW
├── Card:      shadow-md  (hover: shadow-xl)
├── Dropdown:  shadow-lg
└── Modal:     shadow-2xl

BORDER
└── Input, table: border border-gray-300 (1px solid #D1D5DB)
```

### 5.5 Button Variants

| Variant | Background | Text | Border | Dùng cho |
|---|---|---|---|---|
| **Primary** | `#2563EB` | Trắng | Không | Hành động chính |
| **Outline** | Trong suốt | `#2563EB` | `#2563EB` | Hành động phụ |
| **Danger** | `#EF4444` | Trắng | Không | Xóa, cảnh báo |
| **Ghost** | Transparent | `#374151` | Không | Hủy, back |
| **Success** | `#22C55E` | Trắng | Không | Xác nhận lưu |

---

## 6. Responsive Design

### 6.1 Breakpoints

```
Mobile:   < 640px    → 2 cột card, bộ lọc mở từ đáy
Tablet:   640–1024px → 2 cột card, bộ lọc mở từ đáy
Desktop:  1025–1280px → 3 cột card, thanh lọc ngang
Large:    ≥ 1281px → 4 cột card, thanh lọc ngang
```

### 6.2 Layout Thay Đổi Theo Màn Hình

#### Trang Chủ
| Màn hình | Bộ lọc | Lưới sản phẩm |
|---|---|---|
| Mobile < 640px | Nút “Bộ lọc” mở bảng từ đáy, bên cạnh “Sắp xếp” | 2 cột |
| Tablet 640–1024px | Cùng cách mở như mobile | 2 cột |
| Desktop 1025–1280px | Các nhóm hiện trên thanh ngang và xuống dòng khi thiếu chỗ. Bấm tên nhóm để mở tại chỗ | 3 cột |
| Large ≥ 1281px | Thanh lọc ngang như desktop | 4 cột |

#### Header
| Chiều rộng | Logo | Tìm kiếm trên trang danh mục | Liên hệ |
|---|---|---|---|
| Dưới 640 px | Trái | Trọn hàng dưới | Tư vấn Zalo |
| 640–960 px | Trái | Trọn hàng dưới | Gọi cửa hàng, Tư vấn Zalo |
| Từ 961 px | Trái | Ở giữa, rộng tối đa 672 px | Gọi cửa hàng, Tư vấn Zalo |

#### Card Laptop
| Màn hình | Số cột | Ảnh height | Font giá |
|---|---|---|---|
| Mobile | 2 | Tỷ lệ 4:3 theo chiều rộng thẻ | 16px |
| Tablet | 2 | 200px | 18px |
| Desktop | 3-4 | 220px | 20px |

Trên điện thoại, thông số dài có thể xuống dòng. Hai nút so sánh và xem chi tiết xếp dọc trong thẻ, mỗi nút cao ít nhất 44 px.

#### Trang Chi Tiết
| Màn hình | Layout |
|---|---|
| Mobile | Stack dọc: ảnh → thông tin → bảng specs |
| Tablet | Stack dọc nhưng bảng specs 2 cột |
| Desktop | 2 cột ngang: ảnh trái, thông tin phải |

#### Trang So Sánh
| Màn hình | Layout |
|---|---|
| Mobile | Scroll ngang (overflow-x: auto) |
| Desktop | Bảng full width |

---

### 6.3 Mobile Navigation

**Đầu trang trên điện thoại**
```
┌────────────────────────────────┐
│ Laptop Trần Lê [Tư vấn Zalo]   │
│ [Tìm theo tên hoặc mã máy…]    │
└────────────────────────────────┘
```

**Bộ lọc mở từ đáy màn hình**
```
┌────────────────────────────────┐
│ Bộ lọc                  [Đóng] │
├────────────────────────────────┤
│ Khoảng giá                   ▾ │
│ Hãng                         ▾ │
│ RAM                          ▾ │
│ GPU và các nhóm thông số khác  │
├────────────────────────────────┤
│ [Xóa tất cả] [Xem 12 laptop]    │
└────────────────────────────────┘
```

---

## 7. Trạng Thái & Tương Tác

### 7.1 Trạng thái tải

- Dùng skeleton cho danh sách và bảng so sánh trong lúc đọc catalog tĩnh.

### 7.2 Trạng thái trống

- Không có kết quả phù hợp: “Không tìm thấy laptop phù hợp. Thử thay đổi bộ lọc.”
- Danh mục trống: “Chưa có sản phẩm nào.”
- Có dưới hai máy được chọn: hiển thị hướng dẫn chọn thêm để so sánh.

### 7.3 Thông báo và lỗi

- Nếu đọc catalog thất bại, hiển thị thông báo và nút “Thử lại”.
- ID không tồn tại dùng trang `404.html` có liên kết về danh mục.
- CMS hiển thị lỗi kết nối, kiểm tra dữ liệu và xuất bản, kèm liên kết đến lần kiểm tra GitHub Actions khi cần xem log. Xem mục 8.4 và 12.3.

### 7.4 Hover & Focus States
- Input: `border-blue-500` + `ring-2 ring-blue-200` khi focus
- Button: Màu tối hơn 10% khi hover, `scale(0.98)` khi click
- Card: `shadow-xl + translateY(-4px)` khi hover
- Link: Underline khi hover
- Table row: Nền `#EFF6FF` khi hover

---

## 8. Dữ Liệu & Nghiệp Vụ CRUD

### 8.1 Nguồn dữ liệu và định dạng

- Mỗi laptop có một tệp `data/laptops/<id>.json` trong repo. CMS sinh UUID v4 khi thêm mới. `id` trùng tên tệp và giữ nguyên khi sửa.
- Ảnh nằm trong `public/images/laptops/`, đặt tên `<id>-<ten-anh>.<ext>` bằng chữ thường, số và dấu gạch nối. Đặt tên mới khi thay nội dung ảnh. `images` là mảng tên tệp theo thứ tự hiển thị. Mảng rỗng dùng placeholder.
- Các khóa trong mẫu là bắt buộc. `storageGb` là số nguyên dương, `storageType` nhận `SSD NVMe`, `SSD` hoặc `HDD`. `discontinued` là boolean, ban đầu là `false`. Ngày giờ dùng ISO 8601 UTC. Các trường còn lại theo mục 2.
- Trường tùy chọn gồm `description`, `resolution`, `gpu`, `ports` và `os` (chuỗi), `batteryHours` và `weightKg` (số dương theo giờ và kg). `os` nhận `Windows 11`, `macOS`, `FreeDOS`, `Linux` hoặc `Khác`. Khi thiếu thông số, hiển thị “—” và bỏ qua khi đánh giá thông số tốt hơn.
- Các trường sản phẩm bổ sung đều tùy chọn. `modelCode` tối đa 80 ký tự. `warrantyMonths` là số nguyên từ 0, với 0 hiển thị “Không bảo hành”. `condition` là “Mới”, “Đã qua sử dụng” hoặc “Trưng bày”. `conditionNotes` tối đa 600 ký tự, dùng cho ghi chú ngoại hình hoặc phụ kiện đi kèm. `batteryHealthPercent` là số nguyên từ 0 đến 100 và chỉ nhập khi có số đo thực tế. `screenInches` là số dương tính theo inch.
- `useCases` chứa các mã phân loại `office` (Học tập – Văn phòng), `gaming` (Gaming), `graphics` (Đồ họa) và `lightweight` (Mỏng nhẹ). CMS cho phép chọn nhiều mục. Tệp JSON cũ tiếp tục hợp lệ khi thiếu các trường bổ sung.

```json
{
  "id": "c3cc8320-5244-4ed8-8552-61c0ad63159e",
  "name": "MacBook Air 15 M3",
  "brand": "Apple",
  "price": 32990000,
  "cpu": "Apple M3",
  "ramGb": 16,
  "storageGb": 512,
  "storageType": "SSD NVMe",
  "screen": "15.3 inch Retina",
  "stock": 1,
  "discontinued": false,
  "images": [],
  "createdAt": "2026-11-30T00:00:00Z",
  "updatedAt": "2026-11-30T00:00:00Z"
}
```

### 8.2 Thêm và sửa laptop

- **Thêm**. CMS sinh JSON từ form, đặt `createdAt` bằng `updatedAt`, lưu ảnh mới vào thư mục ảnh và ghi tên tệp vào `images`.
- **Sửa**. CMS đọc bản mới nhất từ `main`, giữ nguyên `id` và `createdAt`, đổi `updatedAt` và cập nhật JSON. Ảnh đầu tiên là ảnh đại diện. Khi bỏ ảnh, CMS xóa tên khỏi mảng và đánh dấu xóa tệp nếu đã hết tham chiếu.
- Ghi JSON và mọi thay đổi ảnh trong cùng một commit thông qua Git Database API. Cập nhật ref của nhánh chỉ sau khi tạo commit thành công. Nếu sản phẩm đã đổi từ lúc mở form, dừng và yêu cầu tải bản mới để tránh ghi đè. Khi gửi lại sau lỗi mạng, kiểm tra nhánh và pull request của lần lưu trước để tránh tạo bản trùng. [Git Database API](https://docs.github.com/en/rest/git)

### 8.3 Xóa và khôi phục laptop

- Khi người dùng xác nhận xóa, CMS tạo một commit xóa JSON và ảnh hết tham chiếu, sau đó dùng cùng quy trình xuất bản như thêm và sửa. Sau khi deploy, sản phẩm rời danh mục và đường dẫn chi tiết trả về trang 404.
- Trường hợp cần khôi phục một lần xóa đã xuất bản, quản trị viên có thể revert pull request trong GitHub. Lịch sử Git giữ các bản đã commit.

### 8.4 Kiểm tra trước khi xuất bản

- Kiểm tra kiểu dữ liệu, trường bắt buộc, trùng ID, tên tệp khớp ID, quy tắc mục 2 và ngày giờ hợp lệ với `updatedAt` không sớm hơn `createdAt`.
- Kiểm tra mảng tối đa 5 ảnh, mỗi tên chỉ xuất hiện một lần, tệp tồn tại đúng thư mục, nội dung JPEG/PNG/WebP khớp phần mở rộng và dung lượng tối đa **5.000.000 byte**.
- Báo rõ tệp và trường lỗi trong Actions. Dữ liệu hoặc build lỗi dừng bước deploy. Bản đã xuất bản tiếp tục phục vụ đến khi có lần deploy thành công.

### 8.5 Định dạng hiển thị giá

Dùng `new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })`. Ví dụ `25000000` hiển thị thành **25.000.000 ₫**.

---

## 9. Nghiệp Vụ Tìm Kiếm & Lọc

### 9.1 Tìm Kiếm
- Tìm theo **tên laptop** và **mã model**, không phân biệt hoa thường và dấu. Khi gõ mã, cho phép bỏ khoảng trắng và các dấu phân cách `-`, `_`, `.`.
- Tìm kiếm **real-time**: debounce 300 ms trên trình duyệt, dùng catalog sinh khi build
- Nhấn Enter ở ô tìm kiếm để chuyển đến danh mục. Liên kết có tham số lọc mở tại danh mục, còn thao tác Quay lại ưu tiên khôi phục vị trí đã lưu.
- Hiển thị số kết quả: "Hiển thị 5 / 47 laptop"

### 9.2 Bộ Lọc

| Bộ lọc | Loại | Giá trị |
|---|---|---|
| Hãng | Multi-checkbox | Toàn bộ hãng ở mục 2.2 |
| Khoảng giá | Chọn một mức hoặc tự nhập | Tất cả, Dưới 10 triệu, 10–15 triệu, 15–20 triệu, Từ 20 triệu |
| RAM | Multi-checkbox | 4GB, 8GB, 16GB, 32GB, 64GB |
| Loại ổ cứng | Multi-checkbox | SSD NVMe, SSD, HDD |
| Hệ điều hành | Multi-checkbox | Danh sách ở mục 8.1 |
| Trạng thái | Multi-checkbox | Còn hàng, Hết hàng, Ngừng kinh doanh |
| Tình trạng máy | Multi-checkbox | Mới, Đã qua sử dụng, Trưng bày. Dùng trường `condition` trong CMS |
| Nhu cầu sử dụng | Chọn nhanh và multi-checkbox | Chỉ hiển thị nhóm đã có sản phẩm được gắn nhãn |
| GPU | Multi-checkbox | Các mẫu GPU có trong danh mục |
| Dung lượng SSD | Multi-checkbox | Dung lượng từ sản phẩm dùng SSD hoặc SSD NVMe |
| Kích thước màn hình | Multi-checkbox | Kích thước inch đã nhập trong CMS |

Hiển thị các bộ lọc đang áp dụng trên danh sách và cho gỡ từng bộ lọc. Bộ lọc thông số chỉ xuất hiện khi catalog có dữ liệu tương ứng.

- Các nhóm có sẵn xuất hiện trực tiếp trên thanh lọc desktop, gồm Khoảng giá, Hãng, RAM và các tiêu chí bổ sung. Tên nhóm xuống dòng khi thiếu chỗ. Mỗi lần mở một nhóm về phía còn đủ chỗ và cuộn trong bảng nếu cần. Trên mobile và tablet, các nhóm nằm trong bảng mở từ đáy và hàng nút dưới bảng có thể xuống dòng.
- Bấm vào bất kỳ vị trí nào trong mục lọc có checkbox, gồm chữ và phần đệm, để chọn hoặc bỏ chọn. Có thể dùng phím Space khi focus ở checkbox.
- Chọn nhanh mức giá để cập nhật danh sách ngay. Máy có giá đúng 10, 15 hoặc 20 triệu thuộc mức bắt đầu tại mốc đó.
- Mục “Tự nhập” có hai ô xếp dọc để hiển thị đủ giá tiền đã định dạng theo VNĐ. Có thể bỏ trống một đầu của khoảng giá. Hai ô trống tương ứng mọi mức giá. Khoảng tự nhập gồm cả hai đầu mút.
- “Áp dụng giá” hoặc Enter xác nhận khoảng tự nhập. Trên điện thoại, nút “Xem N laptop” ở chân bảng lọc cập nhật theo số kết quả, kể cả khi đang nhập khoảng giá hợp lệ. Nút cũng xác nhận giá đang nhập khi phần “Tự nhập” mở. Nếu giá nhập sai hoặc giá từ lớn hơn giá đến, hiển thị lỗi cạnh ô nhập và giữ khoảng giá đã áp dụng.

### 9.3 Sắp Xếp

- Nút **Sắp xếp** mở hộp thoại có chiều rộng và chiều cao theo khung nhìn. Chọn một mục để áp dụng ngay. Danh sách có thể cuộn trên màn hình thấp.

| Option | Mô tả |
|---|---|
| Mới nhất | Theo `createdAt` giảm dần |
| Giá tăng dần | `price` tăng dần |
| Giá giảm dần | `price` giảm dần |
| Tên A → Z | `name` tăng dần |

### 9.4 Kết Hợp Nhiều Bộ Lọc

- Kết hợp **OR** trong cùng nhóm và **AND** giữa các nhóm và từ khóa. Ví dụ (Apple hoặc Dell) và RAM 16 GB.
- Đổi từ khóa, bộ lọc hoặc thứ tự sắp xếp đưa danh sách về trang 1. Mặc định sắp theo mới nhất, dùng `id` để ổn định thứ tự khi giá trị sắp xếp bằng nhau.
- Nút “Xóa tất cả” ở chân bảng lọc và cạnh danh sách lựa chọn khi có từ hai giá trị đang áp dụng.

### 9.5 Quay lại và chia sẻ danh mục

- URL lưu từ khóa, các tiêu chí đã chọn, khoảng giá, cách sắp xếp và số trang. Nút **Sao chép liên kết** sao chép URL để mở cùng bộ lọc trên trình duyệt khác. Khi trình duyệt chặn sao chép, trang hiện ô chứa liên kết.
- Khi dùng chức năng Quay lại của trình duyệt từ trang chi tiết, danh mục khôi phục trạng thái theo URL và vị trí cuộn của lần xem trước.

### 9.6 Máy đã lưu

- Bấm biểu tượng tim trên thẻ hoặc nút **Lưu máy** trong trang chi tiết. Mở **Máy đã lưu** trên trang danh mục để xem giá, mở chi tiết hoặc bỏ từng máy.
- Lưu ID sản phẩm theo trình duyệt bằng `localStorage`. Bản demo có danh sách riêng. Hộp thoại lấy thông tin từ catalog hiện tại và bỏ qua sản phẩm đã xóa khỏi danh mục.

---

## 10. Nghiệp Vụ So Sánh Laptop

### 10.1 Quy Tắc
- Tối đa **3 laptop** được so sánh cùng lúc
- Lưu tối đa ba ID phân biệt trong **localStorage** theo domain. Khi tải lại, đối chiếu catalog và bỏ ID đã xóa. Bật “So sánh ngay” khi có hai hoặc ba máy. Domain mới có danh sách chọn riêng.
- Thanh so sánh nổi xuất hiện ngay khi chọn **laptop đầu tiên**
- Nếu đã đủ 3 laptop: nút "+ So sánh" trên các card khác bị disabled + tooltip "Đã đủ 3 laptop"

### 10.2 Highlight Khác Biệt
- Thông số **giống nhau** giữa các laptop: hiển thị bình thường
- Thông số **khác nhau**: Cell có nền vàng nhạt `#FEF9C3`
- Thông số tốt hơn (RAM cao hơn, pin lâu hơn, nhẹ hơn): **in đậm + icon ⭐**
- Nút **Chỉ hiện điểm khác nhau** ẩn hàng có cùng giá trị. Nếu toàn bộ laptop đều thiếu một thông số, bảng bỏ hàng đó. Khi bật chế độ này mà không có khác biệt, hiển thị thông báo ngay dưới bảng.

---

## 11. Kết nối CMS với GitHub

- Thiết lập ban đầu dùng fine-grained personal access token có ngày hết hạn, giới hạn vào repo này. Cấp **Contents** và **Pull requests** ở mức đọc/ghi, **Actions** ở mức đọc để theo dõi workflow. Với repo thuộc tài khoản cá nhân, kết nối bằng tài khoản chủ repo. Nếu cần nhiều tài khoản quản trị, dùng repo thuộc GitHub Organization và cấp quyền ghi cho các thành viên được phép dùng token. GitHub giới hạn loại token này với cộng tác viên bên ngoài hoặc cộng tác viên của repo cá nhân. [Quản lý token GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- Quản trị viên nhập token tại `/quan-tri/` qua HTTPS. CMS giữ token trong bộ nhớ của trang và xóa khi ngắt kết nối hoặc tải lại. Token chỉ gửi đến `https://api.github.com`, nằm ngoài mã nguồn, bản build, browser storage, URL và log. GitHub Pages công khai vẫn trả về màn hình kết nối khi mở trực tiếp URL. GitHub kiểm tra quyền cho mọi thao tác ghi. [CORS của GitHub REST API](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests)
- Với **Lưu và xuất bản**, CMS tạo một nhánh cho lần sửa, commit JSON và ảnh, rồi mở pull request vào `main`. Bảo vệ `main` bằng kiểm tra bắt buộc. Sau khi GitHub báo kiểm tra thành công, CMS yêu cầu merge với đúng SHA đã kiểm tra. Nếu repo yêu cầu phê duyệt hoặc phát hiện xung đột, hiển thị lý do và giữ cập nhật chờ xử lý. Khi mở lại CMS, đọc danh sách cập nhật đang mở từ GitHub để có thể tiếp tục. [GitHub API cho pull request](https://docs.github.com/en/rest/pulls/pulls)
- Sau khi merge, GitHub Actions tự triển khai. CMS theo dõi workflow theo SHA của pull request hoặc nhánh kiểm tra tương ứng trước khi merge, rồi theo SHA đã merge trên `main` để xác nhận kết quả deploy. Chỉ báo **Đã xuất bản** khi đúng commit đó hoặc một bản mới hơn đã chứa thay đổi được triển khai thành công. Chỉ đưa thông tin có thể công bố vào repo, bao gồm số tồn kho. [GitHub API cho workflow runs](https://docs.github.com/en/rest/actions/workflow-runs)

---

## 12. Kiến trúc và triển khai

### 12.1 Phương án và điều kiện sử dụng

Dùng **Astro tĩnh, TypeScript, Tailwind CSS, GitHub Actions và GitHub Pages**. Một repo GitHub công khai lưu toàn bộ mã nguồn, JSON và ảnh. GitHub Free hỗ trợ Pages trên repo công khai và runner chuẩn của GitHub Actions miễn phí cho repo công khai. Trong giới hạn sử dụng, chi phí dự kiến là tên miền. Mã nguồn, ảnh, dữ liệu và lịch sử commit đều công khai. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) · [Thanh toán GitHub Actions](https://docs.github.com/en/actions/concepts/billing-and-usage)

GitHub Pages giới hạn việc dùng hosting miễn phí để vận hành kinh doanh trực tuyến, website thương mại điện tử hoặc trang chủ yếu phục vụ giao dịch thương mại. Đối chiếu mục đích thực tế của Laptop Trần Lê trước khi xuất bản. Nếu website là kênh kinh doanh trực tuyến thuộc phạm vi hạn chế, cần đổi hosting trước khi đưa lên production. Phạm vi bản đặc tả này là danh mục thông tin với chức năng xem và so sánh. [Chính sách và giới hạn GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

### 12.2 Cấu trúc và build

```text
.github/workflows/pages.yml  Kiểm tra, build và xuất bản
data/laptops/                JSON nguồn, mỗi laptop một tệp
public/images/laptops/       Tệp ảnh sản phẩm
src/pages/                   Trang Astro tĩnh
scripts/                     Kiểm tra catalog
README.md                    Hướng dẫn cập nhật và triển khai
```

- Ghim phiên bản Node LTS tương thích với Astro và commit `package-lock.json`. Dùng `npm ci`, `npm run validate:catalog` và `npm run build` trong workflow. Dùng `npm run dev` khi phát triển.
- Astro sinh trang chủ, trang chi tiết cho từng ID, trang so sánh và `404.html`. Sinh `catalog.json` từ cùng dữ liệu nguồn lúc build. GitHub Pages phục vụ catalog và ảnh dưới dạng tệp tĩnh. Trình duyệt lọc, sắp xếp, phân trang và so sánh. Catalog sinh ra chỉ nằm trong bản build.
- Trang quản trị chạy bằng TypeScript trong trình duyệt và gọi GitHub REST API. GitHub Pages phục vụ CMS và danh mục từ cùng bản build.
- Xuất bản `dist/` qua artifact. Theo dõi dung lượng ảnh và giữ website trong giới hạn kích thước của Pages. [Hướng dẫn triển khai Astro](https://docs.astro.build/en/guides/deploy/github/) · [Giới hạn Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

### 12.3 Cài đặt lần đầu

1. Đưa ứng dụng lên repo công khai, dùng `main` làm nhánh xuất bản.
2. Chọn **Settings → Pages → Build and deployment → GitHub Actions**.
3. Chạy kiểm tra và build trên pull request và push vào `main`. Chỉ xuất bản từ `main` khi các bước kiểm tra và build thành công. Job deploy dùng môi trường `github-pages`, quyền `pages: write` và `id-token: write`. Job kiểm tra chỉ cần quyền đọc repo. Gộp các lần chạy production vào một nhóm concurrency để các bản deploy liên tiếp không chạy song song.
4. Thử ở URL mặc định. Với `https://<owner>.github.io/<repo>/`, đặt biến repo `SITE_URL` thành `https://<owner>.github.io` và `SITE_BASE` thành `/<repo>`. Nếu site mặc định phục vụ ở gốc, dùng `/`. Cấu hình Astro đọc hai biến này. Link nội bộ, ảnh và catalog dùng `import.meta.env.BASE_URL` hoặc helper tương đương.
5. Dùng cấu hình URL trên cho canonical và sitemap. Bật chạy workflow thủ công để cập nhật cấu hình domain mà không cần sửa tệp nguồn.
6. Khai báo tên repo và nhánh mặc định cho CMS khi build. Thử một lần thêm, sửa và xóa trên website qua HTTPS bằng tài khoản GitHub được cấp quyền. Kiểm tra trạng thái workflow và xác nhận token thiếu quyền bị từ chối.

[Chọn nguồn xuất bản Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [Đường dẫn gốc trong Astro](https://docs.astro.build/en/guides/deploy/github/)

### 12.4 Gắn hoặc đổi tên miền

1. Xác minh quyền sở hữu domain bằng TXT theo GitHub, rồi thêm domain tại **Settings → Pages → Custom domain**.
2. Tại nơi quản lý DNS, dùng bản ghi tên miền gốc theo hướng dẫn GitHub Pages. Nếu dùng `www`, thêm CNAME trỏ tới `<owner>.github.io`. Kiểm tra chuyển hướng giữa domain gốc và `www` nếu cấu hình cả hai.
3. Đặt `SITE_URL` thành URL HTTPS chính, `SITE_BASE` thành `/` và chạy lại workflow. Sau khi GitHub cấp chứng chỉ, bật **Enforce HTTPS** rồi kiểm tra trang chi tiết, ảnh và catalog.
4. Khi đổi domain, cập nhật Pages, DNS và biến cấu hình rồi chạy lại workflow. Website tiếp tục đọc dữ liệu từ cùng repo.

[Quản lý tên miền GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) · [HTTPS trên Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)

---

## 13. Checklist nghiệm thu

- [ ] Đã đối chiếu mục đích vận hành thực tế với chính sách GitHub Pages.
- [ ] Trang chủ và điều hướng công khai không chứa mục Quản trị. Đường dẫn `/quan-tri/` mở được trực tiếp, có `noindex` và chỉ hiển thị màn hình kết nối trước khi đăng nhập. Người thiếu token hợp lệ hoặc thiếu quyền không ghi được dữ liệu.
- [ ] Danh mục tìm kiếm không dấu, lọc, sắp xếp và phân trang 12 sản phẩm. Đổi từ khóa, bộ lọc hoặc sắp xếp đưa về trang 1.
- [ ] Link chi tiết mở trực tiếp, có ảnh thay thế nếu thiếu ảnh, và trả về 404 khi sản phẩm bị xóa.
- [ ] Sản phẩm có 1 ảnh vẫn mở được bộ xem. Sản phẩm có nhiều ảnh hiển thị đủ ảnh thu nhỏ và đổi ảnh bằng nút, phím mũi tên hoặc vuốt ngang. Phóng to, kéo và đóng bộ xem hoạt động trên desktop và mobile.
- [ ] Nút gọi, Zalo và chỉ đường dùng đúng thông tin cửa hàng. Dữ liệu mã máy, bảo hành và tình trạng chỉ xuất hiện khi đã được nhập.
- [ ] Mã model tìm được khi gõ thiếu dấu phân cách. Các lựa chọn nhu cầu, GPU, dung lượng SSD và kích thước màn hình lọc đúng và có thể bỏ từng lựa chọn.
- [ ] Chọn tối đa ba laptop, tải lại vẫn giữ lựa chọn trên cùng domain. Hệ thống bỏ ID đã xóa. Bảng cuộn ngang trên mobile.
- [ ] Chế độ chỉ hiện điểm khác nhau ẩn các hàng giống nhau và hiển thị thông báo nếu không còn hàng nào.
- [ ] Quản trị viên thêm, sửa, xóa và sắp xếp ảnh bằng form CMS. Một lần lưu hợp lệ tạo đúng một cập nhật gồm cả JSON và ảnh. Kiểm tra lỗi giữ bản đang xuất bản. Thử lại sau lỗi mạng không tạo sản phẩm trùng.
- [ ] CMS phân biệt đang kiểm tra, đang xuất bản và đã xuất bản. Tải lại trang xóa phiên kết nối và cho tiếp tục cập nhật đang chờ sau khi kết nối lại.
- [ ] Ảnh hợp lệ đúng 5.000.000 byte qua kiểm tra. Ảnh quá giới hạn, ảnh thiếu, trùng ID hoặc JSON sai gây lỗi build và giữ bản đang xuất bản.
- [ ] Merge vào `main` cập nhật sản phẩm và ảnh. Khi chỉ sửa mã nguồn, dữ liệu vẫn đọc từ repo.
- [ ] URL Pages thử và tên miền chính tải đúng link, ảnh và catalog. HTTPS hoạt động khi gắn tên miền. Thay tên miền qua cấu hình và chạy lại workflow.
