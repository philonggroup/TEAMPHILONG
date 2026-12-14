'use strict';

/* ════════════════════════════════════════════════════════════════════
   KHUNG HỌP CHUẨN — Tracy chốt 07/12/2026
   Chép đúng 100% màn "Họp Tuần" (L10) trên workspace Simplamo của Tracy:
   1 Tin tốt 5' · 2 Chỉ số 5' · 3 Rà soát Mục tiêu 5' ·
   4 Phản hồi từ khách hàng/nhân viên 5' · 5 Danh sách Hành động 5' ·
   6 Vấn đề cần giải quyết 60' · 7 Kết luận 5'  = 90 phút.

   Khác bản cũ: HÀNH ĐỘNG đứng TRƯỚC VẤN ĐỀ. Bước 5 là RÀ SOÁT việc đã
   giao kỳ trước; hành động MỚI sinh ra ở bước 7 · Kết luận sau khi IDS
   xong — đúng luồng "vấn đề → chốt hành động" Tracy chốt 24/11/2026,
   chỉ đổi chỗ chốt từ giữa họp sang cuối họp cho khớp Simplamo.
   ════════════════════════════════════════════════════════════════════ */
const steps = [
  {key:'good',title:'Tin tốt',icon:'spark',detail:'Chia sẻ tin tốt cá nhân và tin tốt công việc trong 7 ngày qua.'},
  {key:'kpis',title:'Chỉ số',icon:'chart',detail:'Đối chiếu kết quả thực tế với chỉ tiêu của chi nhánh.'},
  {key:'goals',title:'Rà soát Mục tiêu',icon:'target',detail:'Cập nhật tiến độ cột mốc và ghi nhận mục tiêu đang chậm.'},
  {key:'news',title:'Phản hồi từ khách hàng/nhân viên',icon:'news',detail:'Cập nhật phản hồi tích cực hoặc chưa tích cực từ bên ngoài (khách hàng, đối tác) và nội bộ (đội ngũ).'},
  {key:'tasks',title:'Danh sách Hành động',icon:'tasks',detail:'Công việc ngắn hạn giao cho từng cá nhân, bảo đảm hoàn thành trong một tuần.'},
  {key:'issues',title:'Vấn đề cần giải quyết',icon:'issue',detail:'Vấn đề và trở ngại cần thảo luận, giải quyết để cải thiện hoạt động kinh doanh (IDS).'},
  {key:'close',title:'Kết luận',icon:'flag',detail:'Tạo hành động, chốt thông điệp truyền thông và đánh giá chất lượng cuộc họp.'},
];

/* Mỗi kỳ giữ đúng TRỌNG SỐ của Simplamo (phần Vấn đề chiếm ~2/3 thời lượng),
   chỉ co giãn tổng thời gian theo kỳ. Thứ tự cột khớp mảng steps ở trên. */
const periods = {
  week:{label:'Tuần',goal:'Mục tiêu 90 ngày',minutes:[2,4,3,2,4,12,3]},
  month:{label:'Tháng',goal:'Mục tiêu tháng',minutes:[3,7,5,3,5,17,5]},
  quarter:{label:'Quý',goal:'Mục tiêu quý',minutes:[4,10,8,4,6,22,6]},
  year:{label:'Năm',goal:'Mục tiêu năm',minutes:[5,15,15,5,10,30,10]},
};
const l10Minutes = [5,5,5,5,5,60,5];
const storeKey = 'cardiy-l10-v1';
const branchSelect = document.querySelector('#branch');
const branchNames = Array.from(branchSelect.options).slice(0,-1).map(option=>option.value);
const jointIndex = branchNames.length;
const jointName = branchSelect.options[jointIndex].value;
const workspace = document.querySelector('#content');
const editor = document.querySelector('#editor');
const form = document.querySelector('#edit-form');
const toast = document.querySelector('#toast');
const localDate = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
const fmt = new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2});
const today = () => localDate.format(new Date());
/* ════════════════════════════════════════════════════════════════
   TUẦN CỦA THÁNG — Tracy chốt 14/12/2026: tuần mở bằng THỨ HAI, đếm
   trong phạm vi tháng. Tháng 12/2026: T1 01–06 · T2 07–13 · T3 14–20 ·
   T4 21–27 · T5 28–31. Tuần đầu và tuần cuối cắt về trong tháng.
   Trước đây màn hình gọi theo tuần ISO của năm ("Tuần 51/2026"), không
   ai trong xưởng đối chiếu được với lịch treo tường.
   Đây là NGUỒN DUY NHẤT để đánh số tuần, các file khác gọi vào đây.
   ════════════════════════════════════════════════════════════════ */
function tuanThang(iso) {
  const ngay = iso || today();
  const d = new Date(ngay + 'T00:00:00Z');
  const dau = new Date(ngay.slice(0,8) + '01T00:00:00Z');
  const lui = x => (x.getUTCDay() + 6) % 7;                 /* thứ hai = 0 */
  const tu = new Date(d.getTime() - lui(d) * 86400000);
  const tuDau = new Date(dau.getTime() - lui(dau) * 86400000);
  const so = Math.round((tu - tuDau) / (7 * 86400000)) + 1;
  const cuoiThg = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  const den = new Date(tu.getTime() + 6 * 86400000);
  const hai = n => String(n).padStart(2,'0');
  const ra = x => hai(x.getUTCDate()) + '/' + hai(x.getUTCMonth() + 1);
  return {so: so, thang: d.getUTCMonth() + 1, nam: d.getUTCFullYear(),
    tu: ra(tu < dau ? dau : tu), den: ra(den > cuoiThg ? cuoiThg : den)};
}
const dateText = value => value ? value.split('-').reverse().join('/') : 'Chưa đặt hạn';
const uid = () => crypto.randomUUID();
const record = data => ({id:uid(),...data});
/* Vấn đề có 3 trạng thái. 'Hành động đã chốt' nằm giữa: đã quyết xong việc phải làm
   nhưng chưa xử lý xong, và là mốc để tự đẩy việc sang Danh sách hành động. */
const TRANG_THAI_CHOT = 'Hành động đã chốt';
const issueStatus = item => item.solved ? 'Đã xử lý' : (item.status===TRANG_THAI_CHOT ? TRANG_THAI_CHOT : 'Đang mở');
/* Việc cần làm cũng 3 trạng thái, khớp đúng bộ trạng thái bảng CONG_VIEC của PHI LONG_GROUP
   (1.Chờ thực hiện / 2.Đang làm / 3.Hoàn thành). done giữ nguyên kiểu boolean cho ô tick. */
const TRANG_THAI_VIEC = ['Chờ thực hiện','Đang làm','Hoàn thành'];
/* 'Đang xử lý' là nhãn cũ đã lỡ lưu, quy về 'Đang làm' cho khớp bộ trạng thái chuẩn. */
const taskStatus = item => item.done ? 'Hoàn thành'
  : (item.status==='Đang làm'||item.status==='Đang xử lý' ? 'Đang làm' : 'Chờ thực hiện');
/* Trễ kế hoạch tính tự động theo hạn, không ai tự bấm. */
const taskLate = item => !item.done && !!item.date && item.date < today();
/* Hạn mặc định của hành động chốt tại họp: chủ nhật của tuần đang họp */
function cuoiTuan() {
  const [y,m,d] = today().split('-').map(Number);
  const t = new Date(Date.UTC(y,m-1,d));
  t.setUTCDate(t.getUTCDate() + (7 - (t.getUTCDay()||7)));
  return t.toISOString().slice(0,10);
}
const label = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const get = (key,id) => data()[key].find(item => item.id === id);
const stepByKey = key => steps.find(step => step.key === key);
const period = () => periods[state.period];
const periodName = () => period().label.toLocaleLowerCase('vi-VN');
function weeklyPreset() {
  const session = data().session;
  return session && !session.endedAt ? session.weeklyPreset ?? 'quick' : state.weeklyPreset;
}
function agendaMinutes() {
  return state.period==='week' && weeklyPreset()==='standard' ? l10Minutes : period().minutes;
}
const duration = key => agendaMinutes()[steps.findIndex(step=>step.key===key)];
/* ── ĐỒNG HỒ TỪNG BƯỚC + TỔNG — chuẩn Simplamo ─────────────────────
   Simplamo bày "Tổng 61:37" và từng bước "01:02 / 05:00" ngay trên
   chương trình họp, nên nhìn là biết bước nào đang ăn mất giờ của
   bước nào. App cũ chỉ có một đồng hồ đếm ngược của bước đang chạy,
   rời bước là mất số. daDung giữ lại số giây đã dùng của từng bước. */
function giayDangChay(session) {
  if (!session) return 0;
  return (session.elapsed || 0) + (session.tick ? Math.floor((Date.now()-session.tick)/1000) : 0);
}
function giayBuoc(key, session=data().session) {
  if (!session) return 0;
  const da = (session.daDung && session.daDung[key]) || 0;
  return da + (session.step===key && !session.endedAt ? giayDangChay(session) : 0);
}
function giayTong(session=data().session) {
  return session ? steps.reduce((tong,step)=>tong+giayBuoc(step.key,session),0) : 0;
}
/* Chuyển số giây đang chạy của bước hiện tại vào sổ daDung rồi dọn đồng hồ.
   Gọi mỗi khi đổi bước, đặt lại đồng hồ hoặc kết thúc họp — thiếu chỗ nào
   là số giờ của bước đó biến mất khỏi biên bản. */
function chotGioBuoc(session) {
  if (!session || session.endedAt) return;
  session.daDung ??= {};
  const giay = giayDangChay(session);
  if (giay > 0) session.daDung[session.step] = (session.daDung[session.step] || 0) + giay;
  session.elapsed = 0;
  session.tick = null;
}
const mmss = giay => String(Math.floor(giay/60)).padStart(2,'0')+':'+String(Math.floor(giay)%60).padStart(2,'0');
const meetingMinutes = () => agendaMinutes().reduce((total,minutes)=>total+minutes,0);
const kpiTitle = () => 'Chỉ số '+periodName();
function stepTitle(key, kind=state.period) {
  if (key==='kpis') return 'Chỉ số '+periods[kind].label.toLocaleLowerCase('vi-VN');
  if (key==='goals') return periods[kind].goal;
  return stepByKey(key).title;
}
function periodDate(date, kind=state.period) {
  const [year,month,day] = date.split('-').map(Number);
  if (kind==='year') return 'Năm '+year;
  if (kind==='quarter') return 'Quý '+Math.ceil(month/3)+'/'+year;
  if (kind==='month') return 'Tháng '+month+'/'+year;

  const t = tuanThang(date);
  return 'Tuần '+t.so+' tháng '+t.thang+' · '+t.tu+'–'+t.den;
}
function blankMeetingData() {
  return {kpis:[],goals:[],good:[],news:[],tasks:[],issues:[],notes:'',rating:0,session:null,history:[]};
}
const showNumber = (value,unit) => fmt.format(value) + (unit === '%' ? '%' : unit ? ' ' + unit : '');
const addButton = (key,title) => '<button class="button secondary" data-action="add" data-key="'+key+'">'+icon('plus')+title+'</button>';
const editButton = (key,id) => '<button class="icon-button" data-action="edit" data-key="'+key+'" data-id="'+id+'" aria-label="Chỉnh sửa">'+icon('edit')+'</button>';
const pill = (text,kind) => '<span class="pill '+kind+'">'+text+'</span>';

/* Tracy chốt 30/11/2026: bỏ hẳn dữ liệu mẫu. Chi nhánh mở ra là trống —
   chỉ số lấy bằng "Đọc số liệu live từ nguồn", việc lấy từ bảng CONG_VIEC. */
function seed() { return blankMeetingData(); }
/* Danh sách dòng mẫu của bản cũ, dùng để dọn máy đã lỡ lưu chúng. */
const MAU_VAN_DE = ['Tỷ lệ lập phiếu kiểm tra an toàn theo ca','Khách đặt lịch thường dồn vào giờ cao điểm'];
const MAU_VIEC = [['Rà soát phiếu kiểm tra an toàn cuối ca','Cố vấn dịch vụ'],['Chuẩn bị kịch bản gọi sau bán','Sale & CSKH'],['Kiểm tra lịch bảo dưỡng thiết bị cân lái','Tổ kỹ thuật']];
const MAU_MUC_TIEU = [['Chuẩn hóa quy trình kiểm tra an toàn','Quản lý chi nhánh'],['Tăng tỷ lệ khách đặt lịch trước','Sale & CSKH']];
let state;
try { state = JSON.parse(localStorage.getItem(storeKey)); } catch {}
if (!state || !Array.isArray(state.branches) || state.branches.length !== 3) state = {branch:0,branches:[0,1,2].map(seed)};
state.joint ??= blankMeetingData();
state.periods ??= {};
if (!Object.hasOwn(periods,state.period)) state.period = 'week';
if (!['standard','quick'].includes(state.weeklyPreset)) state.weeklyPreset = 'standard';
state.goiYCachHop ??= false;
for (const kind of ['month','quarter','year']) {
  state.periods[kind] ??= {branches:branchNames.map(blankMeetingData),joint:blankMeetingData()};
}
if (![0,1,2,jointIndex].includes(state.branch)) state.branch = 0;
/* Dọn dữ liệu mẫu còn sót trên máy đã cài bản cũ — chạy đúng một lần.
   Chỉ xoá đúng dòng mẫu chưa ai động tới; việc thật, mục tiêu thật và chỉ số giữ nguyên. */
