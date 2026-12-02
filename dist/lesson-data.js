export const references=[
 {id:'course',title:'Chương 4, mục 3.1',detail:'Slide 26-38, trang PDF 5-7. Phạm vi bài được giao: chức năng IP và định dạng datagram IPv4.',url:'./assets/chuong-4-tang-lien-mang.pdf#page=5'},
 {id:'ip',title:'RFC 791',detail:'§1.2, §2.2, §3.1: mô hình datagram, header và phân mảnh IPv4. Đọc cùng các cập nhật bên dưới.',url:'https://www.rfc-editor.org/rfc/rfc791.html'},
 {id:'router',title:'RFC 1812',detail:'§5.2, §5.3.1: xử lý chuyển tiếp và TTL. Phân biệt gói được chuyển tiếp với gói gửi đến chính router.',url:'https://www.rfc-editor.org/rfc/rfc1812.html#section-5.3.1'},
 {id:'host',title:'RFC 1122',detail:'§3.3.2: tập hợp lại tại đích; phải có thời hạn chờ, hết hạn thì bỏ phần datagram chưa đầy đủ.',url:'https://www.rfc-editor.org/rfc/rfc1122.html#section-3.3.2'},
 {id:'sum',title:'RFC 1071',detail:'Thuật toán Internet checksum: cộng các từ 16 bit theo bù một, gập carry và đảo bit.',url:'https://www.rfc-editor.org/rfc/rfc1071.html'},
 {id:'increment',title:'RFC 1624',detail:'Cập nhật checksum tăng dần khi một trường đổi. Router không nhất thiết phải tính lại từ đầu.',url:'https://www.rfc-editor.org/rfc/rfc1624.html'},
 {id:'id',title:'RFC 6864',detail:'§4: Identification phục vụ phân mảnh. Atomic datagram (DF=1, MF=0, Offset=0) không dùng ID để ghép mảnh.',url:'https://www.rfc-editor.org/rfc/rfc6864.html#section-4'},
 {id:'mtu',title:'RFC 1191',detail:'§1-2: Path MTU là MTU nhỏ nhất trên đường đi; nguồn có thể giảm kích thước gửi theo thông tin phản hồi.',url:'https://www.rfc-editor.org/rfc/rfc1191.html'},
 {id:'frag',title:'RFC 8900',detail:'BCP 230: phân mảnh có thể gây khó khăn khi qua middlebox, bộ lọc và cơ chế ghép mảnh. Hạn chế phụ thuộc vào phân mảnh.',url:'https://www.rfc-editor.org/rfc/rfc8900.html'},
 {id:'dscp',title:'RFC 2474',detail:'Trường DS thay cách diễn giải ToS cũ; DSCP chiếm 6 bit.',url:'https://www.rfc-editor.org/rfc/rfc2474.html'},
 {id:'ecn',title:'RFC 3168',detail:'2 bit ECN trong byte dịch vụ IP dùng cho cơ chế thông báo tắc nghẽn khi được hỗ trợ.',url:'https://www.rfc-editor.org/rfc/rfc3168.html'},
 {id:'iana',title:'IANA / Protocol Numbers',detail:'Bảng đăng ký chính thức của trường Protocol: ví dụ TCP=6, UDP=17; phân biệt protocol number với port.',url:'https://www.iana.org/assignments/protocol-numbers/protocol-numbers.xhtml'},
 {id:'routing',title:'RFC 1812 / Forwarding',detail:'§5.2.4.3: khớp địa chỉ đích và chọn prefix cụ thể nhất trong mô hình chuyển tiếp thông thường.',url:'https://www.rfc-editor.org/rfc/rfc1812.html#section-5.2.4.3'},
 {id:'feedback',title:'RFC 792 / Phản hồi lỗi',detail:'ICMP Time Exceeded 11/0 và Fragmentation Needed 3/4 được minh họa như phản hồi lỗi. Các ngoại lệ gửi ICMP theo RFC 1812 §4.3.2.7; không giảng ICMP riêng.',url:'https://www.rfc-editor.org/rfc/rfc792.html'},
 {id:'docs',title:'RFC 5737',detail:'Các dải 192.0.2.0/24, 198.51.100.0/24 và 203.0.113.0/24 dành cho tài liệu minh họa.',url:'https://www.rfc-editor.org/rfc/rfc5737.html'},
 {id:'architecture',title:'RFC 1958',detail:'§2: nguyên lý kiến trúc, giữ chức năng đầu cuối ở nơi có thể kiểm tra đúng kết quả đầu cuối.',url:'https://www.rfc-editor.org/rfc/rfc1958.html'}
];

