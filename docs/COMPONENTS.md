# Components - TapHoa39KeToan

## 1. AccountantDashboardComponent — Tổng quan (dữ liệu thật từ 23/10/2026)

**Path**: `components/accountant-dashboard/`
**Route**: `/accountant-dashboard` (trang chủ)

### Chức năng
Theo kỳ ở thanh chọn kỳ (PeriodService); mỗi khối tải riêng, 1 nguồn lỗi chỉ báo lỗi ở khối đó; đổi kỳ nhanh không bị kết quả cũ ghi đè.
- **Thuế GTGT**: lần Đối soát hóa đơn XML (đã xong) có kỳ ĐÚNG kỳ đang chọn → [34] [35] [23] [25] [40] [43]; [22] = số kế toán nhập ở
  Số liệu khai thuế (localStorage `ketoan_v22_<run>`), chưa nhập thì [22] trong XML tờ khai kỳ trước; tính [40]/[43] bằng
  `utils/gtgt.util.ts` `recalcGtgt` (dùng chung với trang Số liệu khai thuế). Kỳ chưa có lần đối soát → trạng thái trống + link
  Đối soát hóa đơn XML / lần đối soát gần nhất (không hiện số).
- **Chứng từ & kiểm tra**: phiếu thu / chi (`/api/cash-vouchers/statistics`, không tính phiếu hủy — KHÔNG phải số dư 111/112),
  phiếu nhập / xuất kho (`/api/warehouse-vouchers/statistics`), lần Kiểm tra HĐ tự động gần nhất (lỗi / cảnh báo, lịch BẬT/TẮT).
- **Hoạt động trong kỳ**: phiếu thu / chi, phiếu kho (bỏ phiếu hủy) + lần đối soát XML tạo trong kỳ → 10 mục mới nhất.
- Thao tác nhanh: Đối soát hóa đơn XML, Kiểm tra HĐ tự động, Đối soát CK, Số liệu khai thuế, Phiếu thu / chi.
- ĐÃ BỎ (23/10/2026): số liệu giả, thẻ Chi phí / Lợi nhuận / số dư 111-112 (chưa có sổ cái + số dư đầu kỳ thật), bộ chọn kỳ riêng,
  nút Khóa sổ giả (PeriodLockService vẫn là demo).

### Dependencies
- PeriodService, ReconciliationService (listRuns, getFigures — có cache IndexedDB), CashVoucherApiService, WarehouseVoucherApiService,
  EinvoiceCheckService

---

## 2. JournalPageComponent

**Path**: `components/journal-page/`
**Route**: `/so-tong-hop/nhat-ky-chung`

### Chức năng
- Sổ nhật ký chung - READ ONLY
- Hiển thị tất cả transactions theo thứ tự ngày
- Filter: Kỳ (tháng/quý/năm), từ ngày - đến ngày
- Drill-down đến chứng từ gốc
- Kiểm tra Nợ = Có

### Dependencies
- JournalService

---

## 3. LedgerPageComponent

**Path**: `components/ledger-page/`
**Route**: `/so-tong-hop/so-cai`

### Chức năng
- Sổ cái theo tài khoản - READ ONLY
- Số dư đầu kỳ + Phát sinh Nợ/Có = Số dư cuối kỳ
- Filter: Kỳ, tài khoản, tính chất TK (Nợ/Có)
- Option hiển thị TK có số dư = 0
- Drill-down đến chứng từ

### Dependencies
- GeneralLedgerService

---

## 4. TrialBalancePageComponent

**Path**: `components/trial-balance-page/`
**Route**: `/so-tong-hop/bang-can-doi-tai-khoan`

### Chức năng
- Bảng cân đối tài khoản
- Tổng Nợ = Tổng Có (validation)
- Tổng hợp tất cả TK với số dư đầu/cuối kỳ

### Dependencies
- TrialBalanceService

---

## 5. BalanceSheetPageComponent

**Path**: `components/balance-sheet-page/`
**Route**: `/bao-cao/bang-can-doi-ke-toan`

### Chức năng
- Báo cáo tài chính: Bảng CĐKT (Mẫu B01-DNN)
- Cấu trúc: Tài sản = Nợ phải trả + Vốn chủ sở hữu
- Filter theo kỳ báo cáo
- So sánh kỳ trước

### Dependencies
- BalanceSheetService

---

## 6. IncomeStatementPageComponent

**Path**: `components/income-statement-page/`
**Route**: `/bao-cao/ket-qua-kinh-doanh`

### Chức năng
- Báo cáo KQKD (Mẫu B02-DNN)
- 15 chỉ tiêu theo TT 133
- Doanh thu - Chi phí = Lợi nhuận
- Summary cards: Doanh thu thuần, Giá vốn, LN gộp, LN thuần

### Template mapping (invoice.models.ts)
```typescript
INCOME_STATEMENT_TEMPLATE: [
  { code: '01', name: 'Doanh thu bán hàng', accountMapping: ['511'] },
  { code: '02', name: 'Các khoản giảm trừ', accountMapping: ['521'] },
  { code: '10', name: 'Doanh thu thuần', formula: '01 - 02' },
  // ... 15 chỉ tiêu
]
```

### Dependencies
- IncomeStatementService

---

## 7. CashFlowPageComponent

**Path**: `components/cash-flow-page/`
**Route**: `/bao-cao/luu-chuyen-tien-te`

### Chức năng
- Báo cáo LCTT (Mẫu B03-DNN)
- 3 hoạt động: Kinh doanh, Đầu tư, Tài chính
- Phương pháp trực tiếp

### Dependencies
- CashFlowService

---

## 8. ChartOfAccountsPageComponent

**Path**: `components/chart-of-accounts-page/`
**Route**: `/danh-muc/tai-khoan`

### Chức năng
- Hệ thống tài khoản theo TT 133
- 3 view modes: Tree / List / Group
- CRUD: Thêm / Sửa / Xem chi tiết TK
- Search & filter
- 8 loại TK (Loại 1-8)

### Account Types
```typescript
ASSET_SHORT      // Loại 1: TS ngắn hạn
ASSET_LONG       // Loại 2: TS dài hạn
LIABILITY_SHORT  // Loại 3: Nợ ngắn hạn
LIABILITY_LONG   // Loại 4: Nợ dài hạn
EQUITY           // Loại 4: Vốn CSH
REVENUE          // Loại 5: Doanh thu
EXPENSE_COGS     // Loại 6: Giá vốn
EXPENSE_OTHER    // Loại 6: Chi phí khác
```

### Dependencies
- ChartOfAccountsService

---

## 9. CashVoucherPageComponent

**Path**: `components/cash-voucher-page/`
**Route**: `/chung-tu/phieu-thu` (RECEIPT) | `/chung-tu/phieu-chi` (PAYMENT)

### Chức năng
- Quản lý phiếu thu/chi tiền mặt
- Workflow: DRAFT → POSTED → CANCELLED
- Tự động sinh bút toán (Journal Entry)
- Multi-line support
- VAT handling

### Bút toán sinh ra
```
Phiếu thu: Nợ 111 / Có 131, 511, 711...
Phiếu chi: Nợ 331, 642, 811... / Có 111
```

### Route Data
```typescript
{ path: 'phieu-thu', data: { type: 'RECEIPT' } }
{ path: 'phieu-chi', data: { type: 'PAYMENT' } }
```

### Dependencies
- CashVoucherService

---

## 10. InvoicePageComponent

**Path**: `components/accountant-pages/invoice-page/`
**Route**: `/ban-hang/hoa-don-ban-ra` (OUTPUT) | `/mua-hang/hoa-don-mua-vao` (INPUT)

### Chức năng
- Quản lý hóa đơn GTGT (TT 78/2021)
- 2 loại: Bán ra (OUTPUT) / Mua vào (INPUT)
- Workflow: DRAFT → POSTED → CANCELLED / ADJUSTED
- Payment tracking: UNPAID → PARTIAL → PAID
- VAT calculation (0%, 5%, 8%, 10%, không chịu thuế)
- Journal entry generation

### Bút toán sinh ra
```
HĐ bán ra:  Nợ 131 / Có 511, 3331
HĐ mua vào: Nợ 156, 152, 642, 133 / Có 331
```

### Route Data
```typescript
{ path: 'hoa-don-ban-ra', data: { type: 'OUTPUT' } }
{ path: 'hoa-don-mua-vao', data: { type: 'INPUT' } }
```

### Features
- Summary cards: Tổng HĐ, Giá trị, VAT, Đã TT, Chưa TT
- Status tabs: Tất cả / Nháp / Đã ghi sổ / Đã hủy
- Filters: Ngày, trạng thái TT, search
- Modals: Create, Detail, Journal, Cancel, Payment

### Dependencies
- InvoiceService (trong models/invoice.service.ts)

---

## 11. PeriodLockPageComponent