if (!state.daDonMau) {
  for (const kho of [state,...Object.values(state.periods)]) {
    for (const d of [...(kho.branches||[]),kho.joint].filter(Boolean)) {
      d.issues = d.issues.filter(x=>!(MAU_VAN_DE.includes(x.title)&&!x.solved&&!x.cause&&!x.discussion&&!x.solution));
      d.tasks = d.tasks.filter(x=>!(MAU_VIEC.some(([t,n])=>x.title===t&&x.owner===n)&&!x.date&&!x.branch));
      d.goals = d.goals.filter(x=>!MAU_MUC_TIEU.some(([t,n])=>x.title===t&&x.owner===n));
    }
  }
  state.daDonMau = true;
}
branchSelect.selectedIndex = state.branch;
const initialView = new URLSearchParams(location.search);
let view = ['swot','annual','vision'].find(key=>initialView.get(key)==='1') ?? 'overview';
let previewStep = 'good';
/* Tracy chốt 24/11/2026: Chương trình họp nằm trên thanh menu, nhấp vào mới xổ các bước. */
let moChuongTrinh = false;
let editContext = null;
let toastTimer;
function isJoint() { return state.branch === jointIndex; }
function periodData() { return state.period==='week' ? state : state.periods[state.period]; }
function data() { return isJoint() ? periodData().joint : periodData().branches[state.branch]; }
function meetingTitle(preset=weeklyPreset()) {
  return state.period==='week' && preset==='standard' ? 'Họp tuần' : 'Họp nhanh '+periodName();
}
function weeklyPresetNav() {
  if (state.period!=='week' || !['overview','meeting'].includes(view)) return '';
  const current = weeklyPreset();
  const inProgress = data().session && !data().session.endedAt;
  const buttons = [['standard','Họp tuần · 90 phút'],['quick','Họp nhanh · 30 phút']].map(([key,title])=>
    '<button type="button" class="button secondary" data-action="weekly-preset" data-key="'+key+'" aria-pressed="'+(key===current)+'"'+(inProgress?' disabled':'')+'>'+title+'</button>').join('');
  return '<div class="weekly-preset" role="group" aria-label="Chế độ họp tuần">'+buttons+'</div>';
}
function periodNav() {
  return '<nav class="period-nav" aria-label="Mốc họp">'+Object.entries(periods).map(([key,item])=>
    '<button class="button '+(key===state.period?'primary':'secondary')+'" data-action="period" data-key="'+key+'" aria-pressed="'+(key===state.period)+'">'+item.label+'</button>').join('')+'</nav>';
}
function switchBranch(index,destination='overview') {
  state.branch = index;
  branchSelect.selectedIndex = index;
  previewStep = 'good';
  save();
  changeView(destination);
}
function save() {
  if (window.persistCardiyCloudDraft?.()) return true;
  try { localStorage.setItem(storeKey,JSON.stringify(state)); return true; }
  catch { document.querySelector('#storage').textContent = 'Trình duyệt đang chặn lưu dữ liệu. Hãy xuất dữ liệu trước khi rời trang.'; return false; }
}
save();
function message(text) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toastTimer = setTimeout(() => { toast.textContent = ''; },3000);
}
/* Cac muc Tracy chot dua len MENU NGANG - dung thu tu Tracy liet ke */
const TOP_KEYS = ['goals','vision','year-kpis','year-goals','overview'];
function nav() {
  const items = [['overview','Tổng quan','grid'],['meeting',state.period==='week'?'Họp tuần':'Họp nhanh','calendar'],['kpis',kpiTitle(),'chart'],['goals',period().goal,'target'],['awards','Vinh danh','spark'],['issues','Vấn đề (IDS)','issue'],['tasks','Danh sách hành động','tasks'],['history','Lịch sử họp','clock'],['excel','Nhập / Xuất Excel','excel']];
  items.splice(2,0,['joint',jointName,'team']);
  if (state.period==='year') items.splice(items.findIndex(item=>item[0]==='kpis'),2);
  items.unshift(['vision','Tầm nhìn','target'],['year-kpis','Chỉ số năm','chart'],['year-goals','Mục tiêu năm','target']);
  const selected=key=>key==='vision'&&['vision','annual','swot'].includes(view) ||
    key==='year-'+view&&state.period==='year' || key==='joint'&&isJoint()&&view==='overview' ||
    key===view&&!(isJoint()&&view==='overview') || key==='meeting'&&['good','news','close'].includes(view);
  const nut = ([key,title,symbol],lop)=>{
    const control=key==='joint'?'data-action="open-joint"':key.startsWith('year-')
      ?'data-action="open-year" data-key="'+key.slice(5)+'"':'data-view="'+key+'"';
    return '<button '+control+' class="'+lop+'"'+(selected(key)?' aria-current="page"':'')+'>'+icon(symbol)+title+'</button>';
  };
  const tren = TOP_KEYS.map(key=>items.find(item=>item[0]===key)).filter(Boolean);
  const ben = items.filter(item=>!TOP_KEYS.includes(item[0]));
  const thanhNgang = document.querySelector('#topnav');
  if (thanhNgang) thanhNgang.innerHTML = tren.map(item=>nut(item,'top-item')).join('');
  document.querySelector('#nav').innerHTML = railHop() + ben.map(item=>nut(item,'nav-item')).join('') + chuongTrinhMenu();
  document.querySelector('#crumb').textContent = isJoint() && ['overview','meeting'].includes(view) ? jointName : items.find(item => item[0] === view)?.[1] ?? (view==='annual'?'Kế hoạch năm':view==='swot'?'SWOT':stepByKey(view)?stepTitle(view):'Họp nhanh');
}
/* Chương trình họp trên thanh menu: nhấp vào mới hiện menu con các bước.
   Đang ở trong một bước thì tự xổ sẵn để biết mình đang ở đâu. */
/* ════════════════════════════════════════════════════════════════════
   RAIL HỌP — chép đúng cột trái màn họp L10 của Simplamo
   Simplamo khi vào họp dựng cột trái riêng: "Tổng 111:52" kèm nút chạy
   giờ, 7 bước mỗi dòng hai cột (đã dùng · định mức), rồi tới thư ký,
   công tắc "Gợi ý cách họp" và nút "Rời Cuộc họp".
   Chỉ hiện khi đang có buổi chạy — hết họp thì sidebar về như cũ.
   ════════════════════════════════════════════════════════════════════ */
function railHop() {
  const phien = data().session;
  if (!phien || phien.endedAt) return '';
  const giay = giayTong(phien);
  const qua = giay > meetingMinutes()*60;
  const thuKy = (data().kyNhan || [])[0];
  return '<div class="rail-hop">' +
    '<div class="rail-tong'+(qua?' qua-gio':'')+'">' +
      '<span class="rail-tong-nhan">Tổng</span>' +
      '<strong data-gio-rail>'+mmss(giay)+'</strong>' +
      '<button type="button" class="rail-chay clock" data-action="timer" aria-label="Chạy hoặc dừng giờ"></button>' +
    '</div>' +
    (thuKy ? '<div class="rail-nguoi"><span class="avatar">'+label(thuKy.ten.slice(0,1))+'</span>' +
      '<strong>'+label(thuKy.ten)+'</strong><span class="rail-vaitro">Thư ký</span></div>' : '') +
    '<label class="rail-congtac"><span>Gợi ý cách họp</span>' +
      '<input type="checkbox" data-action="goi-y" '+(state.goiYCachHop?'checked':'')+'></label>' +
    '<button type="button" class="rail-roi" data-action="roi-hop">Rời cuộc họp</button>' +
    '</div>';
}
function chuongTrinhMenu() {
  const dangBuoc = steps.some(step=>step.key===view) || view==='meeting';
  const mo = moChuongTrinh || dangBuoc;
  const phien = data().session;
  /* Đang họp thì bám bước của phiên; chưa họp thì bám bước đang xem thử. */
  const dangChay = phien && !phien.endedAt ? phien.step : previewStep;
  const con = steps.map((step,i)=>{
    const xong = phien?.done.includes(step.key);
    const chon = view===step.key || (view==='meeting' && dangChay===step.key);
    return '<button type="button" class="nav-sub" data-action="step" data-key="'+step.key+'"'+
      (chon?' aria-current="step"':'')+'><span class="nav-sub-ma">B'+(i+1)+'</span>'+
      '<span class="nav-sub-ten">'+label(step.title)+'</span>'+
      (xong?'<span class="nav-sub-xong">'+icon('check')+'</span>':'')+
      '<small class="nav-sub-gio"><b data-gio-buoc="'+step.key+'">'+mmss(giayBuoc(step.key,phien))+'</b>'+
      '<i>'+mmss(duration(step.key)*60)+'</i></small></button>';
  }).join('');
  return '<div class="nav-ct"><button type="button" class="nav-item nav-ct-mo" data-action="mo-chuong-trinh" '+
    'aria-expanded="'+mo+'">'+icon('calendar')+'Chương trình họp<span class="nav-ct-dau">'+(mo?'▾':'▸')+'</span></button>'+
    (mo?'<div class="nav-ct-con">'+con+'</div>':'')+'</div>';
}
function stat(symbol,title,value,detail) {
  return '<article class="stat"><span class="stat-icon">'+icon(symbol)+'</span><div><p>'+title+'</p><strong class="num">'+value+'</strong><small>'+detail+'</small></div></article>';
}
function panel(title,subtitle,action,body) {
  return '<section class="panel"><div class="panel-head"><div><h2>'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div>'+action+'</div>'+body+'</section>';
}
/* 3 dòng cơ cấu doanh thu được đặt tên kèm tỷ trọng riêng của từng chi nhánh
   ("— DT lốp (62%)" ở CN1, "(72%)" ở CN2, "(70%)" ở CN3). Ghép theo tên đầy đủ thì
   1 chỉ số bị tách thành 3 dòng rời, mỗi dòng trống 2 ô. Bỏ "(nn%)" ở cuối tên để
   3 chi nhánh nằm chung 1 dòng so sánh. */
const baseTitle = title => String(title ?? '').replace(/\s*\(\s*\d+(?:[.,]\d+)?\s*%\s*\)\s*$/,'').trim();
function comparisonRows() {
  const groups = new Map();
  periodData().branches.forEach((branch,index)=>{
    const seen = new Map();
    branch.kpis.forEach(kpi=>{
      const base = baseTitle(kpi.title);
      const name = base.normalize().toLocaleLowerCase('vi-VN');
      const metricKey = JSON.stringify([name,kpi.unit]);
      const rank = seen.get(metricKey) ?? 0;
      seen.set(metricKey,rank+1);
      const key = JSON.stringify([metricKey,rank]);
      if (!groups.has(key)) groups.set(key,{title:base,values:Array(jointIndex).fill(null)});
      groups.get(key).values[index] = kpi;
    });
  });
  return [...groups.values()];
}
/* Nút Tạo vấn đề — hiện ở MỌI dòng chỉ số, cả Đạt lẫn Chưa đạt.
   Chỉ số Đạt vẫn có thể có vấn đề cần đưa ra IDS (đạt nhờ may, đạt nhưng hỏng chất lượng).
   nho = true: bản gọn chỉ có biểu tượng, dùng cho bảng so sánh 3 chi nhánh để không phình cột. */
