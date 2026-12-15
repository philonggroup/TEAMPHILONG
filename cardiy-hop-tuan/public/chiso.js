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
   khớp cotTuan() / COT_THANG sẵn có nên không phải đổi phép tính.
   Kỳ áp : chỉ kỳ TUẦN. Tuần trong tháng: T1 01–07 · T2 08–14 ·
           T3 15–21 · T4 22–28 · T5 29–hết, đúng quy ước của cầu nối.
   Cột   : KPI tuần n = cột 6+(n-1)*3, thực đạt = cột 7+(n-1)*3.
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
    {ten:'DT trung bình / lượt hoàn tất', dv:'đ'},
    {ten:'Khách được kiểm tra ATX', dv:'khách'},
    {ten:'Báo Giá Lên Trong ngày', dv:'báo giá'},
    {ten:'Cuộc gọi chăm sóc khách / Cuộc gọi nhận', dv:'cuộc'},
    {ten:'Lượt xe đặt lịch', dv:'lượt'},
    {ten:'Cân chỉnh thước lái', dv:'lượt'},
    {ten:'Google Maps /Zalo OA: ảnh thật, xin đánh giá sau mỗi lượt', dv:'lượt'},
    {ten:'Video ngắn kiểm tra lốp, gầm xe thật đăng TikTok, Facebook mỗi ngày', dv:'video'},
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

  let bang = null;               /* kỳ TUẦN  — {CN1:[…]} của tuần đang họp */
  let bangN = null;              /* cả 5 cột tuần — {1:{CN1:[…]}, 2:{…}} */
  let ketQuaN = null;            /* nhóm doanh thu, cả 5 cột tuần */
  let thangDoc = '';             /* 'YYYY-MM' của tab đã đọc */
  let bangThang = null;          /* kỳ THÁNG — {CN1:[…]} */
  let ketQua = null;             /* kỳ TUẦN  — nhóm doanh thu */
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
  /* T1 01–07 · T2 08–14 · T3 15–21 · T4 22–28 · T5 29–hết */
  /* CỘT TUẦN CỦA SHEET NGUỒN — khối 7 ngày tính từ ngày 1 của tháng.
     Đây KHÔNG phải tuần lịch: tab BÁO CÁO KPI NGÀY ghi rõ
     "TUẦN 1 · 01–07" · "TUẦN 2 · 08–14" · "TUẦN 3 · 15–21".
     Giữ nguyên vì nó quyết định đọc cột nào, đổi là lệch số. */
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
  const ngayTuanNguon = (n, iso) => {
    const ngay = iso || ngayKy();
    const cuoi = new Date(Date.UTC(Number(ngay.slice(0,4)), Number(ngay.slice(5,7)), 0)).getUTCDate();
    return {tu: (n-1)*7 + 1, den: Math.min(n*7, cuoi)};
  };
  /* Cột TUẦN của nguồn ứng với tuần lịch của kỳ: lấy cột TRÙNG NHIỀU
     NGÀY NHẤT với tuần lịch đó (tuần 07–13 ↔ cột TUẦN 2 · 08–14, trùng
     6/7 ngày). Không còn đoán theo ngày hôm nay. */
  function soTuan(iso) {
    const ngay = iso || ngayKy();
    const t = tuanThang(ngay);
    const a = Number(t.tu.slice(0,2)), b = Number(t.den.slice(0,2));
    let chon = 1, nhieu = -99;
    for (let n = 1; n <= 5; n++) {
      const r = ngayTuanNguon(n, ngay);
      const trung = Math.min(b, r.den) - Math.max(a, r.tu) + 1;
      if (trung > nhieu) { nhieu = trung; chon = n; }
    }
    return chon;
  }
  /* ────────────────────────────────────────────────────────────────
     TUẦN LỊCH — Tracy chốt 14/12/2026: tuần mở bằng THỨ HAI.
     Tháng 12/2026: T1 01–06 · T2 07–13 · T3 14–20 · T4 21–27 · T5 28–31.
     Cách cũ (khối 7 ngày từ ngày 1) gọi 14/12 là "tuần 2" — lệch một
     tuần so với lịch treo tường, nên trong họp gọi tên tuần là cãi nhau.
     Tuần đầu và tuần cuối cắt về trong tháng, đúng như hình đã chốt.
     ──────────────────────────────────────────────────────────────── */
  /* Dùng chung hàm tuanThang() khai báo một lần trong app.js — hai bản
     sao của cùng một luật đánh số tuần sớm muộn cũng lệch nhau. */
  const tuanLich = iso => tuanThang(iso || ngayKy());
  const cotTuan = n => ({kpi: 5 + (n-1)*3, thuc: 6 + (n-1)*3});   /* 0-based */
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
  async function docKpiNgay(id) {
    const thang = Number((thangDoc || ngayKy()).slice(5,7));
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

  function rutChiSo(v, ma, cot) {
    /* Dòng 1 ghi "… THÁNG 11/2026 … CN1 PHI LONG" — soi cả tháng lẫn mã
       chi nhánh. Lệch tháng là số đã cũ; lệch mã chi nhánh là đang đọc
       nhầm file của chi nhánh khác, đúng lỗi đã xảy ra ngày 13–14/12. */
    const tieuDe = gon((v[0] || []).join(' '));
    const thang = Number((thangDoc || ngayKy()).slice(5,7));
    if (tieuDe && !new RegExp('THÁNG\\s*0?' + thang + '\\b','i').test(tieuDe)) {
      canhBao.push(ma + ': tab đang là "' + (tieuDe.match(/THÁNG[^·]*/i) || [''])[0].trim() +
        '" trong khi kỳ họp là tháng ' + thang);
    }
    if (tieuDe && !new RegExp('\\b' + ma + '\\b','i').test(tieuDe)) {
      canhBao.push('⛔ ' + ma + ': tab tự xưng "' + (tieuDe.match(/CN\d/i) || ['không rõ chi nhánh'])[0] +
        '" — số đang hiện ở cột ' + ma + ' KHÔNG phải của ' + ma + ', đừng dùng để chốt.');
    }
    const {kpi, thuc} = cot;
    const quanLy = gon((tieuDe.split('—')[0] || '').replace(/QLCH|QLCN/i,''));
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
      const rc = {}, rd = {}, tn = {}, kn = {};
      thangDoc = ngayKy().slice(0,7);
      for (let n = 1; n <= 5; n++) { tn[n] = {}; kn[n] = {}; }
      for (const t of TAB) {
        const {v} = await docKpiNgay(t.id);
        /* Rút sẵn cả 5 cột tuần: đổi buổi họp sang tuần khác là có số
           ngay, không phải đọc lại và không mượn số tuần hôm nay. */
        for (let n = 1; n <= 5; n++) {
          tn[n][t.ma] = rutChiSo(v, t.ma, cotTuan(n));
          kn[n][t.ma] = rutKetQua(v, cotTuan(n));
        }
        const cThang = cotThang(v);
        if (cThang) {
          rc[t.ma] = rutChiSo(v, t.ma, cThang);
          rd[t.ma] = rutKetQua(v, cThang);
        } else canhBao.push(t.ma + ': không thấy cột KPI THÁNG / THỰC ĐẠT THÁNG');
      }
      bangN = tn;
      ketQuaN = kn;
      bang = tn[soTuan()];
      ketQua = kn[soTuan()];
      docLuc = new Date();       /* ghi giờ ngay khi có số tuần, không chờ đọc xong quý */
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
      bang = null; ketQua = null; bangN = null; ketQuaN = null; bangThang = null; ketQuaThang = null; bangQuy = null;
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
  const bangTuan = () => (bangN && dungThang()) ? bangN[soTuan()] : null;
  const nguonKy = () => state.period === 'month' ? (dungThang() ? bangThang : null)
    : state.period === 'week' ? bangTuan()
    : (bangQuy ? bangQuy[state.period] : null);
  const ketQuaKy = () => state.period === 'month' ? (dungThang() ? ketQuaThang : null)
    : state.period === 'week' ? ((ketQuaN && dungThang()) ? ketQuaN[soTuan()] : null) : null;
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
    const t = tuanLich();
    return 'tuần ' + t.so + ' · ' + t.tu + '–' + t.den;
  }
  /* Tuần lịch và cột tuần của sheet gần như luôn lệch nhau. Nói thẳng ra,
     vì bảng đang mang nhãn "tuần 3" mà số lại là của cột TUẦN 2. */
  function lechTuan() {
    const t = tuanLich(), n = soTuan(), r = ngayTuanNguon(n);
    const hai = x => String(x).padStart(2,'0');
    const thang = ngayKy().slice(5,7);
    const nguon = hai(r.tu) + '/' + thang + '–' + hai(r.den) + '/' + thang;
    if (t.tu === nguon.split('–')[0] && t.den === nguon.split('–')[1]) return '';
    return '<p class="vd-canh"><strong>Tuần lịch ' + t.so + ' là ' + t.tu + '–' + t.den +
      ', nhưng nguồn chỉ có cột TUẦN ' + n + ' (' + nguon + ').</strong> ' +
      'Số dưới đây là của cột TUẦN ' + n + ' — dùng để so xu hướng thì được, ' +
      'đừng đọc thành kết quả của tuần lịch ' + t.so + '. Muốn khớp hẳn thì phải ' +
      'đổi mốc tuần trong 3 file BÁO CÁO KPI NGÀY sang thứ Hai.</p>';
  }
  /* Nguồn chỉ số dẫn dắt chỉ có cột TUẦN và THÁNG. Chọn kỳ theo ngày thì
     phải nói thẳng là bảng này KHÔNG theo kỳ đó, chứ không im lặng hiện
     số tuần rồi để người họp tưởng là số hôm nay. */
  function canhKyNgay() {
    const k = window.CARDIY_KY ? window.CARDIY_KY.khoang() : null;
    if (!k || !k.theoNgay) return '';
    return '<p class="vd-canh"><strong>Kỳ "' + label(k.nhan) + '" chưa có nguồn cho chỉ số dẫn dắt.</strong> ' +
      'Nguồn chỉ có cột theo TUẦN và THÁNG — bảng dưới đang hiện số cột TUẦN ' + soTuan() +
      '. Chỉ số kết quả và bảng vàng thì theo đúng kỳ đã chọn.</p>';
  }
  function thanhChiSo() {
    if (loi) return '<p class="sheet-error"><strong>CHƯA ĐỌC ĐƯỢC CHỈ SỐ LIVE</strong> · ' + label(loi) +
      ' · đang hiện bản đã soạn. <button class="button secondary" type="button" data-action="chiso-live">Đọc lại</button></p>';
    if (!bang) return '<p class="empty">Đang đọc live 3 tab chỉ số dẫn dắt…</p>';
    if (['week','month'].includes(state.period) && !dungThang()) {
      if (!dangDoc) window.setTimeout(() => lamMoi(), 0);
      return '<p class="empty">Đang đọc lại chỉ số của tháng ' + Number(ngayKy().slice(5,7)) + ' cho đúng kỳ họp…</p>';
    }
    if (!coLive()) return '<p class="sheet-error"><strong>KỲ NÀY CHƯA NỐI NGUỒN</strong> · ' +
      'số đang hiện là bản soạn trên máy, KHÔNG dùng để chốt. Nguồn chuẩn hiện chỉ có kỳ tuần và kỳ tháng.</p>';
    const gio = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(docLuc);
    const canh = canhBao.length
      ? '<span class="pill miss">⚠ ' + canhBao.length + ' cảnh báo nguồn</span> <small>' + label(canhBao.join(' · ')) + '</small>'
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
    /* Bảng tuần nào cũng phải kèm lời cảnh báo lệch mốc tuần — kể cả khi
       kỳ đang chọn đã là tuần, vì cột nguồn vẫn là khối 7 ngày. */
    const canhTuan = ['month','quarter','year'].includes(state.period) ? '' : lechTuan();
    return canhKyNgay() + canhTuan + '<p class="viec-live"><span class="pill good">LIVE</span> Chỉ số dẫn dắt · ' + nhanKy() +
      ' · đọc lúc ' + gio + ' · <strong>' + hien + '</strong>/' + CHI_SO.length +
      ' chỉ số × 3 chi nhánh · <button class="button secondary" type="button" data-action="chiso-live">Đọc lại</button>' +
      ' <button class="button secondary" type="button" data-action="chiso-chon">Chọn chỉ số · 4DX</button>' +
      baoAn + baoUT + ' ' + canh + '</p>';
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
    const k = state.period + '|' + ngayKy() + '|' + (docLuc ? docLuc.getTime() : 0);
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
    if (!event.target.closest('[data-action="period"]')) return;
    window.setTimeout(() => { nhapVaoApp(); save(); render(); }, 0);
  });
  window.setInterval(() => {
    if (document.hidden) return;
    if (!['kpis','overview','meeting'].includes(view)) return;
    lamMoi();
  }, LAM_MOI);

  window.CARDIY_CHI_SO = {doc: () => lamMoi(), bang: () => bangTuan(), bangThang: () => bangThang,
    loi: () => loi, canhBao: () => canhBao, tuan: () => soTuan(), ngayKy: ngayKy, coLive: coLive,
    dangAn: () => [...an], uuTien: () => [...uuTien], goiY: () => GOI_Y_4DX.slice()};
  lamMoi();
}