**Path**: `components/period-lock-page/`
**Route**: `/he-thong/khoa-so`

### Chức năng
- Khóa sổ kế toán theo kỳ
- Ngăn chỉnh sửa dữ liệu kỳ đã khóa
- Yêu cầu authorization để mở khóa
- Lịch sử khóa/mở

### Dependencies
- PeriodLockService

---

## 12. AuditTrailPageComponent

**Path**: `components/audit-trail-page/`
**Route**: `/he-thong/audit-trail`

### Chức năng
- Theo dõi lịch sử thao tác
- Log: User, Action, Timestamp, Changes
- Filter theo user, action type, date range

### Dependencies
- AuditLogService

---

## 13. PlaceholderComponent

**Path**: `components/placeholder/`
**Route**: Nhiều routes chưa implement

### Chức năng
- Template cho các tính năng chưa phát triển
- Hiển thị title từ route data
- Message "Tính năng đang phát triển"

---

## 14. MainLayoutComponent

**Path**: `layouts/main-layout/`

### Chức năng
- Master layout với sidebar navigation
- Menu 3 mục (22/10/2026) dựng từ `menu.config.ts`: Tiện ích (gồm nhóm Đối soát CK, Kiểm tra số lượng hóa đơn) · Kế toán chi tiết (nhóm 1–11) · Thiết lập — chi tiết ở
  `docs/ROUTES.md` mục "Menu 3 mục". Mặc định mở Tiện ích + Kế toán chi tiết; nhóm chứa trang đang mở tự bung khi điều hướng.
- Thanh chọn kỳ `<app-period-selector>` dính trên đầu vùng nội dung (ẩn khi route data `noPeriodBar: true`)
- RouterOutlet cho child components
- Responsive design
- Cuối sidebar (22/10/2026): email đang đăng nhập + trạng thái Gmail của hộp thư hóa đơn; menu "Kết nối Gmail" (khi
  chưa có refresh token) và "Đăng xuất". Đã bỏ popup `shared/hddt-token-dialog` (đăng nhập cổng thuế GDT — GDT chặn tự động).
- MST công ty (23/10/2026, `CompanyService`): chưa nhập → popup nhập tự hiện; dòng `MST: …` dưới trạng thái Gmail ở góc dưới
  sidebar, bấm để đổi (cũng có trong menu tài khoản).

---

## InvoiceReconciliationPageComponent — Tiện ích "Đối soát hóa đơn XML" (23/10/2026)

**Path**: `components/invoice-reconciliation-page/` — route `/invoice-reconciliation-page` (lazy).

- Bảng quy đổi ĐVT KiotViet: trạng thái + "Cập nhật bảng quy đổi" + "Tải JSON".
- "Chọn thư mục" (`<input webkitdirectory>`) → tóm tắt file sẽ gửi (XML, ZIP, bảng lương, danh mục Vietda, ánh xạ) → kỳ
  tính thuế: **theo thanh chọn kỳ** (mặc định) hoặc tự nhận quý → MST (tùy chọn) → **Đối soát**: nén (0–20%) → upload
  (20–50%) → máy chủ chạy (tiến trình theo bước của BE).
- Kết quả: thẻ số liệu (HĐ vào / ra, mặt hàng cần xem, ngoại lệ Cao / TB / Thấp), lưu ý của script, 15 tab (bỏ "Huong dan" —
  nội dung thành khung "Hướng dẫn đọc tab này"), tải Excel đầy đủ / ZIP XML quy đổi. Bảng = `app-server-table`.
- "Các lần đối soát gần đây" (lưu 7 ngày trên máy chủ): Xem / Xóa. Lần đang xem nằm trên URL `?run=<id>`.
- **02/11/2026 — thu gọn thành QUY ĐỔI**: bỏ 15 tab / bảng + thẻ ngoại lệ; kết quả chỉ còn thẻ HĐ vào / ra / mặt hàng + dòng đã
  quy đổi / giữ nguyên / file sửa-giữ-lỗi, số mặt hàng theo cột 'Bản sao XML', nút Tải Excel / Sửa ánh xạ / Tải XML quy đổi.
  Bảng "gần đây": cột "Dòng quy đổi" thay "Ngoại lệ cao"; `listRuns` thêm `?_=<giờ>` + BE `no-store` (máy 1 không thấy lần
  chạy từ máy 2).
- **Mã HH tự cấp** (BE `TapHoa39KeToanBackEnd/docs/RECONCILIATION.md`): "Cập nhật bảng quy đổi" = lấy lại KiotViet + máy tự cấp
  mã HH (từ HH3212, không trùng) cho mã master mới; trang chỉ hiện 1 dòng số mã / mã tiếp theo. Danh sách mã lưu IndexedDB
  `hh-codes` (`ReconciliationService.hhCodes()` tải lại khi `version` máy chủ đổi). Bản sao XML chỉ ghi mã HH, ĐVT nhỏ nhất;
  `QUYDOI*.xlsx` trong thư mục không còn dùng. ~~Không có nhập danh mục Vietda~~ → xem dòng dưới (14/11/2026).
- **Danh mục Vật tư hàng hóa Vietda** (14/11/2026 — BE có từ 04/11 nhưng FE chưa nối → prod toàn mã tự cấp, Vietda sinh mã
  trùng): nút "Tải danh mục Vietda (.xlsx)" → `ReconciliationService.uploadOldCatalog()` → `POST /api/vietda-codes/old-catalog`
  (máy ghép mã HH/KM cũ: tên trùng + ĐVT = ĐVT nhỏ nhất, 1-1); dòng trạng thái đọc `status.old` + `status.sources`
  (vietda + manual = số mã master dùng mã cũ). "Mã cũ chưa ghép" → `oldUnmatched()` (`GET old-unmatched`): bảng mã cũ + lý do +
  3 gợi ý mã master; bấm gợi ý hoặc gõ mã master → `setManualCode()` (`PUT manual`). Bảng lọc trên máy, hiện 100 dòng đầu
  (≤ vài nghìn dòng, không dùng server-table). Sau khi tải / gán: Đối soát lại → Tải XML quy đổi. BE chỉ nhận mã bắt đầu HH/KM.
- **Hàng chưa có mã HH** (16/11/2026 — kế toán chốt máy KHÔNG tự cấp mã): lần chạy có `run.hh_missing > 0` → thay nút "Tải XML
  quy đổi" bằng cảnh báo (BE trả 409) + bảng `hhMissing(id)` (`GET /runs/{id}/hh-missing`, tính lại theo bảng mã hiện tại):
  mã master, tên, ĐVT nhỏ nhất, số dòng HĐ vào / ra, ≤ 5 gợi ý mã Vietda (bấm = `setManualCode`), ô gõ mã. **Gán chung**: tick
  nhiều dòng (lọc không dấu, tick cả trang hiện) + 1 mã → gán lần lượt (1 mã HH cho nhiều mã KiotViet, vd các vị Mỳ Hảo Hảo).
  "Tải Excel" → `downloadHhMissing()` (`/hh-missing/export`) cho kế toán thêm mã vào Vietda. Gán xong / tải lại danh mục → đối
  soát lại thư mục XML (lần chạy này không có XML quy đổi). Bỏ dòng "mã mới tiếp theo" / "cấp mới".
- **Mã cũ chưa ghép — gán nhiều mã master** (17/11/2026): gán 1 mã cũ không xóa dòng nữa; nút đã gán có ✓ (`assignedOld`), bấm
  tiếp gợi ý khác / gõ mã master khác để dùng chung 1 mã HH (vd 3 vị Mì Siukay), bấm **Xong** (`finishOld`) để ẩn dòng.
- **Rà mã HH** (17/11/2026): 1 nút mở khung `code-panel` có 2 tab (`codeTab`, kiểu tab như Đối soát CK) **Mã cũ chưa ghép** /
  **Mã HH đã ghép** — tab tải dữ liệu lần đầu khi mở (`setCodeTab`), mỗi bảng cuộn trong khung `review-frame` (60vh, tiêu đề
  dính), "Đóng" (`closeCodes`) bỏ dữ liệu cả 2 tab. Tải danh mục Vietda lên lại → tải lại tab đã mở.