function kpiIssueButton(kpi,branchIndex,nho) {
  return '<button type="button" class="button secondary kpi-issue'+(nho?' kpi-issue-nho':'')+
    '" data-action="raise-kpi" data-key="'+branchIndex+'" data-id="'+kpi.id+
    '" title="Tạo vấn đề" aria-label="Tạo vấn đề cho '+label(kpi.title)+'">'+
    (nho?icon('issue'):'Tạo vấn đề')+'</button>';
}
function comparisonPanel(showActions=false) {
  const add = showActions ? addButton('kpis','Thêm chỉ số') : '';
  const heading = branchNames.map(name=>'<th scope="col">'+label(name)+'</th>').join('');
  const rows = comparisonRows().map(row=>{
    const cells = row.values.map((kpi,branchIndex)=>{
      if (!kpi) return '<td><span class="missing">Chưa có chỉ số</span></td>';
      const hit = kpi.actual >= kpi.target;
      const edit=showActions?'<button type="button" class="icon-button" data-action="edit-branch-kpi" data-key="'+branchIndex+
        '" data-id="'+kpi.id+'" aria-label="Chỉnh sửa '+label(kpi.title)+' · '+label(branchNames[branchIndex])+'">'+icon('edit')+'</button>':'';
      return '<td class="num"><strong>'+showNumber(kpi.actual,kpi.unit)+'</strong> / '+showNumber(kpi.target,kpi.unit)+'<br>'+pill(hit?'Đạt':'Chưa đạt',hit?'good':'miss')+edit+kpiIssueButton(kpi,branchIndex,!showActions)+'</td>';
    }).join('');
    return '<tr><th scope="row">'+label(row.title)+'</th>'+cells+'</tr>';
  }).join('');
  if (!rows) return panel('So sánh KPI 3 chi nhánh','Chỉ số '+periodName(),add,'<div class="list"><p class="empty">Chưa có KPI kỳ này.</p></div>');
  return panel('So sánh KPI 3 chi nhánh','Thực tế / chỉ tiêu theo từng chi nhánh',add,
    '<div class="table-wrap comparison" tabindex="0" aria-label="So sánh KPI 3 chi nhánh"><table><thead><tr><th scope="col">Chỉ số</th>'+heading+'</tr></thead><tbody>'+rows+'</tbody></table></div>');
}
function kpiPanel(compact) {
  if (isJoint() && compact) return comparisonPanel();
  const rows = data().kpis.map(kpi=>{
    const hit = kpi.actual>=kpi.target;
    const actions = compact?'':'<td>'+editButton('kpis',kpi.id)+kpiIssueButton(kpi,state.branch)+'</td>';
    /* Tracy chốt 24/11/2026: cột Phụ trách đưa ra SAU CÙNG. Lúc họp mắt
       chạy từ chỉ số sang số liệu trước, tên người để cuối hàng. */
    return '<tr><td>'+label(kpi.title)+'</td><td class="num">'+showNumber(kpi.target,kpi.unit)+'</td><td class="num">'+showNumber(kpi.actual,kpi.unit)+'</td><td>'+pill(hit?'Đạt':'Chưa đạt',hit?'good':'miss')+'</td><td>'+label(kpi.owner)+'</td>'+actions+'</tr>';
  }).join('');
  const title = 'Bảng chỉ số '+periodName();
  const body = rows ? '<div class="table-wrap" tabindex="0" aria-label="'+title+'"><table><thead><tr><th scope="col">Chỉ số</th><th scope="col">Chỉ tiêu</th><th scope="col">Thực tế</th><th scope="col">Trạng thái</th><th scope="col">Phụ trách</th>'+(compact?'':'<th scope="col"><span class="sr">Chỉnh sửa</span></th>')+'</tr></thead><tbody>'+rows+'</tbody></table></div>' : '<div class="list"><p class="empty">Chưa có chỉ số cho kỳ này.</p></div>';
  return panel(title,'Theo dõi kết quả vận hành chi nhánh',compact?'<button class="button secondary" data-view="kpis">Cập nhật</button>':addButton('kpis','Thêm chỉ số'),body);
}
function tasksPanel(compact) {
  const tasks = data().tasks;
  const list = (compact ? tasks.slice(0,3) : tasks).map(task => '<div class="row"><input type="checkbox" data-action="toggle" data-id="'+task.id+'" '+(task.done?'checked':'')+' aria-label="Hoàn thành '+label(task.title)+'"><div class="row-text"><strong class="'+(task.done?'done':'')+'">'+label(task.title)+'</strong><small>'+label([task.branch,task.owner,dateText(task.date)].filter(Boolean).join(' · '))+'</small></div>'+
    (taskLate(task)?pill('🔥 Trễ kế hoạch','miss'):'')+
    pill(taskStatus(task),task.done?'good':taskStatus(task)==='Đang làm'?'warn':'neutral')+editButton('tasks',task.id)+(!compact&&!task.done?workflowButton('renew',task.id,'Gia hạn'):'')+'</div>').join('');
  const preview=compact?'':'<button class="button secondary" type="button" data-task-preview="'+(isJoint()?'':branchSelect.value.slice(0,3))+'">Đồng bộ công việc</button>';
  return panel('Việc cần làm',tasks.filter(task=>task.done).length+' / '+tasks.length+' đã hoàn thành','<div class="session-actions">'+preview+addButton('tasks','Thêm việc')+'</div>','<div class="list">'+(list||'<p class="empty">Chưa có việc cần làm.</p>')+'</div>');
}
function rowsPanel(key,title,subtitle,addTitle,html) {
  const list = data()[key].map(html).join('');
  return panel(title,subtitle,addButton(key,addTitle),'<div class="list">'+(list||'<p class="empty">Chưa có nội dung. Bấm nút thêm để ghi nhận.</p>')+'</div>');
}
function workflowButton(action,id,title) {
  return '<button type="button" class="button secondary" data-action="'+action+'" data-id="'+id+'">'+title+'</button>';
}
function facilitatorGuide(title,key,body,note) {
  /* Công tắc "Gợi ý cách họp" của Simplamo — mặc định TẮT đúng như mẫu,
     bật lại bằng công tắc ở cột trái khi đang họp. */
  if (!state.goiYCachHop) return '';
  return '<section class="panel facilitator" aria-labelledby="facilitator-title">'+
    '<div class="panel-head"><div><h2 id="facilitator-title">'+title+'</h2><p>Gợi ý điều hành cuộc họp</p></div><span class="facilitator-time">'+duration(key)+' phút</span></div>'+
    '<div class="facilitator-body">'+body+(note?'<p class="facilitator-note"><strong>Lưu ý</strong> · '+note+'</p>':'')+'</div></section>';
}
function goodNewsGuide() {
  return facilitatorGuide('B1 · Tin tốt','good',
    '<p><strong>Người điều phối</strong> · Mời mỗi thành viên lần lượt chia sẻ:</p><ul><li>1 tin vui cá nhân</li><li>1 tin vui trong công việc</li></ul>',
    'Chia sẻ ngắn gọn, đủ ý. Toàn bộ phần Tin tốt không quá 5 phút.');
}
function kpiGuide() {
  const prior = periodName()+' vừa rồi';
  return facilitatorGuide('B2 · Chỉ số','kpis',
    '<h3>Người điều phối</h3><ul><li>Mời từng thành viên báo cáo nhanh chỉ số trong '+prior+'.</li><li>Với chỉ số màu đỏ, hỏi người phụ trách đang gặp vướng mắc gì.</li></ul>'+
    '<h3>Thành viên</h3><ul><li>Cập nhật chỉ số trước khi bắt đầu cuộc họp.</li><li>Báo cáo nhanh kết quả so với chỉ tiêu của '+prior+'.</li><li>Đưa chỉ số chưa đạt vào Danh sách vấn đề.</li></ul>',
    'Tập trung báo cáo chỉ số. Dành phần thảo luận sâu cho bước Giải quyết vấn đề (IDS).');
}
function goalsGuide() {
  return facilitatorGuide('B3 · Rà soát mục tiêu','goals',
    '<h3>Người điều phối</h3><p>Mời từng thành viên cập nhật nhanh tiến độ các cột mốc của từng mục tiêu.</p>'+
    '<h3>Thành viên</h3><p>Cập nhật cột mốc trước cuộc họp. Khi báo cáo, trả lời bốn câu hỏi:</p>'+
    '<ol><li>Tiến độ công việc hiện ra sao?</li><li>Công việc nào đang gây cản trở?</li><li>Đang gặp khó khăn gì?</li><li>Hướng giải quyết là gì?</li></ol><p>Đưa công việc chưa hoàn thành cần xử lý vào Danh sách vấn đề.</p>',
    'Báo cáo tiến độ ngắn gọn. Thảo luận sâu ở bước IDS.');
}
function feedbackGuide() {
  return facilitatorGuide('B4 · Phản hồi từ khách hàng/nhân viên','news',
    '<h3>Người điều phối</h3><p>Mời từng thành viên chia sẻ phản hồi tích cực hoặc tiêu cực từ khách hàng hay nội bộ. Cân nhắc đưa phản hồi tiêu cực cần xử lý vào Danh sách vấn đề.</p>'+
    '<h3>Thành viên</h3><p>Chia sẻ phản hồi nhận được từ khách hàng hoặc đội ngũ.</p>',
    'Tập trung chia sẻ phản hồi. Chuyển phần thảo luận sang IDS.');
}
function actionsGuide() {
  return facilitatorGuide('B5 · Danh sách Hành động','tasks',
    '<h3>Người điều phối</h3><p>Mời từng thành viên báo cáo trạng thái công việc được giao từ buổi họp trước.</p>'+
    '<h3>Thành viên</h3><ul><li>Báo cáo việc đã hoàn thành hoặc còn mở.</li><li>Bấm trạng thái ngay trên dòng việc · ghi thẳng về app.</li><li>Việc chưa xong tự chuyển sang tuần này · người nhận chốt hạn mới ngay ở ô ngày.</li><li>Chưa xong ngay tuần 1 thì bấm <strong>→ HỖ TRỢ</strong> để đưa sang B6 · Vấn đề, không để trôi sang tuần 2. Mỗi chi nhánh tối đa 3 việc.</li></ul>',"Bước này chỉ RÀ SOÁT việc đã giao kỳ trước, không giải thích dài. Hành động MỚI chốt ở B7 · Kết luận. Dòng vàng 'Chưa có trên app' · bấm một trạng thái để đưa sang app PHI LONG GROUP.");
}
function issuesGuide() {
  return facilitatorGuide('B6 · Vấn đề cần giải quyết','issues',
    '<h3>Người điều phối</h3><p>Hỏi đội ngũ có vấn đề nào cần bổ sung. Xếp thứ tự ưu tiên và chọn ba vấn đề cấp thiết nhất.</p>'+
    '<h3>Thành viên</h3><p>Bổ sung vấn đề nếu có. Xử lý từng vấn đề theo IDS:</p>'+
    '<ol><li><strong>Identify</strong> · Xác định nguyên nhân cốt lõi.</li><li><strong>Discuss</strong> · Thảo luận phương án xử lý.</li><li><strong>Solve</strong> · Chốt phương án, đổi trạng thái vấn đề sang <strong>Hành động đã chốt</strong>.</li></ol>'+
    '<h3>Luồng dữ liệu</h3><ol><li>Vấn đề chuyển <strong>Hành động đã chốt</strong> · việc rơi sang <strong>B7 · Kết luận</strong> để cả nhóm xác nhận.</li>'+
    '<li>Ở B7 bấm trạng thái (Chờ thực hiện · Đang làm · Hoàn thành) · khai người phụ trách, Way, chỉ số dẫn dắt, hạn.</li>'+
    '<li>Việc ghi thẳng vào bảng CONG_VIEC của app PHI LONG GROUP · cả team thấy ngay trên điện thoại.</li></ol>',
    'Thực hiện IDS đúng trình tự. Hết giờ thì giữ vấn đề còn mở cho buổi sau. Còn giờ thì xếp lại thứ tự ưu tiên để xử lý tiếp.');
}
function conclusionGuide() {
  return facilitatorGuide('B7 · Kết luận','close',
    '<h3>Người điều phối</h3><ul><li><strong>Tạo Hành động</strong> · chốt việc ngắn hạn sinh ra từ B6, rà lại với từng người phụ trách.</li>'+
    '<li>Chốt <strong>Thông điệp truyền thông</strong> · bài học của kỳ này để truyền cho đội ngũ.</li>'+
    '<li>Mời từng người chấm điểm chất lượng cuộc họp.</li></ul>'+
    '<h3>Thành viên</h3><ul><li>Xác nhận đã nắm rõ công việc được giao (ai · làm gì · hạn · đo bằng gì).</li>'+
    '<li>Chấm điểm cuộc họp từ 1 đến 10 · ai vắng thì tích ô Vắng.</li></ul>',
    'Đủ 4 yếu tố mới chốt được việc. Điểm trung bình dưới 8 thì hỏi ngay cần sửa gì cho buổi sau.');
}
/* Tracy chốt 30/11/2026: có nút KẾT THÚC CUỘC HỌP ở mọi bước — bấm là chốt
   biên bản và lưu thẳng vào Lịch sử họp, không phải lần tới bước B7. */
function nutKetThuc() {
  const s = data().session;
  if (!s || s.endedAt) return '';
  return '<button class="button ketthuc" data-action="end-meeting">'+icon('flag')+'Kết thúc cuộc họp</button>';
}
/* Tracy chốt 30/11/2026: đang họp dở vẫn phải mở được buổi mới sạch trơn.
   Trước đó chỉ "Bắt đầu buổi mới" sau khi đã kết thúc mới xoá, nên vấn đề
   và hành động của buổi cũ bị treo lại. */
function nutBuoiMoi() {
  const s = data().session;
  if (!s || s.endedAt) return '';
  return '<button class="button secondary" data-action="buoi-moi">' + icon('play') + 'Buổi mới · xoá sạch</button>';
}
function closingActions() {
  const meeting = data().session;
  const baseline = meeting?.taskBaseline;
  const tasks = baseline
    ? data().tasks.filter(task=>!baseline.includes(task.id))
    : data().tasks.filter(task=>!task.done);
  const rows = tasks.map(task=>{
    const checked = meeting?.acknowledged?.includes(task.id);
    const confirmation = meeting && !meeting.endedAt
      ? '<label class="task-ack"><input type="checkbox" data-action="ack-task" data-id="'+task.id+'" '+(checked?'checked':'')+
        ' aria-label="Đã xác nhận '+label(task.title)+'">Đã xác nhận</label>'
      : '';
    return '<div class="row"><div class="row-text"><strong>'+label(task.title)+'</strong><small>'+
      label([task.branch,task.owner,dateText(task.date)].filter(Boolean).join(' · '))+'</small></div>'+confirmation+'</div>';
  }).join('');
  return panel(baseline?'Tạo Hành động':'Hành động cần rà soát',
    'Công việc ngắn hạn giao cho từng cá nhân, bảo đảm hoàn thành trong một '+periodName()+'.',
    addButton('tasks','Tạo Hành động'),
    '<div class="list">'+(rows||'<p class="empty">Chưa có hành động nào. Bấm <strong>Tạo Hành động</strong> để chốt việc sinh ra từ B6 · Vấn đề.</p>')+'</div>');
}
/* ════════════════════════════════════════════════════════════════════
   B7 · KẾT LUẬN — chép đúng màn "7. Kết luận" của Simplamo
   Simplamo xếp 4 khối theo thứ tự: Tạo Hành động · Thông điệp truyền
   thông · Đánh giá chất lượng cuộc họp (Thành viên · Vắng · Điểm 1-10)
   · 2 tuỳ chọn (tự lưu trữ, email tóm tắt) rồi mới tới nút Kết thúc.
   Bản cũ chỉ có một ô ghi chú và một điểm chung cho cả buổi.

   Danh sách thành viên lấy từ đúng ô "Ký nhận thành viên tham gia" đã
   có sẵn, không dựng thêm danh sách thứ hai để khỏi lệch người.
   ════════════════════════════════════════════════════════════════════ */
