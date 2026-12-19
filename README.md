# HACK@HUSTLY 2026: AI Self-Check

Prototype cho hướng Enhance của HACK@HUSTLY 2026. Tính năng chính là **AI Self-Check**: cổng tự kiểm tra bài nộp, cho phép đội thi dán bản nháp và được chấm theo rubric công khai của **vòng thi** đó, kèm nhận xét và trích dẫn từ chính bài viết. Mỗi cuộc thi có nhiều vòng, và ban tổ chức tự chọn bật Self-Check cho vòng nào, với rubric riêng của vòng đó. Tính năng phụ là **Workspace**: bảng việc Kanban cho từng đội, có AI gợi ý và đánh giá kế hoạch theo rubric của vòng.

Self-Check chạy song song với cách nộp bài hiện tại, không phải một vòng thi có hạn riêng, và chỉ mang tính tham khảo. Ban giám khảo chính thức quyết định điểm cuối cùng.

## Trạng thái hiện tại

| Thành phần | Trạng thái |
|---|---|
| Trang đội thi `/competitions` | Chạy được: danh sách cuộc thi, các vòng, và ô Self-Check ở vòng nào đã bật |
| Trang ban tổ chức `/organizer` | Chạy được: bật hoặc tắt Self-Check và sửa rubric theo từng vòng, lưu lên máy chủ |
| Dashboard tổng hợp `/dashboard` | Chạy được, dùng số liệu mẫu |
| Workspace `/workspace` | Chạy được: đội tạo bảng Kanban từ template, chia việc, lọc, đếm ngược hạn nộp, nơi lưu link nộp bài, AI gợi ý và đánh giá kế hoạch. Mỗi đội có một đường link bí mật, chưa có tài khoản |
| Giao diện | Có hai chế độ sáng và tối, theo cài đặt của hệ thống. Thêm `?theme=light` hoặc `?theme=dark` vào địa chỉ để ép (nhớ lại trên máy). Chưa có nút đổi chế độ |
| Mô hình AI | Mỗi vòng chọn Gemini, Claude, OpenAI hoặc DeepSeek, bằng key của Hustly hoặc key riêng của ban tổ chức. Không có key thì dùng bản **mô phỏng** bằng từ khóa, chỉ cho rubric mẫu của HACK@HUSTLY |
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
| `GEMINI_API_KEY` | Key của Hustly cho Gemini. Dùng project đã bật billing |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` | Key của Hustly cho từng nhà cung cấp còn lại (không bắt buộc). Chỉ vòng chọn "Hustly's key" mới dùng |
| `GEMINI_MODEL` | Đổi mô hình, mặc định `gemini-2.5-flash` |
| `TRUSTED_PROXY` | Đặt `1` khi chạy sau proxy ghi đè `x-forwarded-for` (ví dụ Vercel) để giới hạn tần suất theo từng IP. Không đặt thì mọi người dùng chung một giới hạn 10 lượt mỗi phút |
| `REVIEW_HOURLY_CAP` | Trần tổng số lượt gọi AI mỗi giờ của cả máy chủ, mặc định 300. Chặn chi phí AI dù bị giả IP. Chỉ các lượt gọi Gemini được tính, bản mô phỏng và yêu cầu không hợp lệ thì không |
| `OWN_KEY_HOURLY_CAP` | Trần số lượt chấm mỗi giờ cho **mỗi vòng** dùng key riêng của ban tổ chức, mặc định 100. Bảo vệ tiền của ban tổ chức, không dùng chung trần của Hustly |
| `WORKSPACE_HOURLY_CAP` | Trần số bảng Workspace mới tạo mỗi giờ của cả máy chủ, mặc định 60. Ngoài ra mỗi IP tối đa 10 bảng mỗi giờ khi đặt `TRUSTED_PROXY=1` |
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
4. Chọn **Scoring mode**: `Weighted (%)` (trọng số phải cộng đúng 100, AI chấm mỗi tiêu chí trên thang 0 tới 10 hoặc 0 tới 100 rồi nhân trọng số) hoặc `Points` (mỗi tiêu chí có điểm tối đa riêng, tổng là tổng điểm). Chuyển mode không làm mất số đã nhập. Mục "Global AI instructions" (thu gọn) đặt độ khắt khe `Lenient / Balanced / Strict` và ngữ cảnh chung cho AI.
5. Sửa rubric: tên, trọng số hoặc điểm tối đa, câu hỏi hiển thị cho đội thi. Mỗi tiêu chí có mục thu gọn "Configure AI" (chỉ ban tổ chức thấy): prompt chấm nghiêm ngặt, các mức điểm (score bands) và ví dụ hiệu chỉnh (calibration examples). Tổng sai hoặc điểm ví dụ và band vượt thang thì nút Save bị khóa và có thông báo lỗi.
6. Dán một bài mẫu vào "Test rubric" ở cột bên và bấm "Run test" để chấm thử bằng cấu hình đang sửa, chưa cần lưu (`POST /api/organizer/test-review`, cần mã ban tổ chức, dùng chung giới hạn lượt gọi vì tốn tiền).
7. Chọn **AI cho vòng này** (khối "Who pays for the AI?"): `Hustly's key` (Hustly trả tiền, dùng Gemini) hoặc `My own key` (chọn Gemini, Claude, OpenAI hoặc DeepSeek, nhập model nếu muốn và dán API key của bạn). Bấm "Test key" để thử key trước khi lưu. Key chỉ gửi lên máy chủ một lần và không bao giờ được trả về: sau khi lưu chỉ còn hiện `••••` kèm 4 ký tự cuối, để trống ô key là giữ key cũ.
8. Bật **AI planning help** nếu muốn đội dùng AI gợi ý và đánh giá kế hoạch trên Workspace của vòng này (dùng chung nhà cung cấp, key và trần lượt gọi của vòng).
9. Bấm "Save settings". Cấu hình được lưu trên máy chủ và đội thi thấy ngay khi tải lại trang.