- **Mã HH đã ghép** (17/11/2026, tab trong "Rà mã HH"): `assignedCodes()` (`GET /api/vietda-codes/assigned`) → bảng mã
  master ↔ mã HH (tên + ĐVT KiotViet / Vietda, nguồn máy ghép / gán tay, số mã master dùng chung, cờ đáng ngờ của BE: quy cách
  ml/g khác, tên khác xa, ĐVT lệch, sai loại HH/KM, không còn trên KiotViet). Lọc nhanh Đáng ngờ (mặc định) / Dùng chung mã /
  Gán tay / Tất cả + ô lọc không dấu, hiện 100 dòng đầu. Mỗi dòng: gõ mã → **Đổi**, **Bỏ gán** (confirm; mã master về "chưa có
  mã HH") qua `setManualCode`, xong tải lại bảng. "Tải Excel" → `downloadAssignedCodes()` (`/assigned/export`).
- **Hệ số ĐVT Vietda** (17/11/2026): mọi chỗ gán mã (Mã cũ chưa ghép, Hàng chưa có mã HH + Gán chung, Đổi ở Mã HH đã ghép) đi
  qua `saveCode()` — BE trả 409 `need_factor` (ĐVT Vietda khác ĐVT nhỏ nhất KiotViet) → `askFactor()` (prompt, điền sẵn
  `suggested`): "N" = 1 ĐVT Vietda = N ĐVT KiotViet, "/N" = 1 ĐVT KiotViet = N ĐVT Vietda (vd "/4": 1 lốc (4h) = 4 hộp, gửi
  1/N chính xác) → gửi lại `setManualCode(master, hh, heSo)`. Gán chung hỏi 1 lần / cặp ĐVT. Bảng Mã HH đã ghép thêm cột
  **Hệ số ĐVT** (`he_so_text`) + nút Sửa / Nhập hệ số (`changeFactor`). Chữ "ĐVT khác — máy chủ sẽ từ chối" → "sẽ hỏi hệ số".
  `httpErrorText` đọc được `detail` dạng object (`detail.message`).
- **Màu cột Vietda / KiotViet** (17/11/2026, 2 tab Rà mã HH): class `vd` (cam) / `kv` (xanh) trên `th` + `td`, chú thích
  `side-legend` dưới hàng tab.
- **Kỳ "Toàn bộ HĐ trong thư mục"** (mặc định, 02/11/2026): gửi `toan_bo=true` → BE lấy kỳ = ngày HĐ sớm nhất → muộn nhất.
  Lý do: thư mục MuaVao (tháng 9–10) + BanRa (tháng 11) bị "tự nhận quý" chọn Q4 → bỏ 16/20 HĐ vào tháng 9.
- **ZIP XML quy đổi tách hình thức thanh toán**: `Dau vao (quy doi)/Chuyen khoan|Tien mat/…`, `Dau ra (quy doi)/…` —
  `<HTTToan>` đúng "Chuyển khoản" → Chuyen khoan, còn lại (Tiền mặt, TM/CK, biếu tặng, trống) → Tien mat.
- **Bảng "Mặt hàng cần xem"** (02/11/2026) — bảng DUY NHẤT trên trang: `ReconciliationService.reviewItems(id)` →
  `GET /runs/{id}/review`; cột Người bán, Hàng trên HĐ, ĐVT, SL, Máy gợi ý (mã master), Hệ số, Tin cậy, Lý do (mỗi lý do 1 dòng).

- **Đọc mã hàng từ ledger** (26/11/2026, spec `TapHoa39KeToanBackEnd/specs/004-doi-soat-ma-hang-ledger/`): BỎ khối "Danh mục Vật tư
  hàng hóa Vietda" (tải DM, dòng trạng thái Firestore) + khung "Rà mã HH" (2 tab, `code-panel` / `code-tabs` / `side-legend` / cột
  `vd` `kv`) — các mục **Danh mục Vật tư hàng hóa Vietda**, **Mã cũ chưa ghép**, **Rà mã HH**, **Mã HH đã ghép**, **Màu cột** ở trên là
  LỊCH SỬ. Thay bằng dòng "Mã hàng trong XML quy đổi" + nút **Mở trang Hàng hóa** (`/product-page`). "Hàng chưa có mã HH": gợi ý =
  mặt hàng ledger đang dùng (hiện hệ số gợi ý khi ĐVT khác); `saveCode` = `hhHint` → đã gán đúng thì bỏ qua, mã master thuộc mặt hàng
  khác thì báo, ĐVT lệch thì `askFactor` (điền `suggested`; Gán chung hỏi 1 lần / cặp ĐVT) → `ItemService.addMaster(hh, {masterCode,
  masterId, kvUnit, factor})`. `run.ledger_error` → nhãn "Chưa có XML quy đổi: không đọc được danh mục hàng hóa" + khung lỗi
  (`ledgerErrorText`). "Cập nhật bảng quy đổi" không còn ghép mã. Log `[InvoiceReconciliation]`.

- 28/11/2026: ĐƯA LẠI nút **Tải danh mục Vietda** (`app-item-vietda-import`, `@defer`) + khung **Rà mã HH** 3 tab: Máy ghép (tick → `ItemService.importMasters`), Mã HH chưa ghép (gợi ý / gõ mã master, `hhHint` → hỏi hệ số → `addMaster`; mã đang thuộc HH khác → xác nhận rồi `removeMaster` trước), Mã HH đã ghép (Đáng ngờ / Dùng chung / Gán tay / Tất cả, Đổi / Sửa hệ số = `removeMaster` rồi `addMaster`, lỗi → gán lại như cũ; Bỏ gán; Tải Excel). Đọc `ReconciliationService.itemCodes()`.
- 28/11/2026: "Tải XML quy đổi" → `ItemService.lastVietdaImport()` (ledger `GET /items/import-vietda/last`); lần "Nạp từ Vietda" gần nhất > 7 ngày / chưa nạp / còn mã khác thông tin không tick → `confirm()` nhắc nạp lại (tên trong XML lệch tên Vietda → Vietda tự tạo mã mới khi nhập); lỗi đọc ledger → không chặn, chỉ log.

## BankReconciliationHubComponent — Tiện ích "Đối soát CK" bán ra + mua vào (06/11/2026)

**Path**: `components/bank-reconciliation-hub/` — route `/bank-reconciliation-page` (lazy), `?tab=mua-vao` mở tab Mua vào;
`/bank-reconciliation-in-page` redirect về đây. Menu: nhóm Đối soát CK → "Bán ra + mua vào".

> **13/11/2026 — bán ra theo XML, KHÁC BanHang có chủ đích** (user: kế toán đối soát theo chứng từ, không lấy HĐ từ einvoiceapp):
> sao kê chọn 1 lần ở đầu trang; tab **Bán ra** chọn thư mục XML **HĐ đầu ra**, tab **Mua vào** chọn thư mục XML **HĐ đầu vào**.
> 2 tab dùng chung **1 bảng** `components/shared/recon-table` (dòng `ReconViewRow` — `utils/recon-view.util.ts` `saleViewRows` /
> `purchaseViewRows`): cột Số HĐ · Ngày HĐ · Người mua / NCC · Tổng HĐ · Số tiền GD · Giao dịch khớp · Lệch ngày · Trạng thái; màu
> xanh (khớp) / vàng (cần xem) / đỏ (lệch); chip lọc theo `tags`, ô tìm, "Lệch lên đầu", phân trang. Excel: sheet `Ban-ra` và
> `Mua-vao` CÙNG cột (`reconViewTable`) thay `Ban-ra_Doi-soat` / `Ban-ra_CK-nhieu-lan` / `Ban-ra_CK-du` / `Mua-vao` cũ.

- **Sao kê chọn 1 lần** ở đầu trang (.xlsx / .pdf, nhiều file, "Thêm file", "Bỏ sao kê"): .xlsx → `BankReconciliationPageComponent.loadStatementFiles()`
  (Ghi có) + `BankReconciliationInPageComponent.loadBankFiles()` (Ghi nợ); .pdf chỉ phần mua vào. File đã chọn lưu IndexedDB
  (`TienIchCacheService`, key `tpbank-statement-files`) → mở lại trang đọc lại cho bán ra; mua vào tự lưu GD tiền ra như trước.
