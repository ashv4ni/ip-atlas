# IP Atlas: phân tích kỹ thuật IPv4

Bản web và **15 slide có sơ đồ, dẫn nguồn, ghi chú thuyết trình** cho mục 3.1, slide 26-38 của “Chương 4 - Tầng liên mạng”. Nội dung chỉ tập trung IP; các nguồn bổ sung làm rõ cơ chế và bối cảnh triển khai.

## Mở bài và trình chiếu

Web công khai: https://ashv4ni.github.io/ip-atlas/.

Trang cục bộ: http://localhost:5173. Chạy `docker compose up -d`; dừng `docker compose down`. Hoặc `python3 -m http.server 5173 --directory dist`.

Chọn **Slide báo cáo**. Phím trái/phải hiện hoặc ẩn từng bước, rồi mới chuyển slide. PageUp/PageDown chuyển slide trực tiếp; Home/End về đầu/cuối; N bật/tắt ghi chú; Esc thoát. **Hiện tất cả** mở toàn bộ bước của slide hiện tại. **Mở thí nghiệm** mở lab trong một dialog nằm trên slide, giữ nguyên slide index và bước reveal. Esc đóng lab và trở lại đúng vị trí. Slider và ô chọn trong lab không điều khiển slide.

## Xuất bản lên GitHub Pages

Website không cần backend, cài dependency hay bước build. Thư mục `dist/` chứa toàn bộ web, 15 slide, font và tài liệu tham khảo. Các đường dẫn tài nguyên là tương đối nên dùng được khi GitHub Pages phục vụ dưới đường dẫn repository.

Để triển khai bằng GitHub CLI, chạy `bash deploy-github.sh` trong terminal máy của bạn. Script dùng tài khoản đăng nhập trong `gh`, tạo repository công khai `ip-atlas`, commit và push mã nguồn, bật Pages, chạy workflow và chờ kết quả. Nếu cần đăng nhập, `gh` sẽ hướng dẫn xác thực qua trình duyệt. Có thể truyền tên repository khác: `bash deploy-github.sh ip-atlas-report`.

Script chỉ cấu hình Git trong thư mục dự án, giữ danh tính Git có sẵn và không ghi token vào repository. Nếu gặp remote khác hoặc repository trùng tên chưa được liên kết, script dừng để tránh đẩy mã nguồn vào sai nơi.

Workflow `.github/workflows/deploy-pages.yml` kiểm tra JavaScript và các phép tính IPv4, sau đó xuất bản **chỉ thư mục `dist/`** khi có push vào `main`. Không cần tạo hoặc lưu token trong repository.

1. Đưa mã nguồn lên một repository GitHub, nhánh `main`.
2. Trong repository, mở **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Mở **Actions → Deploy IP Atlas to GitHub Pages → Run workflow**, chọn `main` và chạy. Những lần push tiếp theo sẽ tự triển khai.

Sau khi workflow thành công, lấy địa chỉ website tại **Settings → Pages** hoặc liên kết của deployment **github-pages** trong tab Actions. Trạng thái chạy cục bộ không xác nhận website đã được xuất bản.