function dsThanhVienHop() {
  const ky = data().kyNhan;
  return Array.isArray(ky) ? ky : [];
}
function soDiemHop() {
  const d = data();
  d.diemHop ??= {};
  return d.diemHop;
}
function diemTrungBinh() {
  const bang = soDiemHop();
  const diem = dsThanhVienHop()
    .map(n => bang[n.ma]).filter(x => x && !x.vang && Number(x.diem) > 0)
    .map(x => Number(x.diem));
  return diem.length ? Math.round(diem.reduce((a,b)=>a+b,0)/diem.length*10)/10 : 0;
}
/* Điểm chung của buổi (d.rating — đã dùng trong biên bản và Lịch sử họp)
   bám theo trung bình của những người CÓ MẶT, để một con số duy nhất
   chạy suốt từ màn họp ra tới biên bản. */
function dongBoDiemHop() {
  const tb = diemTrungBinh();
  if (tb) data().rating = Math.round(tb);
}
function bangDanhGiaHop() {
  const ds = dsThanhVienHop();
  const bang = soDiemHop();
  const nut = '<button class="button secondary" type="button" data-action="ky-chon-nguoi">Chọn thành viên tham gia</button>';
  if (!ds.length) {
    return panel('Đánh giá chất lượng cuộc họp','Thành viên · Vắng · Điểm (1-10)',nut,
      '<p class="empty">Chưa chọn thành viên tham gia. Bấm <strong>Chọn thành viên tham gia</strong> để lấy danh sách rồi chấm điểm.</p>');
  }
  const dong = ds.map(n => {
    const o = bang[n.ma] || {};
    const chon = Array.from({length:10},(_,i)=>
      '<option value="'+(i+1)+'"'+(Number(o.diem)===i+1?' selected':'')+'>'+(i+1)+'</option>').join('');
    return '<tr'+(o.vang?' class="dg-vang"':'')+'><th scope="row">'+label(n.ten)+
      (n.viTri?'<small>'+label(n.viTri)+'</small>':'')+'</th>'+
      '<td><input type="checkbox" data-action="dg-vang" data-ma="'+label(n.ma)+'"'+(o.vang?' checked':'')+
      ' aria-label="'+label(n.ten)+' vắng mặt"></td>'+
      '<td><select data-action="dg-diem" data-ma="'+label(n.ma)+'"'+(o.vang?' disabled':'')+
      ' aria-label="Điểm của '+label(n.ten)+'"><option value="">—</option>'+chon+'</select></td></tr>';
  }).join('');
  const tb = diemTrungBinh();
  const daCham = ds.filter(n => bang[n.ma] && !bang[n.ma].vang && Number(bang[n.ma].diem) > 0).length;
  const vang = ds.filter(n => bang[n.ma]?.vang).length;
  const canh = tb && tb < 8
    ? '<p class="vd-canh"><strong>Trung bình '+tb+'/10.</strong> Dưới 8 thì hỏi ngay: buổi sau cần sửa gì?</p>'
    : '';
  return panel('Đánh giá chất lượng cuộc họp',
    '<strong>'+(tb||'—')+' / 10</strong> · '+daCham+'/'+ds.length+' người đã chấm'+(vang?' · '+vang+' vắng':''),
    nut,
    '<div class="dg-bang"><table><thead><tr><th scope="col">Thành viên</th>'+
    '<th scope="col">Vắng</th><th scope="col">Điểm (1-10)</th></tr></thead><tbody>'+dong+'</tbody></table></div>'+canh);
}
function oTuyChonHop() {
  const t = data().tuyChon ??= {luuTru:true,email:true};
  const o = (k,chu) => '<label class="tc-dong"><input type="checkbox" data-action="tuychon" data-key="'+k+'"'+
    (t[k]?' checked':'')+'>'+chu+'</label>';
  return '<div class="tc-khoi">'+
    o('luuTru','Tự động lưu trữ Phản hồi, Hành động và Vấn đề đã hoàn thành?')+
    o('email','Bạn muốn gửi email tóm tắt?')+'</div>';
}
/* Simplamo tách Vấn đề thành 2 tab Ngắn hạn / Dài hạn: ngắn hạn là việc
   xử lý ngay trong buổi, dài hạn là việc để dành cho họp quý. Không tách
   thì danh sách dài hạn chen vào, 60 phút IDS bị loãng. */
/* ════════════════════════════════════════════════════════════════════
   B3 · RÀ SOÁT MỤC TIÊU — 4 kiểu xem như Simplamo
   Simplamo bày: Danh sách · Bảng · Timeline · Sơ đồ cây, kèm chip kỳ
   "Q4 2026" và tiêu đề "Kế hoạch 90 ngày Q4 2026".
   Timeline đọc Ngày bắt đầu / Hạn; Sơ đồ cây đọc ô "Thuộc mục tiêu
   cấp trên". Mục tiêu chưa khai thì vẫn hiện, gom xuống cuối và báo
   rõ còn thiếu gì — không tự đoán ngày, vì đoán sai là chệch kế hoạch.
   ════════════════════════════════════════════════════════════════════ */
const KY_HAN_VAN_DE = ['Ngắn hạn','Dài hạn'];
const KIEU_XEM_MUC_TIEU = ['Danh sách','Bảng','Timeline','Sơ đồ cây'];
const TRANG_THAI_MUC_TIEU = ['Đúng tiến độ','Cần xử lý','Hoàn thành'];
const KHONG_CHA = '— Mục tiêu gốc —';
let xemMucTieu = 'Danh sách';
const gonTen = v => String(v ?? '').trim();
const chaCuaMucTieu = x => (gonTen(x.parent) && x.parent !== KHONG_CHA) ? gonTen(x.parent) : '';
/* Quý của kỳ đang họp — mốc hai đầu để vẽ Timeline. */
function khoangQuy(ngay = data().session?.date || today()) {
  const [y,m] = ngay.split('-').map(Number);
  const q = Math.ceil(m/3);
  const dau = Date.UTC(y,(q-1)*3,1);
  const cuoi = Date.UTC(y,q*3,0);
  return {q, y, dau, cuoi, nhan:'Q'+q+' '+y, songay:(cuoi-dau)/86400000 + 1};
}
const ngayUTC = v => { const [y,m,d] = v.split('-').map(Number); return Date.UTC(y,m-1,d); };
function bangMucTieu() {
  const cot = TRANG_THAI_MUC_TIEU.map(tt => {
    const ds = data().goals.filter(x => (x.status||'Đúng tiến độ') === tt);
    const the = ds.map(x =>
      '<article class="kb-the"><strong>'+label(x.title)+'</strong>' +
      '<small>'+label(x.owner||'Chưa có người phụ trách')+'</small>' +
      (x.due?'<div class="kb-chan">'+pill('Hạn '+dateText(x.due),'neutral')+editButton('goals',x.id)+'</div>'
            :'<div class="kb-chan">'+editButton('goals',x.id)+'</div>')+'</article>').join('');
    return '<section class="kb-cot"><h3>'+tt+'<span>'+ds.length+'</span></h3>'+
      (the||'<p class="empty">Trống</p>')+'</section>';
  }).join('');
  return panel('Kế hoạch 90 ngày '+khoangQuy().nhan+' · Bảng','Theo trạng thái',
    addButton('goals','Tạo Mục tiêu'),'<div class="kb">'+cot+'</div>');
}
function timelineMucTieu() {
  const k = khoangQuy();
  const ds = data().goals;
  const duNgay = ds.filter(x => x.start && x.due && ngayUTC(x.due) >= ngayUTC(x.start));
  /* Mục tiêu có đủ ngày nhưng khoảng ngày nằm HẲN ngoài quý đang xem thì
     không vẽ: trước khi vá, thanh vẫn vẽ rộng tối thiểu 2% và dính vào
     mép trái, nhìn như mục tiêu đang chạy đầu quý — sai hẳn kế hoạch. */
  const trongQuy = x => ngayUTC(x.due) >= k.dau && ngayUTC(x.start) <= k.cuoi;
  const coNgay = duNgay.filter(trongQuy);
  const ngoaiQuy = duNgay.filter(x => !trongQuy(x));
  const thieu = ds.filter(x => !duNgay.includes(x));
  const thang = [0,1,2].map(i => {
    const d = new Date(k.dau); d.setUTCMonth(d.getUTCMonth()+i);
    const so = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    return '<span style="flex:'+so+'">Tháng '+(d.getUTCMonth()+1)+'</span>';
  }).join('');
  const dong = coNgay.map(x => {
    const a = Math.max(ngayUTC(x.start), k.dau), b = Math.min(ngayUTC(x.due), k.cuoi);
    const trai = (a - k.dau)/86400000 / k.songay * 100;
    const rong = Math.max(((b - a)/86400000 + 1) / k.songay * 100, 2);
    const mau = x.status==='Hoàn thành' ? 'tl-xong' : x.status==='Cần xử lý' ? 'tl-cham' : 'tl-dung';
    return '<div class="tl-dong"><div class="tl-ten"><strong>'+label(x.title)+'</strong>'+
      '<small>'+label(x.owner||'Chưa có người')+'</small></div>'+
      '<div class="tl-rai"><span class="tl-thanh '+mau+'" style="left:'+trai.toFixed(2)+'%;width:'+rong.toFixed(2)+'%" '+
      'title="'+label(dateText(x.start)+' → '+dateText(x.due))+'">'+label(dateText(x.due))+'</span></div></div>';
  }).join('');
  const canh = (thieu.length
    ? '<p class="vd-canh"><strong>'+thieu.length+' mục tiêu chưa có đủ Ngày bắt đầu và Hạn</strong> nên chưa lên được Timeline: '+
      label(thieu.map(x=>x.title).join(' · '))+'. Mở từng mục tiêu điền ngày là hiện ngay.</p>'
    : '') + (ngoaiQuy.length
    ? '<p class="vd-canh"><strong>'+ngoaiQuy.length+' mục tiêu nằm ngoài '+k.nhan+'</strong> nên không vẽ ở đây: '+
      label(ngoaiQuy.map(x=>x.title+' ('+dateText(x.start)+' → '+dateText(x.due)+')').join(' · '))+'.</p>'
    : '');
  return panel('Kế hoạch 90 ngày '+k.nhan+' · Timeline',
    'Từ '+dateText(new Date(k.dau).toISOString().slice(0,10))+' đến '+dateText(new Date(k.cuoi).toISOString().slice(0,10)),
    addButton('goals','Tạo Mục tiêu'),
    '<div class="tl">'+(coNgay.length?'<div class="tl-thang"><span class="tl-ten"></span><span class="tl-rai">'+thang+'</span></div>'+dong:'')+
    (coNgay.length?'':'<p class="empty">Chưa mục tiêu nào có Ngày bắt đầu và Hạn.</p>')+'</div>'+canh);
}
function soDoCayMucTieu() {
  const ds = data().goals;
  const con = ten => ds.filter(x => chaCuaMucTieu(x).toLowerCase() === ten.toLowerCase());
  const ten = new Set(ds.map(x=>gonTen(x.title).toLowerCase()));
  const goc = ds.filter(x => !chaCuaMucTieu(x) || !ten.has(chaCuaMucTieu(x).toLowerCase()));
  const daVe = new Set();
  const nut = (x,sau=0) => {
    if (sau > 4) return '';
    daVe.add(x.id);
    const mau = x.status==='Hoàn thành' ? 'good' : x.status==='Cần xử lý' ? 'warn' : 'neutral';
    return '<li><div class="cay-nut"><strong>'+label(x.title)+'</strong>'+
      '<small>'+label(x.owner||'Chưa có người phụ trách')+'</small>'+
      pill(label(x.status||'Đúng tiến độ'),mau)+editButton('goals',x.id)+'</div>'+
      (con(x.title).length ? '<ul>'+con(x.title).map(y=>nut(y,sau+1)).join('')+'</ul>' : '')+'</li>';
  };
  const than = goc.length ? '<ul>'+goc.map(x=>nut(x)).join('')+'</ul>' : '';
  /* Hai mục tiêu khai nhau làm cha (A thuộc B, B thuộc A) thì không cái nào
     là gốc — trước khi vá là cả hai BIẾN MẤT khỏi sơ đồ. Vẽ xong rà lại,
     cái nào chưa xuất hiện thì gom riêng và nói rõ lý do. */
  const sot = ds.filter(x => !daVe.has(x.id));
  const khoiSot = sot.length
    ? '<ul class="cay-sot">'+sot.map(x=>nut(x,4)).join('')+'</ul>'+
      '<p class="vd-canh"><strong>'+sot.length+' mục tiêu chưa nối được vào cây</strong> — thường do hai mục tiêu khai nhau làm cấp trên, hoặc lồng quá 5 cấp. Sửa ô "Thuộc mục tiêu cấp trên" là vào đúng nhánh.</p>'
    : '';
  return panel('Kế hoạch 90 ngày '+khoangQuy().nhan+' · Sơ đồ cây',
    'Mục tiêu gốc → mục tiêu thành phần (khai ở ô "Thuộc mục tiêu cấp trên")',
    addButton('goals','Tạo Mục tiêu'),
    '<div class="cay">'+(than||khoiSot?than+khoiSot:'<p class="empty">Chưa có mục tiêu nào.</p>')+'</div>');
}
/* Simplamo cho xem Danh sách hoặc Kanban ở bước Danh sách Hành động.
   Kanban ở đây là chế độ XEM theo trạng thái: thao tác trạng thái và
   ghi lên app PHI LONG GROUP vẫn làm ở chế độ Danh sách. */