- 2 tab nhúng 2 trang cũ với `[embedded]="true"` (ẩn header, ô chọn sao kê, nút CSV riêng); cả 2 luôn sống (`[hidden]`) để xuất Excel.
- **Xuất Excel** = 1 file `doi-soat-ck_<từ>_<đến>.xlsx` (`utils/bank-recon-export.util.ts` + `utils/xlsx-writer.util.ts`, không thêm
  thư viện — ghi OOXML + nén `fflate`). Sheet: `Nhap-VietDA` · `Ban-ra_Doi-soat` · `Ban-ra_CK-nhieu-lan` · `Ban-ra_CK-du` · `Mua-vao` · `Thong-tin`.
  - `Nhap-VietDA` (định dạng `taphoa39-doi-soat-ck/1`, tool đọc theo TÊN cột `VIETDA_HEADER`): mỗi GD sao kê 1 dòng, Thu (Ghi có) +
    Chi (Ghi nợ) cùng cột — Loại · Mã GD · Thời gian GD · Ngày GD · Số tiền · Diễn giải sao kê · Người chuyển / nhận · TK đối ứng ·
    Kết quả khớp · **Lập phiếu theo HĐ** (Có/Không) · Lý do không lập · Độ tin cậy · Số HĐ · Ký hiệu HĐ · Ngày HĐ · Tổng HĐ ·
    Mã HĐ KiotViet · Khoản · MST đối tác · Tên đối tác · Trạng thái HĐĐT · Ghi chú. Sắp theo thời gian GD.
  - Thu lập phiếu khi có số HĐĐT CQT chấp nhận và không nháp / phát hành trễ; Chi lập phiếu khi khớp HĐ và độ tin cậy ≠ thấp
    (1 CK trả nhiều HĐ → Số HĐ nối ", "; 1 HĐ trả nhiều lần → lặp HĐ ở từng GD). Chưa chọn XML → GD tiền ra vẫn liệt kê, "Chưa đối soát".
  - Định dạng (06/11/2026): tiêu đề nền xanh đậm chữ trắng, viền mảnh, số `#,##0`. **Màu dòng**: xanh = khớp / lập phiếu theo HĐ ·
    vàng = khớp nhưng cần xem (lệch giờ, tin cậy thấp) · đỏ = không khớp / không lập (thiếu, thừa, HĐĐT nháp / phát hành trễ, ghi chú lệch).
    Nhap-VietDA chỉ xanh / đỏ theo cột "Lập phiếu theo HĐ". Cột kết quả in đậm cùng màu (`XlsxSheet.tones` / `emphasisCols`).
  - Các sheet chi tiết = đúng cột CSV cũ (`reconTable` / `multiTransferTable` / `excessTransferTable` trong util mirror, `purchaseReconTable`).
- Nút nhỏ "CSV cho tool VietDA (bản cũ)" = `doi-soat-ck_*.csv` như trước — tool `tools/vietda-xml-import` bản hiện tại còn đọc file
  này; bỏ khi tool đọc được sheet `Nhap-VietDA`.

## CkSnapshotPageComponent — "CK nhiều lần / CK dư (BanHang)" (13/11/2026)

**Path**: `components/ck-snapshot-page/` — route `/ck-snapshot-page` (lazy), menu Đối soát CK. Chỉ ĐỌC bản lưu 2 tab CK nhiều lần / CK dư
do BanHang tự ghi khi nhân viên chạy Đối soát CK có sao kê + HĐĐT (`services/ck-snapshot.service.ts` → KeToanBackEnd
`GET /api/bank-reconciliation/ck-snapshots`; schema `ReconSnapshotRow` trong util mirror). Khoảng ngày = thanh chọn kỳ; báo ngày nào
chưa có bản lưu. 2 tab, chip Tất cả / Lệch / Ghi chú lệch, ô tìm (khớp 1 khoản → hiện cả HĐ), màu dòng xanh / vàng / đỏ, Xuất Excel
2 sheet. Ít dòng nên lọc trên trình duyệt (không qua server-table). → `TapHoa39BackEnd/docs/BANK-RECON-SNAPSHOTS.md`
29/11/2026: CK dư trả lại khách bằng TIỀN MẶT (`refundCash`) → nền cam + nhãn **TRẢ LẠI TIỀN MẶT**, chip lọc, số đếm ở tab, cột Excel "Trả lại bằng".

## BankReconciliationPageComponent — Tiện ích "Đối soát CK" (23/10/2026)
> 06/11/2026: nhúng trong BankReconciliationHubComponent (tab Bán ra) — `@Input() embedded`, `loadStatementFiles(files, append)`, `exportData()`.
>
> **13/11/2026 — nguồn HĐ = thư mục XML HĐ đầu ra** (`services/sale-invoice-source.service.ts`, IndexedDB `xml-out` dùng chung trang
> Kiểm tra số lượng HĐ đầu ra; bên bán = MST công ty). Bỏ "Lấy HĐĐT" / einvoice (`BankReconciliationService` không còn trang nào dùng)
> và tab CK nhiều lần / CK dư (XML không có ghi chú KiotViet). XML chỉ có NGÀY lập (= ngày phát hành) + `HTTToan`:
> - `toRecon`: giờ HĐ = ngày lập 00:00; mã HĐ "HĐĐT <số>"; `HTTToan` → CK / TM / TMCK (TM chỉ khớp GD dư trong cùng ngày).
> - Khớp `reconcileWithFallback` với `windowBeforeMin 0 / windowAfterMin 1439` (cùng ngày) + `lateWindow` [−3 ngày, +1 ngày]
>   (`EINVOICE_PUBLISH_LAG_DAYS`). GD TRƯỚC ngày lập = "Khớp (phát hành trễ)" xanh, chỉ ghi chú; GD SAU = vàng.
> - Lấy HĐ lập đến ngày cuối + 3 ngày; HĐ sau kỳ không khớp GD thì bỏ (không báo thiếu GD).
> - Bản XML lưu trước 13/11 chưa có `httt` → coi như CK, trang nhắc chọn lại thư mục.
> - Đo thử 12/11/2026 (143 GD, HĐ giả lập phát hành hôm sau): khớp 96,5% (einvoice 99,3% — chênh chủ yếu HĐ "chuyển khoản N lần").
> Các ý dưới đây là bản einvoice cũ (03–12/11/2026).

**Path**: `components/bank-reconciliation-page/` — route `/bank-reconciliation-page` (lazy). Port BanHang cùng tên.

- Chọn 1 / nhiều file Bảng kê TPBank (.xlsx, `utils/tpbank-statement.util.ts`) → khoảng ngày = ngày GD thực tế trong file;
  chưa import → theo thanh chọn kỳ (`PeriodService`). "Bỏ sao kê" → về theo kỳ.
- **Lấy HĐĐT** (03/11/2026, trước là "Lấy hóa đơn KiotViet") → `BankReconciliationService.load()`: đọc HĐĐT einvoice đã lưu trên
  máy chủ (`einvoice_bill_days`, mọi PTTT); ngày chưa lấy / chưa hết ngày → máy chủ lấy từ einvoice (≤ 7 ngày / lần, có tiến trình).
  **Lấy lại từ einvoice** = mọi ngày. Cache IndexedDB key `hddt-range:` (bản `ck-range:` cũ là HĐ KiotViet, bỏ).
- Khớp: `readEInvoiceBills` → `reconcileWithFallback` (HĐ CK trước, GD dư thử HĐĐT ghi TM trong khung giờ) + dung sai tiền lẻ
  `EINVOICE_AMOUNT_TOLERANCE`. Ô Tổng tiền vào hiện "khớp X%" (mục tiêu > 90%; đo 09/2026 98,3%, 03/2026 90,6%).
- HĐĐT trùng (12/11/2026): ≥ 2 HĐĐT cùng mã HĐ KiotViet → Gợi ý "HĐĐT trùng: HD447316 có 2 HĐĐT (34653, 34655) — cần xử lý
  bản thừa" (`einvoiceDuplicate`); bản không có GD = "HĐ thiếu GD" đỏ. Kế toán xử lý HĐĐT thừa (điều chỉnh / sai sót).
- Khớp theo số tiền + 3 tab Đối soát / CK nhiều lần / CK dư + Xuất CSV: y BanHang (`utils/transfer-reconcile.util.ts`).
  Khác BanHang: bảng 2 cột **phân trang** (100–1000 dòng / trang, KeToan chưa có `@angular/cdk`), bỏ nút "Đánh sao HĐ thiếu".
- (23/10/2026) Tab CK nhiều lần + CK dư có cột **Số HĐ** (số HĐĐT CQT đã chấp nhận, `readKvEInvoice`; chưa có → trống, rê chuột xem
  trạng thái). CSV các tab vốn đã có cột HĐĐT.

## TaxFiguresPageComponent — Tiện ích "Số liệu khai thuế" (bước 5, 23/10/2026)

**Path**: `components/tax-figures-page/` — route `/tax-figures-page?run=<id>` (lazy), mục CUỐI của Tiện ích (`tailItems` trong menu).

- Chọn lần đối soát (mặc định mới nhất; nhắc khi khác kỳ đang chọn). Chỉ hiện số để copy / paste HTKK — nút copy = số thuần.
- **01/GTGT**: dòng theo thứ tự HTKK (`tk_rows` của BE); ô **[22]** sửa được → tính lại [40a] [40] [41] [43] ngay (nhớ theo lần
  đối soát trong localStorage `ketoan_v22_<id>`, nút Mặc định); cột Đã nộp / Kết quả khi thư mục có XML tờ khai cùng kỳ.
- **Phụ lục 142**: [06] [08] [09] + bảng I / II (server-table). **Bảng kê bán ra / mua vào**: server-table (lọc cột Nhóm, xuất
  Excel / CSV theo bộ lọc) + nút tải bảng kê Excel theo mẫu 01-1.
- **05/KK-TNCN**: từ bảng lương trong thư mục đối soát, hoặc chọn file bảng lương (+ XML tờ khai đã nộp để so) → tính theo kỳ đang
  chọn (`POST /api/reconciliation/tncn`); bảng chi tiết theo người.