**Template bảng việc**: dưới form Self-Check có mục "Team board template" cho cả cuộc thi. Soạn tối đa 12 task khởi đầu (tiêu đề, ưu tiên, hạn tính theo số ngày trước khi vòng đóng, tiêu chí rubric liên quan) rồi bấm "Save template". Để trống thì dùng bộ task mặc định của Hustly theo loại cuộc thi (Hackathon, Pitch, Case). Bảng đã tạo giữ nguyên task của mình.

Key của ban tổ chức hiện nằm trong bộ nhớ máy chủ, chưa mã hóa và mất khi khởi động lại. Bản thật cần secret manager hoặc database có mã hóa của Hustly. Với `Hustly's key`, máy chủ đọc key từ biến môi trường của nhà cung cấp tương ứng (xem bên dưới).

### Tổng hợp: `/dashboard`

Điểm trung bình theo từng tiêu chí và số liệu chung, hiển thị dữ liệu mẫu để ban tổ chức thấy đội nào yếu ở đâu.

### Workspace: `/workspace`

1. Chọn vòng thi, nhập tên đội và thành viên (1 đến 8 người), bấm "Create board". Bảng có sẵn các task khởi đầu từ template của ban tổ chức hoặc bộ mặc định, hạn tính từ hạn nộp của vòng.
2. Bạn được chuyển tới `/workspace/<id>`. **Đường link này là quyền truy cập duy nhất**: ai có link đều sửa được, nên chỉ gửi cho đồng đội. Trang "Open my last board" nhớ bảng gần nhất trên máy.
3. Bốn cột To Do, In Progress, Review, Done. Mỗi thẻ có độ ưu tiên (Urgent, High, Medium, Low), hạn chót (cam khi còn dưới 24 giờ, đỏ khi quá hạn), tag tiêu chí rubric, người phụ trách và tiến độ việc con. Thẻ trong cột tự xếp theo ưu tiên rồi hạn gần nhất. Chuyển cột bằng hai nút mũi tên trên thẻ, bấm tiêu đề để sửa chi tiết.
4. Bộ lọc `Only High/Urgent` và `My Tasks` (chọn tên mình ở ô "I am", nhớ trên máy).
5. Đầu trang có đếm ngược tới hạn nộp. Phía dưới: Team load (việc mở và quá hạn theo từng người), Submission hub (link GitHub, Figma, Slides, Demo video, Founder memo, chỉ nhận `http(s)`, kèm lối tắt tới Self-Check) và Milestones lấy từ các vòng của cuộc thi.
6. Vòng nào bật AI planning help thì có khung "AI planning help": **Suggest tasks** đề xuất tối đa 8 task (thêm từng cái hoặc tất cả), **Review my plan** cho biết mỗi tiêu chí đã được lên kế hoạch chưa, kèm rủi ro và bước tiếp theo. Không có điểm. Không có key thì trả lời mô phỏng từ chính bảng.

