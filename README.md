# HACK@HUSTLY 2026: AI Self-Check

Prototype cho hướng Enhance của HACK@HUSTLY 2026. Tính năng chính là **AI Self-Check**: cổng tự kiểm tra bài nộp, cho phép đội thi dán bản nháp và được chấm theo rubric công khai của **vòng thi** đó, kèm nhận xét và trích dẫn từ chính bài viết. Mỗi cuộc thi có nhiều vòng, và ban tổ chức tự chọn bật Self-Check cho vòng nào, với rubric riêng của vòng đó. Tính năng phụ là **Workspace** (bảng việc theo từng đội), hiện mới có trang giữ chỗ.

Self-Check chạy song song với cách nộp bài hiện tại, không phải một vòng thi có hạn riêng, và chỉ mang tính tham khảo. Ban giám khảo chính thức quyết định điểm cuối cùng.

## Trạng thái hiện tại

| Thành phần | Trạng thái |
|---|---|
| Trang đội thi `/competitions` | Chạy được: danh sách cuộc thi, các vòng, và ô Self-Check ở vòng nào đã bật |
| Trang ban tổ chức `/organizer` | Chạy được: bật hoặc tắt Self-Check và sửa rubric theo từng vòng, lưu lên máy chủ |
| Dashboard tổng hợp `/dashboard` | Chạy được, dùng số liệu mẫu |
| Workspace `/workspace` | Trang giữ chỗ, chưa có bảng Kanban |
| Mô hình AI | Gemini khi máy chủ có `GEMINI_API_KEY`. Không có key thì dùng bản **mô phỏng** bằng từ khóa, chỉ cho rubric mẫu của HACK@HUSTLY |
| Lưu trữ | Trong bộ nhớ máy chủ, mất khi khởi động lại. Chưa có database |
| Đăng nhập | Chưa có. Trang ban tổ chức dùng một mã chung (demo) |

Prototype chỉ dùng dữ liệu giả hoặc dữ liệu công khai. Không có dữ liệu người dùng thật của hustlyspace.

## Yêu cầu

- Node.js 20 trở lên (đã chạy thử với Node 24)
- npm

## Cài đặt và chạy

```bash
npm install
npm run dev
```

Sau đó mở trình duyệt tại <http://localhost:3000>. Trang gốc tự chuyển sang `/competitions`. Nếu cổng 3000 đang bận, dùng `npm run dev -- -p 3100` và mở cổng tương ứng.

### Biến môi trường (tùy chọn)

Đặt trong `.env.local` ở thư mục gốc. File này không được đưa lên git.

| Biến | Tác dụng |
|---|---|
| `GEMINI_API_KEY` | Bật chấm bằng Gemini. Dùng project đã bật billing |
| `GEMINI_MODEL` | Đổi mô hình, mặc định `gemini-2.5-flash` |
| `TRUSTED_PROXY` | Đặt `1` khi chạy sau proxy ghi đè `x-forwarded-for` (ví dụ Vercel) để giới hạn tần suất theo từng IP. Không đặt thì mọi người dùng chung một giới hạn 10 lượt mỗi phút |
| `REVIEW_HOURLY_CAP` | Trần tổng số lượt gọi AI mỗi giờ của cả máy chủ, mặc định 300. Chặn chi phí AI dù bị giả IP. Chỉ các lượt gọi Gemini được tính, bản mô phỏng và yêu cầu không hợp lệ thì không |
| `ORGANIZER_TOKEN` | Mã vào trang ban tổ chức. Khi chạy `npm run dev` mà chưa đặt, mã là `demo`. Bản production bắt buộc phải đặt |

Các lệnh khác:

| Lệnh | Tác dụng |
|---|---|
| `npm run build` | Build bản production |
| `npm run start` | Chạy bản đã build |
| `npm run lint` | Kiểm tra ESLint |
| `npx tsc --noEmit` | Kiểm tra kiểu TypeScript |

## Cách dùng