## Ledger8 / Ledger9 — Tiện ích "Kiểm tra số lượng hóa đơn" (23/10/2026)

- Đọc thư mục XML HĐĐT trên máy (app FDI) bằng `utils/invoice-xml.util.ts` (`readInvoiceFiles` — XML + ZIP lồng, `DOMParser`,
  khóa trùng MST bán | ký hiệu | số; `detectCompanyMst(invoices, 'buyer' | 'seller')`) — không tải XML lên máy chủ.
- **28/10/2026 — Link HĐ gốc (mã tra cứu), bỏ đối chiếu Gmail ở ledger-8** (user): `utils/invoice-lookup.util.ts` `detectLookup(MSTTCGP,
  TTKhac phần đầu HĐ)` → `LocalXmlInvoice.lookup {tcgp, provider, code, codeField, url, direct}` + `mccqt`. Bảng NCC HĐĐT theo MSTTCGP
  (MISA `TransactionID` → mở thẳng `meinvoice.vn/tra-cuu/?sc=`; Viettel `Mã số bí mật`; Thái Sơn `Mã TC` + `DC TC`; M-invoice
  `Số bảo mật`; EasyInvoice `Fkey` + `PortalLink`…). Khảo sát 144 HĐ đầu vào thật: 111 có mã; BKAV / VNPT / MobiFone không ghi mã
  vào XML → nút "Tra cứu CQT" (hoadondientu.gdt.gov.vn, chép sẵn MST bán / ký hiệu / số / tiền). MSTTCGP lạ → chip "NCC HĐĐT chưa
  biết" → gửi 1 XML để thêm vào `PROVIDERS`. Lưu máy chủ: `InvoiceLookupService` → `/api/invoice-lookups` (Firestore `invoice_lookups`).
  - **ledger-8** viết lại: chọn thư mục XML + **Đếm nhanh** (giữ) + bảng **Danh sách HĐ đầu vào — link HĐ gốc** = XML trong kỳ gộp bản
    lưu máy chủ của kỳ (≤ 92 ngày; máy khác không cần thư mục), khóa MST bán | mẫu số + ký hiệu | số. Chọn thư mục → tự lưu MỌI HĐ
    trong thư mục lên máy chủ (+ nút "Lưu lên máy chủ"). Nút HĐ gốc là thẻ `<a>`: mở thẳng (xanh lá) / trang tra cứu NCC + chép mã
    (xanh dương) / cổng CQT + chép thông tin (xám). Lọc theo loại link, tìm, phân trang 50, Xuất CSV. Bản XML lưu IndexedDB trước
    28/10 không có `lookup` → nhắc chọn lại thư mục. Đã gỡ tab "Links HĐ Gốc (Gmail)" và "Đối chiếu Gmail vs XML" (đoạn dưới là lịch sử).
  - **ledger-9**: XML máy tính tiền không có mã tra cứu → cột "Mã tra cứu" = `verify_code` của HĐĐT KiotViet (`/api/einvoice-check/bills`
    trả thêm `verify_code`, `cqt_code`), link HĐ gốc = einvoiceapp. Mỗi lần lấy HĐĐT MỚI từ KiotViet → tự lưu link (chiều `out`, không
    gửi thông tin người mua). Bản HĐĐT lưu trên máy trước 28/10 không có mã → nhắc "Lấy lại từ KiotViet".
  - **Chọn file ZIP / RAR** (30/10/2026, user): ledger-8, ledger-9, Chuyển khoản HĐ đầu vào, Đối soát hóa đơn thêm nút "Chọn file
    ZIP / RAR" cạnh "Chọn thư mục" (`accept=".zip,.rar,.xml"`, chọn nhiều file). `utils/archive.util.ts` `expandArchives(files, keep)`
    giải nén trên trình duyệt (ZIP fflate, RAR `node-unrar-js` WASM — chỉ tải ~42 KB JS + 200 KB `unrar/unrar.wasm` khi gặp .rar),
    file nén lồng nhau ≤ 3 cấp, bỏ 1 cấp thư mục chung (nén cả thư mục "T10" → như chọn thư mục T10). `readInvoiceFiles` đọc thẳng
    .zip / .rar. Đối soát hóa đơn: file chọn giải nén rồi `scanFolder` như thư mục (bảng lương / danh mục ở gốc file nén vẫn nhận); RAR
    nằm trong thư mục chọn cũng giải nén trên máy (máy chủ không đọc RAR). Spec `archive.util.spec.ts` có RAR thật (XML giả lập).
  - **ledger-8 — Gán link tra cứu** (28/10/2026 tối, user: "chỉ vài NCC mới hiện Mở HĐ gốc / Tra cứu NCC"): khảo sát 150 XML thật — 38 HĐ
    không có mã (BKAV 22 · VNPT 11 · MobiFone 3 · 0101162173 2), 10 HĐ có mã nhưng NCC HĐĐT chưa biết trang tra cứu (0401486901
    `QuanLy_SoBaoMat`, 0312303803 `Mã tra cứu hóa đơn`, 0100727825 `KeySearch`, 0105232093). Thay vì đoán tên miền NCC: khung vàng
    **"N HĐ chưa có link NCC"** gom nhóm (có mã → theo NCC HĐĐT; không mã → theo người bán), bấm nhóm / nút ✎ ở dòng → hộp thoại 3
    bước: mở email HĐ (nếu Đếm nhanh đã ghép) → dán link → chọn phạm vi (mọi HĐ dùng NCC HĐĐT / mọi HĐ của người bán / chỉ HĐ này).
    Link dán chứa mã tra cứu của HĐ → tự thành link mẫu `{code}` → mọi HĐ cùng nhóm MỞ THẲNG; link có tham số lạ → cảnh báo link riêng
    1 HĐ. Ưu tiên khi hiển thị: link riêng HĐ > theo người bán > theo NCC HĐĐT > XML / `PROVIDERS` (không đè link mở thẳng có sẵn).
    Chip "Link tra cứu đã gán (n)" → bảng xem / xóa. Ước tính 150 XML thật: 13 lần gán (4 NCC HĐĐT + 9 người bán) là phủ hết.
- (lịch sử, đã gỡ 28/10/2026) **Đầu vào** (`ledger-8-dong-bo-hoa-don-v2`): giữ HĐ bên mua = công ty → đối chiếu với Gmail portal-links (thay GDT), kỳ mặc định
  theo thanh chọn kỳ. Logic so khớp `_matchAndCompare` giữ nguyên (trường `gdtData` nay là dữ liệu XML). Gmail thiếu MST (HAR
  23/10: 17/20 email) → khớp số HĐ + ký hiệu (bỏ chữ số mẫu số đầu); Gmail lấy đúng kỳ (`before_date`, page_size 500).
  Ghép viết lại 23/10/2026 (`_matchAndCompare`, sau lần chạy Gmail thật tháng 10: 143 email chỉ ra 101 dòng): email không đọc
  được số HĐ → dòng "Gmail không đọc được số HĐ" (có tiêu đề + nút mở email); chỉ gộp email cùng số + ký hiệu + MST + người
  gửi ("N email"), cùng số khác ký hiệu / người gửi = HĐ khác; mỗi HĐ XML ghép 1 email, email khác trúng HĐ đã ghép cộng vào số
  email của dòng; email chưa lấy được số tiền hiện "?" thay vì 0 đ. Thẻ tổng thêm "Chưa có số tiền", "Gmail không đọc được số
  HĐ", "Email gửi trùng" + dòng cộng đối chiếu số email.
- **Đầu ra** (`ledger-9-dong-bo-hoa-don-dau-ra`, viết lại): giữ HĐ bên bán = công ty → so với HĐĐT KiotViet đã phát hành
  (`EinvoiceCheckService.listBills`, ≤ 92 ngày) theo mẫu số + ký hiệu + số → Khớp / Lệch số tiền (chưa thuế, thuế, tổng TT) /
  Chỉ XML / Chỉ KiotViet; nháp chỉ đếm. Lọc, tìm, phân trang 100, Xuất CSV, link mở HĐ trên einvoiceapp.
- (23/10/2026) Cả 2 trang: MST công ty lấy từ `CompanyService` (chưa nhập mới tự nhận; khác MST tự nhận → cảnh báo). XML đã đọc,
  HĐĐT / link Gmail đã lấy lưu IndexedDB (`TienIchCacheService`) → quay lại trang hiện ngay kết quả cũ; "Lấy lại từ KiotViet" /
  "Tải lại" / chọn lại thư mục để cập nhật.
