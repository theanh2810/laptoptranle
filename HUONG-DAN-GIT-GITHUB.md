# Hướng dẫn Git và GitHub cho Laptop Trần Lê

Dự án nằm tại `D:\DuAn\2026\LaptopTranLe`. Repo GitHub là [theanh2810/laptoptranle](https://github.com/theanh2810/laptoptranle). Mã nguồn và dữ liệu sản phẩm cùng được lưu trong repo. GitHub Actions lấy nhánh `main` để tạo bản tĩnh và xuất bản lên GitHub Pages.

## 1. Git lưu bản sửa như thế nào

```mermaid
flowchart LR
    A["Tệp đang sửa trên máy"] -->|"git add"| B["Khu vực chờ commit"]
    B -->|"git commit"| C["Commit trên nhánh local"]
    C -->|"git push"| D["Nhánh trên GitHub"]
    D -->|"Merge pull request"| E["Nhánh main trên GitHub"]
    E -->|"GitHub Actions"| F["Website GitHub Pages"]
```

| Thuật ngữ | Ý nghĩa trong dự án |
|---|---|
| **Git** | Công cụ theo dõi thay đổi và lịch sử của dự án trên máy. |
| **GitHub** | Nơi lưu repo từ xa và thực hiện pull request. |
| **Working tree** | Các tệp đang mở và sửa trong thư mục dự án. |
| **Staging area** | Danh sách nội dung sẽ vào commit tiếp theo. `git add` đưa phiên bản hiện tại của tệp vào đây. |
| **Commit** | Một phiên bản đã lưu trong lịch sử Git. Mỗi commit có mã định danh, ví dụ `4e03f1a`. |
| **Nhánh** | Tên trỏ đến commit mới nhất của một dòng thay đổi. `main` dùng để xuất bản. `ver1.1` là nhánh đã dùng để phát triển và đưa các cập nhật lên GitHub. |
| **Remote `origin`** | Tên gọi tắt của repo GitHub đã lưu trong Git trên máy. |
| **`origin/main`** | Mốc Git trên máy ghi nhận về `main` trên GitHub. Dùng `git fetch origin` để cập nhật mốc này trước khi so sánh hoặc gộp thay đổi. |
| **Pull request** | Yêu cầu đưa thay đổi từ một nhánh vào nhánh khác. GitHub hiển thị nội dung thay đổi và kết quả kiểm tra trước khi merge. |
| **GitHub Actions và GitHub Pages** | Actions chạy công việc kiểm tra, build và triển khai. Pages phục vụ tệp HTML, CSS, JavaScript, JSON và ảnh của bản đã xuất bản. |

## 2. Các mốc dự án đã đi qua

| Mốc | Việc đã làm và lý do |
|---|---|
| Tạo repo và push lần đầu | Git trên máy tạo nhánh `master`. Lần push đầu thành công khi dùng đúng tên `master`. |
| Chuyển sang `main` | Đổi tên nhánh trên máy và push `main` để khớp với nhánh workflow chọn để xuất bản. Sau đó đặt `main` làm nhánh mặc định trên GitHub. |
| Bật GitHub Pages | Chọn **GitHub Actions** làm nguồn xuất bản vì dự án Astro cần build trước khi Pages phục vụ. |
| Sửa lỗi lần triển khai đầu | Build thành công nhưng môi trường `github-pages` chỉ cho `master` triển khai. Đổi quy tắc sang `main` rồi chạy lại job xuất bản. |
| Nhập sản phẩm qua CMS | Token của repo cho CMS ghi JSON và ảnh. Lịch sử có commit `d79cfac` từ pull request #1, tạo bởi lần cập nhật sản phẩm qua CMS. |
| Thêm catalog mẫu | Commit `4e03f1a` đưa 6 laptop mẫu và ảnh lên `ver1.1`. Commit `8b6f30b` thêm cấu hình để workflow build trang `/demo/` cùng website. |
| Nâng cấp bộ xem ảnh | Bản thử trên máy có vuốt ảnh, phóng to 2× và thêm ảnh minh họa. Kiểm tra `git status` để xem những tệp đang sửa trước khi tạo commit tiếp theo. |

## 3. Thiết lập và đưa mã nguồn lên lần đầu

Phần này dùng khi có mã nguồn trên máy và chuẩn bị tạo repo mới. Dự án Laptop Trần Lê đã đi qua bước này.

### Tạo repo GitHub

Tạo một repo trống trên GitHub. Nếu mã nguồn đã có `README.md` và `.gitignore`, bỏ chọn các mục tạo sẵn README, .gitignore và license khi tạo repo. Như vậy commit đầu tiên xuất phát từ mã nguồn trên máy. Với cấu hình GitHub Free của dự án, repo công khai dùng để triển khai Pages. [Đưa mã nguồn local lên GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github) · [Cấu hình GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Khởi tạo Git và tạo commit đầu tiên

```powershell
cd 'D:\DuAn\2026\LaptopTranLe'
git init -b main
git add .
git status --short
git commit -m "Khoi tao website Laptop Tran Le"
```

- `git init -b main` tạo thư mục quản lý lịch sử `.git` và chọn `main` làm tên nhánh ban đầu. Lần `git commit` đầu tiên tạo commit mà nhánh có thể trỏ tới.
- `git add .` đưa các thay đổi trong thư mục hiện tại vào staging. Dự án đã có `.gitignore` để loại `node_modules/`, `dist/`, `.cache/`, `.astro/` và các tệp `.env` cục bộ.
- `git status --short` cho bạn xem các tệp sắp vào commit. Với cập nhật nhỏ, `git add -- ten-tep` giúp chọn đúng phạm vi.
- `git commit -m "..."` lưu nội dung đã stage với thông điệp mô tả thay đổi. Commit được lưu trên máy cho tới khi push. [Tài liệu git init](https://git-scm.com/docs/git-init) · [Tài liệu git add](https://git-scm.com/docs/git-add) · [Tài liệu git commit](https://git-scm.com/docs/git-commit)

Nếu Git yêu cầu danh tính khi commit, đặt tên và email dùng cho repo này rồi chạy lại lệnh commit. Email xuất hiện trong thông tin commit của repo công khai, nên bạn có thể dùng địa chỉ `noreply` được GitHub cấp cho tài khoản. Danh tính commit dùng để ghi tác giả. Khi push qua HTTPS, hãy đăng nhập GitHub nếu Git mở cửa sổ xác thực.

```powershell
git config --local user.name 'Ten cua ban'
git config --local user.email 'email-noreply-cua-ban'
```

### Hiểu origin và push lên GitHub

```powershell
git remote add origin https://github.com/theanh2810/laptoptranle.git
git remote -v
git push -u origin main
```

`git remote add origin <URL>` lưu URL dưới tên `origin`. Bạn có thể đổi tên này bằng `git remote rename origin github`, khi đó các lệnh sau sẽ dùng `github` thay cho `origin`. Dự án đang dùng tên `origin`.

`git push -u origin main` gửi các commit cần thiết từ nhánh local `main` lên nhánh `main` trên repo `origin`. Cờ `-u` đặt nhánh theo dõi cho `main`. Những lần sau, `git push` trên cùng nhánh có thể dùng cấu hình đã lưu. [Tài liệu git remote](https://git-scm.com/docs/git-remote) · [Tài liệu git push](https://git-scm.com/docs/git-push)

### Vì sao master push được còn main báo lỗi

Ban đầu Git tạo `master` trên máy. `git push -u origin main` báo `src refspec main does not match any` vì Git chưa tìm thấy nhánh local `main` có commit. Sau khi push `master` thành công, dự án dùng các lệnh sau để chuyển sang `main`:

```powershell
git branch --show-current
git branch -m main
git push -u origin main
```

`git branch -m main` đổi tên **nhánh đang đứng** thành `main` và giữ lịch sử commit. Nếu cần tạo thêm một nhánh và giữ tên nhánh cũ, `git switch -c ten-nhanh` tạo nhánh tại commit hiện tại rồi chuyển sang nhánh mới.

Khi push `main` lần đầu, thông báo `[new branch] main -> main` xác nhận GitHub đã nhận nhánh mới. `Total 0` có thể xuất hiện vì GitHub đã có các commit qua lần push `master`. Sau khi `main` có trên GitHub, vào **Settings → Default branch** và chọn `main` cho repo. [Tài liệu git branch](https://git-scm.com/docs/git-branch) · [Đổi nhánh mặc định trên GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/changing-the-default-branch)

## 4. Kiểm tra thay đổi trước khi commit

| Lệnh | Bạn xem được gì |
|---|---|
| `git status --short --branch` | Nhánh đang đứng, tệp đã sửa, tệp mới và trạng thái staging. |
| `git branch -vv` | Nhánh local và nhánh theo dõi. Dấu `*` chỉ nhánh đang đứng. |
| `git branch -r` | Các nhánh trên remote mà Git đã ghi nhận. |
| `git log --oneline --decorate -5` | Năm commit gần nhất và tên nhánh trỏ vào lịch sử đó. |
| `git diff` | Nội dung tệp đã theo dõi bị sửa nhưng chưa stage. Tệp mới hiện trong `git status`. |
| `git diff --cached --stat` | Các tệp đã stage và số dòng thay đổi. |
| `git diff --cached` | Nội dung sẽ được đưa vào commit tiếp theo. |
| `git restore --staged -- <tệp>` | Bỏ tệp khỏi staging và giữ nội dung đang sửa trên máy. |

Trong kết quả `git status --short`, `??` là tệp mới chưa được theo dõi. Hai cột đầu biểu thị trạng thái staging và working tree. Ví dụ ` M` là tệp đã sửa nhưng chưa stage, còn `M ` là phần sửa đã stage. [Tài liệu git status](https://git-scm.com/docs/git-status) · [Tài liệu git diff](https://git-scm.com/docs/git-diff) · [Tài liệu git restore](https://git-scm.com/docs/git-restore)

## 5. Cập nhật website sau khi đã có repo

Nếu đang dùng nhánh `ver1.1` cho một nhóm thay đổi, kiểm tra nhánh và lưu phần thay đổi đó thành commit. Tạo nhánh mới khi bắt đầu một công việc riêng. Ví dụ `git switch -c cap-nhat-bo-xem-anh` tạo nhánh có tên gắn với tính năng.

### Lưu phần thay đổi

Ví dụ dưới đây dành cho nhóm thay đổi bộ xem ảnh và dữ liệu demo trên nhánh `ver1.1`. Hãy đọc `git status` và danh sách đã stage trước khi commit.

```powershell
git status --short --branch
git add -- README.md laptop-web-fullspec.md src demo-data
git diff --cached --stat
git commit -m "Bo sung vuot va phong to anh san pham"
```

Muốn đưa cả hướng dẫn này vào cùng commit thì stage thêm `HUONG-DAN-GIT-GITHUB.md` trước khi commit. Khi chỉ sửa một nhóm tệp khác, thay danh sách sau `git add --` bằng đúng các tệp cần đưa lên.

### Đồng bộ với GitHub trước khi push

Các cập nhật từ CMS có thể đã được merge vào `main` trong lúc bạn sửa mã trên máy. Tải các commit mới nhất rồi gộp `origin/main` vào nhánh đang làm việc để giữ các cập nhật đó.

```powershell
git fetch origin
git merge origin/main
```

- `git fetch origin` tải commit và cập nhật các mốc như `origin/main`. Nhánh đang đứng và tệp đang sửa giữ nguyên ở bước này.
- `git merge origin/main` đưa lịch sử mới từ `main` vào nhánh hiện tại. Khi hai nhánh cùng sửa một đoạn, Git sẽ dừng để bạn xử lý xung đột.
- Với nhánh mới **chưa từng push**, có thể dùng `git rebase origin/main` sau khi fetch để đặt các commit local lên trên `main` mới nhất. Với nhánh đã push như `ver1.1`, dùng merge để giữ các commit đã có trên GitHub. [Tài liệu git fetch](https://git-scm.com/docs/git-fetch) · [Tài liệu git merge](https://git-scm.com/docs/git-merge) · [Tài liệu git rebase](https://git-scm.com/docs/git-rebase)

Nếu merge báo xung đột, chạy `git status` để xem tệp nào cần xử lý. Mở từng tệp, chọn nội dung cần giữ, bỏ các dấu xung đột, rồi chạy `git add -- <tệp-đã-sửa>` và `git merge --continue`. Có thể dùng `git merge --abort` để hủy lần merge đang dở khi cần xem xét lại.

### Push và mở pull request

Sau khi đồng bộ thành công, push nhánh đang làm việc. Ví dụ với `ver1.1`:

```powershell
git push -u origin ver1.1
```

1. Mở màn hình **Compare & pull request** trên GitHub. Chọn **base** là `main` và **compare** là `ver1.1` hoặc nhánh bạn vừa push. [So sánh ver1.1 với main](https://github.com/theanh2810/laptoptranle/compare/main...ver1.1?expand=1)
2. Nhập tiêu đề, bấm **Create pull request**, rồi xem **Files changed** để kiểm tra phạm vi.
3. Chờ **Kiểm tra và build** thành công. Bấm **Merge pull request** hoặc **Squash and merge** theo tùy chọn đã bật. Merge thường giữ các commit của nhánh. Squash gộp nội dung pull request thành một commit trên `main`. [Tạo pull request](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request)
4. Mở **Actions** để xem lần chạy mới trên `main`. Khi **Xuất bản GitHub Pages** thành công, kiểm tra trang đã triển khai. [Actions của dự án](https://github.com/theanh2810/laptoptranle/actions)

Sau khi merge và khi thư mục làm việc đã sạch, đồng bộ `main` local để bắt đầu lần sửa sau từ mã mới nhất.

```powershell
git switch main
git pull --ff-only origin main
```

`git pull --ff-only` tải thay đổi rồi chỉ tiến nhánh local về phía trước nếu lịch sử cho phép. Nếu Git báo hai nhánh đã phân kỳ, chạy `git status --short --branch` để xác định bạn có commit riêng nào trên `main` trước khi chọn cách gộp. [Tài liệu git pull](https://git-scm.com/docs/git-pull)

## 6. GitHub Actions và GitHub Pages

[pages.yml](.github/workflows/pages.yml) là công thức chạy trên GitHub. Pull request nhắm vào `main` chạy kiểm tra và build. Sau khi có push hoặc merge vào `main`, workflow kiểm tra lại, đóng gói thư mục `dist/` và chạy job xuất bản. Lần bấm **Run workflow** trên `main` cũng có thể tạo bản triển khai.

| Bước trong workflow | Mục đích |
|---|---|
| `npm ci` | Cài các phiên bản đã khóa trong `package-lock.json`. |
| `npm run validate:catalog` | Kiểm tra JSON sản phẩm, ID, thông số và ảnh của cửa hàng. |
| `npm run build` | Tạo trang thật trong `dist/`, gồm danh mục và CMS. |
| `npm run validate:demo` | Kiểm tra riêng tệp JSON và ảnh minh họa. |
| `npm run build -- --config astro.demo.config.mjs --outDir dist/demo` | Tạo bản demo trong `dist/demo/`. Biến `DEMO_PAGES=1` giúp Astro dùng đúng tiền tố URL như `/laptoptranle/demo/`. |
| Upload artifact và deploy | Artifact là gói tệp đã build. Job xuất bản lấy gói `dist/` và đưa lên môi trường `github-pages`. |

### Cài lần đầu và chạy lại

1. Vào **Settings → Pages → Source → GitHub Actions**. Repo đã có workflow riêng, nên tiếp tục với workflow có tên **GitHub Pages**. [Cấu hình nguồn xuất bản](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. Trong **Settings → Environments → github-pages**, kiểm tra quy tắc **Deployment branches and tags** cho phép `main`. Đây là cài đặt riêng với nhánh mặc định. [Cấu hình môi trường triển khai](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
3. Mở **Actions → GitHub Pages → Run workflow**, chọn `main` và xác nhận. [Chạy workflow thủ công](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
4. Xem riêng kết quả **Kiểm tra và build** và **Xuất bản GitHub Pages**. Khi cả hai thành công, lấy URL trong **Settings → Pages → Visit site**.

### Ba đường dẫn của dự án

| Đường dẫn | Mục đích |
|---|---|
| [Trang chủ](https://theanh2810.github.io/laptoptranle/) | Đọc danh mục sản phẩm thật từ bản Pages đã xuất bản. |
| [Trang quản trị](https://theanh2810.github.io/laptoptranle/quan-tri/) | Nhập token và quản lý dữ liệu trên GitHub. |
| [Trang demo](https://theanh2810.github.io/laptoptranle/demo/) | Xem catalog mẫu khi workflow chứa cấu hình demo đã triển khai từ `main`. |

Trên URL GitHub mặc định của dự án, `SITE_BASE` là `/laptoptranle`. Khi gắn domain riêng ở gốc, đặt `SITE_URL` theo domain HTTPS và `SITE_BASE=/` trong repository variables. Demo sẽ nằm ở `/demo/` dưới domain đó. Tên miền được cấu hình trong **Settings → Pages → Custom domain**, sau đó cập nhật DNS theo chỉ dẫn GitHub. [Quản lý domain GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## 7. CMS ghi dữ liệu lên GitHub như thế nào

1. Mở `/quan-tri/` và kết nối bằng **fine-grained personal access token** của tài khoản chủ repo. Chọn **Only select repositories**, chọn `laptoptranle` và đặt ngày hết hạn. [Quản lý token GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token)
2. Cấp **Contents — Read and write** để ghi JSON và ảnh, **Pull requests — Read and write** để gửi và cập nhật pull request, **Actions — Read-only** để đọc trạng thái workflow.
3. Khi bạn bấm **Lưu và xuất bản**, CMS tạo commit chứa dữ liệu và ảnh trên một nhánh `cms/...`, rồi mở pull request vào `main`. GitHub chạy kiểm tra với cùng workflow của dự án.
4. Khi kiểm tra thành công và đáp ứng quy tắc của repo, CMS yêu cầu merge. GitHub Actions build lại từ `main` và xuất bản. CMS chỉ báo **Đã xuất bản** sau khi xác nhận deploy thành công. Nếu quay lại thấy **Kiểm tra xuất bản**, bấm **Tiếp tục** để kiểm tra lần deploy.
5. Giữ token riêng tư và nhập vào ô kết nối của CMS. Khi tải lại trang hoặc ngắt kết nối, CMS bỏ token khỏi phiên hiện tại.

JSON sản phẩm thật nằm tại `data/laptops/`, ảnh thật tại `public/images/laptops/`. Dữ liệu mẫu và ảnh minh họa nằm trong `demo-data/`. Vì CMS ghi cập nhật trực tiếp lên GitHub, máy của bạn nhận các tệp mới sau lần đồng bộ Git kế tiếp.

## 8. Chạy và kiểm tra trên máy trước khi push

Chạy từ thư mục dự án trong PowerShell. Dự án dùng Node.js `22.22.0` theo [tệp .nvmrc](.nvmrc).

| Lệnh | Khi nào dùng |
|---|---|
| `node --version` | Kiểm tra PowerShell đang dùng bản Node nào. |
| `npm ci` | Cài lại đúng phụ thuộc ở lần đầu hoặc khi cần tái tạo `node_modules` theo lockfile. |
| `npm run dev` | Chạy trang thật trên máy và xem thay đổi ngay. Chế độ dev tự xử lý mã khi chạy. |
| `npm run dev:demo` | Chạy danh mục mẫu trên máy để thử lọc, so sánh và bộ xem ảnh. |
| `npm run validate:catalog` | Kiểm tra dữ liệu thật trước khi push. |
| `npm run validate:demo` | Kiểm tra dữ liệu và ảnh mẫu trước khi push. |
| `npm run build` | Tạo bản tĩnh để kiểm tra khả năng build. |
| `npm run preview` | Mở bản tĩnh đã tạo bằng `npm run build`. |

Dùng URL ở dòng **Local** khi chạy dev hoặc preview. Khi cần chạy lại `npm ci`, dừng phiên dev đang mở bằng **Ctrl+C** trong cửa sổ tương ứng để Windows giải phóng các tệp phụ thuộc đang dùng.

## 9. Tra lỗi đã gặp trong dự án

| Dấu hiệu | Nguyên nhân và cách xử lý |
|---|---|
| `src refspec main does not match any` | Nhánh local `main` chưa tồn tại hoặc chưa có commit. Kiểm tra `git branch --show-current` và `git log -1`. Nếu đang ở `master` đã có commit, đổi tên bằng `git branch -m main` rồi push. |
| `Total 0` đi kèm `[new branch] main -> main` | Tạo nhánh thành công. GitHub đã có đối tượng Git cần thiết qua lần push trước. |
| `remote origin already exists` | Repo đã có địa chỉ lưu dưới tên `origin`. Xem `git remote -v`. Khi thật sự cần sửa URL, dùng `git remote set-url origin <URL>`. |
| `non-fast-forward` khi push | Nhánh đích trên GitHub có commit local chưa có. Chạy `git fetch origin` rồi gộp nhánh remote tương ứng vào nhánh local trước khi push lại. Ví dụ đang ở `ver1.1` thì gộp `origin/ver1.1`. |
| Không thấy **Run workflow** | Kiểm tra `.github/workflows/pages.yml` có trên nhánh mặc định và có `workflow_dispatch`. Mở workflow từ tab **Actions** của repo. |
| Build xanh nhưng deploy báo `Branch "main" is not allowed to deploy` | Vào môi trường **github-pages**, sửa quy tắc cho phép `main`, rồi chọn **Re-run jobs → Re-run failed jobs** trên lần chạy bị lỗi. [Chạy lại job lỗi](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) |
| Cảnh báo **Node.js 20 deprecated** trong Actions | Cảnh báo nói về runtime của action được liệt kê trong log. Xem kết quả từng job để biết lần chạy có thành công. Phiên bản Node dùng để build dự án được chỉ định trong `.nvmrc`. |
| `npm ci` báo `EPERM unlink` với `lightningcss...node` | Tiến trình Astro đang giữ tệp trên Windows. Dừng phiên dev và chạy lại `npm ci`. Nếu sau lỗi thấy `astro is not recognized`, hoàn tất cài phụ thuộc rồi chạy lại lệnh dev. |
| `npm` báo `EBADENGINE` với Node `22.14.0` | Kiểm tra `node --version`, chuyển sang Node `22.22.0` rồi chạy lại lệnh. |
| CMS kết nối được nhưng trang chủ chưa hiện sản phẩm | Xem trạng thái **Cập nhật xuất bản** trong CMS, rồi kiểm tra pull request và lần chạy xuất bản trên `main`. Tải lại trang chủ sau khi deploy xanh. |
| Trang `/demo/` trả về 404 | Kiểm tra commit chứa cấu hình build demo đã được merge vào `main` và lần chạy trên `main` có bước **Build trang demo** thành công. Mở URL kèm tiền tố dự án `/laptoptranle/demo/` trên domain GitHub mặc định. |
