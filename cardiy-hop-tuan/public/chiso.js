'use strict';
/* ════════════════════════════════════════════════════════════════════
   CHỈ SỐ DẪN DẮT — ĐỌC LIVE CHO "SO SÁNH KPI 3 CHI NHÁNH"
   Tracy chốt 24/11/2026: bảng so sánh KPI 3 chi nhánh phải là bộ 8 chỉ
   số dẫn dắt chuẩn, thực tế / chỉ tiêu theo từng chi nhánh — không
   dùng số mẫu nữa.

   Nguồn : tab " BÁO CÁO KPI NGÀY T{tháng}" trong CHÍNH workbook hệ
           thống chuẩn của từng chi nhánh — CN1 / CN2 / CN3 mỗi chi
           nhánh một file riêng. Đọc thẳng CSV nên không phụ thuộc
           Apps Script.

   Tracy chốt 14/12/2026 — SỬA LỖI LẤY SAI NGUỒN THEO CHI NHÁNH:
   trước bản này app đọc 3 tab "CHỈ SỐ DẪN DẮT CNx -THÁNG {tháng}"
   trong Sheet CARDIY. Ba tab đó là SỐ DÁN CỨNG, không còn công thức
   kéo live, nên sinh 2 lỗi nặng cùng lúc:
     · tab CN3 là bản sao y nguyên của tab CN1 — CN3 hiện số của CN1;
     · số dừng ở ngày 06/12 (tuần 1), cột tuần 2 rỗng nên mọi chỉ số
       thực đạt về 0 dù chi nhánh vẫn đang chạy.
   Bỏ hẳn lớp trung gian đó, đọc thẳng workbook chi nhánh: hết đường
   dán nhầm, số luôn mới. Bố cục cột của tab BÁO CÁO KPI NGÀY trùng
   khớp COT_THANG sẵn có nên không phải đổi phép tính.
   Tracy báo 15/12/2026 — "CHỈ SỐ CHƯA CHẠY THEO KỲ ĐÃ CHỌN":
   bỏ hẳn việc đọc 5 cột TUẦN dựng sẵn của tab. Tra soát 3 file cho
   thấy 3 chi nhánh mỗi nơi cắt tuần một kiểu (CN1 01–07 / 08–14,
   CN2 01–06 / 07–13, CN3 lẫn cả hai ngay trong một tab), nên không
   cột tuần nào khớp được với tuần của buổi họp.
   Từ bản này kỳ TUẦN và mọi kỳ theo NGÀY đều CỘNG TỪ CỘT NGÀY
   (01/12 … 31/12) đúng khoảng ngày đang chọn trên thanh kỳ:
     · thực đạt = tổng các ô ngày trong khoảng;
     · chỉ tiêu = KPI THÁNG × số ngày của khoảng ÷ số ngày của tháng
       (đúng công thức KPI TUẦN của chính tab nguồn);
     · DT trung bình / lượt = tổng doanh thu ÷ tổng lượt xe hoàn tất.
   Kỳ THÁNG vẫn đọc 3 cột KPI THÁNG / % / THỰC ĐẠT THÁNG như cũ.
   ════════════════════════════════════════════════════════════════════ */
{
  /* Mỗi chi nhánh MỘT file riêng — đây là chốt chặn đầu tiên chống lẫn
     số giữa các chi nhánh. Chốt chặn thứ hai nằm ở rutChiSo(): dòng 1
     của tab phải tự xưng đúng mã chi nhánh, sai là báo đỏ ngay. */
  const TAB = [
    {ma:'CN1', ten:'PHI LONG 1', id:'1b2wcIrwdzgt1Sd67BbUMQTiOe4PFj1ShoSSzqS4x8sc'},
    {ma:'CN2', ten:'PHI LONG 2', id:'1O8f-5602r5YB23MFHsLN8QZt9BZQOnV3abm8k8Kgn0k'},
    {ma:'CN3', ten:'PHI LONG 3', id:'1B2eNY8T4iSf0E-UjGOmM30dcxqBOb6VZk1R4A4pXrVc'},
  ];
  /* Tên tab lệch khoảng trắng giữa 3 file và đổi theo tháng, nên dò theo
     mẫu. Giữ nguyên thứ tự: " BÁO CÁO KPI NGÀY T{T}" đứng trước
     "KPI NGÀY T{T}" vì CN1 có cả hai tab, chỉ tab đầu mới đủ cột tuần. */
  const MAU_KPI_NGAY = [
    ' BÁO CÁO KPI NGÀY T{T}', 'BÁO CÁO KPI NGÀY T{T}',
    '  BÁO CÁO KPI NGÀY T{T}', ' BÁO CÁO  KPI NGÀY T{T}',
    ' QLCH THUỲ TRÂM - BÁO CÁO  KPI NGÀY T{T} ',
    'KPI NGÀY T{T}', 'NEW KPI NGÀY T{T}',
  ];
  /* Bộ 8 chỉ số dẫn dắt Tracy chốt, kèm đơn vị hiển thị.
     Tên phải khớp cột CHỈ SỐ trong tab (so sánh sau khi gọn khoảng trắng). */
  const CHI_SO = [
    {ten:'DT trung bình / lượt hoàn tất', dv:'đ', ngan:'DT trung bình/lượt', tyLe:true},
    {ten:'Khách được kiểm tra ATX', dv:'khách', ngan:'Kiểm tra ATX'},
    {ten:'Báo Giá Lên Trong ngày', dv:'báo giá', ngan:'Báo giá'},
    {ten:'Cuộc gọi chăm sóc khách / Cuộc gọi nhận', dv:'cuộc', ngan:'Cuộc gọi CSKH'},
    {ten:'Lượt xe đặt lịch', dv:'lượt', ngan:'Đặt lịch'},
    {ten:'Cân chỉnh thước lái', dv:'lượt', ngan:'Cân chỉnh lái'},
    {ten:'Google Maps /Zalo OA: ảnh thật, xin đánh giá sau mỗi lượt', dv:'lượt', ngan:'Google Maps/Zalo'},
    {ten:'Video ngắn kiểm tra lốp, gầm xe thật đăng TikTok, Facebook mỗi ngày', dv:'video', ngan:'Video ngắn'},
  ];
  /* Nhóm I · DOANH THU — chỉ số KẾT QUẢ. Dò theo đầu tên vì tỷ trọng %
     mỗi chi nhánh một khác (CN1 62/8/30, CN2 72/10/18). */
  /* Tracy chốt 24/11/2026: ẩn DT dịch vụ DVL+DVNL+LĐ, DV lốp và DV sửa
     chữa khỏi khối Chỉ số kết quả — chỉ giữ 3 dòng chính. */
  const KET_QUA = [
    {dau:'DOANH THU MỤC TIÊU', ten:'Doanh thu mục tiêu', dv:'đ'},
    {dau:'— DT lốp',           ten:'DT lốp',              dv:'đ'},
    {dau:'— DT BD-SC-PK',      ten:'DT BD-SC-PK / NTP',   dv:'đ'},
  ];
  /* Kỳ QUÝ và 6 THÁNG: file CARDIY không có số thực đạt của quý (chỉ có
     tab tháng 11), nên lấy từ cặp tab sẵn có trong 3 workbook chi nhánh:
     TỔNG HỢP 6T (thực đạt) + CHỈ TIÊU 6T (chỉ tiêu). Không tab nào phải
     nhập tay, không cộng tay — chỉ đọc đúng cột QUÝ 4 / 6 THÁNG.
     Chỉ lấy những dòng CÓ ĐỦ CẶP chỉ tiêu ↔ thực đạt, không tự suy. */
  /* Dùng chung đúng một danh sách file với kỳ TUẦN / THÁNG ở trên — hai
     danh sách song song là mầm của chính lỗi lẫn chi nhánh vừa sửa. */
  const FILE_CN = TAB;
  const COT_QUY = {th: {quarter: 9, year: 10}, ct: {quarter: 10, year: 11}};
  /* th = dòng trong TỔNG HỢP 6T · ct = dòng trong CHỈ TIÊU 6T */
  const CAP_QUY = [
    {ten:'Doanh thu',              dv:'đ', thuc:'DOANH THU CHUẨN',        chiTieuTh:'KPI doanh thu'},
    {ten:'DT trung bình / lượt',   dv:'đ', thuc:'DT trung bình / lượt',   chiTieuTh:'DT trung bình / lượt CẦN'},
    {ten:'Lượt xe hoàn tất',       dv:'lượt', thuc:'Lượt xe hoàn tất',    chiTieuCt:'Lượt xe hoàn tất / tháng'},
    {ten:'Lốp thật bán ra',        dv:'lốp', thuc:'Lốp thật bán ra',      chiTieuCt:'Lốp thật / tháng'},
    {ten:'Tỷ trọng DT lốp',        dv:'%', thuc:'Tỷ trọng DT lốp',        chiTieuCt:'Tỷ trọng DT lốp'},
    {ten:'Tỷ trọng DT dịch vụ',    dv:'%', thuc:'Tỷ trọng DT dịch vụ',    chiTieuCt:'Tỷ trọng DT dịch vụ'},
  ];
  const LAM_MOI = 300000;        /* chỉ số đổi chậm hơn việc — 5 phút một lần */

  let bang = null;               /* cờ: đã đọc xong tab tháng của kỳ họp */
  const kho = {};                /* tab thô theo tháng — {'2026-12': {CN1: [[…]], …}} */
  let thangDoc = '';             /* 'YYYY-MM' của tab đã đọc */
  let bangThang = null;          /* kỳ THÁNG — {CN1:[…]} */
  let ketQuaThang = null;        /* kỳ THÁNG — nhóm doanh thu */
  let bangQuy = null;            /* {quarter:{CN1:[…]}, year:{CN1:[…]}} */
  let loi = '';
  let docLuc = null;
  let canhBao = [];
  let dangDoc = false;

  const gon = v => String(v ?? '').replace(/\s+/g,' ').trim();
  /* Tiền để nguyên từng đồng thì dài quá, đọc trong lúc họp không kịp —
     Tracy chốt 24/11/2026 hiện gọn. Quy về TRIỆU ngay lúc đọc số, đơn vị
     "tr", để mọi bảng cùng một cách hiển thị.
     (Không chen vào hàm hiển thị số của app: đó là biến nội bộ của app.js,
      ghi đè qua window không ăn.) */
  function doiTien(gt, dv) {
    return dv === 'đ' ? {gt: gt === null ? null : gt / 1000000, dv: 'tr'} : {gt, dv};
  }
  const khoa = v => gon(v).toUpperCase().replace(/\s+/g,'');

  /* ──────────────────────────────────────────────────────────────────
     ẨN CHỈ SỐ + ƯU TIÊN THEO 4DX
     Tracy chốt 24/11/2026: phải có nút ẨN chỉ số khi cần, và chọn được
     bộ chỉ số ƯU TIÊN theo 4 Nguyên Tắc Thực Thi.
     4DX: 1 WIG (chỉ số kết quả) + 2–3 chỉ số dẫn dắt. Quá 3 là mất
     tập trung, nên hộp chọn cảnh báo chứ không chặn — quyền chốt là
     của người họp.
     Lưu trên máy từng người (localStorage), KHÔNG ghi vào nguồn: ẩn chỉ
     là chuyện hiển thị, số gốc trong Sheet không đổi.
     ────────────────────────────────────────────────────────────────── */
  const KHOA_AN = 'cardiy_chiso_an';
  const KHOA_UT = 'cardiy_chiso_uutien';
  const TOI_DA_UT = 3;           /* 4DX: tối đa 3 chỉ số dẫn dắt */
  function docBo(k) {
    try {
      const v = JSON.parse(window.localStorage.getItem(k) || '[]');
      return new Set(Array.isArray(v) ? v : []);
    } catch (e) { return new Set(); }
  }
  function ghiBo(k, bo) {
    try { window.localStorage.setItem(k, JSON.stringify([...bo])); } catch (e) {}
  }
  let an = docBo(KHOA_AN);
  let uuTien = docBo(KHOA_UT);
  const daAn = ten => an.has(khoa(ten));
  const laUT = ten => uuTien.has(khoa(ten));
  const demUT = () => CHI_SO.filter(c => laUT(c.ten)).length;
  function nutAn(ten) {
    return '<button type="button" class="chiso-an-nut" data-action="chiso-an" data-ten="' +
      label(ten) + '" title="Ẩn chỉ số này khỏi bảng" aria-label="Ẩn chỉ số ' + label(ten) + '">✕</button>';
  }
  const dauUT = ten => laUT(ten)
    ? '<span class="chiso-ut" title="Chỉ số ưu tiên theo 4DX">★</span>' : '';

  /* "2.870.000" → 2870000 · "114,3%" → 114.3 · "" → null */
  function so(v) {
    const t = gon(v).replace(/%/g,'');
    if (!t) return null;
    const n = Number(t.replace(/\./g,'').replace(',','.'));
    return Number.isFinite(n) ? n : null;
  }
  /* ────────────────────────────────────────────────────────────────
     NGÀY MỐC CỦA KỲ — Tracy báo lỗi 15/12/2026: buổi họp đang mở là
     "Tuần 2 tháng 12 · 07/12–13/12" nhưng khối chỉ số lại hiện tuần 3
     (14/12–20/12), số gần như bằng 0 vì tuần 3 mới chạy được 1 ngày.
     Gốc lỗi: mọi phép tính tuần ở file này bám theo HÔM NAY, trong khi
     tiêu đề buổi họp bám theo NGÀY CỦA BUỔI HỌP (session.date).
     Sửa: dùng đúng một mốc với tiêu đề — ngày buổi họp, chưa có buổi
     thì mới lấy hôm nay. Bấm "Bắt đầu buổi mới" là mốc tự nhảy theo.
     ──────────────────────────────────────────────────────────────── */
  function ngayKy() {
    try {
      const s = data().session;
      if (s && /^\d{4}-\d{2}-\d{2}$/.test(s.date || '')) return s.date;
    } catch (e) {}
    return today();
  }
  /* ────────────────────────────────────────────────────────────────
     KHOẢNG NGÀY CỦA KỲ — một nguồn duy nhất là thanh chọn kỳ (kychon.js):
     Hôm nay · Hôm qua · 7 ngày gần nhất · Tuần họp · Tự chọn.
     "Tuần họp" = tuần của buổi họp đang mở, đúng dòng tiêu đề
     "Tuần 2 tháng 12 · 07/12–13/12". Thanh kỳ chưa nạp thì tự tính
     tuần của buổi họp.
     ──────────────────────────────────────────────────────────────── */
  const ngayThang = s => s.slice(8,10) + '/' + s.slice(5,7);
  function khoangTuanHop() {
    const t = tuanThang(ngayKy());
    const iso = x => t.nam + '-' + x.slice(3,5) + '-' + x.slice(0,2);
    return {tu: iso(t.tu), den: iso(t.den),
      nhan: 'tuần ' + t.so + ' tháng ' + t.thang + ' · ' + t.tu + '–' + t.den};
  }
  function khoangCS() {
    const k = window.CARDIY_KY ? window.CARDIY_KY.khoang() : null;
    if (!k || k.kho !== 'week') return khoangTuanHop();
    if (k.ma === 'tuannay') return khoangTuanHop();
    const mot = k.tu === k.den;
    return {tu: k.tu, den: k.den, nhan: (k.ma === 'homnay' ? 'hôm nay · ' : k.ma === 'homqua' ? 'hôm qua · '
      : k.ma === 'bay' ? '7 ngày gần nhất · ' : 'tự chọn · ') +
      (mot ? ngayThang(k.tu) : ngayThang(k.tu) + '–' + ngayThang(k.den))};
  }
  const TOI_DA_NGAY = 62;        /* quá 2 tháng thì dùng kỳ Quý / Năm */
  function dsNgay(tu, den) {
    const ra = [];
    const d = new Date(tu + 'T00:00:00Z');
    while (ra.length < TOI_DA_NGAY) {
      const s = d.toISOString().slice(0,10);
      if (s > den) break;
      ra.push(s);
      d.setUTCDate(d.getUTCDate() + 1);
    }
    return ra;
  }
  const dsThang = ngay => [...new Set(ngay.map(s => s.slice(0,7)))];
  const soNgayThang = thg => new Date(Date.UTC(Number(thg.slice(0,4)), Number(thg.slice(5,7)), 0)).getUTCDate();
  /* Cột NGÀY của tab: dò đúng hàng tiêu đề có nhãn "01/12 … 31/12" rồi
     lập bảng nhãn → vị trí cột. Không đếm theo vị trí cứng: chèn thêm
     một cột là lệch cả tháng mà không ai hay. */
  const nhoCot = new WeakMap();
  function cotNgay(v) {
    if (nhoCot.has(v)) return nhoCot.get(v);
    let ra = null;
    for (let i = 0; i < Math.min(v.length, 6) && !ra; i++) {
      const m = {}; let n = 0;
      v[i].forEach((x, j) => { const t = gon(x); if (/^\d{2}\/\d{2}$/.test(t)) { m[t] = j; n++; } });
      if (n >= 20) ra = m;
    }
    nhoCot.set(v, ra);
    return ra;
  }
  /* Dùng chung hàm tuanThang() khai báo một lần trong app.js — hai bản
     sao của cùng một luật đánh số tuần sớm muộn cũng lệch nhau. */
  /* Cột tháng: sau 5 tuần × 3 cột là KPI THÁNG (20) · % ĐẠT THÁNG (21) ·
     THỰC ĐẠT THÁNG (22). Phải đếm theo vị trí vì gviz KHÔNG trả nhãn tiêu
     đề của 3 tab này (dòng 3 về rỗng), chỉ trả số.
     Kiểm chứng trước khi dùng: cột 21 phải là ô phần trăm. */
  const COT_THANG = {kpi: 20, thuc: 22, ty: 21};
  function cotThang(v) {
    const co = v.some(h => h.length > COT_THANG.thuc && /%/.test(String(h[COT_THANG.ty] || '')));
    return co ? {kpi: COT_THANG.kpi, thuc: COT_THANG.thuc} : null;
  }

  function tachCsv(text) {
    const ra = [];
    let dong = [], o = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i+1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
      else if (c === '"') q = true;
      else if (c === ',') { dong.push(o); o = ''; }
      else if (c === '\n') { dong.push(o); ra.push(dong); dong = []; o = ''; }
      else if (c !== '\r') o += c;
    }
    if (o.length || dong.length) { dong.push(o); ra.push(dong); }
    return ra;
  }

  async function docTen(fileId, ten) {
    const t = Date.now();
    const url = 'https://docs.google.com/spreadsheets/d/' + fileId +
      '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(ten) + '&_=' + t;
    const r = await fetch(url,{cache:'no-store'});
    if (!r.ok) throw new Error('HTTP ' + r.status + ' khi đọc tab ' + ten);
    const text = await r.text();
    if (/^\s*(<html|<!DOCTYPE)/i.test(text)) throw new Error('chưa mở quyền xem file chi nhánh');
    return tachCsv(text);
  }
  /* Dò dòng theo đầu tên trong cột B */
  const timDong = (v, dau) => v.find(h => khoa(h[1]).indexOf(khoa(dau)) === 0);

  async function docQuy(ky) {
    const ra = {};
    for (const f of FILE_CN) {
      const th = await docTen(f.id, 'TỔNG HỢP 6T');
      const ct = await docTen(f.id, 'CHỈ TIÊU 6T');
      const cTh = COT_QUY.th[ky], cCt = COT_QUY.ct[ky];
      ra[f.ma] = CAP_QUY.map(k => {
        const dThuc = timDong(th, k.thuc);
        const dCt = k.chiTieuTh ? timDong(th, k.chiTieuTh) : timDong(ct, k.chiTieuCt);
        if (!dThuc || !dCt) { canhBao.push(f.ma + ' · quý: thiếu dòng "' + k.ten + '"'); return null; }
        const t = doiTien(so(dCt[k.chiTieuTh ? cTh : cCt]), k.dv);
        const a = doiTien(so(dThuc[cTh]), k.dv);
        if (t.gt === null && a.gt === null) return null;
        return {title: k.ten, unit: t.dv, owner: '', target: t.gt ?? 0, actual: a.gt ?? 0};
      }).filter(Boolean);
    }
    return ra;
  }

  /* Đọc tab BÁO CÁO KPI NGÀY của ĐÚNG workbook một chi nhánh.
     gviz có thói quen trả về tab ĐẦU TIÊN khi tên tab không khớp, nên
     không được tin vào mỗi chuyện fetch thành công: phải soi thấy dòng
     "DOANH THU MỤC TIÊU" mới nhận, sai thì thử mẫu tên kế tiếp. */
  async function docKpiNgay(id, thg) {
    const thang = Number((thg || thangDoc || ngayKy()).slice(5,7));
    let cuoi = '';
    for (const mau of MAU_KPI_NGAY) {
      const ten = mau.replace('{T}', thang);
      try {
        const v = await docTen(id, ten);
        if (v.some(h => khoa(h[1]).indexOf(khoa('DOANH THU MỤC TIÊU')) === 0)) return {v, tab: ten};
        cuoi = 'tab "' + ten + '" không có dòng DOANH THU MỤC TIÊU';
      } catch (e) { cuoi = String(e.message || e); }
    }
    throw new Error(cuoi || 'không thấy tab BÁO CÁO KPI NGÀY T' + thang);
  }

  /* Soi dòng 1 của tab: đúng THÁNG và đúng MÃ CHI NHÁNH mới được dùng. */
  function soiTab(v, ma, thg) {
    const tieuDe = gon((v[0] || []).join(' '));
    const thang = Number(thg.slice(5,7));
    if (tieuDe && !new RegExp('THÁNG\\s*0?' + thang + '\\b','i').test(tieuDe)) {
      canhBao.push(ma + ': tab đang là "' + (tieuDe.match(/THÁNG[^·]*/i) || [''])[0].trim() +
        '" trong khi cần số tháng ' + thang);
    }
    if (tieuDe && !new RegExp('\\b' + ma + '\\b','i').test(tieuDe)) {
      canhBao.push('⛔ ' + ma + ': tab tự xưng "' + (tieuDe.match(/CN\d/i) || ['không rõ chi nhánh'])[0] +
        '" — số đang hiện ở cột ' + ma + ' KHÔNG phải của ' + ma + ', đừng dùng để chốt.');
    }
    if (!cotNgay(v)) canhBao.push(ma + ': tab tháng ' + thang + ' không thấy hàng cột NGÀY (01/' +
      String(thang).padStart(2,'0') + ' …) — chưa cộng được theo ngày');
  }
  const tenQuanLy = v => gon((gon((v[0] || []).join(' ')).split('—')[0] || '').replace(/QLCH|QLCN/i,''));

  /* Cộng MỘT dòng của một chi nhánh trên danh sách ngày (có thể vắt qua
     2 tháng). Trả null khi còn tháng chưa đọc xong. */
  function gom(ma, ngay, tim) {
    const nhom = {};
    for (const s of ngay) (nhom[s.slice(0,7)] = nhom[s.slice(0,7)] || []).push(s);
    let thuc = 0, co = 0, kpi = 0, kpiT = null, thieu = false, loiO = false, coDong = false;
    for (const thg in nhom) {
      const v = kho[thg] && kho[thg][ma];
      if (!v) return null;
      const dong = tim(v), cot = cotNgay(v);
      if (!dong || !cot) { thieu = true; continue; }
      coDong = true;
      const cT = cotThang(v);
      const kt = cT ? so(dong[cT.kpi]) : null;
      if (kt !== null) { kpi += kt * nhom[thg].length / soNgayThang(thg); kpiT = kt; }
      for (const s of nhom[thg]) {
        const o = gon(dong[cot[ngayThang(s)]]);
        if (/^#/.test(o)) { loiO = true; continue; }
        const n = so(o);
        if (n !== null) { thuc += n; co++; }
      }
    }
    return {thuc, co, kpi, kpiT, thieu: thieu && !coDong, loiO};
  }
  const timKhop = ten => v => v.find(h => khoa(h[1]) === khoa(ten));
  const timDau = dau => v => v.find(h => khoa(h[1]).indexOf(khoa(dau)) === 0);

  /* Tính đủ bộ chỉ số của 3 chi nhánh cho một khoảng ngày. */
  let nhoKhoang = {khoa: '', kq: null};
  function tinhKhoang(tu, den) {
    const k = tu + '|' + den + '|' + (docLuc ? docLuc.getTime() : 0);
    if (nhoKhoang.khoa === k) return nhoKhoang.kq;
    let ngay = dsNgay(tu, den);
    if (!ngay.length) ngay = [tu];
    const dan = {}, kq = {}, trong = {}, canh = [];
    if (ngay[ngay.length - 1] < den) canh.push('Khoảng tự chọn dài quá ' + TOI_DA_NGAY +
      ' ngày — chỉ cộng tới ' + ngayThang(ngay[ngay.length - 1]) + '. Kỳ dài hãy dùng Quý / Năm.');
    for (const t of TAB) {
      const dt = gom(t.ma, ngay, timDau('DOANH THU MỤC TIÊU'));
      if (!dt) return null;                       /* còn tháng chưa đọc */
      const luot = gom(t.ma, ngay, timKhop('Lượt xe hoàn tất'));
      const thgCuoi = ngay[ngay.length - 1].slice(0,7);
      const quanLy = tenQuanLy(kho[thgCuoi][t.ma]);
      dan[t.ma] = []; trong[t.ma] = [];
      for (const cs of CHI_SO) {
        const g = gom(t.ma, ngay, timKhop(cs.ten));
        if (g.thieu) { canh.push(t.ma + ': không thấy chỉ số "' + cs.ngan + '"'); continue; }
        let chiTieu, thuc, coSo;
        if (cs.tyLe) {
          chiTieu = g.kpiT;
          thuc = luot.thuc > 0 ? dt.thuc / luot.thuc : null;
          coSo = thuc !== null;
          if (luot.loiO) canh.push('⛔ ' + t.ma + ': dòng "Lượt xe hoàn tất" trong file chi nhánh đang lỗi công thức (#REF!) — ' +
            cs.ngan + ' chưa tính đủ');
        } else {
          chiTieu = Math.round(g.kpi);
          thuc = g.thuc;
          coSo = g.thuc > 0;
          if (g.loiO) canh.push('⛔ ' + t.ma + ': dòng "' + cs.ngan + '" có ô ngày lỗi công thức (#…) trong file chi nhánh');
        }
        const c = doiTien(chiTieu, cs.dv), a = doiTien(thuc, cs.dv);
        dan[t.ma].push({title: cs.ten, unit: c.dv, owner: quanLy, target: c.gt ?? 0, actual: a.gt ?? 0});
        if (!coSo) trong[t.ma].push(cs.ten);
      }
      kq[t.ma] = KET_QUA.map(x => {
        const g = gom(t.ma, ngay, timDau(x.dau));
        if (!g || g.thieu) return null;
        const dong = timDau(x.dau)(kho[thgCuoi][t.ma]);
        const ty = dong ? (gon(dong[1]).match(/\(([^)]*%)\)/) || ['',''])[1] : '';
        const c = doiTien(Math.round(g.kpi), x.dv), a = doiTien(g.thuc, x.dv);
        return {title: x.ten, unit: c.dv, ty: ty, target: c.gt ?? 0, actual: a.gt ?? 0};
      }).filter(Boolean);
    }
    nhoKhoang = {khoa: k, kq: {dan, kq, trong, canh: [...new Set(canh)], tu, den}};
    return nhoKhoang.kq;
  }
  /* Kết quả của kỳ đang chọn; thiếu tháng nào thì gọi đọc bù tháng đó. */
  function kyNgay() {
    const k = khoangCS();
    const ra = tinhKhoang(k.tu, k.den);
    if (!ra && !dangDoc && !loi) window.setTimeout(() => lamMoi(), 0);
    return ra;
  }

  function rutChiSo(v, ma, cot) {
    const {kpi, thuc} = cot;
    const quanLy = tenQuanLy(v);
    const ds = [];
    for (const cs of CHI_SO) {
      const dong = v.find(h => khoa(h[1]) === khoa(cs.ten));
      if (!dong) { canhBao.push(ma + ': không thấy chỉ số "' + cs.ten + '"'); continue; }
      const t = doiTien(so(dong[kpi]), cs.dv);
      const a = doiTien(so(dong[thuc]), cs.dv);
      ds.push({title: cs.ten, unit: t.dv, owner: quanLy,
        target: t.gt ?? 0, actual: a.gt ?? 0});
    }
    return ds;
  }

  /* Nhóm I · DOANH THU của một chi nhánh */
  function rutKetQua(v, cot) {
    const {kpi, thuc} = cot;
    return KET_QUA.map(k => {
      const dong = v.find(h => khoa(h[1]).indexOf(khoa(k.dau)) === 0);
      if (!dong) return null;
      const nhan = gon(dong[1]);
      const ty = (nhan.match(/\(([^)]*%)\)/) || ['',''])[1];
      const t = doiTien(so(dong[kpi]), k.dv);
      const a = doiTien(so(dong[thuc]), k.dv);
      return {title: k.ten, unit: t.dv, ty: ty,
        target: t.gt ?? 0, actual: a.gt ?? 0};
    }).filter(Boolean);
  }

  async function doc() {
    if (dangDoc) return;
    dangDoc = true;
    canhBao = [];
    try {
      const rc = {}, rd = {};
      thangDoc = ngayKy().slice(0,7);
      /* Tháng của kỳ họp + mọi tháng mà khoảng ngày đang chọn chạm tới
         (7 ngày gần nhất đầu tháng là vắt sang tháng trước). */
      const k = khoangCS();
      const can = [...new Set([thangDoc, ...dsThang(dsNgay(k.tu, k.den))])];
      for (const thg of can) {
        const moi = {};
        for (const t of TAB) {
          const {v} = await docKpiNgay(t.id, thg);
          soiTab(v, t.ma, thg);
          moi[t.ma] = v;
        }
        kho[thg] = moi;
      }
      for (const t of TAB) {
        const v = kho[thangDoc][t.ma];
        const cThang = cotThang(v);
        if (cThang) {
          rc[t.ma] = rutChiSo(v, t.ma, cThang);
          rd[t.ma] = rutKetQua(v, cThang);
        } else canhBao.push(t.ma + ': không thấy cột KPI THÁNG / THỰC ĐẠT THÁNG');
      }
      bang = kho[thangDoc];
      docLuc = new Date();       /* ghi giờ ngay khi có số ngày, không chờ đọc xong quý */
      canhBao = [...new Set(canhBao)];
      try {
        bangQuy = {quarter: await docQuy('quarter'), year: await docQuy('year')};
      } catch (e) {
        bangQuy = null;
        canhBao.push('Quý / 6 tháng: ' + (e.message || e));
      }
      bangThang = Object.keys(rc).length === TAB.length ? rc : null;
      ketQuaThang = Object.keys(rd).length === TAB.length ? rd : null;
      loi = '';
      docLuc = new Date();
    } catch (e) {
      bang = null; bangThang = null; ketQuaThang = null; bangQuy = null;
      loi = String(e.message || e);
    } finally {
      dangDoc = false;
    }
  }

  /* ---------- nối vào state: chỉ kỳ tuần ---------- */
  /* Tab đã đọc phải đúng THÁNG của kỳ đang họp. Lệch (buổi họp cũ của
     tháng trước, hoặc vừa qua tháng mới) thì KHÔNG trả số — thà báo
     đang đọc lại còn hơn hiện số của tháng khác. */
  const dungThang = () => !!thangDoc && thangDoc === ngayKy().slice(0,7);
  const bangTuan = () => { const r = bang ? kyNgay() : null; return r ? r.dan : null; };
  const nguonKy = () => state.period === 'month' ? (dungThang() ? bangThang : null)
    : state.period === 'week' ? bangTuan()
    : (bangQuy ? bangQuy[state.period] : null);
  const ketQuaKy = () => state.period === 'month' ? (dungThang() ? ketQuaThang : null)
    : state.period === 'week' ? (bang ? ((kyNgay() || {}).kq || null) : null) : null;
  const coLive = () => !!nguonKy();
  function nhapVaoApp() {
    const nguon = nguonKy();
    if (!nguon) return;
    const kho = state.period === 'week' ? state.branches : state.periods[state.period].branches;
    for (let i = 0; i < TAB.length; i++) {
      const khung = kho[i];
      const ds = nguon[TAB[i].ma];
      if (!khung || !ds || !ds.length) continue;
      /* Giữ id cũ theo tên chỉ số để nút "Tạo vấn đề" và bản ghi không đứt. */
      const cu = new Map((khung.kpis || []).map(k => [k.title, k.id]));
      /* Chỉ số đang ẩn thì không nạp vào state — bảng so sánh và bảng chỉ
         số cùng vắng nó, không phải lọc ở hai nơi. */
      khung.kpis = ds.filter(k => !daAn(k.title))
        .map(k => ({id: cu.get(k.title) || uid(), nguon:'chiso', ...k}));
    }
  }

  /* ---------- thanh trạng thái trên bảng so sánh ---------- */
  const gocComparison = window.comparisonPanel;
  const gocKpiPanel = window.kpiPanel;
  function nhanKy() {
    if (state.period === 'month') return 'tháng ' + Number(ngayKy().slice(5,7));
    if (state.period === 'quarter') return 'quý 4 · từ TỔNG HỢP 6T của 3 chi nhánh';
    if (state.period === 'year') return '6 tháng cuối năm · từ TỔNG HỢP 6T của 3 chi nhánh';
    return khoangCS().nhan;
  }
  /* ĐÈN LIVE TỪNG CHI NHÁNH — Tracy báo 15/12/2026 "CN3, CN1 chưa LIVE".
     Đọc được file chưa đủ gọi là live: chỉ số nào cả kỳ không có lấy một
     số thì phải gọi đúng tên ra, để biết chi nhánh nào chưa nhập / dòng
     nào trong file đang hỏng công thức. Không tô xanh cho số 0. */
  function denChiNhanh() {
    if (state.period !== 'week') return '';
    const r = kyNgay();
    if (!r) return '';
    const dangHien = CHI_SO.filter(c => !daAn(c.ten));
    const den = [], thieu = [];
    TAB.forEach((t, i) => {
      const trong = dangHien.filter(c => r.trong[t.ma].includes(c.ten));
      const co = dangHien.length - trong.length;
      const loai = trong.length === 0 ? 'good' : co === 0 ? 'miss' : 'warn';
      den.push('<span class="pill ' + loai + '">' + label(TAB[i].ten) + ' · ' + co + '/' + dangHien.length + ' có số</span>');
      if (trong.length) thieu.push('<strong>' + label(TAB[i].ten) + '</strong> chưa có số: ' +
        label(trong.map(c => c.ngan).join(' · ')));
    });
    return '<p class="viec-live chiso-den">' + den.join(' ') +
      (thieu.length ? '<br><small>' + thieu.join(' — ') + '</small>' : '') + '</p>';
  }
  function thanhChiSo() {
    if (loi) return '<p class="sheet-error"><strong>CHƯA ĐỌC ĐƯỢC CHỈ SỐ LIVE</strong> · ' + label(loi) +
      ' · đang hiện bản đã soạn. <button class="button secondary" type="button" data-action="chiso-live">Đọc lại</button></p>';
    if (!bang) return '<p class="empty">Đang đọc live 3 tab chỉ số dẫn dắt…</p>';
    if (state.period === 'week' && !kyNgay()) {
      return '<p class="empty">Đang đọc số ' + label(khoangCS().nhan) + ' từ file 3 chi nhánh…</p>';
    }
    if (state.period === 'month' && !dungThang()) {
      if (!dangDoc) window.setTimeout(() => lamMoi(), 0);
      return '<p class="empty">Đang đọc lại chỉ số của tháng ' + Number(ngayKy().slice(5,7)) + ' cho đúng kỳ họp…</p>';
    }
    if (!coLive()) return '<p class="sheet-error"><strong>KỲ NÀY CHƯA NỐI NGUỒN</strong> · ' +
      'số đang hiện là bản soạn trên máy, KHÔNG dùng để chốt. Nguồn chuẩn hiện chỉ có kỳ tuần và kỳ tháng.</p>';
    const gio = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(docLuc);
    const dsCanh = [...new Set([...canhBao, ...(state.period === 'week' ? ((kyNgay() || {}).canh || []) : [])])];
    const canh = dsCanh.length
      ? '<span class="pill miss">⚠ ' + dsCanh.length + ' cảnh báo nguồn</span> <small>' + label(dsCanh.join(' · ')) + '</small>'
      : '';
    const hien = CHI_SO.filter(c => !daAn(c.ten)).length;
    const soAn = an.size;
    const baoAn = soAn
      ? ' · <span class="pill warn">đang ẩn ' + soAn + '</span>' +
        ' <button class="button secondary" type="button" data-action="chiso-hien-het">Hiện lại tất cả</button>'
      : '';
    const baoUT = demUT()
      ? ' · <span class="pill ' + (demUT() > TOI_DA_UT ? 'miss' : 'good') + '">★ ' + demUT() +
        ' chỉ số ưu tiên</span>' + (demUT() > TOI_DA_UT ? ' <small>4DX chỉ cho tối đa ' + TOI_DA_UT + '</small>' : '')
      : '';
    return '<p class="viec-live"><span class="pill good">LIVE</span> Chỉ số dẫn dắt · ' + nhanKy() +
      ' · đọc lúc ' + gio + ' · <strong>' + hien + '</strong>/' + CHI_SO.length +
      ' chỉ số × 3 chi nhánh · <button class="button secondary" type="button" data-action="chiso-live">Đọc lại</button>' +
      ' <button class="button secondary" type="button" data-action="chiso-chon">Chọn chỉ số · 4DX</button>' +
      baoAn + baoUT + ' ' + canh + '</p>' + denChiNhanh();
  }
  /* Bảng CHỈ SỐ KẾT QUẢ — nhóm doanh thu, tách riêng khỏi chỉ số dẫn dắt. */
  function bangKetQua() {
    const kq = ketQuaKy();
    if (!kq) return '';
    const cot = isJoint() ? [0,1,2] : [state.branch];
    if (!cot.length || cot.some(i => !kq[TAB[i].ma])) return '';
    const dau = cot.map(i => '<th scope="col">' + label(branchNames[i]) + '</th>').join('');
    const dong = KET_QUA.map((k,j) => {
      if (daAn(k.ten)) return '';
      const o = cot.map(i => {
        const x = (kq[TAB[i].ma] || [])[j];
        if (!x) return '<td><span class="missing">Chưa có</span></td>';
        const dat = x.actual >= x.target && x.target > 0;
        return '<td class="num"><strong>' + showNumber(x.actual,x.unit) + '</strong> / ' +
          showNumber(x.target,x.unit) + '<br>' + (x.target > 0 ? pill(dat?'Đạt':'Chưa đạt',dat?'good':'miss') : '') +
          (x.ty ? '<small class="kq-ty">' + label(x.ty) + '</small>' : '') + '</td>';
      }).join('');
      const x0 = (kq[TAB[cot[0]].ma] || [])[j];
      return '<tr><th scope="row">' + dauUT(k.ten) + label(x0 ? x0.title : KET_QUA[j].ten) +
        nutAn(k.ten) + '</th>' + o + '</tr>';
    }).join('');
    if (!dong) return '';
    return panel('Chỉ số kết quả','Doanh thu ' + nhanKy() + ' · thực tế / chỉ tiêu theo từng chi nhánh','',
      thanhChiSo() + '<div class="table-wrap comparison" tabindex="0" aria-label="Chỉ số kết quả">' +
      '<table><thead><tr><th scope="col">Chỉ số</th>' + dau + '</tr></thead><tbody>' + dong + '</tbody></table></div>');
  }

  /* Bảng so sánh và bảng chỉ số do app.js dựng, không có chỗ cho nút ẩn.
     Gắn thêm vào đúng ô tên chỉ số bằng cách khớp nguyên tên đã escape —
     khớp cả hai dạng ô: <th scope="row"> của bảng so sánh và <td> của
     bảng chỉ số một chi nhánh. */
  function themNut(html) {
    for (const cs of CHI_SO) {
      const nhan = label(cs.ten);
      html = html
        .replace('<th scope="row">' + nhan + '</th>',
                 '<th scope="row">' + dauUT(cs.ten) + nhan + nutAn(cs.ten) + '</th>')
        .replace('<tr><td>' + nhan + '</td>',
                 '<tr><td>' + dauUT(cs.ten) + nhan + nutAn(cs.ten) + '</td>');
    }
    return html;
  }
  function chen(html) {
    const ra = themNut(html);
    return ra.replace('<div class="table-wrap', thanhChiSo() + '<div class="table-wrap')
             .replace('<div class="list"><p class="empty">', thanhChiSo() + '<div class="list"><p class="empty">');
  }
  /* Số trong bảng do app.js dựng từ state, nên mỗi khi mốc kỳ đổi (đổi
     bàn, bấm "Bắt đầu buổi mới", qua tuần mới) phải nạp lại đúng cột
     tuần TRƯỚC khi dựng bảng — không thì nhãn nói tuần này mà số còn là
     của tuần trước. */
  let khoaNap = '';
  function dongBo() {
    const kc = khoangCS();
    const k = state.period + '|' + ngayKy() + '|' + kc.tu + '|' + kc.den + '|' + (docLuc ? docLuc.getTime() : 0);
    if (k === khoaNap || !coLive()) return;
    khoaNap = k;
    nhapVaoApp();
  }
  window.comparisonPanel = function() {
    dongBo();
    const html = gocComparison();
    return (bang || loi) ? bangKetQua() + chen(html) : html;
  };
  window.kpiPanel = function(compact) {
    dongBo();
    const html = gocKpiPanel(compact);
    return (!compact && !isJoint() && (bang || loi)) ? bangKetQua() + chen(html) : html;
  };

  /* ──────────────────────────────────────────────────────────────────
     HỘP CHỌN CHỈ SỐ · 4DX
     Nguyên tắc 2 của 4DX là tập trung vào chỉ số DẪN DẮT, và sách chốt
     2–3 chỉ số cho mỗi WIG. Hộp này không tự chọn thay người họp: nó
     chỉ đếm và cảnh báo khi vượt 3, còn chốt là việc của cuộc họp.
     ────────────────────────────────────────────────────────────────── */
  /* Gợi ý Claude đề xuất 24/11/2026 — chờ Tracy chốt, KHÔNG tự áp. */
  const GOI_Y_4DX = [
    'Khách được kiểm tra ATX',
    'Báo Giá Lên Trong ngày',
    'Lượt xe đặt lịch',
  ];
  let hopChon = null;

  function dongChon(ten, nhom) {
    const k = label(ten);
    return '<div class="chiso-chon-dong">' +
      '<label class="chiso-chon-hien"><input type="checkbox" data-hien="' + k + '"' +
      (daAn(ten) ? '' : ' checked') + '><span>' + k + '</span></label>' +
      (nhom === 'dan'
        ? '<button type="button" class="chiso-chon-ut' + (laUT(ten) ? ' dang' : '') +
          '" data-ut="' + k + '" title="Đánh dấu chỉ số ưu tiên theo 4DX">★</button>'
        : '<span class="chiso-chon-wig">WIG</span>') +
      '</div>';
  }
  function demLaiUT() {
    if (!hopChon) return;
    const n = demUT();
    hopChon.querySelector('.chiso-chon-dem').innerHTML = n > TOI_DA_UT
      ? '<span class="pill miss">★ ' + n + ' chỉ số ưu tiên</span> 4DX chỉ cho tối đa ' + TOI_DA_UT +
        ' — thêm nữa là cả 3 bàn cùng mất tập trung.'
      : '<span class="pill ' + (n ? 'good' : 'neutral') + '">★ ' + n + ' / ' + TOI_DA_UT +
        ' chỉ số ưu tiên</span> đúng chuẩn 4DX: 1 WIG + 2–3 chỉ số dẫn dắt.';
  }
  function veHopChon() {
    const hop = dungHopChon();
    const n = demUT();
    hop.querySelector('.chiso-chon-dem').innerHTML = n > TOI_DA_UT
      ? '<span class="pill miss">★ ' + n + ' chỉ số ưu tiên</span> 4DX chỉ cho tối đa ' + TOI_DA_UT +
        ' — thêm nữa là cả 3 bàn cùng mất tập trung.'
      : '<span class="pill ' + (n ? 'good' : 'neutral') + '">★ ' + n + ' / ' + TOI_DA_UT +
        ' chỉ số ưu tiên</span> đúng chuẩn 4DX: 1 WIG + 2–3 chỉ số dẫn dắt.';
    hop.querySelector('.chiso-chon-kq').innerHTML = KET_QUA.map(k => dongChon(k.ten,'kq')).join('');
    hop.querySelector('.chiso-chon-dan').innerHTML = CHI_SO.map(c => dongChon(c.ten,'dan')).join('');
  }
  function dungHopChon() {
    if (hopChon) return hopChon;
    hopChon = document.createElement('dialog');
    hopChon.className = 'chiso-chon';
    hopChon.innerHTML =
      '<form method="dialog"><h2>Chọn chỉ số lên bảng điểm</h2>' +
      '<p class="chiso-chon-dem"></p>' +
      '<h3>Chỉ số KẾT QUẢ · đích phải tới</h3>' +
      '<div class="chiso-chon-kq"></div>' +
      '<h3>Chỉ số DẪN DẮT · việc làm mỗi ngày <small>★ = ưu tiên</small></h3>' +
      '<div class="chiso-chon-dan"></div>' +
      '<div class="chiso-chon-nut">' +
      '<button type="button" class="button secondary" data-goiy>Chỉ hiện 3 chỉ số gợi ý</button>' +
      '<button type="button" class="button secondary" data-het>Hiện tất cả</button>' +
      '<button type="submit" class="button yellow">Xong</button></div></form>';
    document.body.appendChild(hopChon);
    hopChon.addEventListener('change', event => {
      const o = event.target.closest('[data-hien]');
      if (!o) return;
      const ten = o.dataset.hien;
      if (o.checked) an.delete(khoa(ten)); else an.add(khoa(ten));
      ghiBo(KHOA_AN, an);
      apDung();
    });
    hopChon.addEventListener('click', event => {
      const ut = event.target.closest('[data-ut]');
      if (ut) {
        const k = khoa(ut.dataset.ut);
        if (uuTien.has(k)) uuTien.delete(k); else uuTien.add(k);
        ghiBo(KHOA_UT, uuTien);
        /* Chỉ đổi đúng ngôi sao vừa bấm + dòng đếm. Vẽ lại cả hộp thì nút
           vừa bấm bị thay mới, mất chỗ tay đang đặt và bấm liên tiếp hụt. */
        ut.classList.toggle('dang', uuTien.has(k));
        demLaiUT();
        apDung();
        return;
      }
      if (event.target.closest('[data-het]')) {
        an = new Set(); ghiBo(KHOA_AN, an); apDung(); veHopChon(); return;
      }
      if (event.target.closest('[data-goiy]')) {
        /* Chỉ ẩn / hiện — không tự đánh dấu ưu tiên, chuyện đó phải do họp chốt. */
        an = new Set(CHI_SO.filter(c => !GOI_Y_4DX.includes(c.ten)).map(c => khoa(c.ten)));
        ghiBo(KHOA_AN, an); apDung(); veHopChon();
      }
    });
    return hopChon;
  }
  function apDung() {
    nhapVaoApp();
    save();
    render();
  }

  async function lamMoi(hienThi) {
    await doc();
    nhapVaoApp();
    save();
    if (hienThi !== false) render();
  }
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-action="chiso-live"]')) return;
    loi = '';
    lamMoi();
  });
  document.addEventListener('click', event => {
    const nut = event.target.closest('[data-action="chiso-an"]');
    if (nut) {
      an.add(khoa(nut.dataset.ten));
      ghiBo(KHOA_AN, an);
      apDung();
      if (hopChon && hopChon.open) veHopChon();
      return;
    }
    if (event.target.closest('[data-action="chiso-hien-het"]')) {
      an = new Set();
      ghiBo(KHOA_AN, an);
      apDung();
      return;
    }
    if (event.target.closest('[data-action="chiso-chon"]')) {
      veHopChon();
      dungHopChon().showModal();
    }
  });
  /* Đổi kỳ thì nạp lại số của đúng kỳ đó, không để kỳ này mượn số kỳ kia. */
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-action="period"],[data-action="ky-chon"]')) return;
    window.setTimeout(() => { nhapVaoApp(); save(); render(); }, 0);
  });
  window.setInterval(() => {
    if (document.hidden) return;
    if (!['kpis','overview','meeting'].includes(view)) return;
    lamMoi();
  }, LAM_MOI);

  window.CARDIY_CHI_SO = {doc: () => lamMoi(), bang: () => bangTuan(), bangThang: () => bangThang,
    loi: () => loi, canhBao: () => canhBao, khoang: () => khoangCS(), ky: () => kyNgay(), ngayKy: ngayKy, coLive: coLive,
    dangAn: () => [...an], uuTien: () => [...uuTien], goiY: () => GOI_Y_4DX.slice()};
  lamMoi();
}