- (23/10/2026 chiều) Cả 2 trang: bỏ ô Từ / Đến ngày (cả tab Links HĐ gốc) — khoảng ngày = KỲ ở thanh chọn kỳ (đổi kỳ → hiện kết quả
  đã lưu của kỳ mới); đọc XML, lấy HĐĐT, lấy Gmail chạy NỀN (`BackgroundJobService`) → chuyển trang không dừng, quay lại thấy tiến độ.
  Đầu ra bỏ nút "Theo ngày trong XML"; kỳ > 92 ngày → nhắc chọn Tháng / Quý.
- (25/10/2026) Quay lại trang khi việc còn chạy → loading hiện NGAY (getter `xmlBusy` / `liveBusy` / `countBusy` (đầu vào),
  `xmlBusy` / `kvBusy` (đầu ra) = cờ trang HOẶC `BackgroundJobService` còn việc), không đợi đọc bản XML đã lưu; đang đọc XML có
  vòng xoay lớn kèm tiến độ. Ở trang khác: khung "Đang chạy nền" của MainLayout.

## InvoiceCheckPageComponent — Tiện ích "Kiểm tra HĐ tự động" (23/10/2026)

**Path**: `components/invoice-check-page/` — route `/invoice-check-page?run=<id>` (lazy, không thanh chọn kỳ).

- Trạng thái lịch tự kiểm của máy chủ (00:00, 12:00, 17:00, 21:00); **Kiểm tra ngay**: chỉ HĐ nháp còn tồn (23/10/2026 bỏ kiểm HĐ
  đã phát hành) → hỏi tiến trình mỗi 1,5 giây.
- Kết quả: thống kê (HĐ lỗi / cần xem / không lỗi / mặt hàng chưa biết thuế suất đúng), tab HĐ có lỗi (mặc định) · Tất cả HĐ ·
  Chưa biết thuế suất đúng (có khung giải thích nguồn thuế suất) · Mã không có trong bảng quy đổi · Thuế suất đúng theo mã master.
  Mã HĐ = link mở đúng HĐ trên einvoiceapp (`?id=`) + nút copy. Lệch tiền ≥ 1đ = Lỗi, TRỪ thuế làm tròn lên / xuống < 1đ (thuế dòng; thuế nhóm = cộng các dòng đúng) — user 23/10/2026 chiều.
- Đặt thuế suất đúng: tại dòng lỗi ("Đúng là 10%" / "Khóa 8%"), tại bảng chưa có thuế suất, hoặc bảng thuế suất (chọn / bỏ) →
  `PUT /tax-rates`, áp dụng từ lần kiểm sau. Lịch sử các lần kiểm.
- (26/10/2026) Xóa lần kiểm: ô chọn từng dòng + chọn nhanh Tất cả / Lịch tự động / Người bấm → **Xóa đã chọn**; nút thùng rác
  từng dòng. Có hỏi xác nhận; lần đang chạy không chọn / xóa được. Xóa lần đang xem → mở lần mới nhất còn lại. Máy chủ vẫn tự
  giữ 60 lần gần nhất (`EINVOICE_CHECK_KEEP_RUNS`).
- (21/11/2026 → bỏ 25/11/2026) thử kiểm HĐ hôm nay mọi trạng thái; nay quay lại chỉ HĐ nháp.
- (25/11/2026) **Tự sửa HĐ nháp**: sau mỗi lần kiểm, máy chủ tự sửa lỗi thuế suất / tiền dòng / tổng hợp thuế (giữ tiền sau thuế)
  rồi kiểm lại (`TapHoa39KeToanBackEnd/docs/TIEN-ICH-JOBS.md`). Trang: thẻ "HĐ đã tự sửa", tab **Đã tự sửa**, cột Kết quả hiện
  mức trước → sau, ô Chi tiết có khung trước / sau từng dòng (TS, đơn giá, chưa thuế, thuế, sau thuế) + tổng HĐ + "Lỗi trước khi
  sửa", rồi tới lỗi sau khi sửa. Kiểu `BillFix` trong `einvoice-check.service.ts`.
- (30/10/2026) **Kiểm PDF lúc phát hành**: máy chủ lấy PDF einvoice dựng khi bấm "Phát hành" (gộp 5 HĐ / lần như phát hành nhiều HĐ)
  rồi so với dữ liệu HĐ → lỗi loại `PDF: ...` hiện chung bảng lỗi (không cần UI riêng). Tóm tắt lần kiểm thêm dòng "Đã so PDF lúc phát
  hành của n HĐ" (`counts.pdf_checked`, `pdf_single`, `pdf_errors`). Chi tiết: `TapHoa39KeToanBackEnd/docs/TIEN-ICH-JOBS.md`.
  Cột **PDF** mỗi HĐ: Khớp / Khác dữ liệu / Không đọc được (`*` = không khớp PDF gộp, máy đã đọc PDF riêng; lần kiểm cũ để trống) +
  nút **Xem PDF** (`openPdf`: mở tab trống ngay lúc bấm rồi gán blob tải qua `billPdf` — tránh trình duyệt chặn popup sau await).

## ToolsDownloadPageComponent — Tiện ích "Tải công cụ" (02/11/2026)

**Path**: `components/tools-download-page/` — route `/tools-download-page` (lazy, không thanh chọn kỳ).

- Danh sách công cụ chạy trên máy kế toán (mảng `tools` trong component: tên, mô tả, yêu cầu, các bước), mỗi công cụ 1 nút tải
  `tools/<thư mục>.zip` (link tĩnh, không qua BE).
- Zip do `scripts/pack-tools.mjs` sinh vào `public/tools/` (gitignore) — chạy tự động ở `prebuild` / `prestart`, nên deploy phải
  build bằng `npm run build -- --configuration production` (không gọi thẳng `ng build`). Mỗi thư mục con của `tools/` = 1 zip, gốc zip
  là tên thư mục; bỏ `__pycache__`, `*.pyc`, file `_vietda-*` (log / sổ đã nạp của tool VietDA).
- Thêm công cụ mới: tạo thư mục `tools/<tên>/` (kèm README.md) + thêm 1 phần tử vào `tools` của component (`file: '<tên>.zip'`).

## ItemMappingPageComponent — Tiện ích "Ánh xạ hàng hóa" (23/10/2026)

**Path**: `components/item-mapping-page/` — route `/item-mapping-page?run=<id>` (lazy, `canDeactivate` → `canLeave()`).

- Chọn lần đối soát (mặc định mới nhất) → tab Đầu vào / Đầu ra (bảng `anh-xa-*` của BE, phân trang / tìm / lọc / sắp xếp ở BE).
- Sửa được (cột vàng): **Đã kiểm** (checkbox), **Mã master** (+ nút tìm theo mã / mã vạch / tên trong bảng quy đổi KiotViet;
  bấm tên = chọn mã, bấm 1 ĐVT = chọn mã + hệ số của ĐVT đó), **Hệ số** (nhận `24`, `0.5`, `1.234,5`; sai → ô đỏ, không cho
  lưu), **Mã Vietda**. "SL quy đổi" tính lại ngay khi sửa hệ số.
- Lọc nhanh theo cờ "Cần xem": Chưa ghép · Thiếu hệ số · Tin cậy thấp · Lệch ĐVT. Thay đổi chưa lưu giữ khi chuyển trang /
  lọc; hoàn tác từng dòng hoặc "Bỏ thay đổi"; rời trang / đóng tab khi chưa lưu → hỏi lại.
- **Lưu** → `PUT /runs/{id}/mapping` (cột "Đã lưu" = Có) → **Chạy lại đối soát** → mở lần chạy mới ở trang Đối soát.
- Trang Đối soát có nút "Sửa ánh xạ hàng hóa (n cần xem)"; lần chạy lại ghi "Chạy lại" và ẩn nút tải XML quy đổi.
- (14/11/2026) **Bảng gọn mặc định**: chỉ Đã kiểm · Tên HĐ · ĐVT · Người bán · Mã master · Tên/ĐVT master · Hệ số · Cần xem; nút
  "Hiện đủ cột" (nhớ ở `localStorage` `itemMapping.fullColumns`) hiện thêm SL, Mã/Tên/ĐVT HH, cách ghép, tin cậy, gợi ý khác, đã lưu.
  **Bỏ sửa Mã Vietda / Hệ số Vietda** (chỉ đọc, cột "Mã HH"): web chạy `master_mode` → mã HH luôn theo Mã master, giá trị sửa tay bị
  BE bỏ qua; gán mã cũ Vietda ở bảng "Mã cũ chưa ghép" trang Đối soát. Bỏ chip lọc "Thiếu hệ số Vietda".

## ServerTableComponent — bảng phân trang phía máy chủ (23/10/2026)

**Path**: `components/shared/server-table/` — `<app-server-table [source]="...">`, `source: ServerTableSource`
`{ id, load(query) → Observable<TabPage>, export?(format, query) }`. Đổi `id` → về trang 1, xóa lọc.

