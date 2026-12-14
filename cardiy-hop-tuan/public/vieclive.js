'use strict';
/* ════════════════════════════════════════════════════════════════════
   B5 · DANH SÁCH HÀNH ĐỘNG — ĐỌC LIVE TỪ APP PHI LONG GROUP
   Tracy chốt 24/11/2026: màn B5 phải tự live kết quả từ màn giao việc
   _CONG_VIEC của app PHI LONG GROUP, không dùng dữ liệu mẫu nữa.

   Nguồn : bảng CONG_VIEC trong file PHI LONG_GROUP (app ghi vào).
           Đọc thẳng CSV như hotro.js / viectuan.js nên KHÔNG phụ thuộc
           Apps Script, không cần deploy lại CARDIY_HOP_NHANH.gs.
   Kỳ áp : chỉ kỳ TUẦN (đúng quy ước của CARDIY_HOP_NHANH.gs). Tháng /
           quý / năm giữ bản đã soạn.
   Rà soát: mỗi dòng kiểm đủ 4 yếu tố đã chốt — ai · làm gì · hạn ·
           đo bằng gì — thiếu cái nào thì gắn cờ ngay trên màn họp.
   ════════════════════════════════════════════════════════════════════ */
{
  const FILE = '1zYikNTqsKFnqOBPxarg2RJk4yaTEZjp3mez74pfRJsI';   /* PHI LONG_GROUP */
  const GID  = '157455132';                                      /* CONG_VIEC */
  /* Bảng chấm ý thức công việc — chính là bảng đứng sau view _CHAM_Y_THUC
     của app PHI LONG GROUP (Tracy gửi link 14/12/2026). Tên view và tên
     bảng khác nhau nên ghi rõ ở đây để sau không ai phải dò lại. */
  const GID_CHAM = '1760252991';                                 /* DANH_GIA_LOG */
  const NGUONG_DAT = 70;   /* dưới mức này là vấn đề đang mở, phải đưa ra IDS */
  const APP  = 'https://www.appsheet.com/start/866c1f09-779a-48ca-9b1c-094d9c81fef8';
  const APP_VIEW = APP + '#appName=PHILONGGROUP-171475980&view=_CONG_VIEC';
  const APP_CHAM = APP + '#appName=PHILONGGROUP-171475980&view=_CHAM_Y_THUC';
  /* Màn "Việc cần làm" bên app = lát cắt _CV_CHUA_LAM (việc chưa làm) */
  const APP_CHUA_LAM = APP + '#appName=PHILONGGROUP-171475980&view=_CV_CHUA_LAM';
  const MA_CN = ['CN1','CN2','CN3'];
  const LAM_MOI = 60000;      /* tự đọc lại mỗi 60s khi đang mở màn B5 */
  /* Cầu nối ghi ngược về CONG_VIEC — dùng chung Web App của giaoban.html.
     Tracy chốt 24/11/2026: nút trạng thái phải ghi thẳng về app. */
  const API  = 'https://script.google.com/macros/s/AKfycbx2b5foWxdy2lVMVyoKLFGQrCE5zK1FqM7_3ivsNzJbuPFPqowAD6w-a8fjIO4BC1Xd_w/exec';
  const KHOA = 'PHILONG2026';
  const TT_CHUAN = ['1.Chờ thực hiện','2.Đang làm','3.Hoàn thành'];
  /* Danh mục 6 Way lấy từ ngân hàng chiến lược của Phi Long; chỉ số dẫn dắt
     là bộ 8 chỉ số tập trung Tracy chốt 18/11/2026. Việc đã có trên app dùng
     nhãn nào thì nhãn đó được gộp vào trước, để không sinh nhãn lạ. */
  const WAY_MAC_DINH = ['Way 1. Khách hàng tiềm năng','Way 2. Tỷ lệ chuyển đổi',
    'Way 3. Tỷ lệ giữ chân (quay lại mua)','Way 4. Số lần mua',
    'Way 5. Giá trị bình quân / giao dịch','Way 6. Tỷ suất lợi nhuận'];
  const CHI_SO_MAC_DINH = ['DT trung bình / lượt hoàn tất','Khách được kiểm tra ATX',
    'Báo Giá Lên Trong ngày','Cuộc gọi chăm sóc khách / Cuộc gọi nhận','Lượt xe đặt lịch',
    'Cân chỉnh thước lái','Google Maps /Zalo OA: ảnh thật, xin đánh giá sau mỗi lượt',
    'Video ngắn kiểm tra lốp, gầm xe thật đăng TikTok, Facebook mỗi ngày'];
  const gopDanhMuc = (lay,macDinh) =>
    [...new Set([...(ds||[]).map(lay).map(gon).filter(Boolean), ...macDinh])].sort();
  const nhanTT = t => t.replace(/^\d+\./,'');
  /* Hạn mặc định: trong 3 ngày — đúng nhịp giao việc Tracy chốt 18/11/2026. */
  const hanMacDinh = () => new Date(Date.parse(today()+'T00:00:00Z')+3*86400000).toISOString().slice(0,10);
  const TOI_DA_VIEC = 5;      /* Tracy chốt: mỗi chi nhánh tối ưu 5 hành động */
  const TOI_DA_HO_TRO = 3;    /* Tracy chốt: mỗi chi nhánh tối đa 3 việc đưa sang B5 */

  let ds = null;              /* danh sách việc live, null = chưa đọc được */
  let loi = '';
  let docLuc = null;
  let dangDoc = false;
  let hen = null;
  let dangGhi = false;
  /* Tracy chốt 22/11/2026, lặp lại 30/11/2026: màn họp chỉ nhìn việc CHƯA XONG
     (trang_thai <> "3.Hoàn thành"), đúng lát cắt _CV_CHUA_LAM của app. Việc đã xong
     vẫn giữ nguyên trong dữ liệu, bấm nút mới hiện. */
  let hienXong = false;
  const locHien = ds2 => hienXong ? ds2 : ds2.filter(v => !v.done);
  function nutHienXong(ds2) {
    const n = ds2.filter(v => v.done).length;
    if (!n && !hienXong) return '';
    return '<button class="button secondary" type="button" data-action="viec-xong">' +
      (hienXong ? 'Ẩn ' + n + ' việc đã xong' : 'Hiện ' + n + ' việc đã xong') + '</button>';
  }

  /* ---------- đọc CSV ---------- */
  function tachCsv(text) {
    const bang = [], hang = [];
    let o = '', q = false, dong = hang;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i+1] === '"') { o += '"'; i++; } else q = false; } else o += c; }
      else if (c === '"') q = true;
      else if (c === ',') { dong.push(o); o = ''; }
      else if (c === '\n') { dong.push(o); bang.push(dong); dong = []; o = ''; }
      else if (c !== '\r') o += c;
    }
    if (o.length || dong.length) { dong.push(o); bang.push(dong); }
    return bang;
  }
  const gon = v => String(v ?? '').replace(/\s+/g,' ').trim();
  const hoa = v => gon(v).toUpperCase();

  /* Cột deadline / ngay_tao của app là CHỮ dạng dd/mm/yyyy [hh:mm:ss] — đã kiểm
     trên chính CSV live nên không phải đoán theo locale. */
  function tachNgay(raw) {
    const t = gon(raw);
    if (!t) return {ngay:'', gio:''};
    let m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m) return {
      ngay: m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'),
      gio: m[4] ? m[4].padStart(2,'0')+':'+m[5] : ''
    };
    m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m) return {ngay: m[1]+'-'+m[2]+'-'+m[3], gio: m[4] ? m[4].padStart(2,'0')+':'+m[5] : ''};
    return {ngay:'', gio:''};
  }
  function maCuaDong(phongBan, ten) {
    const t = hoa(phongBan) + ' ' + hoa(ten);
    return MA_CN.find(ma => t.includes(ma)) || '';
  }
  const nhanCN = ma => {
    const i = MA_CN.indexOf(ma);
    return i < 0 ? '' : branchNames[i];
  };

  async function layCsv(gid) {
    const g = gid || GID;
    const t = Date.now();
    const goc = 'https://docs.google.com/spreadsheets/d/' + FILE + '/';
    const duong = [
      goc + 'gviz/tq?tqx=out:csv&gid=' + g + '&_=' + t,
      goc + 'export?format=csv&gid=' + g + '&_=' + (t+1),
      'https://docs.google.com/spreadsheets/u/0/d/' + FILE + '/gviz/tq?tqx=out:csv&gid=' + g + '&_=' + (t+2),
    ];
    let cuoi = '';
    for (const url of duong) {
      try {
        const r = await fetch(url,{cache:'no-store'});
        if (!r.ok) { cuoi = 'HTTP ' + r.status; continue; }
        const text = await r.text();
        if (/^\s*(<html|<!DOCTYPE)/i.test(text)) { cuoi = 'file chưa mở quyền xem bằng link'; continue; }
        return text;
      } catch (e) { cuoi = String(e.message || e); }
    }
    throw new Error(cuoi || 'không gọi được Google Sheets');
  }

  async function doc() {
    if (dangDoc) return;
    dangDoc = true;
    try {
      const bang = tachCsv(await layCsv());
      if (bang.length < 2) throw new Error('bảng CONG_VIEC trống');
      const de = bang[0].map(hoa);
      const cot = ten => de.indexOf(hoa(ten));
      const cId = cot('id'), cTen = cot('ten_cong_viec'), cDo = cot('ten_khach_hang'),
            cHan = cot('deadline'), cXong = cot('ngay_hoan_thanh'), cAi = cot('ho_va_ten'),
            cMa = cot('nguoi_phu_trach'), cBan = cot('phong_ban'), cTT = cot('trang_thai'),
            cWay = cot('loai_cong_viec'), cTao = cot('ngay_tao');
      if (cTen < 0 || cTT < 0) throw new Error('bảng CONG_VIEC thiếu cột ten_cong_viec / trang_thai');

      const ra = [];
      for (let i = 1; i < bang.length; i++) {
        const d = bang[i];
        const ten = gon(d[cTen]);
        if (!ten) continue;
        const tt = gon(d[cTT]);
        const xong = tt.startsWith('3.') || hoa(tt).includes('HOÀN THÀNH');
        const dangLam = tt.startsWith('2.') || hoa(tt).includes('ĐANG LÀM');
        const han = tachNgay(cHan > -1 ? d[cHan] : '');
        const ma = maCuaDong(cBan > -1 ? d[cBan] : '', ten);
        const sid = gon(cId > -1 ? d[cId] : '') || ('r' + i);
        ra.push({
          id: 'app:' + sid,
          sheetId: sid,
          nguon: 'app',
          title: ten,
          owner: gon(cAi > -1 ? d[cAi] : ''),
          ownerCode: gon(cMa > -1 ? d[cMa] : ''),
          dept: gon(cBan > -1 ? d[cBan] : ''),
          chiSo: gon(cDo > -1 ? d[cDo] : ''),
          way: gon(cWay > -1 ? d[cWay] : ''),
          date: han.ngay,
          gio: han.gio,
          doneAt: tachNgay(cXong > -1 ? d[cXong] : '').ngay,
          createdAt: tachNgay(cTao > -1 ? d[cTao] : '').ngay,
          ma: ma,
          branch: nhanCN(ma),
          status: xong ? 'Hoàn thành' : dangLam ? 'Đang làm' : 'Chờ thực hiện',
          done: xong,
        });
      }
      ds = ra;
      loi = '';
      docLuc = new Date();
    } catch (e) {
      ds = null;
      loi = String(e.message || e);
    } finally {
      dangDoc = false;
    }
  }

  /* ---------- rà soát 4 yếu tố: ai · làm gì · hạn · đo bằng gì ---------- */
  function coCanhBao(v) {
    const c = [];
    if (!v.owner) c.push('Thiếu người phụ trách');
    if (!v.date) c.push('Thiếu hạn hoàn thành');
    if (!v.chiSo) c.push('Thiếu chỉ số đo');
    if (!v.ma) c.push('Không rõ chi nhánh');
    if (v.done && !v.doneAt) c.push('Hoàn thành nhưng trống ngày hoàn thành');
    return c;
  }
  const homNay = () => today();
  function nhanHan(v) {
    if (v.done || !v.date) return '';
    const t = homNay();
    if (v.date < t) return '';                 /* app.js đã gắn 🔥 Trễ kế hoạch */
    if (v.date === t) return 'Đáo hạn hôm nay';
    const mai = new Date(Date.parse(t + 'T00:00:00Z') + 86400000).toISOString().slice(0,10);
    if (v.date === mai) return 'Đáo hạn ngày mai';
    return '';
  }

  /* ---------- nối vào state: chỉ kỳ tuần ---------- */
  function nhapVaoApp() {
    if (!ds) return;
    const giuTay = khung => (khung.tasks || []).filter(v => v.nguon !== 'app');
    for (let i = 0; i < branchNames.length; i++) {
      const khung = state.branches[i];
      if (!khung) continue;
      khung.tasks = ds.filter(v => v.ma === MA_CN[i]).concat(giuTay(khung));
    }
    state.joint.tasks = ds.slice().concat(giuTay(state.joint));
  }

  /* ---------- thẻ Việc cần làm: thay hẳn bản gốc ---------- */
  const gocPanel = window.tasksPanel;
  function thanhTrangThai() {
    if (loi) return '<p class="sheet-error"><strong>CHƯA ĐỌC ĐƯỢC LIVE</strong> · ' + label(loi) +
      ' · đang hiện bản đã soạn trên máy. <button class="button secondary" type="button" data-action="viec-live">Đọc lại</button></p>';
    if (!ds) return '<p class="empty">Đang đọc live bảng CONG_VIEC của app PHI LONG GROUP…</p>';
    const tt = new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}).format(docLuc);
    const hien = data().tasks.filter(v => v.nguon === 'app');
    const chuaXong = hien.filter(v => !v.done).length;
    const tre = hien.filter(v => taskLate(v)).length;
    const thieu = hien.filter(v => coCanhBao(v).length).length;
    const qua = !isJoint() && hien.length > TOI_DA_VIEC
      ? ' · <span class="pill warn">Giao ' + hien.length + ' việc, vượt mức tối ưu ' + TOI_DA_VIEC + '</span>' : '';
    /* Luật Tracy chốt: chưa xong tuần 1 thì bấm → HỖ TRỢ đưa sang B5,
       không để trôi sang tuần 2; mỗi chi nhánh tối đa 3 việc. Hiện ngay
       trên thẻ kèm bộ đếm để lúc họp không phải nhớ. */
    const suat = isJoint()
      ? branchNames.map(ten => ten.split(' · ')[0] + ' ' + demHoTro(ten) + '/' + TOI_DA_HO_TRO).join(' · ')
      : demHoTro(branchSelect.value) + '/' + TOI_DA_HO_TRO;
    const het = !isJoint() && demHoTro(branchSelect.value) >= TOI_DA_HO_TRO;
    return '<p class="viec-live"><span class="pill good">LIVE</span> App PHI LONG GROUP · CONG_VIEC · đọc lúc ' + tt +
      ' · <strong>' + hien.length + '</strong> việc · <strong>' + chuaXong + '</strong> chưa xong · ' +
      '<strong>' + tre + '</strong> trễ hạn · <strong>' + thieu + '</strong> dòng thiếu yếu tố' + qua + '</p>' +
      '<p class="viec-luat">Chưa xong tuần 1 thì bấm <strong>→ HỖ TRỢ</strong> ở dòng việc để đưa sang ' +
      '<strong>B5 · Vấn đề</strong>, không để trôi sang tuần 2. Mỗi chi nhánh tối đa ' + TOI_DA_HO_TRO + ' việc · ' +
      '<span class="pill ' + (het ? 'miss' : 'neutral') + '">Đã đưa ' + suat + '</span></p>';
  }
  function nutTrangThai(v) {
    /* Đã ghi sang app rồi thì không cho đẩy lại, tránh tạo dòng trùng. */
    if (v.daLenApp) return '<span class="pill good">Đã lên app · ' + label(v.sheetId || '') + '</span>' +
      pill(taskStatus(v), v.done ? 'good' : taskStatus(v) === 'Đang làm' ? 'warn' : 'neutral');
    const live = v.nguon === 'app';
    /* Việc chốt tại IDS chưa có trên app: bấm trạng thái nào thì đẩy sang app
       với đúng trạng thái đó — luồng Tracy chốt 24/11/2026. */
    const hanhDong = live ? 'viec-tt' : 'viec-day';
    const khoa = live ? label(v.sheetId) : label(v.id);
    return '<div class="tt-nut' + (live ? '' : ' tt-nut-moi') + '" role="group" aria-label="Trạng thái việc">' +
      TT_CHUAN.map(t =>
      '<button type="button" class="tt-o' + (live && v.status === nhanTT(t) ? ' chon' : '') +
      '" data-action="' + hanhDong + '" data-id="' + khoa + '" data-tt="' + label(t) +
      '" aria-pressed="' + (live && v.status === nhanTT(t)) + '">' + nhanTT(t) + '</button>').join('') +
      '</div>' + (live ? '' : '<span class="pill warn">Chưa có trên app</span>');
  }
  function dongViec(v, compact) {
    const live = v.nguon === 'app';
    const canh = live ? coCanhBao(v) : [];
    const han = nhanHan(v);
    const nguoi = [v.branch, v.owner + (v.ownerCode ? ' ('+v.ownerCode+')' : '')]
      .map(gon).filter(Boolean).join(' · ');
    /* Hạn sửa được ngay tại họp: ô ngày bấm là đổi, ghi thẳng về cột
       deadline của CONG_VIEC (ô ngày thật) — Tracy chốt 24/11/2026. */
    const oHan = (live && !compact)
      ? '<input type="date" class="han-o" data-action="viec-han" data-id="' + label(v.sheetId) +
        '" value="' + label(v.date) + '" aria-label="Hạn hoàn thành của ' + label(v.title) + '">' +
        (v.gio ? '<span class="han-gio">' + label(v.gio) + '</span>' : '')
      : label(dateText(v.date) + (v.gio ? ' ' + v.gio : ''));
    const phu = label(nguoi) + (nguoi ? ' · ' : '') + oHan;
    const doBang = live && v.chiSo ? '<small class="viec-chiso">Đo bằng · ' + label(v.chiSo) + '</small>' : '';
    const moApp = (live || v.daLenApp) && !compact
      ? '<a class="button secondary" href="' + APP_VIEW + '&row=' + encodeURIComponent(v.sheetId) + '" target="_blank" rel="noopener">Mở trong app</a>' : '';
    /* Chưa xong ngay tuần 1 thì đẩy sang B5 · Vấn đề, không để trôi sang tuần 2.
       Tracy chốt 22/11/2026, nhắc lại 24/11/2026. */
    const daGui = live && daDuaHoTro(v.sheetId);
    const hoTro = (live && !compact && !v.done)
      ? (daGui ? '<span class="pill neutral">→ Đã đưa sang B5</span>'
        : '<button type="button" class="button ho-tro" data-action="viec-hotro" data-id="' + label(v.sheetId) + '">→ HỖ TRỢ</button>')
      : '';
    /* Dòng live KHÔNG còn ô tick: tick chỉ đổi tại chỗ rồi bị vòng đọc lại xoá.
       Thay bằng 3 nút ghi thẳng về bảng CONG_VIEC. */
    const o = live ? '' :
      '<input type="checkbox" data-action="toggle" data-id="' + v.id + '" ' + (v.done?'checked':'') +
      ' aria-label="Hoàn thành ' + label(v.title) + '">';
    const trangThai = compact
      ? pill(live ? v.status : taskStatus(v), v.done?'good':(live?v.status:taskStatus(v))==='Đang làm'?'warn':'neutral')
      : nutTrangThai(v);
    return '<div class="row' + (compact?'':' row-live') + '">' + o +
      '<div class="row-text"><strong class="' + (v.done?'done':'') + '">' +
      label(v.title) + '</strong><small>' + phu + '</small>' + doBang +
      canh.map(c => '<small class="sheet-error">⚠ ' + label(c) + '</small>').join('') + '</div>' +
      (taskLate(v) ? pill('🔥 Trễ kế hoạch','miss') : han ? pill(han,'warn') : '') + trangThai +
      (live ? '' : editButton('tasks',v.id)) + hoTro + moApp +
      (!compact && !v.done && !live ? workflowButton('renew',v.id,'Gia hạn') : '') + '</div>';
  }
  /* Họp chung thì rà soát theo từng chi nhánh, không trộn 3 bàn vào một mạch —
     Tracy chốt 24/11/2026: rà soát cam kết, người phụ trách VÀ CHI NHÁNH. */
  function theoChiNhanh(tasks) {
    if (!isJoint()) return tasks.map(v => dongViec(v,false)).join('');
    const nhom = new Map();
    for (const v of tasks) {
      const k = v.branch || 'Chưa rõ chi nhánh';
      if (!nhom.has(k)) nhom.set(k,[]);
      nhom.get(k).push(v);
    }
    /* Nhóm lạ (ví dụ "Tất cả chi nhánh") vẫn phải hiện — trước đây bị rơi mất. */
    const nhomLa = [...nhom.keys()].filter(k => !branchNames.includes(k) && k !== 'Chưa rõ chi nhánh');
    return [...branchNames,...nhomLa,'Chưa rõ chi nhánh'].filter(k => nhom.has(k)).map(k => {
      const t = nhom.get(k);
      const xong = t.filter(x => x.done).length;
      const tre = t.filter(x => taskLate(x)).length;
      return '<p class="viec-nhom"><strong>' + label(k) + '</strong> · ' + t.length + ' việc · ' +
        xong + ' xong' + (tre ? ' · <span class="pill miss">' + tre + ' trễ hạn</span>' : '') + '</p>' +
        t.map(v => dongViec(v,false)).join('');
    }).join('');
  }
  /* Tracy chốt 30/11/2026: kỳ tháng / quý / năm giữ DANH SÁCH RIÊNG — không trộn
     việc tuần sang — nhưng mỗi việc vẫn ghi thẳng lên app PHI LONG GROUP được
     và có nút Làm mới, để việc chốt tại họp không nằm chết trong trình duyệt. */
  const chuaLenApp = v => v.nguon !== 'app' && !v.daLenApp;
  function thanhKy(tasks) {
    const chua = tasks.filter(chuaLenApp).length;
    const len = tasks.filter(v => v.daLenApp).length;
    return '<p class="viec-live"><span class="pill ' + (chua ? 'warn' : 'good') + '">' +
      (chua ? chua + ' việc CHƯA có trên app' : 'Mọi việc đã lên app') + '</span>' +
      (len ? ' · ' + len + ' việc đã ghi sang PHI LONG GROUP' : '') + '</p>' +
      '<p class="viec-luat">Bấm 1 trong 3 nút trạng thái ở dòng việc để ghi lên app, hoặc bấm ' +
      '<strong>Kết thúc cuộc họp</strong> để đẩy hết một lượt.</p>';
  }
  window.tasksPanel = function(compact) {
    if (!ds && !loi) return gocPanel(compact);
    if (state.period !== 'week') {
      const viec = data().tasks;
      const hien3 = locHien(viec);
      const ds3 = compact ? hien3.slice(0,3).map(v => dongViec(v,true)).join('') : theoChiNhanh(hien3);
      const nut3 = compact ? '' :
        nutHienXong(viec) +
        '<button class="button secondary" type="button" data-action="viec-live">Làm mới</button>' +
        '<a class="button secondary" href="' + APP_CHUA_LAM + '" target="_blank" rel="noopener">Mở trên app</a>';
      return panel('Việc cần làm', viec.filter(v=>v.done).length + ' / ' + viec.length + ' đã hoàn thành',
        '<div class="session-actions">' + nut3 + addButton('tasks','Thêm việc') + '</div>',
        thanhKy(viec) + '<div class="list">' + (ds3 ||
          '<p class="empty">' + (viec.length ? 'Mọi việc đều đã hoàn thành.' : 'Chưa có việc cần làm.') + '</p>') + '</div>');
    }
    const tasks = data().tasks;
    const hien = locHien(tasks);
    const list = compact
      ? hien.slice(0,3).map(v => dongViec(v,true)).join('')
      : theoChiNhanh(hien);
    const nut = compact ? '' :
      nutHienXong(tasks) +
      '<button class="button secondary" type="button" data-action="viec-live">Đọc lại từ app</button>' +
      '<a class="button secondary" href="' + APP_CHUA_LAM + '" target="_blank" rel="noopener">Mở trên app</a>';
    return panel('Việc cần làm', tasks.filter(v=>v.done).length + ' / ' + tasks.length + ' đã hoàn thành',
      '<div class="session-actions">' + nut + addButton('tasks','Thêm việc') + '</div>',
      thanhTrangThai() + '<div class="list">' + (list ||
        '<p class="empty">' + (tasks.length ? 'Mọi việc đều đã hoàn thành.' : 'App chưa giao việc nào cho bàn này.') + '</p>') + '</div>');
  };

  /* ---------- đưa việc chốt tại IDS sang app PHI LONG GROUP ---------- */
  let hopThoai = null, viecDangDay = null;
  function dungHopThoai() {
    if (hopThoai) return hopThoai;
    hopThoai = document.createElement('dialog');
    hopThoai.className = 'viec-day-hop';
    hopThoai.innerHTML =
      '<form method="dialog"><h2>Đưa việc sang app PHI LONG GROUP</h2>' +
      '<p class="viec-day-ten"></p>' +
      '<label>Người phụ trách<select name="ai" required></select></label>' +
      '<label>Loại công việc · 6 Way<select name="way" required></select></label>' +
      '<label>Chỉ số dẫn dắt<select name="chi_so" required></select></label>' +
      '<label>Hạn hoàn thành<input type="date" name="han" required></label>' +
      '<p class="viec-day-bao"></p>' +
      '<div class="viec-day-nut"><button type="button" class="button secondary" data-huy>Hủy</button>' +
      '<button type="submit" class="button yellow">Ghi về app</button></div></form>';
    document.body.appendChild(hopThoai);
    hopThoai.querySelector('[data-huy]').addEventListener('click',()=>hopThoai.close());
    hopThoai.querySelector('form').addEventListener('submit',guiViec);
    return hopThoai;
  }
  function doOption(sel, ds2, chon) {
    sel.innerHTML = ds2.map(x =>
      '<option value="' + label(x) + '"' + (x === chon ? ' selected' : '') + '>' + label(x) + '</option>').join('');
  }
  function moHopThoai(viec, tt) {
    const hop = dungHopThoai();
    const f = hop.querySelector('form');
    const nhanSu = (window.CARDIY_NHAN_SU && window.CARDIY_NHAN_SU.dangDung()) || [];
    if (!nhanSu.length) { message('Chưa đọc được danh sách nhân sự — bấm Đọc lại từ app rồi thử lại.'); return; }
    viecDangDay = {viec, tt};
    hop.querySelector('.viec-day-ten').textContent = viec.title;
    hop.querySelector('.viec-day-bao').textContent = '';
    /* Vấn đề đã ghi người phụ trách thì chọn sẵn đúng người đó. */
    const sanCo = nhanSu.find(n => gon(n.ten).toLowerCase() === gon(viec.owner).toLowerCase());
    f.elements.ai.innerHTML = nhanSu.map(n =>
      '<option value="' + label(n.ma) + '"' + (sanCo && n.ma === sanCo.ma ? ' selected' : '') + '>' +
      label(n.ten + ' · ' + n.ban) + '</option>').join('');
    doOption(f.elements.way, gopDanhMuc(v=>v.way, WAY_MAC_DINH), '');
    doOption(f.elements.chi_so, gopDanhMuc(v=>v.chiSo, CHI_SO_MAC_DINH), '');
    f.elements.han.value = viec.date && viec.date >= today() ? viec.date : hanMacDinh();
    hop.showModal();
  }
  async function guiViec(event) {
    event.preventDefault();
    if (!viecDangDay || dangGhi) return;
    const f = event.target;
    const bao = f.querySelector('.viec-day-bao');
    const {viec, tt} = viecDangDay;
    dangGhi = true;
    f.querySelector('[type="submit"]').disabled = true;
    bao.textContent = 'Đang ghi việc mới về app…';
    try {
      const body = new URLSearchParams({khoa:KHOA, viec:'them_cong_viec', ten:viec.title,
        ai:f.elements.ai.value, han:f.elements.han.value, way:f.elements.way.value,
        chi_so:f.elements.chi_so.value, trang_thai:tt, mo_ta:'Chốt tại Vấn đề (IDS) · ' + branchSelect.value,
        nguoi:'Họp nhanh'}).toString();
      const r = await fetch(API,{method:'POST',body:body,
        headers:{'Content-Type':'application/x-www-form-urlencoded'}});
      const j = await r.json().catch(()=>null);
      if (!j || j.ok !== true) throw new Error((j && j.loi) || 'cầu nối không trả lời đúng');
      /* Kỳ tuần: bỏ bản gõ tay, vòng đọc lại kéo về đúng dòng live.
         Kỳ tháng / quý / năm: KHÔNG đọc live nên phải giữ dòng lại, chỉ đóng dấu
         đã lên app — bỏ đi là mất việc khỏi danh sách của kỳ đó. */
      const list = data().tasks;
      const i = list.findIndex(x => x.id === viec.id);
      if (state.period === 'week') { if (i > -1) list.splice(i,1); }
      else if (i > -1) {
        list[i].sheetId = j.id;
        list[i].daLenApp = true;
        list[i].owner = j.ho_va_ten || list[i].owner;
        list[i].date = f.elements.han.value;
        save();
      }
      dangGhi = false;
      hopThoai.close();
      await lamMoi(false);
      render();
      message('Đã ghi sang app · ' + j.id + ' · ' + j.ho_va_ten + ' · ' + nhanTT(tt));
    } catch (e) {
      dangGhi = false;
      f.querySelector('[type="submit"]').disabled = false;
      bao.textContent = 'CHƯA ghi được: ' + (e.message || e);
    }
  }
  document.addEventListener('click', event => {
    const nut = event.target.closest('[data-action="viec-day"]');
    if (!nut || dangGhi) return;
    const viec = data().tasks.find(x => x.id === nut.dataset.id);
    if (viec) moHopThoai(viec, nut.dataset.tt);
  });

  /* ---------- → HỖ TRỢ: đưa việc chưa xong sang B5 · Vấn đề ---------- */
  const dsVanDe = () => (data().issues ||= []);
  const daDuaHoTro = sid => dsVanDe().some(x => x.tuViec === sid);
  function demHoTro(ban) {
    return dsVanDe().filter(x => x.tuViec && (!ban || x.branch === ban)).length;
  }
  document.addEventListener('click', event => {
    const nut = event.target.closest('[data-action="viec-hotro"]');
    if (!nut) return;
    const sid = nut.dataset.id;
    const v = (ds || []).find(x => x.sheetId === sid);
    if (!v) return;
    if (daDuaHoTro(sid)) { message('Việc này đã nằm ở B5 · Vấn đề rồi.'); return; }
    if (demHoTro(v.branch) >= TOI_DA_HO_TRO) {
      message('Bàn ' + (v.branch || 'này') + ' đã đủ ' + TOI_DA_HO_TRO + ' việc đưa sang B5 — chọn lại việc cần nhất.');
      return;
    }
    dsVanDe().push(record({
      title: v.title,
      priority: 'Cao',
      cause: '', discussion: '', solution: '',
      solved: false,
      branch: v.branch,
      tuViec: sid,
      owner: v.owner,
    }));
    save();
    render();
    message('Đã đưa sang B5 · Vấn đề — xử lý theo IDS, không giải thích ở bước này.');
  });

  /* ---------- ô ngày: sửa hạn, ghi thẳng về CONG_VIEC ---------- */
  document.addEventListener('change', async event => {
    const o = event.target.closest('[data-action="viec-han"]');
    if (!o || dangGhi) return;
    const sid = o.dataset.id, moiHan = o.value;
    const v = (ds || []).find(x => x.sheetId === sid);
    if (!v) return;
    if (!moiHan) { o.value = v.date; message('Phải có hạn hoàn thành — không để trống.'); return; }
    if (moiHan === v.date) return;
    dangGhi = true;
    o.disabled = true;
    message('Đang ghi hạn mới về app…');
    try {
      const body = new URLSearchParams({khoa:KHOA, viec:'doi_han', id:sid,
        han:moiHan, nguoi:'Họp nhanh'}).toString();
      const r = await fetch(API,{method:'POST',body:body,
        headers:{'Content-Type':'application/x-www-form-urlencoded'}});
      const j = await r.json().catch(()=>null);
      if (!j || j.ok !== true) throw new Error((j && j.loi) || 'cầu nối không trả lời đúng');
      dangGhi = false;
      await lamMoi(false);
      render();
      message('Đã gia hạn ' + sid + ' · ' + j.truoc + ' → ' + j.han);
    } catch (e) {
      dangGhi = false;
      o.disabled = false;
      o.value = v.date;
      message('CHƯA ghi được hạn mới: ' + (e.message || e));
    }
  });

  /* ---------- vòng đọc lại ---------- */
  async function lamMoi(hienThi) {
    await doc();
    await docCham();
    nhapVaoApp();
    save();
    if (hienThi !== false) render();
  }
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-action="viec-live"]')) return;
    loi = '';
    lamMoi();
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-action="viec-xong"]')) return;
    hienXong = !hienXong;
    render();
  });

  /* ---------- nút trạng thái: ghi thẳng về bảng CONG_VIEC ---------- */
  document.addEventListener('click', async event => {
    const nut = event.target.closest('[data-action="viec-tt"]');
    if (!nut || dangGhi) return;
    const sid = nut.dataset.id, tt = nut.dataset.tt;
    const v = (ds || []).find(x => x.sheetId === sid);
    if (!v || v.status === nhanTT(tt)) return;
    dangGhi = true;
    nut.disabled = true;
    message('Đang ghi "' + nhanTT(tt) + '" về app…');
    try {
      const body = new URLSearchParams({khoa:KHOA, viec:'doi_trang_thai', id:sid,
        trang_thai:tt, nguoi:'Họp nhanh'}).toString();
      const r = await fetch(API,{method:'POST',body:body,
        headers:{'Content-Type':'application/x-www-form-urlencoded'}});
      const j = await r.json().catch(()=>null);
      if (!j || j.ok !== true) throw new Error((j && j.loi) || 'cầu nối không trả lời đúng');
      dangGhi = false;
      await lamMoi(false);
      render();
      message('Đã ghi về app · ' + v.sheetId + ' → ' + nhanTT(tt) + (j.luc ? ' lúc ' + j.luc : ''));
    } catch (e) {
      dangGhi = false;
      nut.disabled = false;
      message('CHƯA ghi được về app: ' + (e.message || e) + ' — Apps Script có thể chưa deploy bản mới.');
    }
  });
  function datHen() {
    window.clearInterval(hen);
    hen = window.setInterval(() => {
      if (document.hidden || dangGhi) return;
      if (!['tasks','overview','meeting'].includes(view)) return;
      lamMoi();
    }, LAM_MOI);
  }
  /* ---------- đẩy hàng loạt khi kết thúc cuộc họp ---------- */
  function maCuaNguoi(ten) {
    const ns = (window.CARDIY_NHAN_SU && window.CARDIY_NHAN_SU.dangDung()) || [];
    const k = gon(ten).toLowerCase();
    const n = ns.find(x => gon(x.ten).toLowerCase() === k);
    return n ? n.ma : '';
  }
  function demChuaLenApp() { return data().tasks.filter(chuaLenApp).length; }
  async function dayMotViec(v) {
    const ma = maCuaNguoi(v.owner);
    if (!ma) return {ok:false, ten:v.title, loi:'chưa khớp người phụ trách trong NHAN_VIEN'};
    const tt = TT_CHUAN.find(t => nhanTT(t) === taskStatus(v)) || TT_CHUAN[0];
    const han = /^\d{4}-\d{2}-\d{2}$/.test(v.date || '') ? v.date : hanMacDinh();
    const body = new URLSearchParams({khoa:KHOA, viec:'them_cong_viec', ten:v.title, ai:ma,
      han:han, way:v.way || '', chi_so:v.chiSo || '', trang_thai:tt,
      mo_ta:'Chốt tại cuộc họp · ' + branchSelect.value + ' · ' + periods[state.period].label,
      nguoi:'Họp nhanh'}).toString();
    try {
      const r = await fetch(API,{method:'POST',body:body,
        headers:{'Content-Type':'application/x-www-form-urlencoded'}});
      const j = await r.json().catch(()=>null);
      if (!j || j.ok !== true) throw new Error((j && j.loi) || 'cầu nối không trả lời đúng');
      v.sheetId = j.id;
      v.daLenApp = true;
      v.date = han;
      v.owner = j.ho_va_ten || v.owner;
      return {ok:true, ten:v.title, id:j.id};
    } catch (e) { return {ok:false, ten:v.title, loi:String(e.message || e)}; }
  }
  async function dayTatCa() {
    const can = data().tasks.filter(chuaLenApp);
    if (!can.length) return {tong:0, xong:0, hong:[]};
    dangGhi = true;
    const hong = [];
    let xong = 0;
    for (const v of can) {
      message('Đang đẩy việc lên app… ' + (xong + hong.length + 1) + '/' + can.length);
      const kq = await dayMotViec(v);
      if (kq.ok) xong++; else hong.push(kq);
    }
    dangGhi = false;
    save();
    return {tong:can.length, xong, hong};
  }
  /* ════════════════════════════════════════════════════════════════
     VẤN ĐỀ ĐANG MỞ = CHẤM Ý THỨC CÔNG VIỆC THEO CHI NHÁNH
     Tracy chốt 14/12/2026. Chấm từ chính bảng CONG_VIEC của app
     PHI LONG GROUP — không nhập tay, không chấm cảm tính.

     Ý thức công việc đo bằng 3 thước, cộng lại thành điểm 0–100:
       · Đúng hạn (50%)      — việc đã xong đúng hạn ÷ việc đã xong
                               có hạn, trong 30 ngày gần nhất.
       · Không để quá hạn (30%) — phạt theo SỐ NGÀY TRỄ, không phải
                               theo số việc trễ: mỗi việc cộng
                               min(số ngày trễ, 7) điểm phạt, chia cho
                               7 × số việc đang mở. Trễ 1 ngày khác hẳn
                               trễ 1 tháng; nếu chỉ đếm đầu việc thì
                               việc quên đóng từ hôm qua cũng kéo cả
                               chi nhánh xuống mức báo động, và chỉ số
                               mất tác dụng cảnh báo.
       · Giao việc đủ chuẩn (20%) — việc đang mở có ĐỦ người phụ trách
                               VÀ hạn ÷ việc đang mở. Việc không ai
                               chịu hoặc không có hạn là việc không có
                               ý thức ngay từ lúc giao.
     Chưa có việc nào xong trong 30 ngày thì bỏ thước 1 và chia lại
     trọng số cho 2 thước còn lại — thà thiếu thước còn hơn chấm bừa.
     Mọi con số thành phần đều hiện ra bảng để không ai phải tin suông.
     ════════════════════════════════════════════════════════════════ */
  const XEP_LOAI = [
    {tu: 85, ten: 'Tốt',            mau: 'good'},
    {tu: 70, ten: 'Khá',            mau: 'neutral'},
    {tu: 55, ten: 'Cần cải thiện',  mau: 'warn'},
    {tu: -1, ten: 'Báo động',       mau: 'miss'},
  ];
  function chamYThuc(ma) {
    const nay = today();
    const moc = new Date(Date.parse(nay + 'T00:00:00Z') - 30 * 86400000).toISOString().slice(0,10);
    const cua = (ds || []).filter(v => v.ma === ma);
    const mo = cua.filter(v => !v.done);
    const quaHan = mo.filter(v => v.date && v.date < nay);
    const thieuHan = mo.filter(v => !v.date);
    const thieuNguoi = mo.filter(v => !v.owner);
    const duChuan = mo.filter(v => v.date && v.owner);
    const xong30 = cua.filter(v => v.done && v.doneAt && v.doneAt >= moc);
    const xongCoHan = xong30.filter(v => v.date);
    const dungHan = xongCoHan.filter(v => v.doneAt <= v.date);

    const TRE_TOI_DA = 7;      /* trễ quá 1 tuần thì coi như trễ hết cỡ */
    const soNgayTre = v => Math.max(0,
      Math.round((Date.parse(nay + 'T00:00:00Z') - Date.parse(v.date + 'T00:00:00Z')) / 86400000));
    const tongTre = quaHan.reduce((s,v) => s + Math.min(soNgayTre(v), TRE_TOI_DA), 0);
    const treTB = quaHan.length ? (quaHan.reduce((s,v) => s + soNgayTre(v), 0) / quaHan.length) : 0;

    const a = xongCoHan.length ? dungHan.length / xongCoHan.length : null;
    const b = mo.length ? 1 - tongTre / (TRE_TOI_DA * mo.length) : 1;
    const c = mo.length ? duChuan.length / mo.length : 1;
    const diem = a === null
      ? Math.round(100 * (0.6 * b + 0.4 * c))
      : Math.round(100 * (0.5 * a + 0.3 * b + 0.2 * c));
    return {ma, mo: mo.length, quaHan: quaHan.length, thieuHan: thieuHan.length,
      thieuNguoi: thieuNguoi.length, xong30: xong30.length, treTB,
      xongCoHan: xongCoHan.length, dungHan: dungHan.length, a, b, c, diem,
      loai: XEP_LOAI.find(x => diem >= x.tu)};
  }
  const phanTram = v => v === null ? '—' : Math.round(v * 100) + '%';
  function bangYThuc() {
    if (loi) return panel('Ý thức công việc theo chi nhánh','Chấm từ bảng CONG_VIEC của app PHI LONG GROUP','',
      '<p class="sheet-error"><strong>CHƯA ĐỌC ĐƯỢC LIVE</strong> · ' + label(loi) + '</p>');
    if (!ds) return panel('Ý thức công việc theo chi nhánh','Chấm từ bảng CONG_VIEC của app PHI LONG GROUP','',
      '<p class="empty">Đang đọc live bảng CONG_VIEC…</p>');

    const cham = MA_CN.map(chamYThuc);
    const dong = cham.map((k,i) => {
      const trec = k.quaHan ? '<strong class="vd-canh-so">' + k.quaHan + '</strong>' : '0';
      return '<tr><th scope="row">' + label(branchNames[i] || k.ma) + '</th>' +
        '<td>' + k.mo + '</td>' +
        '<td>' + trec + (k.quaHan ? ' <small>TB ' + k.treTB.toFixed(1) + ' ngày</small>' : '') + '</td>' +
        '<td>' + k.thieuHan + ' / ' + k.thieuNguoi + '</td>' +
        '<td>' + phanTram(k.a) + (k.xongCoHan ? ' <small>(' + k.dungHan + '/' + k.xongCoHan + ')</small>' : '') + '</td>' +
        '<td><strong>' + k.diem + '</strong></td>' +
        '<td>' + pill(k.loai.ten, k.loai.mau) + '</td></tr>';
    }).join('');
    /* Việc không gắn được chi nhánh thì không được âm thầm bỏ qua: nó
       làm điểm của cả 3 chi nhánh đẹp lên một cách giả tạo. */
    const treo = (ds || []).filter(v => !v.ma && !v.done).length;
    const canh = treo
      ? '<p class="vd-canh"><strong>' + treo + ' việc đang mở chưa gắn chi nhánh</strong> nên không vào điểm của ai. ' +
        'Sửa ô phòng ban trong app PHI LONG GROUP, hoặc đặt tên việc có CN1 / CN2 / CN3.</p>'
      : '';
    const tt = docLuc ? docLuc.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}) : '—';
    return panel('Ý thức công việc theo chi nhánh',
      'Chấm từ việc đang mở trong bảng CONG_VIEC · đọc lúc ' + tt,
      '<a class="button secondary" href="' + APP_VIEW + '" target="_blank" rel="noopener">Mở app PHI LONG GROUP</a>',
      '<div class="dg-bang"><table><thead><tr>' +
      '<th scope="col">Chi nhánh</th><th scope="col">Việc đang mở</th><th scope="col">Quá hạn</th>' +
      '<th scope="col">Thiếu hạn / thiếu người</th><th scope="col">Đúng hạn 30 ngày</th>' +
      '<th scope="col">Điểm</th><th scope="col">Xếp loại</th>' +
      '</tr></thead><tbody>' + dong + '</tbody></table></div>' + canh +
      '<p class="viec-live">Điểm = 50% đúng hạn (30 ngày) + 30% không để quá hạn + 20% giao việc đủ người và hạn. ' +
      'Quá hạn phạt theo số ngày trễ, trễ từ 7 ngày trở lên là phạt hết khung. ' +
      'Chưa có việc nào xong trong 30 ngày thì bỏ thước đúng hạn, chia lại 60/40.</p>');
  }

  /* ════════════════════════════════════════════════════════════════
     CHẤM Ý THỨC CÔNG VIỆC → VẤN ĐỀ NGẮN HẠN (Tracy chốt 14/12/2026)
     Nguồn: bảng DANH_GIA_LOG trong file PHI LONG_GROUP — đúng bảng mà
     view _CHAM_Y_THUC của app PHI LONG GROUP đang hiện.
     Mỗi lần chấm dưới NGUONG_DAT là một vấn đề đang mở của chi nhánh
     đó: đưa thẳng vào danh sách Ngắn hạn để họp IDS, không chờ ai gõ
     tay lại. Chấm đạt thì không tính là vấn đề.
     ════════════════════════════════════════════════════════════════ */
  let cham = null, loiCham = '';
  async function docCham() {
    try {
      const b = tachCsv(await layCsv(GID_CHAM));
      if (!b.length) { cham = []; return; }
      const de = b[0].map(hoa);
      const c = ten => de.indexOf(hoa(ten));
      const cNgay = c('ngay'), cCN = c('chi_nhanh'), cTen = c('ho_va_ten'),
            cViTri = c('vi_tri_danh_gia'), cDiem = c('diem_dat'),
            cGhi = c('ghi_chu'), cKy = c('ky'), cId = c('id');
      const ra = [];
      for (let i = 1; i < b.length; i++) {
        const d = b[i];
        if (!d || !gon(d[cId]) || !gon(d[cTen])) continue;   /* bỏ dòng trống xen giữa */
        const diem = Number(gon(d[cDiem]).replace(/[^\d.-]/g,''));
        ra.push({
          id: gon(d[cId]), ky: gon(d[cKy]), ngay: tachNgay(d[cNgay]).ngay,
          ma: hoa(d[cCN]).replace(/\s+/g,''), ten: gon(d[cTen]),
          viTri: gon(d[cViTri]), ghiChu: gon(d[cGhi]),
          diem: Number.isFinite(diem) ? diem : null,
        });
      }
      cham = ra;
      loiCham = '';
    } catch (e) { loiCham = String(e.message || e); if (!cham) cham = []; }
  }
  /* Chỉ những lần chấm chưa đạt mới là vấn đề đang mở. */
  const chamMo = () => (cham || []).filter(v => v.diem !== null && v.diem < NGUONG_DAT);
  function bangChamMo() {
    if (loiCham) return '<p class="sheet-error"><strong>CHƯA ĐỌC ĐƯỢC CHẤM Ý THỨC</strong> · ' + label(loiCham) + '</p>';
    if (!cham) return '<p class="empty">Đang đọc live bảng chấm ý thức…</p>';
    const mo = chamMo().slice().sort((a,b) => (a.diem - b.diem) || (b.ngay || '').localeCompare(a.ngay || ''));
    if (!mo.length) return '<p class="empty">Không có lần chấm ý thức nào dưới ' + NGUONG_DAT + ' điểm.</p>';
    return mo.map(v => {
      const ngay = v.ngay ? v.ngay.split('-').reverse().join('/') : '—';
      const noi = v.ghiChu && v.ghiChu.replace(/[0-9️⃣\s]/g,'').length > 3
        ? v.ghiChu : 'Chưa ghi diễn giải 4 bước — người chấm phải bổ sung.';
      return '<div class="row"><div class="row-text"><strong>' + label(v.ten) +
        (v.viTri ? ' · ' + label(v.viTri) : '') + '</strong><small>' +
        label([nhanCN(v.ma) || v.ma, ngay, noi.slice(0,120)].filter(Boolean).join(' · ')) +
        '</small></div><span class="priority">' + v.diem + ' điểm</span>' +
        pill(v.diem < 50 ? 'Báo động' : 'Chưa đạt', v.diem < 50 ? 'miss' : 'warn') + '</div>';
    }).join('');
  }
  function panelChamMo() {
    const tt = docLuc ? docLuc.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}) : '—';
    return panel('Chấm ý thức chưa đạt · cần xử lý qua IDS',
      'Từ bảng DANH_GIA_LOG — view CHẤM Ý THỨC của app PHI LONG GROUP · dưới ' +
      NGUONG_DAT + ' điểm · đọc lúc ' + tt,
      '<a class="button secondary" href="' + APP_CHAM + '" target="_blank" rel="noopener">Mở view CHẤM Ý THỨC</a>',
      '<div class="list">' + bangChamMo() + '</div>');
  }

  window.CARDIY_VIEC_LIVE = {
    doc: () => lamMoi(),
    panelChamMo,
    demChamMo: () => chamMo().length,
    danhSachCham: () => cham,
    demChuaLenApp,
    dayTatCa,
    danhSach: () => ds,
    bangYThuc,
    cham: () => MA_CN.map(chamYThuc),
    loi: () => loi,
    docLuc: () => docLuc,
  };
  lamMoi();
  datHen();
}
