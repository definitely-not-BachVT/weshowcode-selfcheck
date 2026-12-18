# HACK@HUSTLY 2026: AI Self-Check

Prototype cho hướng Enhance của HACK@HUSTLY 2026. Tính năng chính là **AI Self-Check**: cổng tự kiểm tra bài nộp, cho phép thí sinh dán bản nháp và được chấm theo rubric công khai của cuộc thi, kèm nhận xét và trích dẫn từ chính bài viết. Tính năng phụ là **Workspace** (bảng việc theo từng đội), hiện mới có trang giữ chỗ.

Self-Check chạy song song với cách nộp bài hiện tại, không phải một vòng thi có hạn riêng, và chỉ mang tính tham khảo. Ban giám khảo chính thức quyết định điểm cuối cùng.

## Trạng thái hiện tại

| Thành phần | Trạng thái |
|---|---|
| Màn thí sinh `/submit` | Chạy được, đầy đủ luồng chấm và chấm lại |
| Màn ban tổ chức `/organizer` | Chạy được, cấu hình chỉ lưu trong bộ nhớ trang, chưa lưu lâu dài |
| Dashboard tổng hợp `/dashboard` | Chạy được, dùng số liệu mẫu |
| Workspace `/workspace` | Trang giữ chỗ, chưa có bảng Kanban |
| Mô hình AI | **Mô phỏng** bằng kiểm tra từ khóa, chưa gọi mô hình thật |

Prototype chỉ dùng dữ liệu giả hoặc dữ liệu công khai. Không có dữ liệu người dùng thật của hustlyspace.

## Yêu cầu

- Node.js 20 trở lên (đã chạy thử với Node 24)
- npm

## Cài đặt và chạy

```bash
npm install
npm run dev
```

Sau đó mở trình duyệt tại <http://localhost:3000>. Trang gốc tự chuyển sang `/submit`. Nếu cổng 3000 đang bận, dùng `npm run dev -- -p 3100` và mở cổng tương ứng.

Các lệnh khác:

| Lệnh | Tác dụng |
|---|---|
| `npm run build` | Build bản production |
| `npm run start` | Chạy bản đã build |
| `npm run lint` | Kiểm tra ESLint |
| `npx tsc --noEmit` | Kiểm tra kiểu TypeScript |

## Cách dùng

### Thí sinh: `/submit`

1. Dán bản nháp vào ô "Your draft", hoặc bấm "Use sample draft" để dùng bản mẫu.
2. Bấm "Review my draft". Kết quả gồm điểm tổng, điểm và trạng thái từng tiêu chí, các phát hiện Found/Missing kèm câu trích từ bài, và một việc nên làm tiếp theo cùng số điểm ước tính.
3. Bấm một tiêu chí ở danh sách bên trái để xem chi tiết.
4. Sửa bản nháp rồi bấm "Re-review". Cột Iterations ghi lại điểm từng lần chấm. Không giới hạn số lần chấm.

Bản nháp tối đa 20.000 ký tự.

### Ban tổ chức: `/organizer`

Bật hoặc tắt Self-Check, dán rubric công khai, khai báo guardrails (những điều AI không được tiết lộ) và chọn ai trả phí AI: tự mang key (BYOK) hoặc dùng key của hustly. Phiên bản hiện tại chỉ minh họa giao diện, giá trị không được lưu và key không được gửi đi đâu.

### Tổng hợp: `/dashboard`

Điểm trung bình theo từng tiêu chí và số liệu chung, hiển thị dữ liệu mẫu để ban tổ chức thấy đội nào yếu ở đâu.

### Workspace: `/workspace`

Trang giữ chỗ cho bảng việc của từng đội. Bản Kanban sẽ được gắn vào `app/workspace/page.tsx`.

## Thay AI mô phỏng bằng mô hình thật

Việc chấm điểm nằm trong hàm `reviewDraft` ở `lib/review.ts`, được gọi bởi route `POST /api/review`. Để dùng Gemini, thay thân hàm này bằng lời gọi API, giữ nguyên kiểu trả về `Review`. Lưu ý:

- Dùng project đã bật billing. Gói miễn phí của Gemini có thể dùng nội dung để cải thiện sản phẩm và có người xem; gói trả phí thì không.
- Đưa rubric và guardrails của ban tổ chức vào prompt.
- Không đặt API key trong mã nguồn. Dùng biến môi trường phía server.

## Project Structure

```text
.
├── app/                         Các trang và route (Next.js App Router)
│   ├── api/review/route.ts      POST /api/review: nhận bản nháp, trả kết quả chấm
│   ├── submit/page.tsx          Màn thí sinh: dán bản nháp, xem kết quả
│   ├── organizer/page.tsx       Màn ban tổ chức: rubric, guardrails, cách cấp key
│   ├── dashboard/page.tsx       Tổng hợp theo tiêu chí (số liệu mẫu)
│   ├── workspace/page.tsx       Trang giữ chỗ cho bảng việc của đội
│   ├── layout.tsx               Khung chung: font, thanh điều hướng
│   ├── page.tsx                 Chuyển hướng sang /submit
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
│       └── ReviewDashboard.tsx  Bảng kết quả chấm (rubric, chi tiết, lịch sử)
├── lib/
│   └── review.ts                Rubric mẫu, kiểu dữ liệu và hàm chấm mô phỏng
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

- Điểm số chỉ phản ánh từ khóa trong bản nháp, không đánh giá chất lượng nội dung.
- Cấu hình ở `/organizer` và các lượt chấm ở `/submit` không được lưu sau khi tải lại trang.
- Chưa kiểm tra giao diện trên màn hình nhỏ.
- Chưa có kiểm thử tự động.
