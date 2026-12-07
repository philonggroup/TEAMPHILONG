'use strict';
/* ════════════════════════════════════════════════════════════════════
   B7 · KÝ NHẬN THÀNH VIÊN + XUẤT BIÊN BẢN HỌP
   Tracy chốt 24/11/2026: ở bước Kết luận phải có chỗ cho thành viên
   tham gia KÝ NHẬN, và một nút XUẤT FILE biên bản để gửi sếp.
   Thành viên chi nhánh nào chỉ thấy chi nhánh đó — danh sách ký nhận
   lọc theo đúng bàn đang họp, giống mọi khối số khác của app.

   Ký nhận lưu trong chính kho dữ liệu của bàn, nên chốt biên bản xong
   vẫn còn trong Lịch sử họp. File xuất ra là trang in — bấm in rồi
   lưu PDF là gửi được ngay, không cần cài thêm gì.
   ════════════════════════════════════════════════════════════════════ */
{
  const gon = v => String(v ?? '').replace(/\s+/g,' ').trim();
  const gio = d => new Intl.DateTimeFormat('vi-VN',
    {timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})
    .format(d);

  function nhanSu() {
    const api = window.CARDIY_NHAN_SU;
    return (api && api.dangDung()) || [];
  }
  function kho() {
    const d = data();
    if (!Array.isArray(d.kyNhan)) d.kyNhan = [];
    return d.kyNhan;
  }
  const daKy = ma => kho().some(x => x.ma === ma);
  function nhanKy() {
    const k = window.CARDIY_KY ? window.CARDIY_KY.khoang() : null;
    return k ? k.nhan : '';
  }

  /* ──────────────────────────────────────────────────────────────────
     BẢN TỔNG HỢP · Mục tiêu — Hành động — Chỉ số dẫn dắt — Người phụ trách
     Tracy chốt 24/11/2026. Một bảng để nhìn cả chuỗi trong 5 giây: định
     đi đâu, ai làm gì, đo bằng gì. Chỗ nào trống thì để trống và đếm vào
     dòng cảnh báo — không tự suy ra người hay chỉ số, vì đoán sai ở đây
     là giao việc sai người.
     ────────────────────────────────────────────────────────────────── */
  const trong = v => !gon(v);
  function soLieuTongHop() {
    const d = data();
    const viec = d.tasks || [];
    const muctieu = d.goals || [];
    return {
      viec: viec, muctieu: muctieu,
      thieuNguoi: viec.filter(x => trong(x.owner)).length,
      thieuChiSo: viec.filter(x => trong(x.chiSo)).length,
      thieuHan: viec.filter(x => trong(x.date)).length,
      mtThieuNguoi: muctieu.filter(x => trong(x.owner)).length,
    };
  }
  function bangTongHop() {
    const t = soLieuTongHop();
    if (!t.viec.length && !t.muctieu.length) {
      return panel('Bản tổng hợp', 'Mục tiêu · Hành động · Chỉ số dẫn dắt · Người phụ trách', '',
        '<div class="list"><p class="empty">Kỳ này chưa có mục tiêu và hành động nào.</p></div>');
    }
    const dongMT = t.muctieu.map(x =>
      '<tr><td>' + label(x.title) + '</td><td>' + (trong(x.owner)
        ? '<span class="missing">Chưa có</span>' : label(x.owner)) +
      '</td><td>' + label(x.status || '') + '</td></tr>').join('');
    const dongHD = t.viec.map(x =>
      '<tr><td>' + label(x.title) + '</td>' +
      '<td>' + (trong(x.chiSo) ? '<span class="missing">Chưa có</span>' : label(x.chiSo)) + '</td>' +
      '<td>' + (trong(x.owner) ? '<span class="missing">Chưa có</span>' : label(x.owner)) + '</td>' +
      '<td>' + label(x.branch || '') + '</td>' +
      '<td>' + (trong(x.date) ? '<span class="missing">Chưa có</span>' : label(dateText(x.date))) + '</td>' +
      '<td>' + pill(x.done ? 'Hoàn thành' : (x.status || 'Chờ thực hiện'),
        x.done ? 'good' : x.status === 'Đang làm' ? 'warn' : 'neutral') + '</td></tr>').join('');
    const thieu = [];
    if (t.mtThieuNguoi) thieu.push(t.mtThieuNguoi + ' mục tiêu chưa có người phụ trách');
    if (t.thieuNguoi) thieu.push(t.thieuNguoi + ' hành động chưa có người');
    if (t.thieuChiSo) thieu.push(t.thieuChiSo + ' hành động chưa có chỉ số đo');
    if (t.thieuHan) thieu.push(t.thieuHan + ' hành động chưa có hạn');
    const canh = thieu.length
      ? '<p class="vd-canh"><strong>Còn thiếu:</strong> ' + label(thieu.join(' · ')) +
        '. Việc không có người hoặc không có chỉ số đo thì tuần sau không chấm được.</p>'
      : '<p class="viec-live"><span class="pill good">ĐỦ</span> Mọi mục tiêu và hành động đều có người phụ trách, chỉ số đo và hạn.</p>';
    return panel('Bản tổng hợp', 'Mục tiêu · Hành động · Chỉ số dẫn dắt · Người phụ trách — ' +
      label(branchSelect.value), '',
      canh +
      (dongMT ? '<div class="table-wrap" tabindex="0" aria-label="Mục tiêu"><table><thead><tr>' +
        '<th scope="col">Mục tiêu</th><th scope="col">Người phụ trách</th><th scope="col">Trạng thái</th>' +
        '</tr></thead><tbody>' + dongMT + '</tbody></table></div>' : '') +
      (dongHD ? '<div class="table-wrap" tabindex="0" aria-label="Hành động"><table><thead><tr>' +
        '<th scope="col">Hành động</th><th scope="col">Chỉ số dẫn dắt</th><th scope="col">Người phụ trách</th>' +
        '<th scope="col">Chi nhánh</th><th scope="col">Hạn</th><th scope="col">Trạng thái</th>' +
        '</tr></thead><tbody>' + dongHD + '</tbody></table></div>' : ''));
  }

  /* ---------- khối ký nhận ở B7 ----------
     Tracy chốt 24/11/2026: ẨN danh sách tên. Bày đủ 29 người ngay trên
     màn B7 làm vỡ bố cục, trong khi mỗi buổi chỉ vài người có mặt.
     Màn chỉ giữ một dòng đếm; ai tham gia thì mở hộp lọc mà tích. */
  function oKyNhan() {
    const ds = nhanSu();
    const ky = kho();
    const ten = ky.length
      ? '<p class="kn-ten">' + ky.map(x => label(x.ten)).join(' · ') + '</p>'
      : '<p class="kn-ten kn-trong">Chưa ai ký nhận. Bấm “Chọn thành viên tham gia” để tích người có mặt.</p>';
    const nut = '<div class="session-actions">' +
      '<button class="button secondary" type="button" data-action="ky-chon-nguoi">Chọn thành viên tham gia</button>' +
      '<button class="button secondary" type="button" data-action="in-bien-ban">In / lưu PDF</button>' +
      '<button class="button yellow" type="button" data-action="xuat-bien-ban">Xuất biên bản họp</button></div>';
    return panel('Ký nhận thành viên tham gia',
      '<strong>' + ky.length + ' / ' + (ds.length || '—') + '</strong> đã ký nhận · ' +
      label(branchSelect.value), nut, '<div class="kn-than">' + ten + '</div>');
  }

  /* ---------- hộp lọc và chọn người tham gia ---------- */
  let hopChon = null, timKiem = '';
  function veHopChon() {
    if (!hopChon) return;
    const ky = kho();
    const t = timKiem.toLowerCase();
    const ds = nhanSu().filter(n => !t ||
      (n.ten + ' ' + (n.viTri || '') + ' ' + (n.ban || '')).toLowerCase().includes(t));
    hopChon.querySelector('.kn-dem').textContent =
      ky.length + ' / ' + nhanSu().length + ' đã ký · đang hiện ' + ds.length + ' người';
    hopChon.querySelector('.kn-ds').innerHTML = ds.length
      ? ds.map(n => '<label class="kn-dong"><input type="checkbox" data-action="ky-nhan" data-ma="' +
          label(n.ma) + '"' + (ky.some(x => x.ma === n.ma) ? ' checked' : '') + '>' +
          '<span class="kn-chu"><strong>' + label(n.ten) + '</strong>' +
          '<small>' + label([n.viTri, n.ban].filter(Boolean).join(' · ')) + '</small></span></label>').join('')
      : '<p class="empty">Không thấy ai khớp “' + label(timKiem) + '”.</p>';
  }
  function moHopChon() {
    if (!nhanSu().length) {
      if (typeof message === 'function') message('Chưa đọc được danh sách nhân sự — mở lại trang rồi thử lại.');
      return;
    }
    if (!hopChon) {
      hopChon = document.createElement('dialog');
      hopChon.className = 'viec-day-hop kn-hop';
      hopChon.innerHTML = '<form method="dialog"><h2>Chọn thành viên tham gia</h2>' +
        '<p class="kn-dem"></p>' +
        '<input class="kn-tim" type="search" placeholder="Tìm theo tên, vị trí, bộ phận…" autocomplete="off">' +
        '<div class="kn-ds"></div>' +
        '<div class="viec-day-nut">' +
        '<button type="button" class="button secondary" data-ky-het>Tích hết đang hiện</button>' +
        '<button type="button" class="button secondary" data-ky-bo>Bỏ hết</button>' +
        '<button type="submit" class="button yellow">Xong</button></div></form>';
      document.body.appendChild(hopChon);
      hopChon.querySelector('.kn-tim').addEventListener('input', event => {
        timKiem = event.target.value || '';
        veHopChon();
      });
      hopChon.querySelector('[data-ky-het]').addEventListener('click', () => {
        const t = timKiem.toLowerCase();
        const ds = kho();
        nhanSu().filter(n => !t ||
          (n.ten + ' ' + (n.viTri || '') + ' ' + (n.ban || '')).toLowerCase().includes(t))
          .forEach(n => { if (!ds.some(x => x.ma === n.ma)) ds.push(moiKy(n)); });
        save(); veHopChon(); render();
      });
      hopChon.querySelector('[data-ky-bo]').addEventListener('click', () => {
        kho().length = 0; save(); veHopChon(); render();
      });
      hopChon.querySelector('form').addEventListener('submit', () => { render(); });
    }
    timKiem = '';
    hopChon.querySelector('.kn-tim').value = '';
    veHopChon();
    hopChon.showModal();
  }
  const moiKy = n => ({ma: n.ma, ten: n.ten, viTri: n.viTri, luc: gio(new Date())});

  const gocContentFor = window.contentFor;
  window.contentFor = function(key) {
    const html = gocContentFor(key);
    return key === 'close' ? html + bangTongHop() + oKyNhan() : html;
  };

  /* ---------- bấm ký ---------- */
  document.addEventListener('change', event => {
    const o = event.target.closest('[data-action="ky-nhan"]');
    if (!o) return;
    const ma = o.dataset.ma;
    const n = nhanSu().find(x => x.ma === ma);
    const ds = kho();
    const i = ds.findIndex(x => x.ma === ma);
    if (o.checked && i < 0) {
      ds.push(n ? moiKy(n) : {ma: ma, ten: ma, viTri: '', luc: gio(new Date())});
    } else if (!o.checked && i > -1) {
      ds.splice(i, 1);
    }
    save();
    if (hopChon && hopChon.open) { hopChon.querySelector('.kn-dem').textContent =
      kho().length + ' / ' + nhanSu().length + ' đã ký · đang hiện ' +
      hopChon.querySelectorAll('.kn-ds .kn-dong').length + ' người'; }
    else render();
  });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-action="ky-chon-nguoi"]')) { moHopChon(); return; }
    if (event.target.closest('[data-action="in-bien-ban"]')) { inRa(); return; }
    if (event.target.closest('[data-action="xuat-bien-ban"]')) xuatExcel();
  });

  /* ---------- dựng trang biên bản để in ---------- */
  const esc = v => label(v);
  /* Bảng có dòng thì in bảng, không có thì ghi rõ là trống — biên bản
     gửi sếp không để ô khuyết cho người đọc tự đoán. */
  function bangHoac(dau, dong) {
    if (!dong) return '<p class="trong">Không có nội dung trong kỳ này.</p>';
    return '<table><thead><tr>' + dau.map(x => '<th>' + esc(x) + '</th>').join('') +
      '</tr></thead><tbody>' + dong + '</tbody></table>';
  }
  function muc(ten, html) {
    return html ? '<section><h2>' + esc(ten) + '</h2>' + html + '</section>' : '';
  }
  function ds2(list, ve) {
    const r = (list || []).map(ve).join('');
    return r ? '<ul>' + r + '</ul>' : '';
  }
  /* ──────────────────────────────────────────────────────────────────
     Tracy chốt 30/11/2026: biên bản IN RA phải theo đúng mẫu chuẩn
     "Biên bản họp nhanh theo 4DX" — 4 nguyên tắc 4DX, vấn đề theo IDS,
     ký xác nhận cuối trang. Mẫu này thay bố cục cũ.
     ────────────────────────────────────────────────────────────────── */
  const CHO_GHI = '<span class="chotay">____________________</span>';
  const hoacTrong = (v, mac) => gon(v) || mac;
  function bangDiem(d, soSanh) {
    const rows = soSanh || (!soSanh && !d.__luu && isJoint() && typeof comparisonRows === 'function' ? comparisonRows() : null);
    if (rows) {
      if (!rows.length) return '<p class="trong">Kỳ này chưa có chỉ số.</p>';
      return '<table><thead><tr><th>Chỉ số</th>' +
        branchNames.map(t => '<th>' + esc(t.split(' · ')[1] || t) + '</th>').join('') +
        '</tr></thead><tbody>' + rows.map(r => '<tr><td>' + esc(r.title) + '</td>' +
        r.values.map(k => '<td>' + (k ? esc(showNumber(k.actual, k.unit) + ' / ' + showNumber(k.target, k.unit)) : '—') + '</td>').join('') +
        '</tr>').join('') + '</tbody></table>';
    }
    const ds = d.kpis || [];
    if (!ds.length) return '<p class="trong">Kỳ này chưa có chỉ số.</p>';
    return '<table><thead><tr><th>Chỉ số</th><th>Thực hiện / Chỉ tiêu</th><th>Kết quả</th></tr></thead><tbody>' +
      ds.map(k => '<tr><td>' + esc(k.title) + '</td><td>' +
        esc(showNumber(k.actual, k.unit) + ' / ' + showNumber(k.target, k.unit)) + '</td><td>' +
        (k.actual >= k.target ? 'Đạt' : 'Chưa đạt') + '</td></tr>').join('') + '</tbody></table>';
  }
  function khoiIds(d) {
    const ds = d.issues || [];
    if (!ds.length) return '<p class="trong">Kỳ này không có vấn đề nào được nêu.</p>';
    return ds.map(x => '<div class="ids"><h3>' + esc(x.title) + (x.branch ? ' · ' + esc(x.branch) : '') + '</h3>' +
      '<p><b>Nhận diện</b> · ' + esc(hoacTrong(x.cause, 'Chưa ghi nguyên nhân cốt lõi.')) +
      ' Trạng thái: ' + esc(issueStatus(x)) + '.</p>' +
      '<p><b>Thảo luận</b> · ' + esc(hoacTrong(x.discussion, 'Chưa ghi nội dung thảo luận.')) + '</p>' +
      '<p><b>Xử lý</b> · ' + esc(hoacTrong(x.solution, 'Chưa chốt hành động.')) +
      (x.owner ? ' Người phụ trách: ' + esc(x.owner) + '.' : '') + '</p></div>').join('');
  }
  /* bb = một biên bản đã lưu trong Lịch sử họp. Không truyền thì lấy buổi đang họp.
     Tracy chốt 30/11/2026: cả hai đường ra biên bản dùng chung MỘT mẫu chuẩn 4DX. */
  function trang(bb) {
    const d = bb ? Object.assign({__luu: true}, bb) : data();
    const s = bb ? {date: bb.date, done: bb.done || []} : (data().session || {});
    const ky = bb ? (bb.kyNhan || []) : kho();
    const nguoi = nhanSu();
    const tenBan = bb ? (bb.branch || '') : branchSelect.value;
    const kyId = bb ? (bb.period || 'week') : state.period;
    const ngayHop = s.date || today();
    const tenKy = periods[kyId].label.toLocaleLowerCase('vi-VN');
    const tieuDe = 'Biên bản họp nhanh ' + tenKy + ' theo 4DX';
    const chung = bb ? !!bb.comparison : isJoint();
    const dongCN = chung
      ? branchNames.map(t => esc(t)).join('  •  ')
      : esc(tenBan);
    const daRaSoat = (s.done || []).map(k => esc(stepTitle(k, kyId))).join(', ');
    /* Thời lượng thực tế của buổi — chuẩn Simplamo bày "Tổng" ngay trong họp,
       nên biên bản cũng phải ghi lại để so với định mức 90 phút. */
    const giayHop = bb ? Number(bb.thoiLuong || 0)
      : (typeof giayTong === 'function' && data().session ? giayTong(data().session) : 0);
    const dinhMuc = (bb && bb.period ? periods[bb.period].minutes : (typeof agendaMinutes === 'function' ? agendaMinutes() : []))
      .reduce((a, b2) => a + b2, 0);
    const dongThoiLuong = giayHop
      ? Math.floor(giayHop / 60) + ' phút ' + String(Math.floor(giayHop) % 60).padStart(2, '0') + ' giây'
        + (dinhMuc ? ' / định mức ' + dinhMuc + ' phút' : '')
      : 'Chưa bấm giờ';

    const bangKy = '<table class="kn"><thead><tr><th>#</th><th>Họ và tên</th><th>Vị trí</th>' +
      '<th>Chi nhánh</th><th>Xác nhận đã nắm rõ</th><th>Chữ ký</th></tr></thead><tbody>' +
      ((nguoi.length ? nguoi : ky).map((n, i) => {
        const x = ky.find(y => y.ma === (n.ma || n)) || null;
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(n.ten || '') + '</td><td>' + esc(n.viTri || '') + '</td>' +
          '<td>' + esc(n.ban || '') + '</td>' +
          '<td>' + (x ? 'Đã xác nhận · ' + esc(x.luc) : '') + '</td><td></td></tr>';
      }).join('') || '<tr><td colspan="6">Chưa có danh sách nhân sự.</td></tr>') + '</tbody></table>';

    const bangMucTieu = bangHoac(['Mục tiêu tối quan trọng (WIG)', 'Người phụ trách', 'Cột mốc', 'Trạng thái'],
      (d.goals || []).map(x => '<tr><td>' + esc(x.title) + '</td><td>' + esc(x.owner || '') +
        '</td><td>' + esc(x.milestones || '') + '</td><td>' + esc(x.status || '') + '</td></tr>').join(''));

    const bangDanDat = bangHoac(['Chỉ số dẫn dắt', 'Nhân sự phụ trách', 'Chỉ tiêu', 'Thực hiện'],
      (d.kpis || []).map(x => '<tr><td>' + esc(x.title) + '</td><td>' + esc(x.owner || '') +
        '</td><td>' + esc(showNumber(x.target, x.unit)) + '</td><td>' +
        esc(showNumber(x.actual, x.unit)) + '</td></tr>').join(''));

    const bangCamKet = bangHoac(['Đầu việc', 'Phụ trách', 'Chi nhánh', 'Hạn', 'Trạng thái'],
      (d.tasks || []).map(x => '<tr><td>' + esc(x.title) + '</td><td>' + esc(x.owner || '') +
        '</td><td>' + esc(x.branch || '') + '</td><td>' + esc(x.date ? dateText(x.date) : 'Chưa đặt') +
        '</td><td>' + esc(taskStatus(x)) + (taskLate(x) ? ' · Trễ' : '') + '</td></tr>').join(''));

    const khoiTinTot = (d.good || []).length
      ? '<ul>' + d.good.map(x => '<li>' + esc(x.title) + (x.owner ? ' — ' + esc(x.owner) : '') + '</li>').join('') + '</ul>'
      : '<p class="trong">Kỳ này chưa ghi tin tốt.</p>';
    const khoiPhanHoi = (d.news || []).length
      ? '<ul>' + d.news.map(x => '<li>' + esc(x.title) +
          esc([x.sentiment, x.source, x.owner].filter(Boolean).length ? ' — ' + [x.sentiment, x.source, x.owner].filter(Boolean).join(' · ') : '') +
          '</li>').join('') + '</ul>'
      : '';

    return '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">' +
      '<title>' + esc(tieuDe) + ' · ' + esc(tenBan) + '</title><style>' +
      '*{box-sizing:border-box}body{margin:0;padding:26px 30px;font:13.5px/1.55 "Times New Roman",Times,serif;color:#111}' +
      '.dau{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#444;border-bottom:1px solid #999;padding-bottom:4px;margin-bottom:14px}' +
      'h1{font-size:18px;text-align:center;margin:0 0 4px;text-transform:uppercase}' +
      '.phu{text-align:center;font-size:12.5px;color:#333;margin:0 0 3px}' +
      'h2{font-size:13.5px;margin:16px 0 5px;text-transform:uppercase;border-bottom:1px solid #999;padding-bottom:3px}' +
      'h3{font-size:13px;margin:10px 0 3px}' +
      'ul{margin:4px 0;padding-left:20px}li{margin:3px 0}' +
      'table{width:100%;border-collapse:collapse;margin-top:5px;font-size:12.5px}' +
      'th,td{border:1px solid #666;padding:4px 6px;text-align:left;vertical-align:top}' +
      'th{background:#eee}.kn td:last-child{height:38px;min-width:110px}' +
      '.thongtin td{border:0;padding:2px 0}.thongtin td:first-child{width:160px;font-weight:bold}' +
      '.chotay{letter-spacing:.06em}' +
      '.ids{margin:8px 0 10px}.ids p{margin:2px 0}' +
      '.chuky{display:flex;justify-content:space-between;margin-top:30px;text-align:center;font-size:12.5px}' +
      '.chuky div{width:45%}.chuky p{margin:0}.chuky .ten{margin-top:58px;font-weight:bold}' +
      '.trong{font-style:italic;color:#555;margin:4px 0}' +
      '@media print{body{padding:0}@page{margin:15mm}h2{break-after:avoid}table{break-inside:auto}tr{break-inside:avoid}}' +
      '</style></head><body>' +
      '<div class="dau">CARDIY  |  PHI LONG AUTO</div>' +
      '<h1>' + esc(tieuDe) + '</h1>' +
      '<p class="phu">Ngày họp ' + esc(dateText(ngayHop)) + '  •  Kỳ báo cáo ' + esc(periodDate(ngayHop, kyId)) + '</p>' +
      '<p class="phu">' + dongCN + '</p>' +
      '<table class="thongtin">' +
      '<tr><td>Chủ trì</td><td>' + CHO_GHI + '</td></tr>' +
      '<tr><td>Thư ký</td><td>' + CHO_GHI + '</td></tr>' +
      '<tr><td>Thành phần dự họp</td><td>' + ky.length + (nguoi.length ? ' / ' + nguoi.length : '') + ' người xác nhận có mặt</td></tr>' +
      '<tr><td>Mục đã rà soát</td><td>' + (daRaSoat || 'Chưa ghi nhận') + '</td></tr>' +
      '<tr><td>Thời lượng</td><td>' + esc(dongThoiLuong) + '</td></tr>' +
      '<tr><td>Điểm buổi họp</td><td>' + (d.rating ? esc(d.rating) + ' / 10' : 'Chưa chấm') + '</td></tr>' +
      '<tr><td>Ngày lập biên bản</td><td>' + esc(gio(new Date())) + '</td></tr>' +
      '</table>' +
      '<h2>Tin tốt</h2>' + khoiTinTot +
      '<h2>1 · Tập trung vào mục tiêu tối quan trọng</h2>' + bangMucTieu +
      '<h2>2 · Hành động theo chỉ số dẫn dắt</h2>' + bangDanDat +
      '<h2>3 · Duy trì bảng điểm theo kết quả ' + esc(tenKy) + '</h2>' +
      '<p class="trong">Các ô ghi thực hiện / chỉ tiêu.</p>' + bangDiem(d, bb ? bb.comparison : null) +
      '<h2>4 · Duy trì nhịp cam kết thực hiện</h2>' + bangCamKet +
      '<h2>Vấn đề cần xử lý theo IDS</h2>' + khoiIds(d) +
      (khoiPhanHoi ? '<h2>Phản hồi ghi nhận</h2>' + khoiPhanHoi : '') +
      '<h2>Kết luận và nội dung truyền đạt</h2>' +
      (d.notes ? '<p>' + esc(d.notes).replace(/\n/g, '<br>') + '</p>' : '<p class="trong">Chưa ghi nội dung truyền đạt.</p>') +
      '<h2>Ký nhận của thành viên tham gia</h2>' +
      '<p style="font-size:12.5px;margin:2px 0 0">Các thành viên dưới đây xác nhận đã nắm rõ công việc được giao.</p>' +
      bangKy +
      '<div class="chuky"><div><p>Chủ trì xác nhận</p><p class="ten">&nbsp;</p></div>' +
      '<div><p>Người lập biên bản</p><p class="ten">&nbsp;</p></div></div>' +
      '</body></html>';
  }
  /* tuIn = false: chỉ dựng phiếu, không tự bật hộp in — dùng cho lúc
     chốt biên bản, để thư ký xem lại rồi mới in. */
  function inRa(tuIn, bb) {
    const html = trang(bb);
    const w = window.open('', '_blank');
    if (w && w.document) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      if (tuIn !== false) window.setTimeout(() => { try { w.print(); } catch (e) {} }, 500);
      return;
    }
    /* Trình duyệt chặn cửa sổ mới thì tải file về, mở ra in cũng được. */
    const b = new Blob([html], {type: 'text/html;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = 'bien-ban-hop-' + gon((bb && bb.branch) || branchSelect.value).replace(/[^A-Za-z0-9]+/g,'-') +
      (bb && bb.date ? '-' + bb.date : '') + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (typeof message === 'function') message('Trình duyệt chặn cửa sổ mới — đã tải file biên bản về máy.');
  }

  /* ---------- xuất Excel đúng mẫu CARDIY-1 + thêm trang Ký nhận ----------
     Dùng lại đúng bộ trang tính mà nút Nhập/Xuất Excel của app vẫn xuất,
     nên sếp nhận được file quen thuộc, chỉ có thêm một trang ký nhận. */
  function trangKyNhan() {
    const ky = kho();
    const nguoi = nhanSu();
    const rows = [['Mã nhân sự','Họ và tên','Vị trí','Chi nhánh','Xác nhận đã nắm rõ','Thời điểm ký']];
    const ds = nguoi.length ? nguoi : ky.map(x => ({ma: x.ma, ten: x.ten, viTri: x.viTri, ban: ''}));
    for (const n of ds) {
      const x = ky.find(y => y.ma === n.ma);
      rows.push([n.ma || '', n.ten || '', n.viTri || '', n.ban || '',
        x ? 'Đã xác nhận' : 'Chưa ký', x ? x.luc : '']);
    }
    return {name: 'Ký nhận', rows: rows};
  }
  async function xuatExcel() {
    if (typeof excelSheets !== 'function' || typeof CardiyExcel === 'undefined') {
      message('Chưa nạp được bộ xuất Excel — tải lại trang rồi thử lại.');
      return;
    }
    try {
      const sheets = excelSheets(false);
      sheets.push(trangKyNhan());
      const blob = await CardiyExcel.write(sheets);
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      const ban = gon(branchSelect.value).replace(/[^A-Za-z0-9]+/g,'-');
      a.download = ['CARDIY','Bien-ban', ban, today()].join('-') + '.xlsx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 4000);
      message('Đã xuất biên bản · ' + kho().length + ' người ký nhận · ' + branchSelect.value);
    } catch (e) {
      message('Chưa xuất được biên bản: ' + (e.message || e));
    }
  }

  window.CARDIY_BIEN_BAN = {xuatExcel: xuatExcel, inRa: inRa,
    kyNhan: () => kho().slice(), trang: trang};
}
