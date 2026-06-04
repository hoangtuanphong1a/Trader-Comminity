import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/* ──────────────────────────────────────────────────────────────────────────
 * Realistic trading-education curriculum (Vietnamese).
 * Content is genuine educational material, not filler. Lessons mix types:
 *   - markdown : written lessons rendered with formatting
 *   - text     : plain-text notes / checklists
 *   - video    : a real YouTube URL (swap freely in the admin)
 * ────────────────────────────────────────────────────────────────────────── */

type SeedLesson = {
  title: string;
  contentType: "video" | "pdf" | "word" | "markdown" | "text";
  videoUrl?: string;
  contentText?: string;
  description?: string;
  isFreePreview?: boolean;
};

type SeedCourse = {
  title: string;
  slug: string;
  description: string;
  thumbnail: string;
  category: { name: string; slug: string; sortOrder: number };
  lessons: SeedLesson[];
};

// One real YouTube video (found via search) used to demonstrate the "video" type.
const DEMO_VIDEO = "https://www.youtube.com/watch?v=4HkcT7T8H90";

function detectVideo(url?: string | null): { provider: string; providerId: string | null } {
  if (!url) return { provider: "url", providerId: null };
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/))([\w-]{11})/);
  if (yt) return { provider: "youtube", providerId: yt[1] };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { provider: "vimeo", providerId: vm[1] };
  return { provider: "url", providerId: null };
}