let xemHanhDong = 'Danh sách';
function kanbanHanhDong() {
  const cot = TRANG_THAI_VIEC.map(tt => {
    const viec = data().tasks.filter(v => taskStatus(v) === tt);
    const the = viec.map(v =>
      '<article class="kb-the"><strong>'+label(v.title)+'</strong>' +
      '<small>'+label([v.branch,v.owner].filter(Boolean).join(' · '))+'</small>' +
      '<div class="kb-chan">'+(v.date?pill(dateText(v.date),taskLate(v)?'miss':'neutral'):'')+
      editButton('tasks',v.id)+'</div></article>').join('');
    return '<section class="kb-cot"><h3>'+tt+'<span>'+viec.length+'</span></h3>' +
      (the || '<p class="empty">Trống</p>')+'</section>';
  }).join('');
  return panel('Danh sách Hành động · Kanban','Theo trạng thái · '+label(branchSelect.value),
    addButton('tasks','Tạo Hành động'),'<div class="kb">'+cot+'</div>');
}
let tabVanDe = 'Ngắn hạn';
const kyHanVanDe = item => KY_HAN_VAN_DE.includes(item.han) ? item.han : 'Ngắn hạn';
function contentFor(key) {
  switch(key) {
    case 'kpis': return kpiGuide()+(isJoint()?comparisonPanel(true):kpiPanel(false));
    case 'tasks': {
      const tab = ['Danh sách','Kanban'].map(x=>'<button type="button" class="vd-tab'+
        (xemHanhDong===x?' vd-tab-chon':'')+'" data-action="xem-hanh-dong" data-key="'+x+'" aria-pressed="'+
        (xemHanhDong===x)+'">'+x+'</button>').join('');
      return actionsGuide()+'<div class="vd-tabs" role="group" aria-label="Cách xem hành động">'+tab+'</div>'+
        (xemHanhDong==='Kanban' ? kanbanHanhDong() : tasksPanel(false));
    }
    case 'goals': {
      const tab = KIEU_XEM_MUC_TIEU.map(x=>'<button type="button" class="vd-tab'+
        (xemMucTieu===x?' vd-tab-chon':'')+'" data-action="xem-muc-tieu" data-key="'+x+'" aria-pressed="'+
        (xemMucTieu===x)+'">'+x+'</button>').join('');
      const thanh = '<div class="vd-tabs" role="group" aria-label="Kiểu xem mục tiêu">'+
        '<span class="vd-chip-ky">'+khoangQuy().nhan+'</span>'+tab+'</div>';
      if (xemMucTieu==='Bảng')     return goalsGuide()+thanh+bangMucTieu();
      if (xemMucTieu==='Timeline') return goalsGuide()+thanh+timelineMucTieu();
      if (xemMucTieu==='Sơ đồ cây')return goalsGuide()+thanh+soDoCayMucTieu();
      return goalsGuide()+thanh+rowsPanel(key,period().goal,'Rà soát tiến độ từng cam kết','Tạo Mục tiêu',item=>
        '<div class="row"><div class="row-text"><strong>'+label(item.title)+'</strong><small>'+
        label([item.owner,chaCuaMucTieu(item)?'thuộc: '+chaCuaMucTieu(item):'',item.due?'hạn '+dateText(item.due):'']
          .filter(Boolean).join(' · '))+'</small>'+
        (item.milestones?'<small class="milestone">'+label(item.milestones)+'</small>':'')+'</div>'+
        pill(label(item.status),item.status==='Cần xử lý'?'warn':'good')+editButton(key,item.id)+
        (item.status==='Hoàn thành'?'':workflowButton('raise-goal',item.id,'Đưa vào Vấn đề'))+'</div>');
    }
    case 'issues': {
      const issues = data().issues.filter(item=>kyHanVanDe(item)===tabVanDe).sort((a,b)=>Number(a.solved)-Number(b.solved)||['Cao','Vừa','Thấp'].indexOf(a.priority)-['Cao','Vừa','Thấp'].indexOf(b.priority));
      const list = issues.map((item,index)=>'<div class="row"><div class="row-text"><strong>'+label(item.title)+'</strong><small>'+label([item.branch,item.solution||'Chưa chốt hành động'].filter(Boolean).join(' · '))+'</small></div>'+
        (!item.solved&&index<3?'<span class="priority priority-discussion">Thảo luận '+(index+1)+'</span>':'')+
        '<span class="priority">'+label(item.priority)+'</span>'+
        pill(issueStatus(item),item.solved?'good':issueStatus(item)===TRANG_THAI_CHOT?'neutral':'warn')+editButton(key,item.id)+
        (item.taskId?'<span class="priority">Đã vào Việc cần làm</span>'
          :item.solution?workflowButton('task-from-issue',item.id,'Tạo hành động'):'')+'</div>').join('');
      const dem = han => data().issues.filter(item=>kyHanVanDe(item)===han && !item.solved).length;
      const tab = KY_HAN_VAN_DE.map(han=>'<button type="button" class="vd-tab'+(tabVanDe===han?' vd-tab-chon':'')+
        '" data-action="tab-van-de" data-key="'+han+'" aria-pressed="'+(tabVanDe===han)+'">'+han+
        (dem(han)?'<span class="vd-tab-so">'+dem(han)+'</span>':'')+'</button>').join('');
      /* Tracy chốt 14/12/2026: mở màn Vấn đề là thấy ngay ý thức công việc
         từng chi nhánh, chấm live từ CONG_VIEC — việc đang mở mà trễ hạn,
         thiếu người, thiếu hạn chính là vấn đề, không cần ai gõ tay vào. */
      const yThuc = (window.CARDIY_VIEC_LIVE && window.CARDIY_VIEC_LIVE.bangYThuc)
        ? window.CARDIY_VIEC_LIVE.bangYThuc() : '';
      /* Chấm ý thức chưa đạt CHÍNH LÀ vấn đề ngắn hạn — đọc live từ
         DANH_GIA_LOG, nằm ngay trên danh sách gõ tay. Chỉ hiện ở tab
         Ngắn hạn: việc chấm là chuyện của tuần này, không phải dài hạn. */
      const chamMo = (tabVanDe==='Ngắn hạn' && window.CARDIY_VIEC_LIVE && window.CARDIY_VIEC_LIVE.panelChamMo)
        ? window.CARDIY_VIEC_LIVE.panelChamMo() : '';
      return issuesGuide()+yThuc+'<div class="vd-tabs" role="group" aria-label="Kỳ hạn vấn đề">'+tab+'</div>'+chamMo+
        panel('Danh sách vấn đề · '+tabVanDe,'Xác định · Thảo luận · Giải quyết (IDS)',addButton(key,'Tạo Vấn đề'),
          '<div class="list">'+(list||'<p class="empty">Chưa có vấn đề '+tabVanDe.toLowerCase()+' nào.</p>')+'</div>');
    }
    case 'good':
      return goodNewsGuide() + '<div><button class="button secondary" data-view="awards">'+icon('spark')+'Mở Vinh danh</button></div>' + rowsPanel(key,'Tin tốt','','Thêm tin tốt',item=>
        '<div class="row"><div class="row-text"><strong>'+label(item.title)+'</strong><small>'+label(item.owner)+'</small></div>'+editButton(key,item.id)+'</div>');
    case 'news':
      return feedbackGuide()+rowsPanel(key,'Phản hồi','','Thêm phản hồi',item=>
        '<div class="row"><div class="row-text"><strong>'+label(item.title)+'</strong><small>'+label([item.source,item.owner].filter(Boolean).join(' · '))+'</small></div>'+
        (item.sentiment?pill(label(item.sentiment),item.sentiment==='Tiêu cực'?'miss':'good'):'')+editButton(key,item.id)+
        (item.sentiment==='Tích cực'?'':workflowButton('raise',item.id,'Đưa vào IDS'))+'</div>');
    case 'close': {
      const d = data();
      const scores = Array.from({length:10},(_,i)=>'<button type="button" data-action="rate" data-id="'+(i+1)+'" class="button '+(d.rating===i+1?'primary':'secondary')+'" aria-pressed="'+(d.rating===i+1)+'">'+(i+1)+'</button>').join('');
      const ketThuc = d.session?.endedAt ? 'Cập nhật biên bản' : 'Kết thúc · chốt biên bản';
      return conclusionGuide()+closingActions()+
        panel('Thông điệp truyền thông','Thông điệp / bài học của '+periodName()+' này · hiện cho cả đội ngũ','',
          '<div class="notes"><label for="minutes" class="sr">Thông điệp truyền thông</label>'+
          '<textarea id="minutes" name="minutes" placeholder="Hãy bắt đầu viết thông điệp / bài học cho '+periodName()+' này…">'+label(d.notes)+'</textarea></div>')+
        bangDanhGiaHop()+
        panel('Kết thúc buổi họp','Điểm chung của buổi · tự lấy trung bình của người có mặt, sửa tay được.','',
          '<form id="close-form" class="notes"><p>Điểm buổi họp / 10</p>'+
          '<div class="score" aria-label="Điểm buổi họp">'+scores+'</div>'+
          oTuyChonHop()+
          '<div class="session-actions"><button class="button secondary" type="submit">Lưu ghi chú</button>'+
          '<button class="button primary" type="submit" name="finish" value="1">'+ketThuc+'</button>'+
          (d.session?.endedAt?'<button class="button secondary" type="button" data-action="email-tom-tat">Mở email tóm tắt</button>':'')+
          '</div>'+(d.session?.endedAt?'<p class="finished">Biên bản đã lưu trong Lịch sử họp.</p>':'')+'</form>');
    }
    default: return '';
  }
}
function branchSummary() {
  const rows = periodData().branches.map((branch,index)=>{
    const kpis = branch.kpis.filter(kpi=>kpi.actual>=kpi.target).length;
    const open = branch.issues.filter(issue=>!issue.solved).length;
    return '<div class="row"><div class="row-text"><strong>'+label(branchNames[index])+'</strong><small>'+kpis+' / '+branch.kpis.length+' KPI đạt · '+open+' vấn đề đang mở</small></div><button class="button secondary" data-action="open-branch" data-id="'+index+'">Xem chi nhánh</button></div>';
  }).join('');
  return panel('Tình hình chi nhánh','','','<div class="list">'+rows+'</div>');
}
function weeklyHandover() {
  if (!isJoint() || state.period!=='week') return '';
  const url = 'https://philonggroup.github.io/TEAMPHILONG/giaoban.html';
  const rows = [
    ['B1 · Tin tốt','1 · Check-in; mục Vinh danh tương ứng bước 4'],
    ['B2 · Chỉ số','3 · Toàn cảnh và giải trình từng chi nhánh'],
    ['B3 · Rà soát Mục tiêu','3 · Phần giải trình tiến độ, lồng ghép trong báo cáo chi nhánh'],
    ['B4 · Phản hồi từ khách hàng/nhân viên','4 · Vinh danh và 5 · Cần hỗ trợ, tùy nội dung phản hồi'],
    ['B5 · Danh sách Hành động','2 · Việc tuần trước'],
    ['B6 · Vấn đề cần giải quyết','5 · Cần hỗ trợ'],
    ['B7 · Kết luận','6 · Chốt việc, 7 · Thông điệp và 8 · Chấm điểm'],
  ].map(([quick,formal])=>'<tr><th scope="row">'+quick+'</th><td>'+formal+'</td></tr>').join('');
  return '<section class="panel weekly-handover" aria-labelledby="handover-title"><div class="panel-head">'+
    '<div><h2 id="handover-title">Giao ban tuần Phi Long</h2><p>9 bước · 60 phút · Báo cáo chung 3 chi nhánh</p></div>'+
    '<a class="button primary" href="'+url+'">Mở giao ban tuần</a></div>'+
    '<details><summary>Đối chiếu với 7 bước họp tuần</summary>'+
    '<div class="table-wrap" tabindex="0" aria-label="Đối chiếu quy trình họp tuần"><table><thead><tr>'+
    '<th scope="col">'+meetingTitle()+' · '+meetingMinutes()+' phút</th><th scope="col">Giao ban tuần Phi Long · 60 phút</th>'+
    '</tr></thead><tbody>'+rows+'</tbody></table></div>'+
    '<p>Giao ban Phi Long có thêm bước 9 · WIFLE để chia sẻ cảm nhận cuối buổi. Hai trang sử dụng nguồn dữ liệu riêng.</p></details></section>';
}
function overview() {
  const d = data();
  const active = d.session && !d.session.endedAt;
  const getMetric = (name) => d.kpis.find(kpi=>kpi.title===name);
  const metrics = isJoint() ? jointStats() : state.period==='week' ? [
    ['money','Doanh thu tuần',getMetric('Doanh thu tuần')],['car','Xe tiếp nhận',getMetric('Xe tiếp nhận')],['safety','Kiểm tra an toàn',getMetric('Xe có phiếu kiểm tra an toàn')],
  ].filter(([, ,kpi])=>kpi).map(([symbol,title,kpi])=>stat(symbol,title,showNumber(kpi.actual,kpi.unit),'Mục tiêu '+showNumber(kpi.target,kpi.unit))).join('') : '';
  /* "Vấn đề đang mở" = vấn đề gõ tay chưa xử lý CỘNG các lần chấm ý thức
     chưa đạt, đọc live từ DANH_GIA_LOG. Trước đây chỉ đếm vấn đề gõ tay
     nên ô này đứng ở 0 trong khi chi nhánh vẫn có người bị chấm dưới
     chuẩn — nhìn vào tưởng sạch việc. */
  const open = d.issues.filter(item=>!item.solved).length +
    (window.CARDIY_VIEC_LIVE && window.CARDIY_VIEC_LIVE.demChamMo
      ? window.CARDIY_VIEC_LIVE.demChamMo() : 0);
  return '<section class="hero"><div><p class="eyebrow">PHÒNG ĐIỀU HÀNH · '+label(branchSelect.value)+'</p><h1>'+meetingTitle()+'</h1><div class="hero-meta"><span>'+icon('calendar')+periodDate(d.session?.date||today())+'</span><span>'+icon('clock')+meetingMinutes()+' phút</span>'+pill(active?'Đang diễn ra':d.session?.endedAt?'Đã kết thúc':'Sẵn sàng họp',active?'good':'neutral')+'</div></div><div class="hero-actions session-actions"><button class="button yellow" data-action="start">'+icon('play')+(active?'Tiếp tục họp':d.session?.endedAt?'Bắt đầu buổi mới':isJoint()?'Bắt đầu họp chung':'Bắt đầu cuộc họp')+'</button>'+nutKetThuc()+nutBuoiMoi()+'</div></section>'+
    weeklyHandover()+'<div class="stats">'+(metrics||stat('chart','KPI đạt',d.kpis.filter(kpi=>kpi.actual>=kpi.target).length+' / '+d.kpis.length,'Chỉ số '+periodName()))+stat('issue','Vấn đề đang mở',open,'Cần xử lý qua IDS')+'</div>'+(isJoint()?'<div class="wide-panel">'+comparisonPanel()+'</div>':'')+'<div class="dashboard"><div class="column">'+(isJoint()?'':kpiPanel(true))+tasksPanel(true)+(isJoint()?branchSummary():'')+'</div></div>';
}
/* Tracy chốt 24/11/2026: màn Tổng quan LUÔN có nút chọn bàn họp —
   Tất cả hoặc từng chi nhánh — không phải mở ô xổ trên đầu.
   Chốt tiếp cùng ngày: để DẠNG BOX gọn, nhãn ngắn CN1 · CN2 · CN3,
   không chiếm một ô thống kê và không in lại tên bàn cỡ lớn. */