Mọi thay đổi tự lưu. Hai người sửa cùng lúc thì người lưu sau được báo và thấy bản mới nhất (khóa phiên bản), không ghi đè lặng lẽ.

## Cách hoạt động của việc chấm

Trình duyệt chỉ gửi `competitionId`, `roundId` và bản nháp tới `POST /api/review`. Máy chủ tự tra bản cấu hình của vòng thi (có bật Self-Check không, rubric, guardrails), nên người dùng không thể tự đưa rubric hoặc bật vòng đã tắt. Guardrails chỉ trả về qua API của ban tổ chức, không bao giờ gửi tới trang đội thi.

Máy chủ gọi nhà cung cấp mà vòng thi đã chọn (`lib/providers/`: Gemini, Claude, OpenAI, DeepSeek; DeepSeek dùng chung `openai.ts` vì API tương thích) với prompt dựng từ toàn bộ cấu hình: ngữ cảnh chung, độ khắt khe, và với mỗi tiêu chí là prompt chấm, các mức điểm, ví dụ hiệu chỉnh. Bản nháp và ví dụ nằm trong thẻ có escape dấu `<`, được coi là dữ liệu không đáng tin. Điểm AI trả về bị kẹp trong thang của tiêu chí, còn tổng do máy chủ tự tính: mode Weighted là `điểm / thang × trọng số`, mode Points là cộng điểm thô. Dữ liệu rubric cũ (không có `scoringConfig`, `aiGrading`) vẫn đọc được: mặc định là Weighted, thang 10, Balanced. Nếu không có key, rubric mẫu của HACK@HUSTLY được chấm bằng từ khóa, rubric tùy biến, mode Points hoặc nhà cung cấp mà Hustly chưa có key trả lỗi 503. Lỗi key sai hoặc hết hạn mức chỉ hiện chi tiết cho ban tổ chức, đội thi chỉ thấy lỗi chung. Phần prompt chấm, band, ví dụ và ngữ cảnh chung chỉ trả qua API ban tổ chức, không bao giờ tới trang đội thi.

Để thêm nhà cung cấp khác, thêm một hàm kiểu `Call` (`lib/providers/types.ts`), đăng ký trong `lib/providers/index.ts` và `lib/providers/catalog.ts`.

Lưu ý khi dùng key thật: dùng project đã bật billing, vì gói miễn phí của Gemini có thể dùng nội dung để cải thiện sản phẩm. Không đặt key trong mã nguồn.

## Project Structure

