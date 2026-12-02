# IP Atlas: đối chiếu review và thay đổi

Nguồn: `IP-Atlas-Review copy 5.md` do người dùng cung cấp. Phạm vi: IP/IPv4, mục 3.1 trong tài liệu môn học. Giữ phong cách đang có và URL của các mục cũ.

## P0

| Đề xuất | Thực hiện |
| --- | --- |
| Why IP ở mở đầu | Câu hỏi dữ liệu đi qua nhiều mạng; CTA Bắt đầu bài học. |
| Protocol, Address, Header, Datagram | Giải thích ngay phần bản chất, trước các thông số. |
| Forwarding table | Đổi đích chọn R2/R3; ví dụ prefix cụ thể hơn và tuyến mặc định là tùy chọn. |
| Lab trong slide | Overlay dùng cùng DOM node với Reading Mode; giữ slide/reveal; reset riêng; bàn phím không xung đột. |
| Full Datagram Journey | Tạo dữ liệu, đóng gói, R1 forwarding, R2 fragmentation, R3 forwarding từng mảnh, B nhận và ghép đủ, giao lên trên. Có bảy kịch bản. |

## P1

| Đề xuất | Thực hiện |
| --- | --- |
| Frame từng hop | Source/Destination MAC minh họa theo liên kết Ethernet; IP hai đầu giữ nguyên trong giả định không NAT. |
| Best effort | Năm datagram độc lập, nhận từng lần; sai thứ tự và mất gói. |
| Nhóm header | Năm nhóm có nhãn và vạch màu chức năng; vị trí/số bit không đổi. |
| Bit inspector | Version/IHL 4+4; DSCP/ECN 6+2; Flags/Offset 3+13; IHL 5–15; ba hệ biểu diễn. |
| Routing loop | R1–R2–R3–R1, TTL tùy chỉnh; dừng tại router làm TTL cạn. |
| ICMP minh họa | 11/0 cho TTL, 3/4 cho DF và MTU, kèm điều kiện. Header checksum lỗi bị loại im lặng, không tạo phản hồi lỗi sai. |
| Checksum trước/sau | Hai header thực, tô đúng byte đổi; phạm vi riêng của checksum IPv4 được nói rõ. |
| Fragment range/overhead | Tỷ lệ byte thực, range, Offset, MF, Total, checksum; ví dụ 4.040 B với 40 B header tăng thêm. |
| Buffer ghép | Nhận F3/F1/F2 từng lần, nhận lại không tăng byte, mất F2, timeout hủy buffer. |
| Reveal và 15 slide | Điều hướng hai cấp: bước và slide. Kịch bản theo đúng vòng đời datagram. |
| Mapping lab | `lab` khai báo tường minh trong từng slide, không dùng nhánh mặc định suy đoán. |

## Quyết định kỹ thuật và giới hạn

- `ip-core.js` là nơi tính header, checksum, fragmentation, prefix matching, coverage khi ghép và snapshot hành trình. Không có phiên bản phép tính riêng cho slide.
- Mô phỏng header có options/padding riêng để minh họa IHL. Hành trình tổng hợp dùng header 20 B, không options và không chia lại mảnh; không giả vờ xử lý những trường hợp ngoài giả định.
- Vòng lặp tổng hợp dùng MTU 9.000 B để cô lập TTL; các kịch bản tuyến A–B dùng MTU 1.500 B ở R2–R3. Nhãn topology đồng bộ với kịch bản.
- TTL 0 là kết quả quyết định loại bỏ, không có packet TTL 0 được gửi sang router kế. Với lỗi TTL, header và checksum đầu vào được giữ để đối chiếu.
- Thời hạn ghép là một sự kiện do người học kích hoạt; không gán số giây cố định cho mọi hệ điều hành.
- Đã sửa thêm trường hợp biên: mảnh cuối có thể dùng toàn bộ phần MTU còn lại, không bắt buộc payload cuối chia hết cho 8.
- Bộ mục cũ được giữ; Why/What/Create nhóm ở đầu bài, dịch vụ IP đặt sau forwarding, bổ sung mục trọn hành trình trước phần phản biện.

## P2 và đánh giá với người thật

Giữ ghi chú N cùng lời dẫn có thời lượng. Presenter View hai cửa sổ, ảnh Wireshark thực tế và phụ lục IPv6 là các đề xuất nâng cao, chưa thêm trong đợt này để ưu tiên đầy đủ IP và các mô phỏng P0/P1. Các byte header trên web được tính thật, không trình bày như ảnh capture mạng thực.

Kiểm tra bằng trình duyệt ở độ phân giải 1280×720, 1920×1080 và các cỡ mobile; đây không phải kiểm tra bằng máy chiếu vật lý. Chưa tổ chức thử nghiệm khả năng giải thích lại với người học mới; không tuyên bố hiệu quả truyền đạt đã được kiểm định.