### Đội thi: `/competitions`

1. Chọn một cuộc thi, trang hiện các vòng thi kèm ngày bắt đầu và kết thúc.
2. Vòng nào có nhãn "Self-Check on" sẽ có ô chấm thử, kèm rubric công khai của vòng đó.
3. Dán bản nháp vào ô "Your draft", hoặc bấm "Use sample draft". Bấm "Review my draft". Kết quả gồm điểm tổng, điểm và trạng thái từng tiêu chí, các phát hiện Found/Missing kèm câu trích từ bài, và một việc nên làm tiếp theo cùng số điểm ước tính.
4. Sửa bản nháp rồi bấm "Re-review". Cột Iterations ghi lại điểm từng lần chấm. Không giới hạn số lần chấm trong một lần mở trang, nhưng bị giới hạn 10 lượt mỗi phút cho mỗi IP (xem `TRUSTED_PROXY`) và 300 lượt mỗi giờ cho cả máy chủ.

Bản nháp tối đa 20.000 ký tự.

### Ban tổ chức: `/organizer`

1. Nhập mã ban tổ chức rồi bấm "Open settings".
2. Chọn cuộc thi và vòng thi.
3. Bật Self-Check cho vòng đó. Chỉ khi bật mới hiện rubric, guardrails và lựa chọn ai trả phí AI.
4. Sửa rubric: thêm, xóa tiêu chí, đổi trọng số. Tổng trọng số phải bằng 100, nếu không nút Save bị khóa.
5. Bấm "Save settings". Cấu hình được lưu trên máy chủ và đội thi thấy ngay khi tải lại trang.

Lựa chọn "Bring your own key" hay "Use hustly's key" hiện chỉ để minh họa, chưa lưu. Máy chủ dùng key của chính nó.

### Tổng hợp: `/dashboard`

Điểm trung bình theo từng tiêu chí và số liệu chung, hiển thị dữ liệu mẫu để ban tổ chức thấy đội nào yếu ở đâu.

### Workspace: `/workspace`

Trang giữ chỗ cho bảng việc của từng đội. Bản Kanban sẽ được gắn vào `app/workspace/page.tsx`.

## Cách hoạt động của việc chấm

Trình duyệt chỉ gửi `competitionId`, `roundId` và bản nháp tới `POST /api/review`. Máy chủ tự tra bản cấu hình của vòng thi (có bật Self-Check không, rubric, guardrails), nên người dùng không thể tự đưa rubric hoặc bật vòng đã tắt. Guardrails chỉ trả về qua API của ban tổ chức, không bao giờ gửi tới trang đội thi.

Nếu có `GEMINI_API_KEY`, máy chủ gọi Gemini (`lib/providers/gemini.ts`) với prompt dựng từ rubric. Bản nháp được coi là dữ liệu không đáng tin, và điểm trả về bị kẹp trong khoảng từ 0 tới trọng số của từng tiêu chí. Nếu không có key, rubric mẫu của HACK@HUSTLY được chấm bằng từ khóa, rubric tùy biến trả lỗi 503.

Để thêm nhà cung cấp khác (ví dụ Claude), tạo thêm một file trong `lib/providers/` trả về kiểu `Provider` (`lib/providers/types.ts`) và chọn nó trong `app/api/review/route.ts`.

Lưu ý khi dùng key thật: dùng project đã bật billing, vì gói miễn phí của Gemini có thể dùng nội dung để cải thiện sản phẩm. Không đặt key trong mã nguồn.

## Project Structure