- Tìm (không cần dấu), lọc từng cột (dòng ô lọc dưới tiêu đề), bấm tiêu đề để sắp xếp (tăng → giảm → bỏ), phân trang
  20–500 dòng, xuất Excel / CSV đúng bộ lọc. Gõ xong 0,4 giây mới gọi BE.
- Định dạng theo `formats` (mã định dạng Excel của script: `#,##0`, `#,##0.00`, `#,##0.###`, `0.0%`), ngày `dd/mm/yyyy`,
  số không có định dạng (số HĐ, STT) hiện nguyên. **Bảng mới có nhiều dòng nên dùng component này.**

---

## PeriodSelectorComponent (22/10/2026)

**Path**: `components/shared/period-selector/` — đặt trong MainLayout, không đặt lại trong từng page.

- Nút: Hôm nay · Tuần này · Tháng · Quý · Năm · Từ ngày – đến ngày; nút ◀ ▶ = kỳ trước / kỳ sau.
- Tháng / Quý / Năm: chọn bằng dropdown (năm 2020 → năm sau); Từ ngày – đến ngày: 2 ô ngày + "Áp dụng" (lỗi hiện ngay
  trên thanh). Bên phải hiện khoảng ngày thật của kỳ.
- Trạng thái nằm ở `PeriodService` (`docs/SERVICES.md`).

---

## LoginPageComponent (22/10/2026)

**Path**: `components/login-page/` — route `/login` (ngoài MainLayout, `loginGuard`)

### Chức năng
- Nút "Đăng nhập bằng Google" → `AuthService.signInWithGoogle()`; lỗi whitelist / popup bị chặn / máy chủ không phản hồi
  hiện ngay trên trang.
- Đăng nhập xong mà hộp thư hóa đơn chưa có refresh token Gmail → bước "Kết nối Gmail" (1 lần) hoặc "Để sau".
- Xong → `returnUrl` (chỉ nhận đường dẫn nội bộ) hoặc `/accountant-dashboard`.

### Dependencies
- AuthService

## BankReconciliationInPageComponent — Tiện ích "Đối soát CK → Chuyển khoản HĐ đầu vào" (23/10/2026)
> 13/11/2026: bảng kết quả = `app-recon-table` dùng chung tab Bán ra (`purchaseViewRows`; tin cậy thấp → vàng); chip / tìm / phân trang nằm trong bảng.
> 06/11/2026: nhúng trong BankReconciliationHubComponent (tab Mua vào) — `@Input() embedded`, `loadBankFiles(files, append)`; route cũ redirect.

**Path**: `components/bank-reconciliation-in-page/` — route `/bank-reconciliation-in-page` (lazy).

Giống "Chuyển khoản HĐ đầu ra" nhưng HĐ là HĐ **mua vào** và tiền là tiền **ra** (Ghi nợ) trên sao kê TPBank.
- **Nguồn HĐ** (chọn 1, nhớ lựa chọn): thư mục XML (app FDI `…\purchase`) hoặc Gmail — dùng chung bản đã đọc / đã lấy với Kiểm tra số lượng
  HĐ đầu vào (`PurchaseInvoiceSourceService`, IndexedDB `xml-in` / `gmail-links:*:<kỳ>`, chạy nền). HĐ theo kỳ ở thanh chọn kỳ; XML dùng cả
  HĐ ngoài kỳ để ghép tiền trả HĐ cũ nhưng chỉ báo "HĐ chưa thấy CK" cho HĐ trong kỳ. Gmail: chỉ email có số HĐ + số tiền mới đối soát được.
- **Sao kê**: 1 hoặc nhiều file Bảng kê TPBank → `utils/tpbank-debit.util.ts` (cột D Ghi nợ; bỏ GD trùng khi chọn trùng file), lưu
  IndexedDB `tpbank-debit`. Đo thật: sao kê tháng 9 = 86 GD tiền ra (3.803 GD tiền vào), 100% có chủ TK nhận.
- **Ghép** `utils/purchase-transfer-reconcile.util.ts`: 1 CK = 1 HĐ (số tiền bằng nhau, ưu tiên tên người nhận giống tên NCC — bỏ
  "Công ty / TNHH / Thương mại…", không dấu — hoặc diễn giải có số HĐ, ngày gần) → 1 CK trả nhiều HĐ cùng NCC (2–8 HĐ) → 1 HĐ trả
  nhiều lần (2–4 CK) → HĐ chưa thấy CK / CK không có HĐ (kèm gợi ý CK / HĐ cùng NCC lệch số tiền). CK trong [ngày HĐ − 30, + 120 ngày].
  Độ tin cậy cao / vừa / thấp ("Khớp — cần xem" = chỉ khớp số tiền, tên người nhận khác tên NCC).
- Thống kê, lọc theo kết quả, tìm, phân trang 100, Xuất CSV, mở email gốc (nguồn Gmail).

## TableLoadingComponent — vòng xoay "đang tải" của bảng (23/10/2026)

**Path**: `components/shared/table-loading/` — `<app-table-loading [text]="..." [overlay]="true|false">`.
- Mặc định (chưa có bảng): vòng xoay + chữ giữa vùng bảng (cao ≥ 160px). `overlay` (đang tải lại khi đã có bảng): phủ mờ lên bảng cũ —
  phần tử cha phải `position: relative`.
- Dùng ở: `server-table` (mọi bảng Đối soát hóa đơn XML / Số liệu khai thuế), Kiểm tra HĐ tự động (mở lần kiểm, bảng thuế suất), Số liệu
  khai thuế, Ánh xạ hàng hóa, Chuyển khoản HĐ đầu ra / đầu vào, Kiểm tra số lượng HĐ đầu vào / đầu ra (cả bảng Links HĐ gốc), Tổng quan.

- (24/10/2026) **Chuyển khoản HĐ đầu vào chọn được sao kê PDF** (`utils/tpbank-pdf.util.ts`, `pdfjs-dist` 4.10.38 tải khi cần; worker nạp như module
  qua `globalThis.pdfjsWorker`, không cần file asset): file PDF TPBank in xoay ngang — mỗi GD 1 cột dọc, mỗi thông tin 1 dải y; đo trên T03.pdf (22 trang):
  đủ 384 GD ghi có + 45 GD ghi nợ, khớp file xlsx cùng tháng từng GD (PDF có thể CẮT tên chủ TK quá dài — so tên vẫn ghép được).
  Chọn lẫn .xlsx + .pdf: gộp, bỏ GD trùng theo mã GD (`mergeDebitStatements`).
- (24/10/2026) **Chuyển khoản HĐ đầu ra**: lấy xong mà KiotViet không có HĐ CK nào trong khoảng ngày → cảnh báo rõ. Đo 24/10/2026: KiotViet chỉ
  ghi phương thức "chuyển khoản" từ khoảng đầu 04/2026 (tháng 3: 25–40 HĐ / ngày, 0 HĐ CK) → tháng 3 trở về trước không đối soát được.
- (24/10/2026) Kiểm tra HĐ tự động: lịch 4 giờ / ngày → chỉ hiện "Lần tới" gần nhất (trước bị lỗi NG0955 trùng khóa `einvoice_check`).
- (25/10/2026) **Chuyển khoản HĐ đầu vào — nhiều sao kê**: chọn nhiều file 1 lần (Ctrl / Shift, vd T01.pdf + T02.pdf + T03.pdf, trộn .xlsx / .pdf)
  hoặc **Thêm file** vào sao kê đang dùng; chip từng file (số GD tiền ra, tổng) có nút bỏ file. Bỏ GD trùng theo mã GD + giờ + số tiền
  (TPBank ghi PHÍ chuyển khoản trùng mã GD với khoản chuyển — bỏ trùng chỉ theo mã từng xóa nhầm phí). Đo: T01 8 · T02 24 · T03 45 GD ra.
