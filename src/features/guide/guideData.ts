import { ROUTES } from "@/config/routes";

export type GuideTopicId =
  | "shopping"
  | "device-app"
  | "commission"
  | "subscription"
  | "warranty";

export interface GuideStep {
  number: string;
  title: string;
  summary: string;
  /** Các nhãn nút/mục thật trên giao diện để người dùng đối chiếu nhanh. */
  uiLabels?: string[];
  note?: string;
}

export interface GuideTopic {
  id: GuideTopicId;
  shortLabel: string;
  title: string;
  subtitle: string;
  estimatedTime: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  steps: GuideStep[];
  tips: string[];
  keywords: string[];
}

export interface ContextualPageGuide {
  /** ID topic tương ứng trên /guide để bấm "Xem hướng dẫn đầy đủ". */
  topicId: GuideTopicId;
  pageBadge: string;
  title: string;
  subtitle: string;
  quickSteps: Array<{
    title: string;
    detail: string;
    uiLabel?: string;
  }>;
  tips: string[];
  quickLinks: Array<{ label: string; href: string }>;
}

export const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: "shopping",
    shortLabel: "Mua sắm & QR",
    title: "Mua sắm thiết bị LED, Nhân vật & Thanh toán VietQR",
    subtitle:
      "Tìm đúng mẫu bảng LED, nhân vật Pixel Art hoặc Bundle tiết kiệm, thanh toán tự động qua VietQR và theo dõi giao hàng.",
    estimatedTime: "2–3 phút",
    primaryCta: { label: "Mở Cửa hàng", href: ROUTES.products },
    secondaryCta: { label: "Xem Lịch sử đơn mua", href: ROUTES.profile.orders },
    steps: [
      {
        number: "01",
        title: "Chọn sản phẩm trên Cửa hàng",
        summary:
          "Dùng bộ lọc theo danh mục (Thiết bị LED, Nhân vật, Gói sản phẩm / Bundle, Gói hội viên), khoảng giá và thẻ phân loại. Các nhân vật bạn đã sở hữu sẽ hiện nhãn Đã sở hữu và khóa nút thêm lại để tránh mua trùng.",
        uiLabels: ["Cửa hàng", "Bộ lọc", "Thêm vào giỏ hàng"],
        note: "Với Bundle có kèm nhân vật bạn đã mua lẻ trước đó, hệ thống tự động trừ phần tiền nhân vật đã sở hữu theo tỉ lệ ưu đãi.",
      },
      {
        number: "02",
        title: "Kiểm tra Giỏ hàng & chuyển sang Thanh toán",
        summary:
          "Mở biểu tượng Giỏ hàng ở góc trên bên phải để kiểm tra số lượng và tổng tiền. Bấm Tiến hành thanh toán; nếu đơn có bảng LED phần cứng, bạn cần chọn hoặc thêm mới địa chỉ nhận hàng để tính phí giao Ahamove.",
        uiLabels: ["Giỏ hàng", "Tiến hành thanh toán", "Thêm địa chỉ"],
        note: "Đơn chỉ gồm Nhân vật số hoặc Gói hội viên không cần địa chỉ giao hàng và hoàn toàn miễn phí vận chuyển.",
      },
      {
        number: "03",
        title: "Quét mã VietQR để thanh toán tự động",
        summary:
          "Mở ứng dụng ngân hàng và quét mã QR SePay hiển thị trên màn hình (giữ nguyên nội dung chuyển khoản và số tiền). Sau khi chuyển khoản, giữ trang mở vài giây để hệ thống tự động xác nhận giao dịch.",
        uiLabels: ["Mã VietQR", "Tự động xác nhận"],
        note: "Mỗi phiên thanh toán có đồng hồ đếm ngược; nếu hết hạn chưa thanh toán, đơn hàng sẽ tự hủy để bạn đặt lại.",
      },
      {
        number: "04",
        title: "Nhận vật phẩm số ngay & theo dõi giao bảng LED",
        summary:
          "Nhân vật Pixel Art sẽ xuất hiện ngay trong Thư viện nhân vật, còn Gói hội viên sẽ kích hoạt tức thì. Với bảng LED phần cứng, bạn theo dõi trạng thái xử lý và vận chuyển Ahamove tại Lịch sử đơn mua.",
        uiLabels: ["Lịch sử đơn mua", "Thư viện nhân vật"],
      },
    ],
    tips: [
      "Nếu đã chuyển khoản nhưng trang chưa kịp cập nhật, kiểm tra lại trong Lịch sử đơn mua sau 1–2 phút trước khi đặt lại.",
      "Bạn có thể lưu nhiều địa chỉ giao hàng và chọn 1 địa chỉ Mặc định trong mục Tài khoản của tôi.",
    ],
    keywords: [
      "mua hàng",
      "giỏ hàng",
      "thanh toán",
      "vietqr",
      "sepay",
      "bundle",
      "ahamove",
      "giao hàng",
      "đơn hàng",
      "cửa hàng",
    ],
  },
  {
    id: "device-app",
    shortLabel: "App & Bảng LED",
    title: "Kích hoạt bảng LED & chiếu nội dung trên App Mobile",
    subtitle:
      "Gắn thiết bị LED vào tài khoản bằng mã QR nhà máy, kết nối Bluetooth (BLE) và đồng bộ nhân vật, ảnh DIY hoặc chữ chạy lên kính xe.",
    estimatedTime: "3–5 phút",
    primaryCta: { label: "Mở Thư viện nhân vật", href: ROUTES.profile.gallery },
    secondaryCta: { label: "Xem Bảo hành thiết bị", href: ROUTES.profile.warranty },
    steps: [
      {
        number: "01",
        title: "Đăng nhập cùng tài khoản trên ứng dụng Lumintra Mobile",
        summary:
          "Tải và mở ứng dụng Lumintra trên điện thoại Android, sau đó đăng nhập bằng đúng tài khoản Email hoặc Google đã mua hàng trên Web để đồng bộ toàn bộ nhân vật, gói hội viên và thiết bị của bạn.",
        uiLabels: ["Đăng nhập", "Đồng bộ tài khoản"],
      },
      {
        number: "02",
        title: "Quét mã QR nhà máy để gắn thiết bị & kích hoạt bảo hành",
        summary:
          "Cấp nguồn 5V USB-C cho bảng LED. Trên App, vào mục Thêm thiết bị và quét tem QR dán trên thiết bị. Thiết bị sẽ được liên kết vĩnh viễn vào tài khoản của bạn và bắt đầu tính thời hạn bảo hành chính hãng.",
        uiLabels: ["Thêm thiết bị", "Quét mã QR"],
        note: "Bạn có thể bật công tắc Tự động kết nối Bluetooth ngay trên màn hình quét để kết nối liền sau khi xác nhận.",
      },
      {
        number: "03",
        title: "Kết nối Bluetooth (BLE) với bảng LED",
        summary:
          "Đảm bảo đã bật Bluetooth (và quyền Thiết bị ở gần / Vị trí trên Android). Từ Trang chủ hoặc Danh sách LED, chọn thiết bị đã gắn và bấm Kết nối. Việc điều khiển qua BLE hoạt động trực tiếp, không cần Internet.",
        uiLabels: ["Danh sách LED", "Kết nối Bluetooth"],
      },
      {
        number: "04",
        title: "Chiếu Nhân vật, tự vẽ Pixel DIY, Chạy chữ & Hiệu ứng",
        summary:
          "Trong ứng dụng, bạn có thể mở Kho ảnh để chiếu ngay nhân vật đã mua hoặc bản thiết kế riêng, vào Thiết kế để tự vẽ Pixel Art, vào Mẫu chữ để chiếu chữ chạy/nhấp nháy, hoặc dùng Tín hiệu xe (CAN) và Ra lệnh giọng nói.",
        uiLabels: ["Kho ảnh", "Thiết kế", "Mẫu chữ", "Tín hiệu xe", "Giọng nói"],
      },
    ],
    tips: [
      "Khi có bản cập nhật Firmware mới cho mẫu LED, ứng dụng sẽ thông báo tự động để bạn cập nhật qua OTA ngay trong mục Thông tin thiết bị.",
      "Đừng tháo nguồn bảng LED trong lúc đang cập nhật Firmware OTA để tránh gián đoạn quá trình nạp.",
    ],
    keywords: [
      "mobile",
      "app",
      "bluetooth",
      "ble",
      "qr",
      "kết nối",
      "bảng led",
      "chiếu ảnh",
      "diy",
      "chạy chữ",
      "firmware",
      "ota",
    ],
  },
  {
    id: "commission",
    shortLabel: "Thiết kế riêng",
    title: "Đặt thiết kế nhân vật riêng (Commission)",
    subtitle:
      "Đặt họa sĩ của Lumintra vẽ nhân vật Pixel Art độc quyền theo ý tưởng của bạn, trao đổi trực tiếp và nhận tác phẩm về Thư viện.",
    estimatedTime: "3–4 phút",
    primaryCta: { label: "Tạo yêu cầu thiết kế", href: ROUTES.newCommission },
    secondaryCta: { label: "Mở Hộp thư tin nhắn", href: ROUTES.messages },
    steps: [
      {
        number: "01",
        title: "Chọn gói & mô tả ý tưởng thiết kế",
        summary:
          "Vào mục Thiết kế riêng trên thanh điều hướng, chọn Gói có sẵn hoặc Gói Tùy chỉnh (chọn kích thước ma trận LED, ảnh tĩnh hay hoạt ảnh nhiều khung hình). Nhập tiêu đề, mô tả chi tiết và đính kèm ảnh tham khảo để họa sĩ hiểu đúng ý bạn.",
        uiLabels: ["Thiết kế riêng", "Gói Tùy chỉnh", "Gửi yêu cầu"],
      },
      {
        number: "02",
        title: "Thanh toán VietQR để mở phòng trao đổi",
        summary:
          "Sau khi nhân viên xác nhận yêu cầu hợp lệ (hoặc ngay ở bước thanh toán), tiến hành quét VietQR để xác nhận đơn. Ngay khi thanh toán thành công, phòng chat trong Hộp thư tin nhắn được mở khóa và họa sĩ bắt đầu vẽ.",
        uiLabels: ["Thanh toán VietQR", "Hộp thư tin nhắn"],
      },
      {
        number: "03",
        title: "Xem bản vẽ, Duyệt hoặc yêu cầu Chỉnh sửa",
        summary:
          "Khi họa sĩ hoàn thành và gửi bản vẽ, thẻ xem trước sẽ hiện ngay trong Hộp thư tin nhắn và mục Yêu cầu thiết kế. Nếu hài lòng, bấm Duyệt bản vẽ. Nếu cần sửa, nhắn rõ điểm muốn sửa để nhân viên tạo thẻ Yêu cầu chỉnh sửa cho bạn xác nhận.",
        uiLabels: ["Duyệt bản vẽ", "Yêu cầu chỉnh sửa"],
        note: "Các lượt chỉnh sửa trong hạn mức miễn phí không tốn thêm tiền; nếu vượt lượt miễn phí, mỗi lần sửa áp dụng phụ phí 10% giá đơn ban đầu.",
      },
      {
        number: "04",
        title: "Nhận nhân vật độc quyền vào Thư viện",
        summary:
          "Ngay sau khi bạn duyệt (hoặc hệ thống tự hoàn tất khi hết hạn kiểm tra mà không có yêu cầu sửa), tác phẩm được lưu vĩnh viễn vào Thư viện nhân vật để bạn đồng bộ lên bảng LED bất kỳ lúc nào.",
        uiLabels: ["Thư viện nhân vật", "Yêu cầu thiết kế"],
      },
    ],
    tips: [
      "Mô tả càng cụ thể (tư thế, màu chủ đạo, biểu cảm, có hoạt ảnh hay không) và đính kèm 1–3 ảnh mẫu thì họa sĩ càng nhanh ra đúng ý.",
      "Bạn có thể theo dõi hạn xử lý và lịch sử mọi đơn tại Hồ sơ → Yêu cầu thiết kế.",
    ],
    keywords: [
      "commission",
      "thiết kế riêng",
      "vẽ riêng",
      "họa sĩ",
      "chỉnh sửa",
      "duyệt bản vẽ",
      "chat",
      "tin nhắn",
      "phụ phí",
    ],
  },
  {
    id: "subscription",
    shortLabel: "Gói hội viên",
    title: "Nâng cấp Gói hội viên & Quản lý quyền lợi",
    subtitle:
      "Mở khóa kho nhân vật không giới hạn, mở rộng số slot lưu mẫu chữ & bản vẽ DIY trên App Mobile và nhận thêm lượt chỉnh sửa Commission.",
    estimatedTime: "2 phút",
    primaryCta: { label: "Xem các Gói hội viên", href: ROUTES.subscriptions },
    secondaryCta: { label: "Quyền lợi của tôi", href: ROUTES.profile.subscriptions },
    steps: [
      {
        number: "01",
        title: "So sánh quyền lợi các Gói hội viên",
        summary:
          "Truy cập mục Gói hội viên trên thanh menu để xem chi tiết từng gói: thời hạn (30 ngày hoặc Trọn đời), số lượng Mẫu chữ & Bản vẽ DIY được lưu trên App Mobile, quyền mở khóa toàn bộ kho nhân vật cửa hàng và lượt sửa Commission tặng thêm.",
        uiLabels: ["Gói hội viên", "Đăng ký ngay"],
      },
      {
        number: "02",
        title: "Thanh toán kích hoạt tức thì",
        summary:
          "Thêm gói vào giỏ hàng hoặc đăng ký trực tiếp và thanh toán bằng VietQR. Khi chuyển lên gói cao hơn khi gói cũ còn hạn, hệ thống tự động tính khấu trừ phần giá trị tương ứng.",
        uiLabels: ["Thanh toán VietQR", "Tự động kích hoạt"],
      },
      {
        number: "03",
        title: "Kiểm tra hạn mức & huy hiệu thành viên",
        summary:
          "Mở Hồ sơ → Gói hội viên để xem ngày hết hạn, hạn mức Mẫu chữ/DIY hiện tại và lịch sử các gói đã mua. Hội viên còn nhận khung viền & huy hiệu bậc thành viên hiển thị trên hồ sơ.",
        uiLabels: ["Hồ sơ", "Gói hội viên"],
      },
      {
        number: "04",
        title: "Hiểu rõ cơ chế khi gói hết hạn",
        summary:
          "Khi gói hết hạn, nhân vật mở khóa tạm thời theo gói sẽ tự khóa lại (nhưng nhân vật bạn mua lẻ hoặc đặt Commission vẫn thuộc sở hữu vĩnh viễn). Nếu số Mẫu chữ / bản DIY đang lưu vượt hạn mức mặc định, App Mobile sẽ cho phép bạn tự chọn giữ lại những bản quan trọng nhất.",
        uiLabels: ["Sở hữu vĩnh viễn", "Hạn mức mặc định"],
      },
    ],
    tips: [
      "Nếu muốn dùng thử nhiều nhân vật trước khi mua lẻ vĩnh viễn, Gói hội viên là lựa chọn tiết kiệm nhất.",
      "Trên App Mobile, bấm Làm mới gói nếu bạn vừa mua gói trên Web mà hạn mức chưa kịp cập nhật.",
    ],
    keywords: [
      "hội viên",
      "vip",
      "subscription",
      "gói thành viên",
      "hạn mức",
      "mở khóa",
      "hết hạn",
      "nâng cấp",
      "diy",
      "slot",
    ],
  },
  {
    id: "warranty",
    shortLabel: "Bảo hành & Hồ sơ",
    title: "Gửi yêu cầu Bảo hành thiết bị & Quản lý tài khoản",
    subtitle:
      "Gửi phiếu bảo hành trực tuyến khi bảng LED gặp sự cố phần cứng và tùy chỉnh hồ sơ, ảnh đại diện, ảnh bìa & bảo mật tài khoản.",
    estimatedTime: "2–3 phút",
    primaryCta: { label: "Mở Bảo hành thiết bị", href: ROUTES.profile.warranty },
    secondaryCta: { label: "Mở Tài khoản của tôi", href: ROUTES.profile.root },
    steps: [
      {
        number: "01",
        title: "Tùy chỉnh Hồ sơ & Bảo mật tài khoản",
        summary:
          "Vào Hồ sơ → Tài khoản của tôi để đổi Ảnh đại diện, Ảnh bìa, cập nhật họ tên, số điện thoại, sổ địa chỉ giao hàng, đổi mật khẩu hoặc liên kết đăng nhập Google.",
        uiLabels: ["Tài khoản của tôi", "Đổi ảnh đại diện", "Đổi ảnh bìa"],
      },
      {
        number: "02",
        title: "Tạo phiếu yêu cầu Bảo hành thiết bị",
        summary:
          "Khi bảng LED còn hạn bảo hành gặp lỗi (mất điểm ảnh, lỗi cổng nguồn USB-C, không kết nối được BLE...), vào Bảo hành thiết bị → chọn thiết bị bị lỗi, mô tả rõ hiện tượng và tải lên tối đa 5 ảnh minh chứng.",
        uiLabels: ["Bảo hành thiết bị", "Gửi yêu cầu bảo hành"],
        note: "Chỉ các thiết bị LED đã được kích hoạt vào tài khoản và còn trong thời hạn bảo hành mới hiển thị để tạo phiếu.",
      },
      {
        number: "03",
        title: "Theo dõi tiến trình kiểm tra & xử lý",
        summary:
          "Quản lý sẽ duyệt sơ bộ yêu cầu online → khi trạng thái chuyển sang Đã tiếp nhận, bạn gửi/mang thiết bị tới điểm bảo hành để nhân viên kiểm tra thực tế và tiến hành sửa chữa hoặc đổi mới.",
        uiLabels: ["Chờ duyệt", "Đã tiếp nhận", "Hoàn tất"],
      },
      {
        number: "04",
        title: "Xem kết quả hoặc liên hệ hỗ trợ thêm",
        summary:
          "Mọi cập nhật trạng thái và lý do (trong trường hợp từ chối duyệt online hoặc kiểm tra tại quầy không khớp) đều hiển thị minh bạch trên chi tiết phiếu. Nếu cần hỗ trợ gấp, mở trang Liên hệ.",
        uiLabels: ["Chi tiết phiếu", "Liên hệ"],
      },
    ],
    tips: [
      "Chụp rõ mặt bảng LED khi lỗi và tem Serial mặt sau giúp Quản lý duyệt phiếu nhanh hơn.",
      "Nếu tài khoản đăng nhập bằng Google, bạn không cần đặt mật khẩu riêng — chỉ cần giữ an toàn cho tài khoản Google của mình.",
    ],
    keywords: [
      "bảo hành",
      "warranty",
      "lỗi thiết bị",
      "hư",
      "sửa chữa",
      "hồ sơ",
      "avatar",
      "ảnh đại diện",
      "ảnh bìa",
      "địa chỉ",
      "mật khẩu",
    ],
  },
];