const CURRICULUM: SeedCourse[] = [
  {
    title: "Nhập môn Phân tích kỹ thuật",
    slug: "nhap-mon-phan-tich-ky-thuat",
    description:
      "Nền tảng đọc biểu đồ: nến Nhật, xu hướng, hỗ trợ/kháng cự và khối lượng — đủ để bạn tự tin quan sát thị trường.",
    thumbnail: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80",
    category: { name: "Phân tích kỹ thuật", slug: "phan-tich-ky-thuat", sortOrder: 1 },
    lessons: [
      {
        title: "Biểu đồ nến Nhật là gì?",
        contentType: "markdown",
        isFreePreview: true,
        description: "Hiểu cấu tạo một cây nến và ý nghĩa của nó.",
        contentText: `# Biểu đồ nến Nhật (Candlestick)

Mỗi **cây nến** thể hiện biến động giá trong một khung thời gian (1 phút, 1 giờ, 1 ngày…). Một cây nến gồm 4 mức giá:

- **Open** — giá mở cửa
- **High** — giá cao nhất
- **Low** — giá thấp nhất
- **Close** — giá đóng cửa

## Thân nến và bóng nến
- **Thân nến (body)**: khoảng cách giữa giá mở và giá đóng.
  - Nến **tăng** (thường màu xanh): giá đóng > giá mở.
  - Nến **giảm** (thường màu đỏ): giá đóng < giá mở.
- **Bóng nến (wick/shadow)**: phần râu phía trên và dưới, cho biết giá đã chạm tới đâu rồi bị đẩy lại.

## Vì sao nến quan trọng?
Nến cho thấy **cuộc chiến giữa bên mua và bên bán** trong từng phiên. Thân dài thể hiện một bên đang áp đảo; bóng dài thể hiện sự từ chối giá (rejection).

> Ghi nhớ: một cây nến đơn lẻ ít ý nghĩa — sức mạnh nằm ở **bối cảnh** (vị trí của nến so với xu hướng và vùng giá quan trọng).`,
      },
      {
        title: "Các mẫu nến đảo chiều quan trọng",
        contentType: "markdown",
        description: "Pin Bar, Engulfing, Doji — nhận diện điểm đảo chiều tiềm năng.",
        contentText: `# Mẫu nến đảo chiều thường gặp

## 1. Pin Bar (nến râu dài)
Thân nhỏ, **một bóng rất dài**. Bóng dài cho thấy giá bị từ chối mạnh.
- Pin bar ở **đáy** (bóng dưới dài) → tín hiệu tăng.
- Pin bar ở **đỉnh** (bóng trên dài) → tín hiệu giảm.

## 2. Nhấn chìm (Engulfing)
Hai nến: nến sau có thân **bao trùm hoàn toàn** thân nến trước.
- **Bullish Engulfing**: nến tăng lớn nuốt nến giảm → đảo chiều tăng.
- **Bearish Engulfing**: nến giảm lớn nuốt nến tăng → đảo chiều giảm.

## 3. Doji
Giá mở ≈ giá đóng (thân rất nhỏ) → thị trường **lưỡng lự**. Doji tại vùng quan trọng báo hiệu khả năng đảo chiều.

---
**Lưu ý quan trọng**: mẫu nến chỉ đáng tin khi xuất hiện tại **vùng hỗ trợ/kháng cự** hoặc cuối một xu hướng kéo dài — đừng giao dịch mẫu nến giữa vùng giá vô định.`,
      },
      {
        title: "Xu hướng, đường xu hướng và kênh giá",
        contentType: "markdown",
        description: "Trend is your friend — cách xác định và đi theo xu hướng.",
        contentText: `# Xu hướng (Trend)

Thị trường vận động theo 3 trạng thái:
- **Xu hướng tăng (uptrend)**: đỉnh sau cao hơn đỉnh trước, đáy sau cao hơn đáy trước.
- **Xu hướng giảm (downtrend)**: đỉnh và đáy đều thấp dần.
- **Đi ngang (sideway)**: giá dao động trong một biên độ.

## Đường xu hướng (Trendline)
Nối các đáy (trong uptrend) hoặc các đỉnh (trong downtrend). Cần **ít nhất 2 điểm** để vẽ, điểm thứ 3 xác nhận.

## Kênh giá (Channel)
Vẽ thêm một đường song song với trendline → giá thường dao động trong "kênh" này. Mua gần biên dưới, cân nhắc chốt gần biên trên (trong uptrend).

> Nguyên tắc kinh điển: **"Trend is your friend"** — giao dịch thuận xu hướng có xác suất thắng cao hơn đi ngược.`,
      },
      {
        title: "Hỗ trợ và kháng cự",
        contentType: "markdown",
        description: "Vùng giá nơi cung cầu đảo chiều.",
        contentText: `# Hỗ trợ & Kháng cự (Support & Resistance)

- **Hỗ trợ**: vùng giá mà lực **mua** đủ mạnh để chặn đà giảm.
- **Kháng cự**: vùng giá mà lực **bán** đủ mạnh để chặn đà tăng.

## Cách xác định
1. Nhìn các vùng giá **đảo chiều nhiều lần** trong quá khứ.
2. Vùng càng được "test" nhiều lần càng đáng tin.
3. Dùng **vùng giá** (price zone) thay vì một mức giá chính xác.

## Nguyên tắc hoán đổi vai trò
Khi giá **phá vỡ** kháng cự, kháng cự cũ thường trở thành **hỗ trợ** mới (và ngược lại). Đây là cơ sở của nhiều chiến lược vào lệnh theo breakout & retest.

**Ứng dụng**: đặt lệnh mua gần hỗ trợ, dừng lỗ ngay dưới hỗ trợ; đặt mục tiêu gần kháng cự kế tiếp.`,
      },
      {
        title: "Thực hành: Đọc biểu đồ cùng chuyên gia",
        contentType: "video",
        videoUrl: DEMO_VIDEO,
        description: "Video minh họa cách phân tích một biểu đồ thực tế.",
      },
    ],
  },
  {
    title: "Price Action thực chiến",
    slug: "price-action-thuc-chien",
    description:
      "Giao dịch theo hành động giá thuần — không phụ thuộc chỉ báo. Tư duy vùng cung cầu, tín hiệu vào lệnh và quản trị lệnh.",
    thumbnail: "https://images.unsplash.com/photo-1642790551116-18e150f248e3?w=800&q=80",
    category: { name: "Phân tích kỹ thuật", slug: "phan-tich-ky-thuat", sortOrder: 1 },
    lessons: [
      {
        title: "Tư duy Price Action",
        contentType: "markdown",
        isFreePreview: true,
        contentText: `# Tư duy Price Action

Price Action là phương pháp đọc thị trường **dựa trực tiếp vào hành động giá** trên biểu đồ, thay vì dựa vào nhiều chỉ báo trễ.

## Triết lý cốt lõi
- Mọi thông tin (tin tức, tâm lý, dòng tiền) **đã phản ánh vào giá**.
- Biểu đồ "sạch" giúp ra quyết định nhanh và khách quan.
- Tập trung vào **vùng giá quan trọng** + **tín hiệu nến** + **bối cảnh xu hướng**.

## Bộ ba quyết định
1. **Bối cảnh**: thị trường đang trend hay sideway?
2. **Vị trí**: giá đang ở vùng cung/cầu nào?
3. **Tín hiệu**: có mẫu nến xác nhận không?

Chỉ vào lệnh khi **cả ba** cùng ủng hộ.`,
      },
      {
        title: "Vùng cung – cầu (Supply & Demand)",
        contentType: "markdown",
        contentText: `# Vùng cung & cầu

- **Vùng cầu (Demand)**: nơi lực mua mạnh đẩy giá đi lên dứt khoát — tương tự hỗ trợ nhưng là một *vùng*.
- **Vùng cung (Supply)**: nơi lực bán mạnh đẩy giá đi xuống.

## Nhận diện vùng chất lượng
- Giá **rời khỏi vùng nhanh và mạnh** (nến thân dài).
- Vùng **chưa bị test lại** (fresh zone) thường mạnh hơn.
- Đi kèm khối lượng lớn càng đáng tin.

## Vào lệnh
Chờ giá **quay lại** vùng cung/cầu rồi tìm tín hiệu nến đảo chiều để vào, đặt dừng lỗ ngoài vùng. Đây là cách vào lệnh có **Risk:Reward** tốt.`,
      },
      {
        title: "Breakout & Retest",
        contentType: "markdown",
        contentText: `# Chiến lược Breakout & Retest

Một trong những setup phổ biến và đáng tin nhất.

1. Xác định vùng kháng cự/hỗ trợ rõ ràng.
2. Chờ giá **phá vỡ** (breakout) với nến thân dài, đóng cửa dứt khoát ngoài vùng.
3. Không đuổi lệnh ngay — **chờ giá quay lại test** vùng vừa phá (retest).
4. Vào lệnh khi xuất hiện nến xác nhận tại điểm retest.

**Vì sao chờ retest?** Để lọc breakout giả (fakeout) và có điểm vào với dừng lỗ ngắn → Risk:Reward tốt hơn.`,
      },
      {
        title: "Checklist trước khi vào lệnh",
        contentType: "text",
        contentText: `CHECKLIST VÀO LỆNH PRICE ACTION

[ ] Xu hướng lớn (khung cao hơn) ủng hộ hướng lệnh?
[ ] Giá đang ở vùng cung/cầu hoặc hỗ trợ/kháng cự rõ ràng?
[ ] Có tín hiệu nến xác nhận (pin bar / engulfing)?
[ ] Điểm dừng lỗ hợp lý, nằm ngoài vùng giá?
[ ] Tỷ lệ Risk:Reward tối thiểu 1:2?
[ ] Khối lượng lệnh đúng theo quy tắc quản lý vốn (<= 1-2% tài khoản)?
[ ] Không vào lệnh chỉ vì "sợ bỏ lỡ" (FOMO)?

=> Chỉ vào lệnh khi TẤT CẢ đều được tick.`,
      },
    ],
  },
  {
    title: "Quản lý vốn & Quản trị rủi ro",
    slug: "quan-ly-von-quan-tri-rui-ro",
    description:
      "Yếu tố quyết định sống còn của trader. Học cách bảo vệ tài khoản, tính khối lượng lệnh và tư duy theo xác suất.",
    thumbnail: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80",
    category: { name: "Quản lý vốn & Rủi ro", slug: "quan-ly-von", sortOrder: 2 },
    lessons: [
      {
        title: "Vì sao quản lý vốn quan trọng hơn điểm vào lệnh",
        contentType: "markdown",
        isFreePreview: true,
        contentText: `# Quản lý vốn: kỹ năng sống còn

Nhiều người mới chỉ chăm chăm tìm "điểm vào hoàn hảo". Nhưng sự thật:

> Bạn có thể thắng với một hệ thống tầm thường + quản lý vốn tốt, nhưng sẽ **cháy tài khoản** với hệ thống tốt + quản lý vốn tệ.

## Toán học của thua lỗ
Khi mất vốn, bạn cần lãi **nhiều hơn** để hòa vốn:

| Thua | Cần lãi để hòa |
|------|----------------|
| -10% | +11% |
| -25% | +33% |
| -50% | +100% |
| -90% | +900% |

Vì vậy: **bảo vệ vốn là ưu tiên số một**. Đừng để một lệnh có thể hủy hoại tài khoản.`,
      },
      {
        title: "Tỷ lệ Risk:Reward và tỷ lệ thắng",
        contentType: "markdown",
        contentText: `# Risk:Reward (R:R) và Win-rate

- **Risk (R)**: số tiền bạn chấp nhận mất nếu sai (khoảng cách tới dừng lỗ).
- **Reward**: lợi nhuận kỳ vọng nếu đúng (khoảng cách tới chốt lời).

## Vì sao R:R quan trọng
Với **R:R = 1:2**, bạn chỉ cần thắng ~**34%** số lệnh là đã hòa vốn. Với 1:3, chỉ cần ~25%.

\`\`\`
Kỳ vọng = (Win% × Reward) − (Loss% × Risk)
\`\`\`

Một hệ thống có **kỳ vọng dương** sẽ sinh lời về dài hạn dù thua nhiều lệnh lẻ.

## Bài học
Đừng ám ảnh "phải đúng". Hãy tập trung vào việc **lệnh thắng lớn hơn lệnh thua** và tuân thủ kỷ luật.`,
      },
      {
        title: "Tính khối lượng lệnh (Position Sizing)",
        contentType: "markdown",
        contentText: `# Tính khối lượng lệnh

Quy tắc vàng: **không rủi ro quá 1–2% tài khoản cho một lệnh.**

## Công thức
\`\`\`
Khối lượng = (Tài khoản × % rủi ro) / (Khoảng cách dừng lỗ)
\`\`\`

### Ví dụ
- Tài khoản: 100.000.000đ
- Rủi ro mỗi lệnh: 1% = 1.000.000đ
- Dừng lỗ cách điểm vào: 5%

→ Giá trị vị thế = 1.000.000 / 5% = **20.000.000đ**.

Dù bạn nghĩ lệnh "chắc thắng", vẫn giữ đúng quy tắc. Một chuỗi thua là điều **chắc chắn sẽ xảy ra** — quản lý khối lượng giúp bạn sống sót qua nó.`,
      },
      {
        title: "Quy tắc quản trị rủi ro của tôi",
        contentType: "text",
        contentText: `QUY TẮC QUẢN TRỊ RỦI RO

1. Mỗi lệnh rủi ro tối đa 1% tài khoản.
2. Tổng rủi ro các lệnh đang mở không quá 3-5%.
3. LUÔN đặt dừng lỗ ngay khi vào lệnh. Không dời dừng lỗ ra xa.
4. Sau 3 lệnh thua liên tiếp -> dừng giao dịch trong ngày, xem lại nhật ký.
5. Không gồng lỗ, không trung bình giá cho lệnh thua.
6. Chốt lời theo kế hoạch, không vì lòng tham mà dời mục tiêu vô tội vạ.
7. Không giao dịch khi mệt mỏi, tức giận hoặc đang "gỡ gạc".`,
      },
    ],
  },
  {
    title: "Tâm lý giao dịch",
    slug: "tam-ly-giao-dich",
    description:
      "Kẻ thù lớn nhất của trader là chính mình. Rèn kỷ luật, kiểm soát cảm xúc và xây dựng thói quen của trader chuyên nghiệp.",
    thumbnail: "https://images.unsplash.com/photo-1551836022-deb4988cc6c0?w=800&q=80",
    category: { name: "Tâm lý giao dịch", slug: "tam-ly-giao-dich", sortOrder: 3 },
    lessons: [
      {
        title: "Tham lam và sợ hãi",
        contentType: "markdown",
        isFreePreview: true,
        contentText: `# Hai cảm xúc chi phối thị trường

## Sợ hãi (Fear)
- Đóng lệnh thắng quá sớm vì sợ mất lợi nhuận.
- Không dám vào lệnh dù setup đẹp.
- Bán tháo khi thị trường giảm mạnh (panic sell).

## Tham lam (Greed)
- Vào lệnh khối lượng quá lớn.
- Không chốt lời, "gồng lãi" thành "gồng lỗ".
- FOMO — đu theo đám đông khi giá đã tăng nóng.

## Giải pháp
Cảm xúc không thể loại bỏ, nhưng có thể **kiểm soát bằng hệ thống và kế hoạch**:
- Viết kế hoạch trước khi vào lệnh.
- Đặt dừng lỗ/chốt lời tự động.
- Giảm khối lượng để cảm xúc không lấn át lý trí.`,
      },
      {
        title: "Kỷ luật và sự nhất quán",
        contentType: "markdown",
        contentText: `# Kỷ luật: chìa khóa của lợi nhuận bền vững

Một hệ thống chỉ hiệu quả khi được **thực thi nhất quán**. Vài nguyên tắc:

- **Giao dịch theo kế hoạch, không theo cảm hứng.** Nếu setup không có trong kế hoạch → không vào.
- **Chấp nhận thua lỗ là một phần của trò chơi.** Lệnh thua đúng kỷ luật vẫn là lệnh tốt.
- **Đừng trả thù thị trường (revenge trading).** Thua xong vào lệnh lớn để gỡ là con đường nhanh nhất tới cháy tài khoản.
- **Quá trình quan trọng hơn kết quả từng lệnh.** Tập trung làm đúng, lợi nhuận sẽ đến theo xác suất.`,
      },
      {
        title: "Nhật ký giao dịch (Trading Journal)",
        contentType: "markdown",
        contentText: `# Nhật ký giao dịch

Công cụ cải thiện nhanh nhất nhưng bị bỏ qua nhiều nhất.

## Ghi lại gì cho mỗi lệnh?
- Ngày/giờ, cặp/mã giao dịch.
- Lý do vào lệnh (setup, ảnh chụp biểu đồ).
- Điểm vào, dừng lỗ, chốt lời, khối lượng.
- Kết quả (R thắng/thua).
- **Cảm xúc** lúc vào & thoát lệnh.
- Bài học rút ra.

## Vì sao hiệu quả?
Nhật ký biến giao dịch từ "đánh bạc theo cảm tính" thành **quy trình có thể đo lường và cải tiến**. Mỗi tuần đọc lại để tìm mẫu hình lỗi lặp lại.`,
      },
    ],
  },
  {
    title: "Phân tích cơ bản cho người mới",
    slug: "phan-tich-co-ban-cho-nguoi-moi",
    description:
      "Hiểu giá trị thực của tài sản: đọc báo cáo, theo dõi tin tức và lịch kinh tế để bổ trợ cho phân tích kỹ thuật.",
    thumbnail: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&q=80",
    category: { name: "Phân tích cơ bản", slug: "phan-tich-co-ban", sortOrder: 4 },
    lessons: [
      {
        title: "Phân tích cơ bản là gì?",
        contentType: "markdown",
        isFreePreview: true,
        contentText: `# Phân tích cơ bản (Fundamental Analysis)

Trong khi phân tích kỹ thuật hỏi *"giá đang làm gì?"*, phân tích cơ bản hỏi *"tài sản này **đáng giá** bao nhiêu?"*.

## Với cổ phiếu
- Sức khỏe doanh nghiệp: doanh thu, lợi nhuận, nợ vay.
- Chỉ số định giá: **P/E**, **P/B**, **ROE**…
- Lợi thế cạnh tranh, ban lãnh đạo, ngành nghề.

## Với forex/vĩ mô
- Lãi suất, lạm phát, GDP, việc làm.
- Chính sách của ngân hàng trung ương.

## Kết hợp
Nhiều trader dùng **cơ bản để chọn "mua gì"** và **kỹ thuật để chọn "mua khi nào"**.`,
      },
      {
        title: "Tin tức và lịch kinh tế",
        contentType: "markdown",
        contentText: `# Tin tức & Lịch kinh tế

Thị trường phản ứng mạnh với các sự kiện. Một trader cần biết **khi nào** tin quan trọng ra.

## Các tin tác động lớn
- Quyết định **lãi suất** của ngân hàng trung ương.
- **Lạm phát (CPI)**, **việc làm (NFP)** với thị trường Mỹ.
- Báo cáo kết quả kinh doanh (với cổ phiếu).

## Lưu ý thực chiến
- Biến động **tăng vọt** quanh giờ ra tin → spread giãn, dễ quét dừng lỗ.
- Nhiều trader **đứng ngoài** trước tin lớn, chờ thị trường ổn định.
- Dùng các trang lịch kinh tế (economic calendar) để lên lịch giao dịch.`,
      },
      {
        title: "Đọc nhanh báo cáo tài chính",
        contentType: "markdown",
        contentText: `# Đọc báo cáo tài chính trong 5 phút

Ba báo cáo cốt lõi của một doanh nghiệp:

1. **Kết quả kinh doanh (P&L)**: doanh thu, giá vốn, lợi nhuận. Xem **tăng trưởng** qua các kỳ.
2. **Bảng cân đối kế toán**: tài sản, nợ phải trả, vốn chủ sở hữu. Chú ý **tỷ lệ nợ**.
3. **Lưu chuyển tiền tệ**: doanh nghiệp có **tạo ra tiền thật** không, hay chỉ lãi trên giấy?

## Vài chỉ số nhanh
- **EPS** tăng đều → tốt.
- **ROE > 15%** → sử dụng vốn hiệu quả.
- Nợ vay tăng nhanh hơn lợi nhuận → cẩn trọng.

> Đây chỉ là khởi đầu — hãy luôn so sánh doanh nghiệp với **trung bình ngành**.`,
      },
      {
        title: "Hướng dẫn phân tích cơ bản (video)",
        contentType: "video",
        videoUrl: DEMO_VIDEO,
        description: "Video hướng dẫn phân tích cơ bản cho nhà giao dịch mới.",
      },
    ],
  },
];