// One question per slide; points are revealed before advancing to the next slide.
export const reportSlides=[
  {
    "topic": "Vì sao cần IP?",
    "title": "Làm sao đi qua nhiều mạng?",
    "claim": "Máy tính và máy chủ có thể ở hai mạng khác nhau. Cần một bộ quy tắc mà các mạng cùng hiểu.",
    "kind": "why",
    "lab": "full",
    "points": [
      "Ethernet, Wi-Fi và các liên kết trung gian có cách truyền riêng.",
      "IP cung cấp định dạng datagram chung để dữ liệu được chuyển tiếp xuyên mạng."
    ],
    "notes": "Gợi ý 1 phút. Hỏi: khi mở một trang web ở xa, máy tính có nối trực tiếp tới máy chủ không? Chỉ vào các mạng nằm giữa. Đừng định nghĩa datagram trước khi đặt bài toán.\nSau khi hiện từng bước, chốt: tầng liên kết đi một chặng; IP giúp dữ liệu đi qua các mạng. Lời chuyển: bộ quy tắc này gồm nhiều thứ hơn một địa chỉ.",
    "refs": [
      "course",
      "ip"
    ]
  },
  {
    "topic": "Hiểu đúng khái niệm",
    "title": "Địa chỉ là một phần của IP.",
    "claim": "IP Protocol là bộ quy tắc. IP Address là thông tin địa chỉ được dùng trong bộ quy tắc đó.",
    "kind": "terms",
    "lab": "encapsulation",
    "points": [
      "Header mang địa chỉ và chỉ dẫn; payload là dữ liệu cần chở.",
      "IP datagram = IP header + payload."
    ],
    "notes": "Gợi ý 1 phút. Hỏi: 203.0.113.8 có phải toàn bộ giao thức IP không? Đây là một địa chỉ logic của đầu giao tiếp, không phải căn cước vĩnh viễn của người hay thiết bị.\nGiới thiệu header và payload bằng cùng một gói sẽ dùng suốt bài. Router là thiết bị chuyển tiếp giữa các mạng. Chuyển sang nơi IP nằm trong quá trình đóng gói.",
    "refs": [
      "course",
      "ip"
    ]
  },
  {
    "topic": "Đóng gói",
    "title": "Mỗi tầng giải quyết một câu hỏi.",
    "claim": "IP nhận dữ liệu từ tầng trên, thêm header và nhờ tầng liên kết truyền qua chặng hiện tại.",
    "kind": "layers",
    "lab": "encapsulation",
    "points": [
      "Tầng giao vận có port; trường Protocol trong IP chỉ loại giao thức payload.",
      "IP không cần hiểu nội dung HTTP để chuyển tiếp."
    ],
    "notes": "Gợi ý 1 phút. Mở lab Đóng gói ngay trong slide, chọn từng tầng. Ứng dụng: dữ liệu có ý nghĩa gì? Giao vận: giao cho điểm cuối ứng dụng nào? Internet: đưa về phía IP đích ra sao? Liên kết: đi chặng hiện tại bằng cách nào?\nĐừng nói 3.980 B chỉ là dữ liệu ứng dụng: IP payload có thể chứa cả TCP header và dữ liệu ứng dụng. Trailer tầng liên kết phụ thuộc công nghệ.",
    "refs": [
      "ip",
      "iana"
    ]
  },
  {
    "topic": "Gói tin xuyên suốt",
    "title": "Tạo một datagram 4.000 byte.",
    "claim": "A thêm IP header 20 B vào payload 3.980 B. Mỗi datagram tự mang thông tin cần để được xử lý.",
    "kind": "packet",
    "lab": "header",
    "points": [
      "Source 192.0.2.10; Destination 203.0.113.8.",
      "TTL ban đầu 4; Protocol 6; ID 0x4A21; DF=0."
    ],
    "notes": "Gợi ý 1 phút. Hỏi: 4.000 B là payload hay cả gói? Cả gói, nên dữ liệu IP mang theo là 3.980 B. Header không vẽ đúng tỷ lệ trong hình bao chứa; nhãn kích thước là giá trị thật.\nCác địa chỉ dùng trong tài liệu minh họa, không gửi lưu lượng thật. Từ đây mọi cơ chế đều áp dụng lên cùng ví dụ này.",
    "refs": [
      "course",
      "ip",
      "docs"
    ]
  },
  {
    "topic": "Quyết định tại router",
    "title": "Router chọn chặng kế bằng IP đích.",
    "claim": "Destination là đích cuối. Next hop là router kế tiếp được chọn từ bảng chuyển tiếp.",
    "kind": "forwarding",
    "lab": "forwarding",
    "points": [
      "203.0.113.8 khớp 203.0.113.0/24: R1 chọn R2.",
      "Frame mới gửi đến next hop; IP đích trong ví dụ không NAT vẫn là B."
    ],
    "notes": "Gợi ý 1,5 phút. Mở lab, đổi đích sang 198.51.100.8 và chỉ vào dòng bảng thay đổi. Hỏi: tại sao IP đích vẫn là B nhưng frame lại gửi đến R1? L2 giao một chặng; L3 giữ địa chỉ hai đầu.\nBảng này có sẵn. Không đi sang OSPF/BGP. Nếu cần phản biện, bật ví dụ prefix dài nhất và tuyến mặc định. Ví dụ rẽ nhánh riêng với tuyến thẳng A–B ở lab TTL.",
    "refs": [
      "router",
      "routing"
    ]
  },
  {
    "topic": "Giới hạn hành trình",
    "title": "TTL chặn gói chạy vòng.",
    "claim": "Router giảm TTL khi chuyển tiếp. TTL đầu vào 1 thì không được gửi packet sang hop tiếp theo.",
    "kind": "ttl",
    "lab": "ttl",
    "points": [
      "Ví dụ bình thường: TTL 4 qua ba router còn 1 tại B.",
      "Vòng lặp vẫn kết thúc bằng loại bỏ; IP không tự tăng TTL hay gửi lại."
    ],
    "notes": "Gợi ý 1,5 phút. Hỏi: nếu bảng đường đi sai và R3 gửi ngược về R1, gói tồn tại tới bao giờ? Mở chế độ Vòng lặp rồi bấm từng chặng; dừng ở bước TTL cạn.\nChỉ ra phản hồi ICMP 11/0 khi đủ điều kiện. Không biến thành bài ICMP. Gói có TTL=1 gửi đến chính router không bị loại chỉ vì giá trị đó; ở đây đều cần chuyển tiếp. MAC đổi từng liên kết, IP hai đầu giữ nguyên trong ví dụ không NAT.",
    "refs": [
      "router",
      "feedback"
    ]
  },
  {
    "topic": "Giới hạn dịch vụ",
    "title": "IP gửi từng datagram độc lập.",
    "claim": "IP không thiết lập phiên trước khi gửi và không cam kết giao hàng, thứ tự hay tự truyền lại.",
    "kind": "delivery",
    "lab": "delivery",
    "points": [
      "Có thể nhận 1, 3, 2, 5: datagram 4 mất, 3 tới trước 2.",
      "Nếu ứng dụng cần khôi phục, cơ chế phù hợp phải nằm ở tầng trên."
    ],
    "notes": "Gợi ý 1 phút. Chọn tình huống sai thứ tự và mất gói, nhận từng datagram rồi hỏi IP có vi phạm cam kết không. Không: best effort không đưa ra các đảm bảo này.\nCác số là nhãn để theo dõi, không phải số thứ tự chung do IP cung cấp. Đây là nhiều datagram độc lập, không phải các fragment của một datagram. Router vẫn có bảng, hàng đợi và cấu hình.",
    "refs": [
      "ip",
      "architecture"
    ]
  },
  {
    "topic": "Bản đồ header",
    "title": "Mỗi nhóm trường giải quyết một việc.",
    "claim": "Header có ranh giới bit chính xác; hiểu nhiệm vụ từng nhóm giúp đọc nó thay vì học thuộc một danh sách.",
    "kind": "header",
    "lab": "header",
    "points": [
      "Định dạng, địa chỉ, hành trình và xử lý payload có vai trò khác nhau.",
      "Identification, Flags và Offset sẽ dùng khi chia và ghép mảnh."
    ],
    "notes": "Gợi ý 1 phút. Chỉ hàng đầu: 4+4+8+16=32 bit. Chọn các nhóm trong lab để thấy vị trí vẫn không đổi.\nNhắc byte dịch vụ hiện là DSCP 6 bit + ECN 2 bit; ToS trong slide môn học là cách diễn giải trước đây. DSCP không tự bảo đảm giao hàng. Source/Destination 32 bit; Protocol không phải port.",
    "refs": [
      "course",
      "ip",
      "dscp",
      "ecn"
    ]
  },
  {
    "topic": "Đọc tới từng bit",
    "title": "0x45 chứa Version 4 và IHL 5.",
    "claim": "Một byte đầu tiên có hai trường 4 bit. IHL đo độ dài header theo đơn vị 4 byte.",
    "kind": "bits",
    "lab": "header",
    "points": [
      "0100 là Version 4; 0101 là IHL 5.",
      "IHL 5 × 4 = 20 B; IHL 6 thì header dài 24 B."
    ],
    "notes": "Gợi ý 1 phút. Mở Header Explorer, bấm Version rồi IHL để nhìn hai nửa byte. Kéo IHL từ 5 sang 6 và hỏi payload bắt đầu ở byte nào.\nĐây là header thí nghiệm riêng, options/padding và checksum đều cập nhật. Các lab hành trình tiếp tục dùng IHL 5. Có thể xem Flags/Offset chia 16 bit hoặc DSCP/ECN chia một byte.",
    "refs": [
      "course",
      "ip"
    ]
  },
  {
    "topic": "Phát hiện lỗi",
    "title": "Header đổi, checksum cần cập nhật.",
    "claim": "IPv4 Header Checksum chỉ kiểm tra header; nó không kiểm tra payload hoặc xác thực người gửi.",
    "kind": "checksum",
    "lab": "checksum",
    "points": [
      "Giảm TTL và cập nhật checksum: vẫn hợp lệ.",
      "Sửa một bit header, giữ checksum cũ: lỗi. Sửa riêng payload: header vẫn hợp lệ."
    ],
    "notes": "Gợi ý 1,5 phút. Mở so sánh Trước/Sau. Đổi lần lượt ba tình huống, chỉ byte TTL và hai byte checksum. Hỏi: payload đổi mà phép kiểm tra vẫn qua thì có mâu thuẫn không? Không, vì ngoài phạm vi header.\nChecksum không phát hiện mọi kiểu lỗi, không phải mật mã. Không suy ra checksum TCP/UDP hợp lệ. Phép cộng bù một đặt trong phần chi tiết; nếu chỉ có 15 phút, không trình bày toàn bộ phép cộng.",
    "refs": [
      "sum",
      "increment",
      "router"
    ]
  },
  {
    "topic": "Giới hạn liên kết",
    "title": "4.000 B không vừa MTU 1.500 B.",
    "claim": "MTU giới hạn số byte của IP packet trên liên kết, gồm IP header. Tốc độ truyền là một đại lượng khác.",
    "kind": "mtu",
    "lab": "fragment",
    "points": [
      "Liên kết 9.000 B cho datagram đi nguyên vẹn; liên kết 1.500 B thì không.",
      "DF=0 cho phép IPv4 chia; DF=1 thì không được chia để vượt qua giới hạn."
    ],
    "notes": "Gợi ý 1 phút. Dừng trước khi hiện đáp án và hỏi cả lớp datagram có đi nguyên vẹn không. Đổi MTU trong lab từ 9000 xuống 1500.\nMTU không phải Mbps, cũng không phải toàn bộ kích thước frame Ethernet. Với DF=1, trong unicast đủ điều kiện router loại bỏ và gửi ICMP 3/4, có thể báo next-hop MTU. Chỉ liên hệ ngắn với PMTUD.",
    "refs": [
      "course",
      "mtu",
      "feedback"
    ]
  },
  {
    "topic": "Phân mảnh",
    "title": "Mỗi mảnh có IP header riêng.",
    "claim": "Chia 3.980 B payload thành các phần vừa MTU; header của từng fragment mô tả vị trí của phần đó.",
    "kind": "fragments",
    "lab": "fragment",
    "points": [
      "Mảnh trước mảnh cuối: ⌊(1500 − 20) / 8⌋ × 8 = 1480 B payload.",
      "Ba mảnh: Total 1500 / 1500 / 1040; Offset 0 / 185 / 370; MF 1 / 1 / 0.",
      "Payload vẫn 3.980 B; tổng byte IP thành 4.040 B, tăng 40 B header."
    ],
    "notes": "Gợi ý 2 phút. Tiến từng bước: datagram, giới hạn MTU, ba phần payload, cuối cùng bảng số. Offset không tính header và dùng đơn vị 8 B. F2 bắt đầu byte 1480 nên offset 185; F3 bắt đầu 2960 nên offset 370.\nMỗi mảnh mang IP header. Source, Destination, Protocol, ID giữ cùng nhóm; Total Length, MF, Offset và checksum được cập nhật. Không nói header các mảnh giống nhau hoàn toàn. Các thanh trong lab có tỷ lệ thực.",
    "refs": [
      "course",
      "ip"
    ]
  },
  {
    "topic": "Tập hợp tại đích",
    "title": "Ghép bằng vị trí, không bằng thứ tự đến.",
    "claim": "Đích chỉ giao payload sau khi có đủ toàn bộ các byte cần thiết.",
    "kind": "reassembly",
    "lab": "fragment",
    "points": [
      "F3 đến trước: có điểm cuối nhưng mới nhận 1.020 B.",
      "Thêm F1: 2.500 B; thiếu khoảng byte của F2.",
      "Thêm F2: đủ 3.980 B. Nhận lặp một fragment không được tính thêm byte."
    ],
    "notes": "Gợi ý 2 phút. Mở lab, xóa buffer và nhấn Nhận F3, Nhận F1, Nhận F2. Trước bước cuối hỏi MF=0 đã đủ để giao chưa. Hãy nhấn lại một mảnh để thấy tổng byte không tăng.\nĐích dùng Source, Destination, Protocol và Identification để liên hệ mảnh; Offset đặt vị trí. Thiếu mảnh thì không giao payload thiếu. Giả lập timeout hủy buffer; timeout ghép khác TTL khi chuyển tiếp.",
    "refs": [
      "host",
      "id"
    ]
  },
  {
    "topic": "Mô phỏng tổng hợp",
    "title": "Nối các cơ chế thành một hành trình.",
    "claim": "Cùng datagram 4.000 B đi từ A, qua R1/R2/R3, được ghép đủ tại B rồi giao payload lên trên.",
    "kind": "full",
    "lab": "full",
    "points": [
      "R1 kiểm tra, tra đường, TTL 4 → 3 và cập nhật checksum.",
      "R2 gặp MTU 1500: TTL xuống 2, chia ba fragment.",
      "R3 chuyển từng fragment với TTL 1; không ghép ở router.",
      "B nhận đủ các khoảng byte rồi mới giao 3.980 B cho Protocol 6."
    ],
    "notes": "Gợi ý 2 phút. Mở lab ngay trong slide, chạy từng bước bằng tay. Mời người nghe nói trước trường nào sắp đổi rồi mới bấm tiếp.\nSau hành trình thành công, chọn một nhánh lỗi phù hợp câu hỏi: TTL, DF, header lỗi, sai thứ tự hoặc mất F2. Hành trình lỗi không được giao payload. TTL hiển thị tại B thuộc từng fragment; không suy diễn TTL của header nội bộ được dựng sau reassembly.",
    "refs": [
      "router",
      "ip",
      "host"
    ]
  },
  {
    "topic": "Tổng kết bằng lập luận",
    "title": "Hãy tự kể lại hành trình IP.",
    "claim": "Hiểu IP là giải thích được mỗi lần xử lý gói tin, cùng điều kiện và giới hạn của nó.",
    "kind": "summary",
    "lab": "full",
    "points": [
      "Nguồn: đóng gói header và payload; địa chỉ chỉ là một phần của giao thức.",
      "Router: kiểm tra, chọn next hop, giảm TTL; chia mảnh khi cần và được phép.",
      "Đích: ghép đủ rồi giao lên trên. IP không tự truyền lại hay bảo đảm thứ tự."
    ],
    "notes": "Gợi ý 1 phút. Đóng lab và mời người nghe kể lại mà không nhìn thông số. Hỏi một câu phản biện: tại sao checksum header hợp lệ vẫn chưa chứng minh payload nguyên vẹn?\nGiả định: IPv4 unicast, không NAT/tunnel/options; các mảnh không chồng lấn; ba router; ví dụ dùng địa chỉ tài liệu. Nếu có 20 phút, còn khoảng một phút để hỏi đáp. Nếu có 15 phút, rút phần checksum và các nhánh lỗi nâng cao, giữ hành trình chính.",
    "refs": [
      "course",
      "router",
      "host"
    ]
  }
];
