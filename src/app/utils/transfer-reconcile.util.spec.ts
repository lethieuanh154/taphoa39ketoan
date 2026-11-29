import {
  parseMultiTransferNote, parseExcessTransferNote, expandInvoiceItems, reconcileByAmount, buildReconCsv,
  buildMultiTransferCsv, buildExcessTransferCsv, viStampToMinutes, readKvEInvoice, payerKey, ReconInvoice, ReconBankTxn,
  readEInvoiceBills, reconcileWithFallback, reconPairHint, EInvoiceBill, EINVOICE_AMOUNT_TOLERANCE, payerNameFromDesc, payerLabel,
  isEInvoiceIssuePair, buildReconSnapshotDays, isCashRefund
} from './transfer-reconcile.util';

const inv = (code: string, total: number, time: string, note = 'chuyển khoản'): ReconInvoice =>
  ({ id: 0, code, total, time, note });
const txn = (code: string, credit: number, date: string, counterparty = 'KHACH'): ReconBankTxn =>
  ({ code, credit, date, counterparty, desc: `${counterparty} chuyen tien` });

describe('transfer-reconcile.util', () => {
  describe('parseMultiTransferNote', () => {
    it('mẫu thật KiotViet (đơn vị nghìn)', () => {
      expect(parseMultiTransferNote('chuyển khoản 2 lần 45 + 12', 57000))
        .toEqual({ times: 2, parts: [45000, 12000], status: 'ok' });
      expect(parseMultiTransferNote('chuyển khoản 2 lần 241 + 50', 291000))
        .toEqual({ times: 2, parts: [241000, 50000], status: 'ok' });
      expect(parseMultiTransferNote('chuyển khoản 2 lần 536 + 734', 1270000))
        .toEqual({ times: 2, parts: [536000, 734000], status: 'ok' });
    });

    it('chấp nhận k / dấu chấm / viết tắt ck / không dấu', () => {
      expect(parseMultiTransferNote('ck 2 lan 45k+12k', 57000)?.parts).toEqual([45000, 12000]);
      expect(parseMultiTransferNote('Chuyen khoan 3 lan 10.000 + 20.000 + 5', 35000))
        .toEqual({ times: 3, parts: [10000, 20000, 5000], status: 'ok' });
      expect(parseMultiTransferNote('chuyển khoản 2 lần 1.270 + 30', 1300000)?.parts).toEqual([1270000, 30000]);
    });

    it('số lẻ nghìn "16.2" / "16,2" (mẫu thật HD445766 03/11)', () => {
      expect(parseMultiTransferNote('chuyển khoản 2 lần 16.2 + 146.8', 163000))
        .toEqual({ times: 2, parts: [16200, 146800], status: 'ok' });
      expect(parseMultiTransferNote('chuyển khoản 2 lần 16,2 + 146,8', 163000)?.parts).toEqual([16200, 146800]);
      expect(parseMultiTransferNote('ck 2 lan 16.25k + 3.', 19250)?.parts).toEqual([16250, 3000]);
    });

    it('báo lệch / không tách được', () => {
      expect(parseMultiTransferNote('chuyển khoản 3 lần 45 + 12', 57000)?.status).toBe('count_mismatch');
      expect(parseMultiTransferNote('chuyển khoản 2 lần 45 + 10', 57000)?.status).toBe('sum_mismatch');
      expect(parseMultiTransferNote('chuyển khoản 2 lần', 57000)?.status).toBe('unparsed');
    });

    it('ghi chú thường → null', () => {
      expect(parseMultiTransferNote('chuyển khoản', 57000)).toBeNull();
      expect(parseMultiTransferNote('', 57000)).toBeNull();
    });
  });

  describe('parseExcessTransferNote', () => {
    it('mẫu thật: chuyển khoản dư 990, trả lại khách 891 (HĐ 99.000)', () => {
      expect(parseExcessTransferNote('chuyển khoản dư 990, trả lại khách 891', 99000))
        .toEqual({ transferred: 990000, refund: 891000, status: 'ok' });
    });

    it('chấp nhận k / ck / thừa / không dấu / số lớn', () => {
      expect(parseExcessTransferNote('ck dư 500k trả khách 380k', 120000)?.status).toBe('ok');
      expect(parseExcessTransferNote('Chuyen khoan thua 1.000 tra lai khach 850', 150000))
        .toEqual({ transferred: 1000000, refund: 850000, status: 'ok' });
      expect(parseExcessTransferNote('chuyển khoản dư 200.000, trả lại khách 50.000', 150000)?.status).toBe('ok');
    });

    it('báo lệch / không tách được', () => {
      expect(parseExcessTransferNote('chuyển khoản dư 990, trả lại khách 800', 99000)?.status).toBe('sum_mismatch');
      expect(parseExcessTransferNote('chuyển khoản dư 990', 99000))
        .toEqual({ transferred: 990000, refund: null, status: 'unparsed' });
      expect(parseExcessTransferNote('chuyển khoản dư', 99000)?.status).toBe('unparsed');
    });

    it('"chuyển khoản dư X" không có "trả", X < tổng HĐ = phần DƯ (mẫu thật HD448312 18/11: 444.000 ⇄ GD 444.400)', () => {
      expect(parseExcessTransferNote('chuyển khoản dư 400 đồng', 444000)).toEqual({ transferred: 444400, refund: 400, status: 'ok' });
      expect(parseExcessTransferNote('chuyển khoản dư 400đ', 444000)).toEqual({ transferred: 444400, refund: 400, status: 'ok' });
      expect(parseExcessTransferNote('ck dư 5k', 120000)).toEqual({ transferred: 125000, refund: 5000, status: 'ok' });
      const pairs = reconcileByAmount(expandInvoiceItems([inv('HD448312', 444000, '18/11/2026 17:46:10', 'chuyển khoản dư 400 đồng')]),
        [txn('T1', 444400, '18/11/2026 17:45:50', 'NGO KIM QUANG'), txn('T2', 400000, '18/11/2026 17:30:00')]);
      expect(pairs.find(p => p.item)!.txn?.code).toBe('T1');
      expect(pairs.find(p => p.txn?.code === 'T2')!.kind).toBe('bank_only');
      // ghi chú nhiều lần không bị ảnh hưởng bởi đơn vị "đồng"
      expect(parseMultiTransferNote('chuyển khoản 2 lần 45 + 12', 57000)?.parts).toEqual([45000, 12000]);
    });

    it('trả lại khách bằng TIỀN MẶT (nhân viên trả nhầm) → refundMethod cash + cờ, ghi chuyển khoản → transfer (29/11/2026)', () => {
      expect(parseExcessTransferNote('chuyển khoản dư 899, trả lại khách 2 tiền mặt', 897000))
        .toEqual({ transferred: 899000, refund: 2000, status: 'ok', refundMethod: 'cash' });
      expect(parseExcessTransferNote('chuyển khoản dư 50 trả lại 3 tm', 47000)?.refundMethod).toBe('cash');
      expect(parseExcessTransferNote('ck dư 500k trả khách 3k bằng chuyển khoản', 497000)?.refundMethod).toBe('transfer');
      expect(parseExcessTransferNote('chuyển khoản dư 990, trả lại khách 891', 99000)?.refundMethod).toBeUndefined();
      const pairs = reconcileByAmount(expandInvoiceItems([inv('HD1', 897000, '29/11/2026 10:00:00', 'chuyển khoản dư 899, trả lại khách 2 tiền mặt')]),
        [txn('T1', 899000, '29/11/2026 09:58:00')]);
      expect(isCashRefund(pairs[0])).toBeTrue();
      expect(reconPairHint(pairs[0])).toContain('TRẢ LẠI TIỀN MẶT 2.000 ₫');
      expect(buildReconSnapshotDays(pairs, '2026-11-29', '2026-11-29')[0].excess[0].refundCash).toBeTrue();
    });

    it('không có chữ "dư" nhưng đúng cấu trúc "chuyển khoản X, trả lại khách Y"', () => {
      expect(parseExcessTransferNote('chuyển khoản 990, trả lại khách 891', 99000))
        .toEqual({ transferred: 990000, refund: 891000, status: 'ok' });
      // KiotViet tự thêm "chuyển khoản" phía trước ghi chú user gõ "ck 990 trả lại 891"
      expect(parseExcessTransferNote('chuyển khoản ck 990 trả lại 891', 99000)?.status).toBe('ok');
      expect(parseExcessTransferNote('chuyển khoản 990, trả lại khách 800', 99000)?.status).toBe('sum_mismatch');
    });

    it('ghi chú khác → null', () => {
      expect(parseExcessTransferNote('chuyển khoản', 99000)).toBeNull();
      expect(parseExcessTransferNote('chuyển khoản 2 lần 45 + 12', 57000)).toBeNull();
      expect(parseExcessTransferNote('chuyển khoản 99', 99000)).toBeNull();
      expect(parseExcessTransferNote('chuyển khoản 990, trả lại khách', 99000)).toBeNull();
    });
  });

  it('HĐ chuyển dư: khoản cần khớp = số khách chuyển, khớp được GD 990.000', () => {
    const items = expandInvoiceItems([inv('HD1', 99000, '17/10/2026 13:25:00', 'chuyển khoản dư 990, trả lại khách 891')]);
    expect(items.map(i => [i.amount, i.excess?.refund])).toEqual([[990000, 891000]]);
    const pairs = reconcileByAmount(items, [txn('T1', 990000, '17/10/2026 13:20:00')]);
    expect(pairs.map(p => p.kind)).toEqual(['matched']);

    const csv = buildExcessTransferCsv(pairs).split('\r\n');
    expect(csv.length).toBe(2);
    expect(csv[0]).toContain('Tổng thanh toán;Ghi chú;Khách chuyển;Trả lại khách;Chênh lệch;Tình trạng ghi chú;Trạng thái khớp');
    expect(csv[1]).toContain('99000;chuyển khoản dư 990, trả lại khách 891;990000;891000;0;Đủ;Khớp');
    expect(buildExcessTransferCsv(pairs, { withBank: false }).split('\r\n')[0]).not.toContain('Trạng thái khớp');
  });

  it('expandInvoiceItems: HĐ nhiều lần tách thành N khoản; không tách được → 1 khoản = tổng', () => {
    const items = expandInvoiceItems([
      inv('HD1', 57000, '17/10/2026 13:25:00', 'chuyển khoản 2 lần 45 + 12'),
      inv('HD2', 30000, '17/10/2026 13:30:00', 'chuyển khoản 2 lần'),
      inv('HD3', 20000, '17/10/2026 13:40:00'),
    ]);
    expect(items.map(i => [i.invoice.code, i.amount, i.partIndex, i.partCount])).toEqual([
      ['HD1', 45000, 1, 2], ['HD1', 12000, 2, 2], ['HD2', 30000, 1, 1], ['HD3', 20000, 1, 1],
    ]);
  });

  describe('reconcileByAmount', () => {
    it('khách chuyển trước, HĐ xuất cuối ngày (trong 24h) vẫn khớp trong khung', () => {
      const items = expandInvoiceItems([inv('HD1', 57000, '17/10/2026 22:35:00', 'chuyển khoản 2 lần 45 + 12')]);
      const pairs = reconcileByAmount(items, [
        txn('T1', 45000, '17/10/2026 09:10:00'), txn('T2', 12000, '17/10/2026 09:12:00'),
      ]);
      expect(pairs.every(p => p.kind === 'matched')).toBeTrue();
      expect(pairs.find(p => p.amount === 45000)!.deltaMinutes).toBe(-(13 * 60 + 25));
    });

    it('cùng số tiền: ưu tiên GD trong khung, phần còn lại vẫn khớp (lệch giờ)', () => {
      const items = expandInvoiceItems([
        inv('HD1', 100000, '10/10/2026 10:00:00'),
        inv('HD2', 100000, '12/10/2026 10:00:00'),
      ]);
      const pairs = reconcileByAmount(items, [
        txn('T_OLD', 100000, '01/10/2026 08:00:00'),  // quá 24h trước HD1
        txn('T_NEW', 100000, '12/10/2026 09:50:00'),  // trong khung của HD2
      ]);
      const hd2 = pairs.find(p => p.item?.invoice.code === 'HD2')!;
      expect(hd2.kind).toBe('matched');
      expect(hd2.txn!.code).toBe('T_NEW');
      expect(pairs.find(p => p.item?.invoice.code === 'HD1')!.kind).toBe('matched_late');
    });

    it('lấy GD sớm nhất trong khung để không cướp GD của HĐ sau', () => {
      const items = expandInvoiceItems([
        inv('HD1', 50000, '10/10/2026 10:00:00'),
        inv('HD2', 50000, '10/10/2026 20:00:00'),
      ]);
      const pairs = reconcileByAmount(items, [
        txn('T1', 50000, '10/10/2026 09:00:00'),
        txn('T2', 50000, '10/10/2026 19:55:00'),
      ]);
      expect(pairs.every(p => p.kind === 'matched')).toBeTrue();
      expect(pairs.find(p => p.item?.invoice.code === 'HD1')!.txn!.code).toBe('T1');
    });

    it('CK nhiều lần: khớp theo cùng người chuyển, không lấy GD cùng số tiền của khách khác (mẫu thật 30/10)', () => {
      const items = expandInvoiceItems([
        inv('HD445222', 98000, '30/10/2026 21:09:48', 'chuyển khoản 2 lần 68 + 30'),
        inv('HD_KHAC', 30000, '30/10/2026 17:35:00'),
      ]);
      const pairs = reconcileByAmount(items, [
        txn('T_THINH', 30000, '30/10/2026 17:34:08', 'HO PHUOC THINH '),
        txn('T_68', 68000, '30/10/2026 17:39:37', 'NGUYEN THI LE THANH'),
        txn('T_30', 30000, '30/10/2026 17:43:51', 'NGUYEN THI LE THANH'),
      ]);
      const code = (c: string, part = 1) =>
        pairs.find(p => p.item?.invoice.code === c && p.item.partIndex === part)!.txn!.code;
      expect(code('HD445222', 1)).toBe('T_68');
      expect(code('HD445222', 2)).toBe('T_30');
      expect(code('HD_KHAC')).toBe('T_THINH');
      expect(pairs.every(p => p.kind === 'matched')).toBeTrue();
    });

    it('payerKey: tên trong diễn giải; thiếu tên mới dùng TK đối ứng + cột Chủ TK đối ứng', () => {
      expect(payerKey({ counterparty: 'HO PHUOC THINH ', desc: '' })).toBe('ho phuoc thinh');
      expect(payerKey({ counterparty: '', desc: 'TPB;69586928888;NGUYEN THI LE THANH chuyen tien' })).toBe('nguyen thi le thanh');
      expect(payerKey({ counterparty: '', desc: 'IBFT NGUYEN THI LE THANH chuyen tien' })).toBe('nguyen thi le thanh');
      expect(payerKey({ counterparty: '', desc: 'Thanh toan QR' })).toBe('');
      expect(payerKey({ counterparty: 'MBBANK IBFT', desc: 'LE MINH TOAN chuyen tien', account: '0775369559' })).toBe('le minh toan');
      expect(payerKey({ counterparty: 'MBBANK IBFT', desc: 'FT26307740128947', account: '0775369559' })).toBe('0775369559|mbbank ibft');
      // ví MoMo: cùng TK + cùng cột H, khác người
      const momo = (desc: string) => payerKey({ counterparty: 'CT CP DICH VU DI DONG TRUC TUYEN', desc, account: '1770260769' });
      expect(momo('149353799186 0983010909 HUA THI MY DUYEN chuyen tien qua MoMo'))
        .not.toBe(momo('149345183125 0376856267 NGUYEN VAN HAN chuyen tien qua MoMo'));
    });

    it('payerNameFromDesc / payerLabel: mẫu thật TPBank', () => {
      expect(payerNameFromDesc('QR - MAI THI THU chuyen tien')).toBe('mai thi thu');
      expect(payerNameFromDesc('MBVCB.16852679028.6307BFTVGLFAWUNQ.HOANG THI LAN chuyen tien.CT tu 1047861770 HOANG THI LAN toi'))
        .toBe('hoang thi lan');
      expect(payerNameFromDesc('154935256047 0347137106 LUONG THI DIEU NGA chuyen tien qua MoMo')).toBe('luong thi dieu nga');
      expect(payerNameFromDesc('123398917566-0377202260-NGUYEN PHI LONG chuyen tien qua MoMo')).toBe('nguyen phi long');
      expect(payerNameFromDesc('MAI THI LINH CHUYEN KHOAN-031126-17:12:04 6307ASCB02K9JJUM')).toBe('mai thi linh');
      expect(payerNameFromDesc('NGUYEN NGOC TU chuyen tien FT26307007125629')).toBe('nguyen ngoc tu');
      expect(payerNameFromDesc('FT26307740128947')).toBe('');
      expect(payerLabel({ counterparty: 'MBBANK IBFT', desc: 'LE MINH TOAN chuyen tien' })).toBe('LE MINH TOAN');
      expect(payerLabel({ counterparty: 'VND-TGTT-TRAN THI QUE HUONG', desc: 'FT26307740128947' })).toBe('VND-TGTT-TRAN THI QUE HUONG');
    });

    it('CK nhiều lần: cột H chung "MBBANK IBFT" không gộp 2 khách khác nhau (mẫu thật HD445796 03/11)', () => {
      const mb = (code: string, credit: number, date: string, name: string, account: string): ReconBankTxn =>
        ({ code, credit, date, counterparty: 'MBBANK IBFT', desc: `${name} chuyen tien`, account });
      const items = expandInvoiceItems([inv('HD445796', 45000, '03/11/2026 20:07:33', 'chuyển khoản 2 lần 30 + 15')]);
      const pairs = reconcileByAmount(items, [
        mb('T_KHAC', 30000, '03/11/2026 18:57:05', 'NGUYEN VAN B', '0905111222'),
        mb('T_15', 15000, '03/11/2026 17:38:07', 'LE MINH TOAN', '0775369559'),
        mb('T_30', 30000, '03/11/2026 17:14:00', 'LE MINH TOAN', '0775369559'),
      ]);
      const part = (i: number) => pairs.find(p => p.item?.partIndex === i)!.txn!.code;
      expect(part(1)).toBe('T_30');
      expect(part(2)).toBe('T_15');
    });

    it('CK nhiều lần qua ví ZaloPay: 2 khoản cùng tên trong diễn giải, khác TK trung gian (mẫu thật HD447878 16/11)', () => {
      const t = (code: string, credit: number, date: string, desc: string, counterparty: string, account: string): ReconBankTxn =>
        ({ code, credit, date, counterparty, desc, account });
      const items = expandInvoiceItems([inv('HD447878', 62000, '16/11/2026 11:43:05', 'chuyển khoản 2 lần 32 + 30')]);
      const pairs = reconcileByAmount(items, [
        t('T_BA_DAT', 30000, '16/11/2026 08:42:21', 'NGUYEN BA DAT chuyen tien', 'MBBANK IBFT', '0905000111'),
        t('T_BAO_NGUYEN', 32000, '16/11/2026 09:44:04', 'NGUYEN BAO NGUYEN chuyen tien', 'MBBANK IBFT', '0905000222'),
        t('ZP_32', 32000, '16/11/2026 10:56:39', 'ZP263200213282 Nhi dung Zalopay chuyen tien', 'CONG TY CO PHAN ZION', '212356786'),
        t('ZP_30', 30000, '16/11/2026 10:59:44', 'O5CH7L3VG13M Nhi dung Zalopay chuyen tien', 'MBBANK IBFT', '0721100912006'),
      ]);
      const part = (i: number) => pairs.find(p => p.item?.partIndex === i)!.txn!.code;
      expect(part(1)).toBe('ZP_32');
      expect(part(2)).toBe('ZP_30');
    });

    it('phần dư + gợi ý biên kỳ', () => {
      const items = expandInvoiceItems([
        inv('HD_START', 70000, '01/09/2026 07:30:00'),
        inv('HD_MID', 80000, '15/09/2026 12:00:00'),
      ]);
      const pairs = reconcileByAmount(items, [
        txn('T_END', 90000, '30/09/2026 21:00:00'),
      ], { periodFrom: '2026-09-01', periodTo: '2026-09-30' });
      const by = (code: string) => pairs.find(p => p.item?.invoice.code === code || p.txn?.code === code)!;
      expect(by('HD_START').kind).toBe('invoice_only');
      expect(by('HD_START').edgeHint).toBe('prev');
      expect(by('HD_MID').edgeHint).toBeNull();
      expect(by('T_END').kind).toBe('bank_only');
      expect(by('T_END').edgeHint).toBe('next');
    });
  });

  it('lateWindow: HĐ chỉ có NGÀY lập (XML KeToan) — cùng ngày khớp, phát hành trễ ≤ 3 ngày khớp khác ngày, xa hơn thì không (13/11/2026)', () => {
    const DAY = 1440;
    const opt = { windowBeforeMin: 0, windowAfterMin: DAY - 1, lateWindow: { beforeMin: 3 * DAY, afterMin: 2 * DAY - 1 } };
    const items = expandInvoiceItems([inv('A', 42000, '12/11/2026', ''), inv('B', 2050000, '05/11/2026', ''), inv('C', 99000, '20/11/2026', '')]);
    const pairs = reconcileByAmount(items, [
      txn('T1', 42000, '12/11/2026 15:40:55'), txn('T2', 2050000, '04/11/2026 16:01:09'), txn('T3', 99000, '01/11/2026 09:00:00'),
    ], opt);
    const by = (c: string) => pairs.find(p => p.item?.invoice.code === c || p.txn?.code === c)!;
    expect(by('A').kind).toBe('matched');
    expect(by('B').kind).toBe('matched_late');
    expect(by('C').kind).toBe('invoice_only');
    expect(by('T3').kind).toBe('bank_only');
    // không đặt lateWindow (BanHang): phần dư cùng số tiền vẫn ghép theo thứ tự thời gian như cũ
    const loose = reconcileByAmount(expandInvoiceItems([inv('C', 99000, '20/11/2026', '')]), [txn('T3', 99000, '01/11/2026 09:00:00')]);
    expect(loose.map(p => p.kind)).toEqual(['matched_late']);
  });

  it('buildReconSnapshotDays: CK nhiều lần / CK dư tách theo ngày bán, đủ mọi ngày trong khoảng (13/11/2026)', () => {
    const items = expandInvoiceItems([
      inv('HD1', 616000, '12/11/2026 22:45:40', 'chuyển khoản 2 lần 521 + 95'),
      inv('HD2', 99000, '13/11/2026 10:00:00', 'chuyển khoản dư 990, trả lại khách 891'),
      inv('HD3', 50000, '12/11/2026 09:00:00'),
    ]);
    const pairs = reconcileByAmount(items, [txn('T1', 521000, '12/11/2026 19:27:03', 'CONG SI'), txn('T2', 95000, '12/11/2026 19:27:56', 'CONG SI'),
      txn('T3', 990000, '13/11/2026 10:01:00')]);
    const days = buildReconSnapshotDays(pairs, '2026-11-11', '2026-11-13');
    expect(days.map(d => d.day)).toEqual(['2026-11-11', '2026-11-12', '2026-11-13']);
    expect(days[0]).toEqual({ day: '2026-11-11', multi: [], excess: [] });
    expect(days[1].multi.map(r => [r.code, r.part, r.amount, r.txnCode, r.noteOk])).toEqual([['HD1', '1/2', 521000, 'T1', true], ['HD1', '2/2', 95000, 'T2', true]]);
    expect(days[1].excess).toEqual([]);
    expect(days[2].excess.map(r => [r.code, r.amount, r.refund, r.txnCode, r.kind])).toEqual([['HD2', 990000, 891000, 'T3', 'matched']]);
  });

  it('viStampToMinutes: so sánh được giữa giờ KiotViet và giờ ngân hàng', () => {
    expect(viStampToMinutes('17/10/2026 10:00:00') - viStampToMinutes('16/10/2026 10:00:00')).toBe(1440);
    expect(viStampToMinutes('sai')).toBeNaN();
  });

  describe('HĐĐT einvoice (03/11/2026)', () => {
    const bill = (o: Partial<EInvoiceBill>): EInvoiceBill => ({
      id: 'B1', invoice_code: 'HD1', bill_series: 'C26MSM', bill_number: 27852, bill_date: '2026-09-30 23:59:58.623',
      total_payment: 44000, payment_method_code: 'CK', status: 'DA_TIEP_NHAN', adjustment_type: 1, origin_id: null,
      note: 'chuyển khoản', ...o
    });

    it('readEInvoiceBills: tách CK / TM, TM ghi chú "chuyển khoản" vẫn là CK, bỏ HĐ bị thay thế', () => {
      const { primary, fallback } = readEInvoiceBills([
        bill({}),
        bill({ id: 'B2', invoice_code: null, bill_number: 1400, payment_method_code: 'TM', note: '' }),
        bill({ id: 'B3', invoice_code: 'HD3', payment_method_code: 'TM', note: 'chuyển khoản 2 lần 30 + 14' }),
        bill({ id: 'OLD', invoice_code: 'HD9', adjustment_type: 2 }),
        bill({ id: 'NEW', invoice_code: null, adjustment_type: 3, origin_id: 'OLD' }),
        bill({ id: 'B4', status: 'GHI_TAM', total_payment: 0 }),
      ]);
      expect(primary.map(i => i.id)).toEqual(['B1', 'B3', 'NEW']);
      expect(fallback.map(i => i.code)).toEqual(['HĐĐT 1400']);
      expect(primary[0]).toEqual({ id: 'B1', code: 'HD1', total: 44000, time: '30/09/2026 23:59:58', note: 'chuyển khoản',
        einvoiceSerial: 'C26MSM', einvoiceNumber: '27852', einvoiceStatus: 'CQT chấp nhận', paymentMethod: 'CK', einvoiceIssue: '', einvoiceLate: '' });
    });

    it('HĐĐT thay thế nhiều lần: chỉ giữ HĐ cuối chuỗi, mang mã / giờ bán / ghi chú HĐ gốc (mẫu thật 36317 ← 36318 ← 36337)', () => {
      const chain = [
        bill({ id: 'R2', invoice_code: null, bill_number: 36337, total_payment: 174000, adjustment_type: 3, origin_id: 'R1', note: '',
          created_at: '2026-11-23 09:26:17.643', bill_date: '2026-11-23 09:43:11.937' }),
        bill({ id: 'R1', invoice_code: null, bill_number: 36318, total_payment: 174000, adjustment_type: 2, origin_id: 'R0', note: '',
          created_at: '2026-11-23 09:11:37.737', bill_date: '2026-11-23 09:12:31.667' }),
        bill({ id: 'R0', invoice_code: 'HD448890', bill_number: 36317, total_payment: 174000, adjustment_type: 2, origin_id: null,
          created_at: '2026-11-22 21:09:18.060', bill_date: '2026-11-22 22:23:49.240' }),
      ];
      const { primary } = readEInvoiceBills(chain);
      expect(primary.length).toBe(1);
      expect(primary[0]).toEqual(jasmine.objectContaining({ id: 'R2', code: 'HD448890', einvoiceNumber: '36337',
        time: '22/11/2026 21:09:18', note: 'chuyển khoản', einvoiceLate: '',
        einvoiceRelated: 'HĐĐT 36337 thay thế 36318 ← 36317 (bán 22/11)' }));
      const pairs = reconcileByAmount(expandInvoiceItems(primary), [txn('T1', 174000, '22/11/2026 07:34:16')]);
      expect(pairs.map(p => p.kind)).toEqual(['matched']);
      expect(reconPairHint(pairs[0])).toContain('thay thế 36318 ← 36317');
      // kỳ 22/11 có, kỳ 23/11 không (theo ngày bán của HĐ gốc)
      expect(readEInvoiceBills(chain, { from: '2026-11-22', to: '2026-11-22' }).primary.length).toBe(1);
      expect(readEInvoiceBills(chain, { from: '2026-11-23', to: '2026-11-23' }).primary.length).toBe(0);
      // HĐ gốc ngoài khoảng lấy (lấy từ 23/11) → chuỗi đứt → bỏ, không thành "HĐ thiếu GD"
      expect(readEInvoiceBills(chain.slice(0, 2)).primary.length).toBe(0);
      // HĐ thay thế phát hành sau khoảng lấy → HĐ bị thay vẫn đối soát, có ghi chú
      const [only] = readEInvoiceBills([chain[2]]).primary;
      expect(only.code).toBe('HD448890');
      expect(only.einvoiceRelated).toBe('HĐĐT đã bị thay thế (HĐ thay thế ngoài khoảng lấy)');
    });

    it('HĐĐT điều chỉnh (origin_id, loại khác 2/3): giữ nguyên, ghi chú 2 phía', () => {
      const { primary } = readEInvoiceBills([
        bill({ id: 'G', invoice_code: 'HD1', bill_number: 100 }),
        bill({ id: 'A', invoice_code: null, bill_number: 101, total_payment: 5000, adjustment_type: 4, origin_id: 'G' }),
      ]);
      expect(primary.map(i => i.id)).toEqual(['G', 'A']);
      expect(primary[0].einvoiceRelated).toBe('HĐĐT có HĐ điều chỉnh: 101');
      expect(primary[1].einvoiceRelated).toBe('HĐĐT điều chỉnh (loại 4) cho số 100');
    });

    it('readEInvoiceBills: nháp → không điền số HĐĐT', () => {
      const [r] = readEInvoiceBills([bill({ status: 'GHI_TAM' })]).primary;
      expect(r.einvoiceNumber).toBe('');
      expect(r.einvoiceStatus).toBe('Nháp (chưa phát hành)');
      expect(r.einvoiceIssue).toBe('HĐĐT chưa phát hành (nháp)');
    });

    it('nháp: ghép GD nhưng chưa có số CQT; phát hành trễ ngày: chỉ ghi chú (mẫu thật HD445996 04–05/11)', () => {
      const t = [txn('T1', 2050000, '04/11/2026 16:01:09')];
      // tối 04/11: mới là nháp, bill_date = giờ tạo
      const [draft] = readEInvoiceBills([bill({ invoice_code: 'HD445996', total_payment: 2050000, status: 'GHI_TAM', bill_number: 0,
        bill_date: '2026-11-04 21:24:47.867', created_at: '2026-11-04 21:24:47.867' })]).primary;
      const p1 = reconcileByAmount(expandInvoiceItems([draft]), t)[0];
      expect(p1.kind).toBe('matched');
      expect(isEInvoiceIssuePair(p1)).toBeTrue();
      expect(reconPairHint(p1)).toBe('HĐĐT chưa phát hành (nháp)');
      // 05/11: đã phát hành, bill_date đổi sang ngày phát hành
      const [late] = readEInvoiceBills([bill({ invoice_code: 'HD445996', total_payment: 2050000,
        bill_date: '2026-11-05 08:28:22.533', created_at: '2026-11-04 21:24:47.867' })]).primary;
      expect(late.einvoiceIssue).toBe('');
      expect(late.einvoiceLate).toBe('HĐĐT phát hành trễ: bán 04/11, phát hành 05/11');
      expect(late.time).toBe('04/11/2026 21:24:47');
      const p2 = reconcileByAmount(expandInvoiceItems([late]), t)[0];
      expect(p2.kind).toBe('matched');
      expect(isEInvoiceIssuePair(p2)).toBeFalse();
      expect(reconPairHint(p2)).toBe('HĐĐT phát hành trễ: bán 04/11, phát hành 05/11');
      // phát hành cùng ngày bán → ổn
      const [ok] = readEInvoiceBills([bill({ bill_date: '2026-11-04 22:00:00.000', created_at: '2026-11-04 21:24:47.867' })]).primary;
      expect(ok.einvoiceIssue).toBe('');
      expect(ok.einvoiceLate).toBe('');
    });

    it('HĐĐT trùng: 1 HĐ KiotViet có 2 HĐĐT → ghi chú cả 2, bản không có GD thành "HĐ thiếu GD" (mẫu thật HD447316 12/11)', () => {
      const { primary } = readEInvoiceBills([
        bill({ id: 'A', invoice_code: 'HD447316', bill_number: 34653, total_payment: 42000, created_at: '2026-11-12 15:52:51.477', bill_date: '2026-11-12 16:31:52.340' }),
        bill({ id: 'B', invoice_code: 'HD447316', bill_number: 34655, total_payment: 42000, created_at: '2026-11-12 15:53:21.743', bill_date: '2026-11-12 16:31:55.453' }),
        bill({ id: 'C', invoice_code: 'HD447315', bill_number: 34647, total_payment: 75000, created_at: '2026-11-12 15:48:19.740', bill_date: '2026-11-12 16:31:42.987' }),
        bill({ id: 'D', invoice_code: null, bill_number: 1400 }),
        bill({ id: 'E', invoice_code: null, bill_number: 1401 }),
      ]);
      const label = 'HĐĐT trùng: HD447316 có 2 HĐĐT (34653, 34655) — cần xử lý bản thừa';
      expect(primary.filter(i => i.einvoiceDuplicate).map(i => i.id)).toEqual(['A', 'B']);
      expect(primary.find(i => i.id === 'A')!.einvoiceDuplicate).toBe(label);
      const pairs = reconcileByAmount(expandInvoiceItems(primary.filter(i => i.code === 'HD447316')),
        [txn('T1', 42000, '12/11/2026 15:40:55')]);
      expect(pairs.map(p => p.kind).sort()).toEqual(['invoice_only', 'matched']);
      for (const p of pairs) expect(reconPairHint(p)).toContain(label);
    });

    it('period: lọc theo NGÀY BÁN (created_at), không theo ngày phát hành (bán 09/11, phát hành 10/11)', () => {
      const bills = [
        bill({ id: 'A', bill_date: '2026-11-10 08:30:00.000', created_at: '2026-11-09 20:00:00.000' }),
        bill({ id: 'B', bill_date: '2026-11-10 09:00:00.000', created_at: '2026-11-10 09:00:00.000' }),
        bill({ id: 'C', bill_date: '2026-11-09 10:00:00.000' }),
      ];
      expect(readEInvoiceBills(bills, { from: '2026-11-09', to: '2026-11-09' }).primary.map(i => i.id)).toEqual(['A', 'C']);
      expect(readEInvoiceBills(bills, { from: '2026-11-10', to: '2026-11-10' }).primary.map(i => i.id)).toEqual(['B']);
    });

    it('amountTolerance: HĐ lập tay lệch 1 ₫ vẫn khớp trong khung giờ (mẫu thật 31/03/2026)', () => {
      const items = expandInvoiceItems([inv('HĐĐT 1400', 450999, '31/03/2026 21:36:09', '')]);
      const t = [txn('T1', 451000, '31/03/2026 20:32:08')];
      expect(reconcileByAmount(items, t).map(p => p.kind).sort()).toEqual(['bank_only', 'invoice_only']);
      const pairs = reconcileByAmount(items, t, { amountTolerance: EINVOICE_AMOUNT_TOLERANCE });
      expect(pairs.length).toBe(1);
      expect(pairs[0]).toEqual(jasmine.objectContaining({ kind: 'matched', amountDiff: -1, deltaMinutes: -64 }));
      expect(reconPairHint(pairs[0])).toBe('lệch tiền lẻ −1 ₫');
      // ngoài khung giờ → không ghép
      const far = reconcileByAmount(items, [txn('T2', 451000, '29/03/2026 20:00:00')], { amountTolerance: 10 });
      expect(far.some(p => p.kind === 'matched')).toBeFalse();
    });

    it('reconcileWithFallback: GD dư khớp HĐĐT ghi TM trong khung giờ; HĐ TM không khớp thì bỏ', () => {
      const ck = expandInvoiceItems([inv('HD1', 44000, '17/10/2026 10:00:00')]);
      const tm = expandInvoiceItems([
        { ...inv('HD2', 62000, '17/10/2026 11:00:00', ''), paymentMethod: 'TM' },
        { ...inv('HD3', 99000, '17/10/2026 12:00:00', ''), paymentMethod: 'TM' },
        { ...inv('HD4', 15000, '20/10/2026 12:00:00', ''), paymentMethod: 'TM' },
      ]);
      const pairs = reconcileWithFallback(ck, tm, [
        txn('T1', 44000, '17/10/2026 09:55:00'), txn('T2', 62000, '17/10/2026 10:50:00'), txn('T3', 15000, '17/10/2026 09:00:00'),
      ]);
      const by = (code: string) => pairs.find(p => p.txn?.code === code)!;
      expect(by('T1').item?.invoice.code).toBe('HD1');
      expect(by('T2').item?.invoice.code).toBe('HD2');
      expect(reconPairHint(by('T2'))).toBe('HĐĐT ghi Tiền mặt');
      expect(by('T3').kind).toBe('bank_only');   // HD4 cùng tiền nhưng ngoài khung giờ → không nhận
      expect(pairs.some(p => p.item?.invoice.code === 'HD3')).toBeFalse();
      expect(pairs.length).toBe(3);
    });
  });

  describe('readKvEInvoice', () => {
    // Mẫu thật HD443273: einvoiceapp "CQT chấp nhận" (DA_TIEP_NHAN) số 30625
    const ACCEPTED = { PartnerType: 4, Status: 2, TaxStatus: 2, ErrorCode: 0, EInvoiceNumber: '30625',
      Serial: 'C26MSM', TaxErrors: '', PublishedDate: '2026-10-17T22:44:34.2930000+07:00' };

    it('CQT chấp nhận → có ký hiệu + số HĐĐT', () => {
      expect(readKvEInvoice({ InvoiceExtraData: { EInvoiceRegistedDatePartner4: 'x' }, EInvoices: [ACCEPTED] }))
        .toEqual({ einvoiceSerial: 'C26MSM', einvoiceNumber: '30625', einvoiceStatus: 'CQT chấp nhận' });
    });

    it('đã phát hành nhưng CQT chưa chấp nhận → KHÔNG điền số, kèm lỗi thuế', () => {
      const r = readKvEInvoice({ EInvoices: [{ ...ACCEPTED, TaxStatus: 1, TaxErrors: 'MST sai' }] });
      expect(r.einvoiceNumber).toBe('');
      expect(r.einvoiceStatus).toBe('Đã phát hành, CQT chưa chấp nhận: MST sai');
    });

    it('nháp / chưa chuyển', () => {
      expect(readKvEInvoice({ InvoiceExtraData: { EInvoiceRegistedDatePartner4: 'x' } }).einvoiceStatus).toBe('Nháp (chưa phát hành)');
      expect(readKvEInvoice({ InvoiceExtraData: null, EInvoices: undefined }).einvoiceStatus).toBe('Chưa chuyển HĐĐT');
      expect(readKvEInvoice(null).einvoiceNumber).toBe('');
    });

    it('nhiều bản HĐĐT (HĐ thay thế) → lấy bản CQT chấp nhận mới nhất', () => {
      const r = readKvEInvoice({ EInvoices: [ACCEPTED, { ...ACCEPTED, EInvoiceNumber: '30900', PublishedDate: '2026-10-20T08:00:00+07:00' }] });
      expect(r.einvoiceNumber).toBe('30900');
    });
  });

  it('CSV: BOM, dấu ;, bọc ô có ; và chặn công thức', () => {
    const items = expandInvoiceItems([{
      ...inv('HD1', 57000, '17/10/2026 13:25:00', 'chuyển khoản 2 lần 45 + 12'),
      einvoiceSerial: 'C26MSM', einvoiceNumber: '30519', einvoiceStatus: 'CQT chấp nhận'
    }]);
    const pairs = reconcileByAmount(items, [txn('T1', 45000, '17/10/2026 13:00:00', '=HACK;X')]);
    const csv = buildReconCsv(pairs).split('\r\n');
    expect(csv[0].charCodeAt(0)).toBe(0xFEFF);
    expect(csv[0]).toContain('Mã HĐ;Giờ HĐ;Ký hiệu HĐĐT;Số HĐĐT;Trạng thái HĐĐT;Khoản');
    expect(csv.join('\n')).toContain(`"'=HACK;X"`);
    const matched = csv.find(l => l.startsWith('Khớp;45000'))!;
    expect(matched).toContain('HD1;17/10/2026 13:25:00;C26MSM;30519;CQT chấp nhận;1/2');
    const multi = buildMultiTransferCsv(pairs).split('\r\n');
    expect(multi.length).toBe(3); // header + 2 khoản
    expect(multi[1]).toContain('HD1;17/10/2026 13:25:00;C26MSM;30519;CQT chấp nhận;57000;chuyển khoản 2 lần 45 + 12;2;1;45000;57000;0;Đủ;Khớp');
  });

  it('CSV CK nhiều lần khi CHƯA có sao kê: bỏ cột khớp GD, vẫn đủ danh sách HĐ', () => {
    const items = expandInvoiceItems([
      inv('HD1', 57000, '17/10/2026 13:25:00', 'chuyển khoản 2 lần 45 + 12'),
      inv('HD2', 20000, '17/10/2026 14:00:00'),
    ]);
    const lines = buildMultiTransferCsv(reconcileByAmount(items, []), { withBank: false }).split('\r\n');
    expect(lines[0]).not.toContain('Trạng thái khớp');
    expect(lines[0]).not.toContain('Mã GD');
    expect(lines[0].endsWith('Tình trạng ghi chú')).toBeTrue();
    expect(lines.length).toBe(3); // header + 2 khoản của HD1 (HD2 không phải HĐ nhiều lần)
    expect(lines[1]).not.toContain('HĐ thiếu GD');
  });
});