Tham khảo: [hướng dẫn workflow GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Nội dung được kiểm chứng

- Một datagram mẫu: 4000 B, header 20 B, payload 3980 B, TTL 4, Protocol 6, ID 0x4A21. Source 192.0.2.10, Destination 203.0.113.8.
- Thí nghiệm chuyển tiếp dùng liên kết MTU 9000 B để tách riêng tác động TTL; thí nghiệm phân mảnh hạ MTU.
- Byte header và checksum là phép tính thực. Có tình huống sửa header không cập nhật checksum, sửa payload và cập nhật checksum sau khi giảm TTL.
- Phân mảnh bảo toàn payload, tính đúng đơn vị offset và header tăng thêm. Ghép mảnh mô phỏng đến sai thứ tự, thiếu mảnh và hết hạn chờ.
- Những giả định được nói rõ: unicast, không NAT/tunnel/source route, không options, không mảnh chồng lấn. Không có gói tin thật được gửi ra mạng.

## Cơ sở nghiên cứu

Nguồn gốc là PDF đi kèm. Đã đối chiếu RFC 791, 1812, 1122, 1071, 1624, 6864, 1191, 8900, 2474, 3168 và 1958, bổ sung RFC 792, RFC 5737, cùng bảng Protocol Numbers của IANA. Vai trò, liên kết và đoạn liên quan của từng nguồn nằm trong `dist/lesson-data.js`, được hiển thị ở mục **Nguồn tham khảo** và trên từng slide.

Các điểm làm rõ: TTL khi forwarding; checksum chỉ kiểm tra header; cập nhật checksum tăng dần; ý nghĩa IPv4 Identification theo RFC 6864; thời hạn ghép khác TTL; ToS cũ và DSCP/ECN; khả năng phân mảnh khác khuyến nghị tránh phụ thuộc vào phân mảnh. Không biến phần mở rộng thành bài báo cáo về giao thức khác.

## Kiểm tra

`npm run check` kiểm tra JavaScript, 135 tổ hợp phân mảnh, vector chuẩn checksum RFC 1071, 255 giá trị TTL và header bị sửa.

`python3 -m pytest tests/test_browser.py -q` kiểm tra giao diện, các thí nghiệm, phạm vi IP, 15 slide, ghi chú, bàn phím, lưu quiz, 5 cỡ màn hình và axe ở hai theme. Cần pytest, Playwright, Chromium. Axe tùy chọn đọc `/tmp/ip-axe.min.js`; nếu thiếu sẽ báo bỏ qua kiểm tra tương ứng.

Font Manrope và Tabler Icons lưu cục bộ, có giấy phép trong assets. Theme theo hệ thống hoặc lựa chọn đã lưu. Hỗ trợ reduced motion. Website triển khai bằng GitHub Pages, tự cập nhật khi push vào `main`.

## Giao diện theo trang tham chiếu

Tham chiếu: https://www.anthropic.com/claude-fable-and-mythos-5-2. Phần mở đầu tối với serif lớn, tuyến datagram hình cung và mục lục nét chấm; bài viết chuyển sang nền giấy, cột đọc hẹp và hình minh họa kỹ thuật mở rộng. Mục lục bên trái theo dõi vị trí đọc, ẩn trên di động. Slide dùng cùng hệ chữ và palette.

Font Source Serif 4 được tự lưu cục bộ, hỗ trợ tiếng Việt và có giấy phép OFL trong assets. Không sử dụng font độc quyền hay logo Anthropic. Giao diện bài viết mặc định sáng; lựa chọn tối của người dùng được lưu riêng cho thiết kế này. Các RFC nền tảng được giữ; cải tiến mô phỏng theo review được mô tả bên dưới.


## Cải tiến theo review

Đối chiếu chi tiết ở [REVIEW-CHANGES.md](REVIEW-CHANGES.md). Giữ bìa tối, Source Serif 4, nền giấy, mục lục bên và palette hiện tại. Các màu dịu trong sơ đồ header chỉ mã hóa nhóm chức năng.

- Bảng chuyển tiếp đổi theo IP đích, có ví dụ prefix dài nhất và default route tùy chọn.
- TTL có vòng lặp; frame Ethernet minh họa địa chỉ MAC từng liên kết và IP hai đầu.
- Best effort nhận từng datagram trong nhóm năm gói độc lập.
- Header Explorer đọc tới bit, có IHL 5–15, Hex/Binary/Decimal và ví dụ Flags/Offset F2. Đây là bản header riêng; checksum và options/padding cập nhật khi IHL đổi.
- Checksum so sánh Trước/Sau và đánh dấu các byte thực sự thay đổi.
- Fragment dùng tỷ lệ thật, byte range, header từng mảnh và overhead. Buffer nhận từng fragment, không đếm trùng, có mất mảnh và sự kiện timeout.
- Full Datagram Journey có bảy kịch bản; Back/Next/Play/Pause/Reset dùng các snapshot sinh từ logic IP thật trong `dist/ip-core.js`.
- `dist/labs.js` khởi tạo mỗi lab một lần. Trình chiếu di chuyển chính DOM node vào overlay rồi trả lại bài đọc, không nhân bản phép tính hoặc ID.
- 15 slide có các bước reveal và lời dẫn gợi ý 20 phút. Nếu báo cáo 15 phút, lược phần cộng checksum và các nhánh lỗi nâng cao.

`npm run check` bao gồm cả state machine, ghép mảnh trùng/sai thứ tự, prefix matching, IHL và các nhánh lỗi. Kiểm tra trình duyệt bao gồm viewport máy chiếu 1280×720 và 1920×1080, lab overlay và thao tác bàn phím. Chưa thay thế việc thử với người học thật hoặc máy chiếu vật lý.