async function seedCurriculum() {
  // Upsert categories (unique by slug)
  const catMap = new Map<string, number>();
  for (const c of CURRICULUM) {
    const cat = c.category;
    if (!catMap.has(cat.slug)) {
      const row = await prisma.category.upsert({
        where: { slug: cat.slug },
        update: { name: cat.name, sortOrder: cat.sortOrder },
        create: { name: cat.name, slug: cat.slug, sortOrder: cat.sortOrder },
      });
      catMap.set(cat.slug, row.id);
    }
  }

  let createdCourses = 0;
  let createdLessons = 0;

  for (const course of CURRICULUM) {
    const categoryId = catMap.get(course.category.slug)!;
    const existing = await prisma.course.findUnique({ where: { slug: course.slug } });

    const courseRow = existing
      ? await prisma.course.update({
          where: { slug: course.slug },
          data: {
            title: course.title,
            description: course.description,
            thumbnail: course.thumbnail,
            categoryId,
            isActive: true,
          },
        })
      : await prisma.course.create({
          data: {
            title: course.title,
            slug: course.slug,
            description: course.description,
            thumbnail: course.thumbnail,
            categoryId,
            isActive: true,
          },
        });
    if (!existing) createdCourses += 1;

    // Only seed lessons if the course currently has none (idempotent).
    const lessonCount = await prisma.video.count({ where: { courseId: courseRow.id } });
    if (lessonCount === 0) {
      let order = 1;
      for (const l of course.lessons) {
        const isText = l.contentType === "markdown" || l.contentType === "text";
        const det = l.contentType === "video" ? detectVideo(l.videoUrl) : { provider: "url", providerId: null };
        await prisma.video.create({
          data: {
            courseId: courseRow.id,
            title: l.title,
            description: l.description,
            contentType: l.contentType,
            provider: det.provider,
            providerId: det.providerId,
            videoUrl: isText ? null : l.videoUrl ?? null,
            contentText: isText ? l.contentText ?? null : null,
            sortOrder: order++,
            isFreePreview: l.isFreePreview ?? false,
          },
        });
        createdLessons += 1;
      }
    }
  }

  console.log(`✓ Curriculum: ${createdCourses} khóa học mới, ${createdLessons} bài học mới`);
}

async function main() {
  const adminPassword = await bcrypt.hash("Admin@123", 12);
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      fullName: "Quản trị viên",
      username: "admin",
      password: adminPassword,
      role: "admin",
      isActive: true,
      mustChangePassword: true,
    },
  });

  await prisma.setting.upsert({
    where: { key: "zalo_phone" },
    update: {},
    create: { key: "zalo_phone", value: "0900000000" },
  });
  await prisma.setting.upsert({
    where: { key: "zalo_oa_url" },
    update: {},
    create: { key: "zalo_oa_url", value: "https://zalo.me/0900000000" },
  });
  await prisma.setting.upsert({
    where: { key: "site_name" },
    update: {},
    create: { key: "site_name", value: "Trader Community" },
  });

  await seedCurriculum();

  console.log("✓ Admin created: admin / Admin@123 (mustChangePassword=true)");
  console.log("✓ Seeded settings: zalo_phone, zalo_oa_url, site_name");
  console.log("Admin id =", admin.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