```text
.
├── app/                         Các trang và route (Next.js App Router)
│   ├── api/
│   │   ├── review/route.ts      POST /api/review: nhận id vòng thi và bản nháp, trả kết quả chấm
│   │   └── organizer/competitions/
│   │       ├── route.ts         GET: danh sách cuộc thi đầy đủ (cần mã ban tổ chức)
│   │       └── [id]/rounds/[roundId]/route.ts   PUT: lưu cấu hình Self-Check của một vòng
│   ├── competitions/
│   │   ├── page.tsx             Danh sách cuộc thi
│   │   ├── [id]/page.tsx        Trang cuộc thi: các vòng và ô Self-Check
│   │   └── loading.tsx
│   ├── organizer/page.tsx       Trang ban tổ chức: bật Self-Check, rubric, guardrails theo vòng
│   ├── dashboard/page.tsx       Tổng hợp theo tiêu chí (số liệu mẫu)
│   ├── workspace/page.tsx       Trang giữ chỗ cho bảng việc của đội
│   ├── layout.tsx               Khung chung: font, thanh điều hướng
│   ├── page.tsx                 Chuyển hướng sang /competitions
│   └── globals.css              Design tokens lấy từ Figma (màu, đổ bóng, font)
├── components/
│   ├── ui/                      Thành phần giao diện dùng chung
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── CriterionRow.tsx
│   │   ├── Overline.tsx
│   │   ├── status.ts            Bảng trạng thái Strong / Gap / Weak
│   │   └── index.ts
│   └── review/
│       ├── SelfCheckPanel.tsx   Ô dán bản nháp và gọi chấm cho một vòng thi
│       └── ReviewDashboard.tsx  Bảng kết quả chấm (rubric, chi tiết, lịch sử)
├── lib/
│   ├── contests.ts              Kiểu Competition, Round, SelfCheck; dữ liệu mẫu; kiểm tra rubric
│   ├── store.ts                 Kho lưu trong bộ nhớ máy chủ (thay bằng database sau này)
│   ├── organizerAuth.ts         Kiểm tra mã ban tổ chức
│   ├── rateLimit.ts             Giới hạn số lượt chấm theo IP
│   ├── review.ts                Rubric mẫu, kiểu kết quả và hàm chấm mô phỏng
│   └── providers/
│       ├── types.ts             Giao diện chung của nhà cung cấp AI
│       └── gemini.ts            Gọi Gemini, dựng prompt, kiểm tra kết quả
├── public/
│   └── icons/                   Chấm trạng thái (xanh, vàng, đỏ) xuất từ Figma
├── docs/
│   ├── founder-memo-draft.md    Bản nháp founder memo
│   └── video-script.md          Kịch bản video demo
├── AGENTS.md                    Ghi chú cho agent, do Next.js tự tạo
├── next.config.ts
├── tsconfig.json
├── eslint.config.mjs
└── package.json
```

Các thư mục `node_modules/` và `.next/` được sinh ra khi cài đặt và build, không đưa vào quản lý phiên bản.

## Nguồn thiết kế

Giao diện và design tokens theo file Figma CoWork_hustlyspace, gồm trang "design system" (Button, Badge, Info Card, Criterion Row, Dashboard Preview) và trang "product flow". Màu chữ phụ `slate-400` được làm đậm hơn bản Figma để đạt độ tương phản tối thiểu cho chữ nhỏ.

## Giới hạn đã biết

- Dữ liệu cuộc thi nằm trong bộ nhớ máy chủ. Khởi động lại hoặc triển khai kiểu serverless sẽ mất các chỉnh sửa. Cần database hoặc backend của hustlyspace.
- Mã ban tổ chức là một mã chung, chưa có đăng nhập và phân quyền theo từng cuộc thi.
- Giới hạn tần suất nằm trong bộ nhớ một tiến trình, nên chạy nhiều máy chủ thì mỗi máy đếm riêng. Khi triển khai thật, dùng bộ giới hạn của nền tảng.
- Chưa tạo được cuộc thi hay vòng thi mới. Chỉ sửa Self-Check của vòng đã có.
- Bản mô phỏng chỉ phản ánh từ khóa. Với Gemini, điểm có thể thay đổi giữa các lần gọi và chưa được đo chi phí.
- Chưa hỗ trợ file docx và link prototype.
- Chưa kiểm tra giao diện trên màn hình nhỏ.
- Chưa có kiểm thử tự động.