/** Ánh xạ đường dẫn hiện tại -> hướng dẫn ngữ cảnh gọn cho Drawer Trợ giúp (Cách 2). */
export function resolveContextualPageGuide(pathname: string): ContextualPageGuide {
  const path = pathname || "/";

  if (path.startsWith(ROUTES.newCommission) || path.startsWith(ROUTES.commissionsArea)) {
    return {
      topicId: "commission",
      pageBadge: "THIẾT KẾ RIÊNG",
      title: "Hướng dẫn đặt Thiết kế riêng",
      subtitle: "Cách điền yêu cầu và thanh toán để họa sĩ bắt đầu vẽ đúng ý bạn.",
      quickSteps: [
        {
          title: "1. Chọn gói & thông số LED",
          detail: "Chọn Gói có sẵn hoặc Gói Tùy chỉnh (kích thước ma trận, ảnh tĩnh hoặc số khung hình hoạt ảnh).",
          uiLabel: "Gói Tùy chỉnh",
        },
        {
          title: "2. Mô tả ý tưởng & đính kèm ảnh mẫu",
          detail: "Ghi rõ màu sắc, phong cách, chuyển động mong muốn và tải lên ảnh tham khảo (PNG/JPG/WEBP/GIF).",
          uiLabel: "Ảnh tham khảo",
        },
        {
          title: "3. Thanh toán VietQR & trao đổi",
          detail: "Sau khi thanh toán xác nhận, phòng chat trong Hộp thư tin nhắn sẽ mở để bạn theo dõi và duyệt bản vẽ.",
          uiLabel: "Hộp thư tin nhắn",
        },
      ],
      tips: [
        "Nếu cần chỉnh sửa sau khi nhận bản vẽ, các lượt miễn phí theo gói/hội viên sẽ được dùng trước; vượt lượt sẽ tính phụ phí 10%.",
      ],
      quickLinks: [
        { label: "Yêu cầu của tôi", href: ROUTES.profile.commissions },
        { label: "Hộp thư tin nhắn", href: ROUTES.messages },
      ],
    };
  }

  if (path.startsWith(ROUTES.messages)) {
    return {
      topicId: "commission",
      pageBadge: "HỘP THƯ TIN NHẮN",
      title: "Hướng dẫn trao đổi & duyệt bản vẽ",
      subtitle: "Cách phản hồi với nhân viên và xác nhận bản vẽ hoàn thiện.",
      quickSteps: [
        {
          title: "1. Chọn cuộc trò chuyện theo mã đơn",
          detail: "Danh sách bên trái hiển thị các yêu cầu thiết kế đã mở phòng trao đổi.",
        },
        {
          title: "2. Xem bản vẽ họa sĩ gửi",
          detail: "Khi có thẻ bản vẽ hoàn thiện, bấm xem kỹ hiệu ứng pixel trước khi quyết định.",
          uiLabel: "Duyệt bản vẽ",
        },
        {
          title: "3. Yêu cầu chỉnh sửa nếu chưa ưng ý",
          detail: "Nhắn rõ chi tiết cần chỉnh; nhân viên sẽ gửi thẻ xác nhận lượt sửa (miễn phí hoặc phụ phí 10%) ngay trong khung chat.",
          uiLabel: "Yêu cầu chỉnh sửa",
        },
      ],
      tips: [
        "Sau khi bấm Duyệt bản vẽ, nhân vật sẽ tự động lưu vào Thư viện nhân vật của bạn.",
      ],
      quickLinks: [
        { label: "Thư viện nhân vật", href: ROUTES.profile.gallery },
        { label: "Yêu cầu thiết kế", href: ROUTES.profile.commissions },
      ],
    };
  }

  if (path.startsWith(ROUTES.cart) || path.startsWith(ROUTES.checkout)) {
    return {
      topicId: "shopping",
      pageBadge: "GIỎ HÀNG & THANH TOÁN",
      title: "Hướng dẫn đặt hàng & quét VietQR",
      subtitle: "Kiểm tra giỏ hàng, chọn địa chỉ giao LED và hoàn tất chuyển khoản.",
      quickSteps: [
        {
          title: "1. Kiểm tra vật phẩm & số lượng",
          detail: "Nhân vật số và gói hội viên chỉ mua 1 lần; bảng LED phần cứng có thể tăng số lượng theo tồn kho.",
        },
        {
          title: "2. Chọn địa chỉ nhận hàng (nếu có bảng LED)",
          detail: "Đơn có bảng LED cần địa chỉ để tính phí giao Ahamove. Đơn chỉ gồm sản phẩm số không cần địa chỉ.",
          uiLabel: "Thêm địa chỉ",
        },
        {
          title: "3. Quét mã VietQR & chờ xác nhận",
          detail: "Giữ nguyên nội dung chuyển khoản khi quét QR ngân hàng. Hệ thống tự xác nhận trong vài giây.",
          uiLabel: "Thanh toán VietQR",
        },
      ],
      tips: [
        "Không đóng vội trang QR trước khi thấy thông báo thanh toán thành công; nếu lỡ đóng, kiểm tra lại tại Lịch sử đơn mua.",
      ],
      quickLinks: [
        { label: "Lịch sử đơn mua", href: ROUTES.profile.orders },
        { label: "Cửa hàng", href: ROUTES.products },
      ],
    };
  }

  if (path.startsWith(ROUTES.subscriptions) || path.startsWith(ROUTES.profile.subscriptions)) {
    return {
      topicId: "subscription",
      pageBadge: "GÓI HỘI VIÊN",
      title: "Hướng dẫn dùng Gói hội viên",
      subtitle: "Cách chọn gói, nâng cấp và sử dụng quyền lợi trên cả Web và App Mobile.",
      quickSteps: [
        {
          title: "1. So sánh hạn mức & thời hạn",
          detail: "Xem kỹ số Mẫu chữ, số bản vẽ DIY, quyền mở khóa kho nhân vật và lượt sửa Commission tặng thêm.",
        },
        {
          title: "2. Đăng ký & kích hoạt tự động",
          detail: "Thanh toán VietQR xong gói có hiệu lực ngay; nâng cấp lên gói cao hơn được tính khấu trừ tự động.",
          uiLabel: "Đăng ký ngay",
        },
        {
          title: "3. Đồng bộ trên App Mobile",
          detail: "Đăng nhập cùng tài khoản trên App Mobile (hoặc bấm Làm mới gói) để dùng ngay các slot mới.",
        },
      ],
      tips: [
        "Nhân vật mua lẻ và thiết kế Commission luôn thuộc sở hữu vĩnh viễn, không bị ảnh hưởng khi gói hội viên hết hạn.",
      ],
      quickLinks: [
        { label: "Quyền lợi của tôi", href: ROUTES.profile.subscriptions },
        { label: "Thư viện nhân vật", href: ROUTES.profile.gallery },
      ],
    };
  }

  if (path.startsWith(ROUTES.profile.warranty)) {
    return {
      topicId: "warranty",
      pageBadge: "BẢO HÀNH THIẾT BỊ",
      title: "Hướng dẫn gửi phiếu Bảo hành",
      subtitle: "Gửi yêu cầu kiểm tra/đổi sửa khi bảng LED gặp sự cố phần cứng.",
      quickSteps: [
        {
          title: "1. Chọn thiết bị LED đang lỗi",
          detail: "Thiết bị cần đã được quét QR gắn vào tài khoản trên App Mobile và còn hạn bảo hành.",
          uiLabel: "Gửi yêu cầu bảo hành",
        },
        {
          title: "2. Mô tả lỗi & tải ảnh minh chứng",
          detail: "Mô tả rõ tình trạng (sọc điểm ảnh, không lên nguồn, lỗi BLE...) và đính kèm tối đa 5 ảnh.",
        },
        {
          title: "3. Theo dõi trạng thái duyệt",
          detail: "Sau khi Quản lý duyệt (Đã tiếp nhận), mang/gửi thiết bị để nhân viên kiểm tra thực tế và xử lý.",
        },
      ],
      tips: [
        "Chụp rõ hiện tượng lỗi khi cấp nguồn và mặt sau thiết bị giúp rút ngắn thời gian xác minh.",
      ],
      quickLinks: [
        { label: "Lịch sử đơn mua", href: ROUTES.profile.orders },
        { label: "Liên hệ hỗ trợ", href: ROUTES.contact },
      ],
    };
  }

  if (path.startsWith(ROUTES.profile.gallery)) {
    return {
      topicId: "device-app",
      pageBadge: "THƯ VIỆN NHÂN VẬT",
      title: "Hướng dẫn dùng Thư viện nhân vật",
      subtitle: "Nơi lưu toàn bộ nhân vật mua lẻ, Commission và nhân vật mở khóa theo gói.",
      quickSteps: [
        {
          title: "1. Xem trước hoạt ảnh Pixel Art",
          detail: "Bấm vào từng thẻ nhân vật để xem chi tiết nguồn sở hữu (Mua lẻ, Thiết kế riêng hoặc Gói hội viên).",
        },
        {
          title: "2. Đồng bộ lên bảng LED qua App Mobile",
          detail: "Mở ứng dụng Lumintra Mobile bằng cùng tài khoản → vào Kho ảnh → chọn nhân vật để chiếu lên bảng LED.",
          uiLabel: "Kho ảnh (Mobile)",
        },
        {
          title: "3. Sưu tầm thêm hoặc đặt vẽ riêng",
          detail: "Bạn có thể mua thêm trên Cửa hàng hoặc đặt họa sĩ vẽ nhân vật độc quyền tại mục Thiết kế riêng.",
        },
      ],
      tips: [
        "Nhân vật có nhãn theo Gói hội viên sẽ dùng được suốt thời gian gói còn hiệu lực.",
      ],
      quickLinks: [
        { label: "Mở Cửa hàng", href: ROUTES.products },
        { label: "Đặt thiết kế riêng", href: ROUTES.newCommission },
      ],
    };
  }

  if (path.startsWith(ROUTES.profile.orders)) {
    return {
      topicId: "shopping",
      pageBadge: "LỊCH SỬ ĐƠN MUA",
      title: "Hướng dẫn theo dõi Đơn hàng",
      subtitle: "Kiểm tra trạng thái thanh toán, đóng gói và giao hàng Ahamove.",
      quickSteps: [
        {
          title: "1. Lọc đơn theo trạng thái",
          detail: "Dùng thanh tab phía trên (Tất cả, Chờ thanh toán, Đang xử lý, Đang giao, Hoàn thành) để tìm nhanh đơn hàng.",
        },
        {
          title: "2. Mở Chi tiết đơn hàng",
          detail: "Xem đầy đủ từng sản phẩm, phí giao hàng, mã giao dịch và tiến độ giao nhận Ahamove.",
          uiLabel: "Xem chi tiết",
        },
        {
          title: "3. Nhận bảng LED & kích hoạt QR",
          detail: "Khi nhận được bảng LED vật lý, dùng App Mobile quét mã QR dán trên máy để gắn thiết bị và kích hoạt bảo hành.",
        },
      ],
      tips: [
        "Đơn chỉ có Nhân vật số hoặc Gói hội viên sẽ hoàn tất tự động ngay khi thanh toán VietQR thành công.",
      ],
      quickLinks: [
        { label: "Thư viện nhân vật", href: ROUTES.profile.gallery },
        { label: "Bảo hành thiết bị", href: ROUTES.profile.warranty },
      ],
    };
  }

  if (path.startsWith(ROUTES.profile.root)) {
    return {
      topicId: "warranty",
      pageBadge: "HỒ SƠ CÁ NHÂN",
      title: "Hướng dẫn quản lý Tài khoản",
      subtitle: "Cập nhật ảnh đại diện, ảnh bìa, thông tin liên hệ và địa chỉ giao hàng.",
      quickSteps: [
        {
          title: "1. Đổi ảnh đại diện & ảnh bìa",
          detail: "Bấm Thêm/Đổi ảnh đại diện hoặc Đổi ảnh bìa ở khung trên cùng (hỗ trợ PNG, JPG, WEBP, GIF ≤ 10MB).",
          uiLabel: "Đổi ảnh đại diện",
        },
        {
          title: "2. Chỉnh sửa thông tin cá nhân",
          detail: "Bấm Chỉnh sửa ở khung Thông tin cá nhân để cập nhật họ tên, số điện thoại và ngày sinh.",
          uiLabel: "Chỉnh sửa",
        },
        {
          title: "3. Quản lý sổ địa chỉ giao LED",
          detail: "Bấm + Thêm ở cột Địa chỉ bên phải và chọn Đặt mặc định cho địa chỉ bạn hay nhận hàng nhất.",
          uiLabel: "+ Thêm",
        },
      ],
      tips: [
        "Ảnh đại diện và ảnh bìa sẽ tự đồng bộ giữa Website và ứng dụng Lumintra Mobile.",
      ],
      quickLinks: [
        { label: "Lịch sử đơn mua", href: ROUTES.profile.orders },
        { label: "Bảo hành thiết bị", href: ROUTES.profile.warranty },
      ],
    };
  }

  if (path.startsWith(ROUTES.products)) {
    return {
      topicId: "shopping",
      pageBadge: "CỬA HÀNG LUMINTRA",
      title: "Hướng dẫn chọn mua trên Cửa hàng",
      subtitle: "Lọc nhanh thiết bị LED, nhân vật Pixel Art, Bundle tiết kiệm và Gói hội viên.",
      quickSteps: [
        {
          title: "1. Lọc theo danh mục, giá và thẻ",
          detail: "Chọn danh mục ở cột trái (Thiết bị LED, Nhân vật, Gói sản phẩm, Gói thành viên) hoặc gõ từ khóa tìm kiếm.",
          uiLabel: "Danh mục",
        },
        {
          title: "2. Xem chi tiết & giá ưu đãi Bundle",
          detail: "Bấm vào thẻ sản phẩm để xem kích thước LED tương thích, thư viện ảnh và mức trừ tiền nếu đã sở hữu 1 phần Bundle.",
        },
        {
          title: "3. Thêm vào giỏ & thanh toán VietQR",
          detail: "Bấm nút giỏ hàng màu xanh trên thẻ sản phẩm (nhân vật bạn đã sở hữu sẽ hiện nhãn Đã sở hữu).",
          uiLabel: "Thêm vào giỏ",
        },
      ],
      tips: [
        "Muốn sở hữu nhân vật độc quyền không có sẵn trên Cửa hàng? Chuyển sang mục Thiết kế riêng để đặt họa sĩ vẽ!",
      ],
      quickLinks: [
        { label: "Giỏ hàng", href: ROUTES.cart },
        { label: "Thiết kế riêng", href: ROUTES.newCommission },
      ],
    };
  }

  // Mặc định (Trang chủ & các trang thông tin khác)
  return {
    topicId: "shopping",
    pageBadge: "BẮT ĐẦU VỚI LUMINTRA",
    title: "Làm quen nhanh với Lumintra",
    subtitle: "4 bước từ lúc chọn mua bảng LED đến khi chiếu nhân vật lên kính xe.",
    quickSteps: [
      {
        title: "1. Chọn bảng LED & Nhân vật trên Cửa hàng",
        detail: "Mua bảng LED ma trận, nhân vật Pixel Art hoặc chọn Bundle combo tiết kiệm.",
        uiLabel: "Cửa hàng",
      },
      {
        title: "2. Thanh toán tự động bằng VietQR",
        detail: "Quét mã QR ngân hàng — vật phẩm số mở khóa ngay, bảng LED giao qua Ahamove.",
        uiLabel: "VietQR",
      },
      {
        title: "3. Kết nối bảng LED trên App Mobile",
        detail: "Đăng nhập cùng tài khoản trên App, quét QR trên bảng LED và kết nối Bluetooth để chiếu nhân vật.",
        uiLabel: "App Mobile",
      },
      {
        title: "4. Đặt Thiết kế riêng hoặc nâng cấp Gói hội viên",
        detail: "Muốn nhân vật độc quyền? Đặt Commission. Muốn thử toàn bộ kho nhân vật? Chọn Gói hội viên.",
        uiLabel: "Thiết kế riêng",
      },
    ],
    tips: [
      "Bạn có thể mở nút Trợ giúp này ở bất kỳ trang nào để xem hướng dẫn riêng của đúng trang đang đứng.",
    ],
    quickLinks: [
      { label: "Mở Cửa hàng", href: ROUTES.products },
      { label: "Đặt thiết kế riêng", href: ROUTES.newCommission },
    ],
  };
}