```text
.
├── app/                         Các trang và route (Next.js App Router)
│   ├── api/
│   │   ├── review/route.ts      POST /api/review: nhận id vòng thi và bản nháp, trả kết quả chấm
│   │   └── organizer/
│   │       ├── competitions/route.ts   GET: danh sách cuộc thi đầy đủ (cần mã ban tổ chức)
│   │       ├── competitions/[id]/rounds/[roundId]/route.ts   PUT: lưu cấu hình Self-Check của một vòng
│   │       ├── test-review/route.ts    POST: chấm thử bằng cấu hình chưa lưu
│   │       ├── competitions/[id]/board-template/route.ts   PUT: lưu template bảng việc của cuộc thi
│   │       └── test-key/route.ts       POST: thử key AI bằng một lượt gọi rất ngắn
│   └── workspaces/
│       ├── route.ts             POST: tạo bảng từ template
│       └── [id]/
│           ├── route.ts         GET và PUT: đọc và lưu bảng (khóa phiên bản)
│           └── ai/route.ts      POST: AI gợi ý task hoặc đánh giá kế hoạch
│   ├── competitions/
│   │   ├── page.tsx             Danh sách cuộc thi
│   │   ├── [id]/page.tsx        Trang cuộc thi: các vòng và ô Self-Check
│   │   └── loading.tsx
│   ├── organizer/page.tsx       Trang ban tổ chức: form Self-Check theo vòng, cột lưu và chấm thử
│   ├── dashboard/page.tsx       Tổng hợp theo tiêu chí (số liệu mẫu)
│   ├── workspace/
│   │   ├── page.tsx             Tạo bảng việc cho đội
│   │   ├── [id]/page.tsx        Bảng Kanban của một đội (link bí mật)
│   │   └── loading.tsx
│   ├── layout.tsx               Khung chung: font, thanh điều hướng
│   ├── page.tsx                 Chuyển hướng sang /competitions
│   └── globals.css              Design tokens lấy từ Figma, hai bộ màu sáng và tối
├── components/
│   ├── ui/                      Thành phần giao diện dùng chung
│   │   ├── Badge.tsx
│   │   ├── Button.tsx
│   │   ├── CriterionRow.tsx
│   │   ├── Overline.tsx
│   │   ├── Toggle.tsx           Nút bật tắt bộ lọc
│   │   ├── status.ts            Bảng trạng thái Strong / Gap / Weak
│   │   └── index.ts
│   ├── organizer/
│   │   ├── AiProviderSettings.tsx  Chọn nguồn key, nhà cung cấp, model, key và nút Test key
│   │   ├── ScoringSettings.tsx  Chọn mode chấm, độ khắt khe, ngữ cảnh chung
│   │   ├── CriterionCard.tsx    Một tiêu chí: phần công khai và mục "Configure AI"
│   │   ├── TestPanel.tsx        Chấm thử bài mẫu bằng cấu hình đang sửa
│   │   ├── BoardTemplateEditor.tsx  Soạn template bảng việc của cuộc thi
│   │   └── controls.tsx         Switch, nút chọn đoạn, nút xóa dùng chung
│   ├── workspace/
│   │   ├── CreateBoard.tsx      Form tạo bảng
│   │   ├── Board.tsx            Bảng Kanban, bộ lọc, tự lưu và xử lý xung đột
│   │   ├── TaskCard.tsx, TaskDialog.tsx   Thẻ việc và hộp thoại sửa
│   │   ├── TeamLoad.tsx, SubmissionHub.tsx, AiPlanPanel.tsx
│   └── review/
│       ├── SelfCheckPanel.tsx   Ô dán bản nháp và gọi chấm cho một vòng thi
│       └── ReviewDashboard.tsx  Bảng kết quả chấm (rubric, chi tiết, lịch sử)
├── lib/
│   ├── contests.ts              Kiểu Competition, Round, SelfCheck; dữ liệu mẫu; chuẩn hóa dữ liệu cũ và kiểm tra cấu hình
│   ├── store.ts                 Kho lưu trong bộ nhớ máy chủ (thay bằng database sau này)
│   ├── organizerAuth.ts         Kiểm tra mã ban tổ chức
│   ├── rateLimit.ts             Giới hạn lượt gọi theo IP, theo vòng và theo giờ
│   ├── runReview.ts             runAi (chọn key, mô phỏng, giới hạn) dùng chung cho chấm điểm và AI lập kế hoạch
│   ├── workspace.ts             Kiểu bảng việc, ngày giờ, template mặc định, kiểm tra dữ liệu
│   ├── workspaceStore.ts        Kho bảng việc trong bộ nhớ, khóa phiên bản, đẩy ra theo mức dùng gần nhất
│   ├── workspaceView.ts         Sắp xếp, trạng thái hạn, đếm ngược, tải theo người
│   ├── planAi.ts                Prompt, kiểm tra kết quả và bản mô phỏng của AI lập kế hoạch
│   ├── useLocal.ts, useNow.ts   Hook đọc localStorage và đồng hồ
│   ├── review.ts                Rubric mẫu, kiểu kết quả và hàm chấm mô phỏng
│   └── providers/
│       ├── catalog.ts           Danh sách nhà cung cấp, model mặc định (dùng được ở trình duyệt)
│       ├── index.ts             Chọn nhà cung cấp, đọc key của Hustly từ biến môi trường
│       ├── prompt.ts            Dựng prompt, JSON Schema, kiểm tra và kẹp điểm trả về
│       ├── gemini.ts, claude.ts, openai.ts   Gọi API của từng nhà cung cấp (openai.ts cũng chạy DeepSeek)
│       └── types.ts             Kiểu hàm gọi nhà cung cấp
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
- Bảng Workspace nằm trong bộ nhớ máy chủ (tối đa 1000 bảng, bảng ít dùng nhất bị bỏ trước) và ai có link đều sửa được. Chưa có tài khoản, mời thành viên, đồng bộ trực tiếp, bình luận hay nhật ký.
- Chuyển thẻ bằng nút mũi tên, chưa kéo thả.
- Chưa gọi nhà cung cấp AI thật trong lúc phát triển (không có key), nên chất lượng gợi ý và đánh giá kế hoạch thực tế chưa được đo.
- Đã kiểm tra bố cục ở chiều rộng 390px, chưa kiểm tra 768px, bàn phím đầy đủ và trình đọc màn hình.
- Chưa có kiểm thử tự động.