function branchPicker() {
  const ma = ten => (String(ten).split(' · ')[1] || String(ten).split(' · ')[0] || ten).trim();
  const nut = [['Tất cả',jointIndex],...branchNames.map((ten,i)=>[ma(ten),i])].map(([ten,i])=>
    '<button type="button" class="cn-o'+(state.branch===i?' chon':'')+'" aria-pressed="'+(state.branch===i)+'" '+
    (i===jointIndex?'data-action="open-joint"':'data-action="open-branch" data-id="'+i+'"')+'>'+label(ten)+'</button>').join('');
  return '<div class="ban-hop"><span class="ban-hop-nhan">'+icon('team')+'Bàn họp</span>'+
    '<div class="cn-nut" role="group" aria-label="Chọn bàn họp">'+nut+'</div></div>';
}
function jointStats() {
  const kpis = periodData().branches.flatMap(branch=>branch.kpis);
  const hits = kpis.filter(kpi=>kpi.actual>=kpi.target).length;
  const tasks = data().tasks;
  return stat('chart','KPI đạt',hits+' / '+kpis.length,'Theo chỉ tiêu từng chi nhánh')
    +stat('check','Việc chung đã xong',tasks.filter(task=>task.done).length+' / '+tasks.length,'Cam kết của cuộc họp chung');
}
function reportTitle(item) {
  return !item.title || item.title==='Họp tuần L10' ? 'Họp tuần' : item.title;
}
function history() {
  const rows = [...data().history].reverse().map(item=>'<div class="row"><div class="row-text"><strong>'+label(reportTitle(item))+' · '+periodDate(item.date,item.period||'week')+' · '+dateText(item.date)+'</strong><small>'+item.done.length+' / 7 mục đã rà soát'+(item.rating?' · '+item.rating+'/10':'')+'</small></div><button class="button secondary" data-action="view-report" data-id="'+item.id+'">Xem biên bản</button><button class="button quiet" aria-label="Tải biên bản" data-action="export" data-id="'+item.id+'">'+icon('download')+'</button></div>').join('');
  return pageTitle('Lịch sử họp','Tra cứu biên bản của '+label(branchSelect.value)) + panel('Biên bản đã lưu','','','<div class="list">'+(rows||'<p class="empty">Biên bản sẽ xuất hiện sau khi chốt buổi họp.</p>')+'</div>');
}
function pageTitle(title,subtitle,actions='') {
  return '<header class="meeting-header"><div><h1>'+title+'</h1><p>'+subtitle+'</p></div>'+actions+'</header>';
}
function meeting() {
  const d = data();
  const active = d.session && !d.session.endedAt;
  const step = stepByKey(active ? d.session.step : previewStep);
  const index = steps.indexOf(step);
  const tongGio = '<span class="clock-tong'+(giayTong(d.session)>meetingMinutes()*60?' qua-gio':'')+'" data-gio-tong>Tổng '+mmss(giayTong(d.session))+' / '+meetingMinutes()+'′</span>';
  const control = (active?tongGio:'')+(active?'<button class="button secondary clock" data-action="timer"></button>':'<button class="button primary" data-action="start">'+icon('play')+(d.session?.endedAt?'Bắt đầu buổi mới':'Bắt đầu cuộc họp')+'</button>');
  const next = index<steps.length-1?'<button class="button primary" data-action="next">'+(active?'Hoàn tất bước và tiếp tục':'Xem bước tiếp theo')+'</button>':'';
  return pageTitle(meetingTitle(),label(isJoint()?branchNames.map(name=>name.split(' · ')[1]).join(' · '):branchSelect.value)+' · '+periodDate(d.session?.date||today())+' · '+dateText(d.session?.date||today()),'<div class="session-actions">'+control+nutKetThuc()+nutBuoiMoi()+'</div>')+
    '<div class="dashboard"><div><div class="column"><p>'+step.detail+'</p>'+contentFor(step.key)+'</div><div class="step-footer"><button class="button secondary" data-action="prev" '+(index===0?'disabled':'')+'>Mục trước</button>'+next+'</div></div></div>';
}
function visionPage() {
  const culture = [
    ['PLAN','Lập kế hoạch','Có mục tiêu, định hướng rõ ràng và hành động có kỷ luật.'],
    ['LOVE','Yêu thương','Làm việc bằng sự tận tâm, tôn trọng con người, kết nối đội ngũ và trao giá trị cho khách hàng.'],
    ['GROW','Phát triển','Không ngừng học hỏi, cải tiến và trở nên tốt hơn 1% mỗi ngày.'],
  ].map(([word,title,detail])=>'<article><small>'+word+'</small><h3>'+title+'</h3><p>'+detail+'</p></article>').join('');
  return strategyTabs('vision')+pageTitle('Tầm nhìn và chiến lược','Phi Long Group',strategyExcelControls('vision'))+
    '<div class="column">'+panel('Tầm nhìn doanh nghiệp','','',visionForm())+
    panel('Văn hóa Phi Long Group','PLAN • LOVE • GROW','','<div class="vision-culture">'+culture+'</div>')+
    panel('Theo dõi trong cuộc họp',label(branchSelect.value)+' · '+period().label,'',
      '<div class="vision-actions"><button class="button secondary" data-view="goals">'+icon('target')+label(period().goal)+'</button>'+
      '<button class="button secondary" data-view="kpis">'+icon('chart')+label(kpiTitle())+'</button>'+
      '<button class="button secondary" data-view="meeting">'+icon('calendar')+'Vào cuộc họp</button></div>')+'</div>';
}
function render() {
  nav();
  let page;
  if (view==='overview') page = overview();
  else if (view==='meeting') page = meeting();
  else if (view==='history') page = history();
  else if (view==='excel') page = excelPage();
  else if (view==='awards') page = awardsPage();
  else if (view==='vision') page = visionPage();
  else if (view==='annual') page = annualPlanPage();
  else if (view==='swot') page = swotPage();
  else page = pageTitle(stepTitle(view),stepByKey(view).detail,
    '<div class="session-actions"><button class="button secondary" data-view="excel">'+icon('excel')+'Nhập / Xuất Excel</button>'+nutKetThuc()+nutBuoiMoi()+'</div>')+contentFor(view);
  workspace.innerHTML = (['annual','swot'].includes(view)?'':periodNav()+weeklyPresetNav())+page;
  if (view==='vision') updateVisionTotals(workspace.querySelector('#vision-form'));
  if (view==='annual') updateAnnualTotals(workspace.querySelector('#annual-form'));
  updateTimer();
}
function changeView(key) {
  view = key;
  render();
  window.scrollTo(0,0);
}
function newSession(step) {
  const d = data();
  d.notes = '';
  d.rating = 0;
  d.session = {id:uid(),date:today(),step,weeklyPreset:state.period==='week'?state.weeklyPreset:null,done:[],startedAt:Date.now(),taskBaseline:d.tasks.map(task=>task.id),tick:null,elapsed:0,daDung:{},endedAt:null};
}
function setStep(key) {
  const session = data().session;
  if (!session || session.endedAt) {
    previewStep = key;
    changeView('meeting');
    return;
  }
  if (session.step!==key) {
    chotGioBuoc(session);
    session.step = key;
  }
  save();
  changeView('meeting');
}
function updateTimer() {
  const session = data().session;
  if (session) {
    const limit = duration(session.step)*60;
    const remaining = Math.max(0,limit-giayDangChay(session));
    const chu = mmss(remaining)+' · '+
      (remaining===0?'Hết giờ · Đặt lại':session.tick?'Tạm dừng':'Chạy giờ');
    const o = workspace.querySelector('.clock');
    if (o) o.textContent = chu;
    /* Nút chạy giờ ở cột trái chỉ là ▶ / ⏸, không kèm chữ. */
    const r = document.querySelector('.rail-chay');
    if (r) { r.textContent = session.tick ? '❚❚' : '▶'; r.title = chu; }
  }
  /* Số giờ trên chương trình họp và ô Tổng — chuẩn Simplamo. */
  for (const o of document.querySelectorAll('[data-gio-buoc]')) {
    const key = o.dataset.gioBuoc;
    const giay = giayBuoc(key,session);
    o.textContent = mmss(giay);
    o.classList.toggle('qua-gio', giay > duration(key)*60);
  }
  const rail = document.querySelector('[data-gio-rail]');
  if (rail) {
    const giay = giayTong(session);
    rail.textContent = mmss(giay);
    rail.closest('.rail-tong')?.classList.toggle('qua-gio', giay > meetingMinutes()*60);
  }
  const tong = document.querySelector('[data-gio-tong]');
  if (tong) {
    const giay = giayTong(session);
    tong.textContent = 'Tổng '+mmss(giay)+' / '+meetingMinutes()+'′';
    tong.classList.toggle('qua-gio', giay > meetingMinutes()*60);
  }
}
setInterval(updateTimer,250);
function toggleTimer() {
  const s = data().session;
  const max = duration(s.step)*60;
  if (s.tick) {
    s.elapsed += Math.floor((Date.now()-s.tick)/1000);
    s.tick = null;
    /* Hết giờ bấm lần nữa là đặt lại đồng hồ — số giây đã dùng vẫn phải
       được cộng vào sổ, không thì bước lố giờ lại hiện 00:00. */
    if (s.elapsed>=max) chotGioBuoc(s);
  } else {
    s.tick = Date.now();
  }
  save();
  updateTimer();
}