- (25/10/2026) **Kiểm tra số lượng HĐ đầu vào — Đếm nhanh** (`utils/invoice-count.util.ts` `compareCounts`,
  `PurchaseInvoiceSourceService.startGmailCount` → BE `/api/gmail/message-count`): chỉ ĐẾM email nhận trong kỳ (người gửi / tiêu đề /
  giờ, không nội dung / đính kèm / scrape) ⇄ số HĐ XML trong kỳ (kể cả HĐ thay thế / điều chỉnh). Tổng bằng nhau = **Khớp số lượng**;
  lệch → bảng theo NGÀY (ngày lập HĐ ⇄ ngày Gmail nhận), chỉ hiện ngày chênh (tùy chọn hiện mọi ngày), bấm 1 ngày xem email + HĐ XML
  của ngày đó, gợi ý "gửi trễ / sớm 1 ngày". Chạy nền + lưu IndexedDB `gmail-count:<nhãn>:<từ>:<đến>`; nhãn NCC đang chọn thì lọc theo nhãn.
  **28/10/2026 (user) — bỏ so theo ngày + nút "Gmail ngày này"**: NCC gửi email trễ (HĐ 27/10 → Gmail 28/10; cuối kỳ HĐ 31/10 → email
  01/11 nằm ngoài kỳ) làm so theo ngày báo lệch sai. Nay `compareCounts` GHÉP mỗi HĐ với 1 email nhận trong [ngày lập, ngày lập +
  `LAG_DAYS` = 3] (ưu tiên tiêu đề / người gửi có số HĐ, MST bán, tên NCC; còn lại gần ngày lập nhất). Email lấy tới `countFetchTo(to)`
  = cuối kỳ + 3 ngày; email sau kỳ không ghép HĐ nào → không tính; HĐ 3 ngày trước kỳ chỉ dùng ghép (email đầu kỳ của HĐ kỳ trước
  không tính). Hiện **Tổng email ⇄ Tổng HĐ XML** → KHỚP / LỆCH + 2 cột cạnh nhau "HĐ XML chưa thấy email" | "Email chưa ghép được HĐ"
  (nút Mở Gmail) + tùy chọn hiện các cặp đã khớp (trễ mấy ngày, ghép theo gì). Không đọc nội dung / đính kèm email (spec
  `invoice-count.util.spec.ts`). Đoạn ngay dưới (bảng theo ngày, "Gmail ngày này") là lịch sử.
  **28/10/2026 tối — Hướng 2 (ghép theo KHÓA HĐ):** BE `message-count` trả `inv` (khóa HĐ đọc từ XML đính kèm / tên file / tiêu đề) +
  `att`; `compareCounts` ghép theo khóa trước (MST + ký hiệu + số → ký hiệu + số → chỉ số HĐ lập trong [nhận − 7, nhận + 1] ngày), email
  không có khóa mới ghép theo ngày. Khóa không có trong XML → "email không khớp" kèm lý do (HĐ có email mà cổng thuế / thư mục XML
  không có); 2 email cùng HĐ → "gửi trùng" (không tính). Giao diện: banner KHỚP / LỆCH, 6 thẻ số (HĐ XML, email HĐ, đã khớp — theo
  khóa / theo ngày, HĐ chưa có email, email không khớp, gửi trùng), 2 bảng lệch cạnh nhau (đỏ: "Có trên cổng thuế — CHƯA có email" +
  chip theo NCC; vàng: "Có email — KHÔNG khớp HĐ XML" + lý do + Mở Gmail), nút xem cặp đã khớp / gửi trùng; cảnh báo khi máy chủ đọc
  lỗi email (`listed` > số email). Khóa cache đổi `gmail-count2:` (bản cũ không có khóa HĐ).
  (lịch sử) 28/10/2026: mỗi ngày có nút **"Gmail ngày này"** (`countDayUrl` — tìm `after:/before:` epoch giờ VN, cùng điều kiện BE); email trong
  ngày hiện thành bảng Giờ / Người gửi / Tiêu đề + nút **"Mở Gmail"** (`countEmailUrl`). Link là thẻ `<a>` (Ctrl/bấm giữa mở tab
  mới, không bị chặn popup), mở đúng hộp thư hóa đơn bằng `?authuser=<GMAIL_INVOICE_ACCOUNT>` (lấy từ `/api/gmail/auth/status`; lỗi → `/u/1/`).
  ⚠ KHÔNG dùng `/mail/u/<email>/` (email trong path) — Gmail trả "Temporary Error (404)" (user báo 28/10/2026).

## Danh mục đối tượng — CustomerPage / SupplierPage / EmployeePage / BankPage (17/11/2026)

`components/{customer,supplier,employee,bank}-page/*` — cùng khuôn, mỗi trang 1 vai qua `PartnerService` (ledger-rs `/api/ledger/partners`).
- Lọc qua BE (debounce 300ms + switchMap): tìm mã / MST / tên (có hoặc không dấu), trạng thái. Thống kê từ danh sách đủ của vai.
- Thêm (mã để trống = tự cấp, mã khóa sau khi tạo) / sửa (chỉ gửi trường đổi) / Ngừng dùng – Dùng lại / Xóa hẳn (đã phát sinh → dùng
  Ngừng dùng) / chi tiết + lịch sử (cũ → mới) / Xuất Excel.
- KH / NCC / NV: rời ô MST → tìm cùng MST: cùng vai → cảnh báo trùng kèm mã; vai khác → nút "Điền sẵn tên / địa chỉ".
- Ngân hàng: mỗi dòng = 1 tài khoản của công ty; form Tên gợi nhớ / Số TK / Ngân hàng (bắt buộc) / Chi nhánh; số TK chuẩn hóa như DB.
- Modal chỉ đóng khi mousedown + click đều trên nền (`onBackdropDown` / `onBackdropClick`) — bôi đen chữ thả chuột ra ngoài không đóng.
- Thông báo thành công / lỗi = toast cố định góc trên phải (`.toast-stack`), không đẩy layout.
- Log prefix `[CustomerPage]` / `[SupplierPage]` / `[EmployeePage]` / `[BankPage]`.

## PartnerXmlImportComponent — tạo NCC / KH từ XML hóa đơn (17/11/2026)

`components/shared/partner-xml-import/*` (standalone) — nhúng ở trang NCC (`role="SUPPLIER"`) và KH (`role="CUSTOMER"`).
- Input `role`; output `imported` (số tạo + cập nhật → trang tải lại), `closed`.
- Chọn thư mục / ZIP / RAR → `readInvoiceFiles` trên trình duyệt. Tách vào / ra theo `CompanyService.mst()` (chưa có → báo nhập MST công
  ty): NCC = HĐ đầu vào (người bán), KH = HĐ đầu ra (người mua CÓ MST). HĐ sai chiều / không của công ty / không MST đếm riêng.
- Gộp theo MST, chỉ gửi `{taxCode, name, address}`. Xem trước: "Sẽ tạo", "Khác thông tin" (đang lưu → trong XML, checkbox mặc định
  bỏ trống + chọn tất cả), "Bỏ qua" (lý do). Xác nhận = ghi thật, BE tính lại từ đầu.
- Style nút riêng trong component (CSS `.btn` của trang không áp vào component con).
- Log `[PartnerXmlImport]` số file / HĐ / MST.

## ProductPageComponent — Danh mục hàng hóa (ledger-rs, 24/11/2026)

`components/product-page/*` — qua `ItemService` (ledger-rs `/api/ledger/items`). Spec `TapHoa39KeToanBackEnd/specs/003-danh-muc-hang-hoa/`.
- Tải 1 lần (1 request), lọc tại máy (mã / mã master / tên không dấu, loại HH / KM, trạng thái), phân trang 100 dòng. Không IndexedDB.
- Thêm (mã để `HH` / `KM` hoặc trống = tự cấp) / sửa / ngừng dùng / xóa / Xuất Excel. TK kho tải lazy (`getLeafAccounts`, lọc INVENTORY).
- Form có bảng ĐVT phụ (1 ĐVT phụ = hệ số × ĐVT chính). Đổi ĐVT chính → khung bắt nhập lại hệ số cho mọi ĐVT phụ / mã master.
- Chi tiết: mã master đã gán (ĐVT KiotViet, hệ số, cảnh báo lệch ĐVT), ô tìm KiotViet (`ReconciliationService.searchCatalog`) → gán /
  bỏ gán, lịch sử sửa.
- Nút "Nạp từ Vietda" → modal `<app-item-vietda-import>`. Modal / toast theo khuôn Danh mục đối tượng. Log `[ProductPage]`.
- 28/11/2026: bộ lọc **Mã master** (Tất cả / Chưa gán / Đã gán, `masterFilter`) — lọc tại máy, áp cả lên kết quả tìm từ BE; bấm ô thống kê "Chưa gán mã master" = bật / tắt lọc Chưa gán. Mã KiotViet đã gán chỉ xem / gán / gỡ ở cửa sổ Chi tiết (👁️), cửa sổ Sửa (✏️) không có.

## ItemVietdaImportComponent — nạp DM Vietda + mã master (24/11/2026)

`components/shared/item-vietda-import/*` (standalone) — output `imported`, `closed`.
- Bước 1: file VAT TU HH.xlsx → `importVietda(dryRun)` → "Sẽ tạo", "Giống", "Khác thông tin" (tick mới cập nhật; dòng `unitLocked` chỉ
  khác ĐVT không có ô tick — sửa trên trang), "Bỏ qua" → xác nhận ghi thật.
- Bước 2: lấy bảng "Mã HH đã ghép" (`ReconciliationService.hhCodes()` → FastAPI `GET /api/vietda-codes`, chỉ `source` vietda / manual, kèm hệ số + masterId) → `importMasters` xem
  trước (gán / bổ sung masterId / xung đột / bỏ qua) → xác nhận.
- Style nút riêng. Log `[ItemVietdaImport]` chỉ số lượng.