const textField = (name,title,required=false) => ({name,title,required,type:'text'});
const numberField = (name,title) => ({name,title,required:true,type:'number'});
const selectField = (name,title,options) => ({name,title,type:'select',options});
const areaField = (name,title) => ({name,title,type:'textarea'});
const mainFields = [textField('title','Nội dung',true),textField('owner','Người phụ trách',true)];
const fieldsByKey = {
  good:[textField('title','Tin tốt',true),textField('owner','Người chia sẻ')],
  awards:[textField('title','Cá nhân hoặc tập thể',true),selectField('category','Hạng mục',awardCategories),
    {name:'date',title:'Ngày vinh danh',type:'date',required:true},selectField('unit','Đơn vị',awardUnits),
    numberField('actual','Kết quả'),numberField('target','Chỉ tiêu'),areaField('reason','Ghi nhận thành tích')],
  news:[textField('title','Nội dung phản hồi',true),selectField('sentiment','Tính chất',['Tích cực','Tiêu cực']),selectField('source','Nguồn phản hồi',['Khách hàng','Nội bộ']),textField('owner','Người chia sẻ hoặc nguồn cụ thể')],
  kpis:[textField('title','Tên chỉ số',true),textField('owner','Người phụ trách',true),selectField('unit','Đơn vị',['xe','lượt','%','triệu đ','khách','lốp','phiếu','đơn']),numberField('target','Chỉ tiêu'),numberField('actual','Thực tế')],
  goals:[...mainFields,selectField('status','Trạng thái',['Đúng tiến độ','Cần xử lý','Hoàn thành']),
    {name:'start',title:'Ngày bắt đầu',type:'date'},{name:'due',title:'Hạn hoàn thành',type:'date'},
    areaField('milestones','Tiến độ cột mốc')],
  tasks:[...mainFields,{name:'date',title:'Hạn hoàn thành',type:'date'},selectField('status','Trạng thái',TRANG_THAI_VIEC)],
  issues:[textField('title','Vấn đề',true),selectField('han','Kỳ hạn',KY_HAN_VAN_DE),textField('owner','Người phụ trách'),selectField('priority','Mức ưu tiên',['Cao','Vừa','Thấp']),areaField('cause','Xác định nguyên nhân'),areaField('discussion','Ghi nhận thảo luận'),areaField('solution','Hành động đã chốt'),selectField('solved','Trạng thái',['Đang mở',TRANG_THAI_CHOT,'Đã xử lý'])],
};
function fieldMarkup(field,item,key) {
  const value = field.name==='solved' ? issueStatus(item)
    : (key==='tasks' && field.name==='status') ? taskStatus(item)
    : item[field.name] ?? '';
  let input;
  if (field.type==='select') input = '<select name="'+field.name+'"'+(field.placeholder?' required':'')+'>'+
    (field.placeholder?'<option value="" disabled'+(value?'':' selected')+'>'+field.placeholder+'</option>':'')+
    field.options.map(option=>'<option'+(option===value?' selected':'')+'>'+label(option)+'</option>').join('')+'</select>';
  else if (field.type==='textarea') input = '<textarea maxlength="2000" name="'+field.name+'">'+label(value)+'</textarea>';
  else {
    const attributes = field.type==='number'?' min="0" max="999999999" step="0.01"':field.type==='text'?' maxlength="180"':'';
    input = '<input type="'+field.type+'" name="'+field.name+'" value="'+label(value)+'"'+attributes+(field.required?' required':'')+'>';
  }
  return '<label>'+field.title+input+'</label>';
}
function openEditor(key,id,initial={},kpiBranch) {
  const list=kpiBranch===undefined?data()[key]:periodData().branches[kpiBranch]?.kpis;
  const item = id ? list?.find(entry=>entry.id===id) : key==='awards'?{date:awardDate(),...initial}:initial;
  if (!item) return;
  const fields = [...fieldsByKey[key]];
  if (isJoint() && ['tasks','issues'].includes(key)) {
    fields.splice(1,0,selectField('branch','Chi nhánh phụ trách',['Tất cả chi nhánh',...branchNames]));
  }
  /* Sơ đồ cây cần biết mục tiêu nào thuộc mục tiêu nào. Danh sách cha
     dựng ngay lúc mở form (bỏ chính nó ra để không tự làm cha mình). */
  if (key==='goals') {
    const cha = data().goals.filter(x=>x.id!==id && gonTen(x.title)).map(x=>x.title);
    fields.splice(2,0,selectField('parent','Thuộc mục tiêu cấp trên',[KHONG_CHA,...cha]));
  }
  if (isJoint() && key==='awards') fields.splice(1,0,{...selectField('branch','Chi nhánh',branchNames),required:true});
  if (isJoint() && key==='kpis' && !id) {
    fields.unshift({...selectField('branch','Chi nhánh',branchNames),required:true,placeholder:'Chọn chi nhánh'});
  }
  editContext = {key,id,fields,list};
  form.querySelector('#edit-title').textContent = (id?'Chỉnh sửa':'Thêm')+' · '+(key==='awards'?'Vinh danh':stepTitle(key))+
    (kpiBranch===undefined?'':' · '+branchNames[kpiBranch]);
  const container = form.querySelector('#fields');
  container.innerHTML = fields.map(field=>fieldMarkup(field,item,key)).join('');
  if (key==='awards') container.prepend(awardPhotoEditor(editContext,item));
  editor.showModal();
}
form.addEventListener('submit',event=>{
  event.preventDefault();
  const {key,id,fields,list,photo,photoPending} = editContext;
  if (photoPending) { message('Đang xử lý ảnh. Vui lòng chờ.'); return; }
  const incoming = Object.fromEntries(new FormData(form));
  let destination=list;
  if (key==='kpis' && !id && isJoint()) {
    destination=periodData().branches[branchNames.indexOf(incoming.branch)]?.kpis;
    if (!destination) { form.elements.namedItem('branch').reportValidity(); return; }
  }
  const item = id ? destination.find(entry=>entry.id===id) : record({done:false});
  if (!item) return;
  const before = id && ['awards','kpis'].includes(key) ? {...item} : null;
  for (const field of fields) {
    const value = incoming[field.name].trim();
    if (field.required && !value) {
      const input = form.elements.namedItem(field.name);
      input.setCustomValidity('Vui lòng nhập nội dung.');
      input.reportValidity();
      return;
    }
    if (field.type==='number' && incoming.unit==='%' && Number(value)>100) {
      const input = form.elements.namedItem(field.name);
      input.setCustomValidity('Tỷ lệ phải từ 0 đến 100%.');
      input.reportValidity();
      return;
    }
  }
  if (key==='awards') {
    const error=awardError(incoming);
    if (error) {
      const input=form.elements.namedItem(error.field);
      input.setCustomValidity(error.message);
      input.reportValidity();
      return;
    }
  }
  for (const field of fields) {
    const value = incoming[field.name].trim();
    if(key==='kpis' && field.name==='branch') continue;
    if (field.name==='solved') { item.solved = value==='Đã xử lý'; item.status = value; }
    else if (key==='tasks' && field.name==='status') { item.status = value; item.done = value==='Hoàn thành'; }
    else item[field.name] = field.type==='number'?Number(value):value;
  }
  if (key==='awards') {
    if (!isJoint()) item.branch=branchSelect.value;
    if (photo) item.photo=photo;
    else delete item.photo;
  }
  if (!id) (destination??=(data()[key]??=[])).push(item);

  /* Chốt hành động tại IDS thì việc phải tự rơi vào Danh sách hành động của kỳ đang họp,
     không bắt người điều hành gõ lại. taskId giữ liên kết để không đẩy trùng lần lưu sau. */
  let viecMoi = null;
  if (key==='issues' && item.status===TRANG_THAI_CHOT && !item.taskId) {
    viecMoi = record({
      done:false,
      title:((item.solution||('Xử lý: '+item.title)).replace(/\s+/g,' ').trim()).slice(0,180),
      owner:item.owner||'',
      date:cuoiTuan(),
      status:'Chờ thực hiện',
      branch:item.branch||''
    });
    (data().tasks??=[]).push(viecMoi);
    item.taskId = viecMoi.id;
  }

  if (!save() && ['awards','kpis'].includes(key)) {
    if (!id) destination.pop();
    else destination[destination.indexOf(item)]=before;
    message(key==='awards'?'Không lưu được vinh danh trên thiết bị này.':'Không lưu được chỉ số trên thiết bị này.');
    return;
  }
  editor.close();
  render();
  message(viecMoi?'Đã chốt hành động và thêm vào Việc cần làm — nhớ gán người phụ trách.':'Đã lưu thay đổi.');
});
form.addEventListener('input',()=>form.querySelectorAll('input').forEach(input=>input.setCustomValidity('')));
document.querySelector('#close-editor').onclick = () => editor.close();
document.querySelector('#cancel').onclick = () => editor.close();
editor.addEventListener('close',()=>{ editContext = null; });
branchSelect.addEventListener('change',()=>switchBranch(branchSelect.selectedIndex,['excel','awards','vision','annual','swot','kpis','goals'].includes(view)?view:'overview'));
function reportText(item) {
  const kind = item.period || 'week';
  const taskLines = item.tasks.map(task=>'['+taskStatus(task)+(taskLate(task)?' · 🔥 Trễ kế hoạch':'')+'] '+[task.title,task.branch,task.owner,dateText(task.date)].filter(Boolean).join(' · ')+(item.acknowledged?.includes(task.id)?' · Đã xác nhận nhiệm vụ':''));
  const issueLines = item.issues.map(issue=>'['+issueStatus(issue)+'] '+issue.title+(issue.branch?' · '+issue.branch:'')+(issue.cause?'\n  Nguyên nhân: '+issue.cause:'')+(issue.discussion?'\n  Thảo luận: '+issue.discussion:'')+(issue.solution?'\n  Hành động: '+issue.solution:''));
  const metricLine = kpi=>showNumber(kpi.actual,kpi.unit)+' / '+showNumber(kpi.target,kpi.unit);
  const kpiLines = item.comparison
    ? item.comparison.map(row=>row.title+' · '+row.values.map((kpi,index)=>branchNames[index]+': '+(kpi?metricLine(kpi):'Chưa có chỉ số')).join(' | '))
    : item.kpis.map(kpi=>kpi.title+' · '+metricLine(kpi));
  const goalLines = item.goals.map(goal=>goal.title+' · '+goal.owner+' · '+goal.status+(goal.milestones?'\n  Cột mốc: '+goal.milestones:''));
  const awards=(item.awards??[]).map(entry=>[entry.title,entry.branch,entry.category,awardResult(entry),entry.reason].filter(Boolean).join(' · '));
  const notesLines = entries => entries.map(entry=>[entry.title,entry.sentiment,entry.source,entry.owner].filter(Boolean).join(' · ')).join('\n');
  return ['CARDIY | BIÊN BẢN '+reportTitle(item).toLocaleUpperCase('vi-VN'),(item.comparison?branchNames.join(' | '):item.branch)+' · '+periodDate(item.date,kind)+' · '+dateText(item.date),'Điểm họp: '+(item.rating?item.rating+'/10':'Chưa chấm'),'Mục đã rà soát: '+item.done.map(key=>stepTitle(key,kind)).join(', '),'','TIN TỐT',notesLines(item.good),...(awards.length?['','VINH DANH',...awards]:[]),'',stepTitle('kpis',kind).toLocaleUpperCase('vi-VN'),...kpiLines,'',stepTitle('goals',kind).toLocaleUpperCase('vi-VN'),...goalLines,'','PHẢN HỒI',notesLines(item.news),'','DANH SÁCH HÀNH ĐỘNG',...taskLines,'','VẤN ĐỀ (IDS)',...issueLines,'','NỘI DUNG TRUYỀN ĐẠT',item.notes||'Chưa ghi nội dung.'].join('\n');
}
function findReport(id) { return data().history.find(item=>item.id===id); }
function finishMeeting() {
  const d = data();
  if (!d.session) {
    const notes = d.notes;
    const rating = d.rating;
    newSession('close');
    d.notes = notes;
    d.rating = rating;
  }
  const s = d.session;
  /* Kết thúc giữa bước thì không tự đánh dấu B7 đã rà soát, để số "x / 7" trung thực */
  if (s.step==='close' && !s.done.includes('close')) s.done.push('close');
  /* Giữ lại số giờ của bước đang chạy trước khi đóng phiên, không thì
     thời lượng ghi vào biên bản thiếu mất bước cuối. */
  chotGioBuoc(s);
  s.endedAt ??= Date.now();
  s.tick = null;
  const snapshot = structuredClone({id:s.id,thoiLuong:giayTong(s),daDung:{...(s.daDung||{})},diemHop:d.diemHop??null,title:meetingTitle(s.weeklyPreset??'quick'),period:state.period,branch:branchSelect.value,comparison:isJoint()?comparisonRows():null,acknowledged:s.acknowledged??[],kyNhan:d.kyNhan??[],date:s.date,done:s.done,rating:d.rating,notes:d.notes,tasks:d.tasks,issues:d.issues,kpis:d.kpis,goals:d.goals,good:d.good,news:d.news,awards:awardLines(s.date)});
  const index = d.history.findIndex(item=>item.id===s.id);
  if (index===-1) d.history.push(snapshot);
  else d.history[index] = snapshot;
  /* Tuỳ chọn "Tự động lưu trữ" của Simplamo: việc đã hoàn thành, vấn đề đã
     xử lý và phản hồi của buổi này được cất vào biên bản (đã chụp ở trên)
     rồi dọn khỏi màn đang họp, để kỳ sau mở ra chỉ còn việc CHƯA xong. */
  if (d.tuyChon?.luuTru) {
    d.tasks = d.tasks.filter(x=>!x.done);
    d.issues = d.issues.filter(x=>!x.solved);
    d.news = [];
  }
  save();
  /* Tracy chốt 30/11/2026: chốt biên bản là PHIẾU TỰ SINH — trang in theo mẫu
     chuẩn 4DX mở ra ngay, ký xác nhận được, không phải bấm thêm nút nào. */
  let phieu = false;
  try { window.CARDIY_BIEN_BAN?.inRa?.(false); phieu = true; } catch (e) {}
  changeView('history');
  message((window.persistCardiyCloudDraft?.() ? 'Đã chốt biên bản. Bấm Google Sheets để lưu bản chính.' : 'Đã lưu biên bản họp.')
    + (phieu ? ' Phiếu in đã mở ở tab mới — bấm In để ký xác nhận.' : ''));
}
workspace.addEventListener('submit',event=>{
  if (event.target.id!=='close-form') return;
  event.preventDefault();
  /* Ô thông điệp nay nằm ở khối riêng phía trên, không còn trong form. */
  const oThongDiep = workspace.querySelector('#minutes');
  if (oThongDiep) data().notes = oThongDiep.value.trim();
  if (event.submitter?.name==='finish') finishMeeting();
  else {
    save();
    message('Đã lưu ghi chú.');
  }
});
workspace.addEventListener('input',event=>{
  if (event.target.id==='minutes') {
    data().notes = event.target.value;
    save();
  }
});
/* Công tắc "Gợi ý cách họp" nằm ở cột trái (ngoài #workspace) nên phải
   bắt ở cấp document, không thì bấm không ăn. */
document.addEventListener('change',event=>{
  if (event.target.dataset.action!=='goi-y') return;
  state.goiYCachHop = event.target.checked;
  save();
  render();
});
workspace.addEventListener('change',event=>{
  const {action,id:taskId} = event.target.dataset;
  /* B7 · Đánh giá chất lượng cuộc họp — chuẩn Simplamo */
  if (action==='dg-vang' || action==='dg-diem') {
    const ma = event.target.dataset.ma;
    const bang = soDiemHop();
    bang[ma] ??= {vang:false,diem:0};
    if (action==='dg-vang') {
      bang[ma].vang = event.target.checked;
      if (event.target.checked) bang[ma].diem = 0;
    } else {
      bang[ma].diem = Number(event.target.value) || 0;
    }
    dongBoDiemHop();
    save();
    render();
    return;
  }
  if (action==='tuychon') {
    const t = data().tuyChon ??= {luuTru:true,email:true};
    t[event.target.dataset.key] = event.target.checked;
    save();
    return;
  }
  if (action==='ack-task') {
    const session = data().session;
    const acknowledged = new Set(session.acknowledged);
    if (event.target.checked) acknowledged.add(taskId);
    else acknowledged.delete(taskId);
    session.acknowledged = [...acknowledged];
    save();
    return;
  }
  if (action!=='toggle') return;
  const viec = get('tasks',event.target.dataset.id);
  viec.done = event.target.checked;
  viec.status = event.target.checked ? 'Hoàn thành' : (taskStatus(viec)==='Hoàn thành' ? 'Đang làm' : taskStatus(viec));
  save();
  const id = event.target.dataset.id;
  render();
  workspace.querySelector('input[data-id="'+id+'"]')?.focus();
});
document.addEventListener('click',event=>{
  const button = event.target.closest('[data-action],[data-view]');
  if (!button || button.disabled) return;
  if (button.dataset.view) {
    event.preventDefault();
    changeView(button.dataset.view);
    return;
  }
  const {action,key,id} = button.dataset;
  const d = data();
  const session = d.session;
  switch(action) {
    case 'period':
      state.period = key;
      previewStep = 'good';
      save();
      render();
      workspace.querySelector('[data-action="period"][aria-pressed="true"]').focus();
      break;
    case 'weekly-preset':
      state.weeklyPreset = key;
      save();
      render();
      workspace.querySelector('[data-action="weekly-preset"][aria-pressed="true"]').focus();
      break;
    case 'open-year':
      state.period='year';
      previewStep='good';
      save();
      changeView(key);
      break;
    case 'open-joint': switchBranch(jointIndex);break;
    case 'open-branch': switchBranch(Number(id));break;
    case 'start':
      if (!session || session.endedAt) {
        /* Tracy chốt 30/11/2026: bấm "Bắt đầu buổi mới" là TẠO TỪ ĐẦU — xoá sạch
           nội dung buổi cũ. Chỉ số và mục tiêu giữ nguyên vì là số liệu của kỳ,
           đọc live từ workbook chi nhánh, không phải nội dung cuộc họp. */
        if (session?.endedAt) {
          const chuaLen = window.CARDIY_VIEC_LIVE?.demChuaLenApp?.() ?? 0;
          const hoi = 'Bắt đầu buổi họp mới — tạo từ đầu?\n\n'
            + 'XOÁ SẠCH: tin tốt · phản hồi · vấn đề (IDS) · việc cần làm · biên bản · điểm họp của buổi cũ.\n'
            + 'GIỮ NGUYÊN: chỉ số, mục tiêu và biên bản cũ trong Lịch sử họp.'
            + (chuaLen > 0 ? '\n\nCòn ' + chuaLen + ' việc CHƯA có trên app PHI LONG GROUP — xoá là mất hẳn.' : '');
          if (!window.confirm(hoi)) break;
          d.good = [];
          d.news = [];
          d.issues = [];
          d.tasks = [];
          d.notes = '';
          d.rating = 0;
        }
        newSession('good');
        save();
        /* Kỳ tuần: đọc lại ngay để việc live từ CONG_VIEC quay về đủ. */
        window.CARDIY_VIEC_LIVE?.doc?.();
      }
      changeView('meeting');
      break;
    case 'roi-hop': {
      /* Rời cuộc họp như Simplamo: dừng giờ, giữ nguyên buổi đang chạy
         để quay lại họp tiếp — khác hẳn Kết thúc (chốt biên bản). */
      if (session && !session.endedAt && session.tick) chotGioBuoc(session);
      save();
      changeView('overview');
      message('Đã rời cuộc họp. Buổi họp vẫn đang mở — bấm Tiếp tục họp để vào lại.');
      break;
    }
    case 'xem-muc-tieu':
      xemMucTieu = key;
      render();
      break;
    case 'xem-hanh-dong':
      xemHanhDong = key;
      render();
      break;
    case 'tab-van-de':
      tabVanDe = key;
      render();
      break;
    case 'mo-chuong-trinh':
      moChuongTrinh = !moChuongTrinh;
      nav();
      break;
    case 'step':
      setStep(key);
      break;
    case 'prev': case 'next': {
      const index = steps.findIndex(step=>step.key===(session && !session.endedAt ? session.step : previewStep));
      if (action==='next' && session && !session.endedAt && !session.done.includes(session.step)) session.done.push(session.step);
      setStep(steps[index+(action==='next'?1:-1)].key);
      break;
    }
    case 'timer': toggleTimer();break;
    case 'end-meeting': {
      if (!session || session.endedAt) break;
      const conLai = (steps.length-1) - session.done.filter(key=>key!=='close').length;
      /* Tracy chốt 30/11/2026: kết thúc họp là đẩy luôn việc chưa có trên app
         sang bảng CONG_VIEC, hỏi xác nhận trước rồi mới ghi. */
      const chuaLen = window.CARDIY_VIEC_LIVE?.demChuaLenApp?.() ?? 0;
      const hoi = 'Kết thúc cuộc họp và lưu biên bản vào Lịch sử họp?'
        + (conLai>0 ? '\n\nCòn '+conLai+' bước chưa rà soát xong.' : '')
        + (chuaLen>0 ? '\n\nĐồng ý là đẩy '+chuaLen+' việc chưa có trên app lên PHI LONG GROUP, rồi mới chốt biên bản.' : '');
      if (!window.confirm(hoi)) break;
      if (chuaLen>0 && window.CARDIY_VIEC_LIVE?.dayTatCa) {
        window.CARDIY_VIEC_LIVE.dayTatCa().then(kq=>{
          finishMeeting();
          if (kq.hong.length) message('Đã đẩy '+kq.xong+'/'+kq.tong+' việc lên app. CHƯA đẩy được: '
            + kq.hong.map(x=>x.ten+' ('+x.loi+')').join(' · '));
          else if (kq.xong) message('Đã chốt biên bản và đẩy '+kq.xong+' việc lên app PHI LONG GROUP.');
        });
        break;
      }
      finishMeeting();
      break;
    }
    case 'buoi-moi': {
      if (!session || session.endedAt) break;
      const chuaLen = window.CARDIY_VIEC_LIVE?.demChuaLenApp?.() ?? 0;
      const hoi = 'Mở buổi họp mới — xoá sạch nội dung đang có?\n\n'
        + (chuaLen>0 ? 'Trước khi xoá sẽ đẩy '+chuaLen+' việc chưa có trên app lên PHI LONG GROUP.\n' : '')
        + 'XOÁ SẠCH: tin tốt · phản hồi · vấn đề (IDS) · việc cần làm · biên bản · điểm họp.\n'
        + 'GIỮ NGUYÊN: chỉ số, mục tiêu và biên bản cũ trong Lịch sử họp.\n\n'
        + 'Buổi đang chạy sẽ KHÔNG được lưu biên bản — muốn lưu thì bấm Hủy rồi bấm Kết thúc cuộc họp trước.';
      if (!window.confirm(hoi)) break;
      const xoa = (giuViec) => {
        d.good = [];
        d.news = [];
        d.issues = [];
        d.notes = '';
        d.rating = 0;
        d.tasks = giuViec || [];
        newSession('good');
        save();
        window.CARDIY_VIEC_LIVE?.doc?.();
        changeView('meeting');
      };
      if (chuaLen>0 && window.CARDIY_VIEC_LIVE?.dayTatCa) {
        window.CARDIY_VIEC_LIVE.dayTatCa().then(kq=>{
          /* Việc đẩy hỏng thì giữ lại, không xoá mất trắng. */
          xoa(d.tasks.filter(v => !v.daLenApp && v.nguon !== 'app'));
          if (kq.hong.length) message('Đã đẩy '+kq.xong+'/'+kq.tong+' việc lên app, giữ lại '+kq.hong.length+' việc chưa đẩy được: '
            + kq.hong.map(x=>x.ten+' ('+x.loi+')').join(' · '));
          else message('Đã đẩy '+kq.xong+' việc lên app và mở buổi mới từ B1.');
        });
        break;
      }
      xoa([]);
      message('Đã xoá nội dung cũ, mở buổi mới từ B1.');
      break;
    }
    case 'nominate-award': nominateAward(Number(key));break;
    case 'celebrate-award': celebrateAward(Number(key));break;
    case 'add': openEditor(key);break;
    case 'edit': openEditor(key,id);break;
    case 'edit-branch-kpi': openEditor('kpis',id,{},Number(key));break;
    case 'raise': openEditor('issues',null,{title:get('news',id).title});break;
    case 'raise-goal': openEditor('issues',null,{title:get('goals',id).title});break;
    case 'renew':
      openEditor('tasks',id);
      form.elements.namedItem('date').focus();
      break;
    case 'task-from-issue': {
      const issue = get('issues',id);
      openEditor('tasks',null,{title:issue.solution.slice(0,180),branch:issue.branch});
      break;
    }
    case 'raise-kpi': {
      const index = Number(key);
      const branch = periodData().branches[index];
      const kpi = branch && branch.kpis.find(item=>item.id===id);
      if (!kpi) break;
      /* Nút nay có ở cả dòng Đạt nên tiêu đề phải theo đúng trạng thái, không mặc định "chưa đạt" */
      const dat = kpi.actual >= kpi.target;
      openEditor('issues',null,{title:((dat?'Vấn đề từ chỉ số: ':'Chỉ số chưa đạt: ')+kpi.title).slice(0,180),branch:branchNames[index]});
      break;
    }
    case 'rate':
      d.rating = Number(id);
      for (const score of workspace.querySelectorAll('[data-action="rate"]')) {
        const chosen = score===button;
        score.classList.toggle('primary',chosen);
        score.classList.toggle('secondary',!chosen);
        score.setAttribute('aria-pressed',String(chosen));
      }
      save();
      break;
    /* Tuỳ chọn "gửi email tóm tắt" của Simplamo. App không tự gửi thay ai:
       chỉ mở sẵn thư nháp trong hộp thư của người chủ trì để họ bấm Gửi. */
    case 'email-tom-tat': {
      const bb = d.history[d.history.length-1];
      if (!bb) { message('Chưa có biên bản để tóm tắt.'); break; }
      const than = reportText(bb).slice(0,1800);
      window.open('mailto:?subject='+encodeURIComponent('CARDIY · '+reportTitle(bb))+
        '&body='+encodeURIComponent(than),'_blank');
      break;
    }
    case 'view-report': {
      const item = findReport(id);
      /* Tracy chốt 30/11/2026: xem lại biên bản cũ cũng ra đúng phiếu mẫu chuẩn 4DX,
         in được, ký xác nhận được — không còn bản chữ thô cũ. */
      if (window.CARDIY_BIEN_BAN?.inRa) {
        window.CARDIY_BIEN_BAN.inRa(false,item);
        message('Đã mở phiếu biên bản ở tab mới — bấm In để ký xác nhận.');
        break;
      }
      workspace.innerHTML = periodNav()+pageTitle('Biên bản họp',label(item.branch)+' · '+periodDate(item.date,item.period||'week')+' · '+dateText(item.date),'<div class="session-actions"><button class="button secondary" data-view="history">Về lịch sử</button><button class="button primary" data-action="export" data-id="'+id+'">'+icon('download')+'Tải biên bản</button></div>')+panel('Nội dung cuộc họp','','','<pre class="report">'+label(reportText(item))+'</pre>');
      window.scrollTo(0,0);
      break;
    }
    case 'export': {
      const item = findReport(id);
      const phieu = window.CARDIY_BIEN_BAN?.trang;
      const noiDung = phieu ? phieu(item) : reportText(item);
      const url = URL.createObjectURL(phieu
        ? new Blob([noiDung],{type:'text/html;charset=utf-8'})
        : new Blob(['\ufeff',noiDung],{type:'text/plain;charset=utf-8'}));
      const link = document.createElement('a');
      link.href = url;
      link.download = (item.comparison?'Bien-ban-hop-chung-':'Bien-ban-hop-')+(item.period||'week')+'-'+item.date+(phieu?'.html':'.txt');
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      break;
    }
    default: break;
  }
});
render();
