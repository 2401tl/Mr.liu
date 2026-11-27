// 管理员端接口（全部要求 requireAdmin）
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { query } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { attachStaffAsMember } = require('../utils/clubStaff');

router.use(requireAuth, requireAdmin);

// ---------- 社团封面上传配置 ----------
const CLUB_DIR = path.join(__dirname, '../../uploads/clubs');
fs.mkdirSync(CLUB_DIR, { recursive: true });
const clubCoverStorage = multer.diskStorage({
  destination: CLUB_DIR,
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `club_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});
const uploadClubCover = multer({
  storage: clubCoverStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (/^image\/(jpeg|png|gif|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('仅支持 jpg/png/gif/webp 图片'));
  },
});

// 活动状态：DB 中文 → 前端 tag class
const STATUS_KEY = { 报名中: 'signup', 进行中: 'ongoing', 未开始: 'upcoming', 已结束: 'ended' };

function fmtDate(d) {
  if (!d) return '';
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  return String(d).slice(0, 10);
}
// 本地时间格式化为 YYYY/MM/DD（可选带时分秒）
function fmtSlash(d, withTime = false) {
  if (!d) return null;
  const dt = d instanceof Date ? d : new Date(d);
  if (Number.isNaN(dt.getTime())) return String(d);
  const p = (n) => String(n).padStart(2, '0');
  const date = `${dt.getFullYear()}/${p(dt.getMonth() + 1)}/${p(dt.getDate())}`;
  return withTime
    ? `${date} ${p(dt.getHours())}:${p(dt.getMinutes())}:${p(dt.getSeconds())}`
    : date;
}
function maskPhone(p) {
  if (!p) return '';
  const s = String(p);
  if (s.length < 7) return s;
  return s.slice(0, 3) + '****' + s.slice(-4);
}

// ---------------- 数据概览 ----------------
// GET /api/admin/dashboard?range=本月|近半年|本年|全部
router.get('/dashboard', async (req, res) => {
  const range = req.query.range || '近半年';
  const [[userRow], [clubRow], [actRow], [pendRow]] = await Promise.all([
    query('SELECT COUNT(*) AS c FROM s_user'),
    query('SELECT COUNT(*) AS c FROM s_club'),
    query('SELECT COUNT(*) AS c FROM s_activity'),
    query("SELECT COUNT(*) AS c FROM s_club_application WHERE status = '审核中'"),
  ]);

  // 分类分布（固定 5 类）
  const CATS = ['学术科技', '文化艺术', '体育竞技', '志愿公益', '创新创业'];
  const catRows = await query('SELECT category, COUNT(*) AS c FROM s_club GROUP BY category');
  const catMap = Object.fromEntries(catRows.map((r) => [r.category, r.c]));
  const category = { labels: CATS, counts: CATS.map((c) => catMap[c] || 0) };

  // 趋势：本月按 4 周；近半年取最近 6 个自然月；本年从 1 月开始；全部显示近 12 月。
  const now = new Date();
  const isCurrentMonth = range === '本月';
  let labels = [];
  let keys = [];
  let rangeStart;
  let rangeEnd;

  if (isCurrentMonth) {
    rangeStart = new Date(now.getFullYear(), now.getMonth(), 1);
    rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    labels = ['第1周', '第2周', '第3周', '第4周'];
    keys = labels.map((_, index) => {
      const start = new Date(rangeStart);
      start.setDate(start.getDate() + index * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      return [start, end > rangeEnd ? rangeEnd : end];
    });
  } else {
    const monthCount =
      range === '近半年'
        ? 6
        : range === '本年'
          ? now.getMonth() + 1
          : 12;
    const startMonth = range === '本年' ? 0 : now.getMonth() - monthCount + 1;
    rangeStart = new Date(now.getFullYear(), startMonth, 1);
    rangeEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    for (let i = 0; i < monthCount; i++) {
      const d = new Date(rangeStart.getFullYear(), rangeStart.getMonth() + i, 1);
      labels.push(`${d.getMonth() + 1}月`);
      keys.push(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      );
    }
  }

  let members;
  let acts;
  if (isCurrentMonth) {
    const weekSelect = keys
      .map(
        (_, index) =>
          `SUM(COALESCE(join_date, CURDATE()) >= ? AND COALESCE(join_date, CURDATE()) < ?) AS w${index}`,
      )
      .join(', ');
    const actWeekSelect = keys
      .map(
        (_, index) =>
          `SUM(created_at >= ? AND created_at < ?) AS w${index}`,
      )
      .join(', ');
    const bucketParams = keys.flat();
    const [memberWeeks, actWeeks] = await Promise.all([
      query(
        `SELECT ${weekSelect}
         FROM s_club_member
         WHERE (join_date >= ? AND join_date < ?) OR join_date IS NULL`,
        [...bucketParams, rangeStart, rangeEnd],
      ),
      query(
        `SELECT ${actWeekSelect}
         FROM s_activity
         WHERE created_at >= ? AND created_at < ?`,
        [...bucketParams, rangeStart, rangeEnd],
      ),
    ]);
    members = keys.map((_, index) => Number(memberWeeks[0]?.[`w${index}`] || 0));
    acts = keys.map((_, index) => Number(actWeeks[0]?.[`w${index}`] || 0));
  } else {
    const [memberTrend, actTrend] = await Promise.all([
      query(
        `SELECT DATE_FORMAT(COALESCE(join_date, CURDATE()), '%Y-%m') AS m, COUNT(*) AS c
         FROM s_club_member
         WHERE (join_date >= ? AND join_date < ?) OR join_date IS NULL
         GROUP BY m`,
        [rangeStart, rangeEnd],
      ),
      query(
        `SELECT DATE_FORMAT(created_at, '%Y-%m') AS m, COUNT(*) AS c
         FROM s_activity
         WHERE created_at >= ? AND created_at < ?
         GROUP BY m`,
        [rangeStart, rangeEnd],
      ),
    ]);
    const mMap = Object.fromEntries(memberTrend.map((r) => [r.m, r.c]));
    const aMap = Object.fromEntries(actTrend.map((r) => [r.m, r.c]));
    members = keys.map((key) => Number(mMap[key] || 0));
    acts = keys.map((key) => Number(aMap[key] || 0));
  }

  const trend = { labels, members, acts };

  // 近期活动（最新 6 条）
  const recent = await query(
    `SELECT a.id, a.title AS name, c.name AS club,
            CONCAT(a.month, '-', a.day) AS date,
            COALESCE(s.signed, 0) AS signed,
            a.limit_count AS \`limit\`, a.status
     FROM s_activity a
     JOIN s_club c ON c.id = a.club_id
     LEFT JOIN (
       SELECT activity_id, COUNT(*) AS signed
       FROM s_activity_signup
       GROUP BY activity_id
     ) s ON s.activity_id = a.id
     ORDER BY a.id DESC LIMIT 6`,
  );
  const activities = recent.map((r) => ({
    id: r.id,
    name: r.name,
    club: r.club,
    date: r.date,
    signed: r.signed,
    limit: r.limit,
    status: r.status,
    statusKey: STATUS_KEY[r.status] || 'signup',
  }));

  res.json({
    ok: true,
    data: {
      stats: {
        users: userRow.c,
        clubs: clubRow.c,
        activities: actRow.c,
        pending: pendRow.c,
      },
      category,
      trend,
      activities,
    },
  });
});

// ---------------- 用户管理 ----------------
// GET /api/admin/users?kw=&role=&status=on|off
router.get('/users', async (req, res) => {
  const { kw, role, status } = req.query;
  let sql = `SELECT id, username, real_name, student_id, phone, role, status, created_at
             FROM s_user WHERE 1=1`;
  const params = [];
  if (kw) {
    sql += ' AND (real_name LIKE ? OR student_id LIKE ? OR username LIKE ?)';
    const like = `%${kw}%`;
    params.push(like, like, like);
  }
  if (role === 'admin' || role === 'student') {
    sql += ' AND role = ?';
    params.push(role);
  }
  if (status === 'on') sql += ' AND status = 1';
  if (status === 'off') sql += ' AND status = 0';
  sql += ' ORDER BY id ASC';
  const rows = await query(sql, params);
  res.json({
    ok: true,
    data: rows.map((u) => ({
      id: u.id,
      username: u.username,
      name: u.real_name,
      no: u.student_id || '',
      role: u.role === 'admin' ? '管理员' : '学生',
      phone: maskPhone(u.phone),
      date: fmtDate(u.created_at),
      enabled: u.status === 1,
    })),
  });
});

// PUT /api/admin/users/:id/status  body: { enabled: true|false }
router.put('/users/:id/status', async (req, res) => {
  const id = Number(req.params.id);
  const enabled = !!req.body?.enabled;
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  if (id === 1) return res.status(400).json({ ok: false, msg: '内置管理员不可禁用' });
  if (id === req.user.id)
    return res.status(400).json({ ok: false, msg: '不能修改自己的状态' });
  await query('UPDATE s_user SET status = ? WHERE id = ?', [enabled ? 1 : 0, id]);
  res.json({ ok: true, msg: enabled ? '已启用' : '已禁用' });
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  if (id === 1) return res.status(400).json({ ok: false, msg: '内置管理员不可删除' });
  if (id === req.user.id) return res.status(400).json({ ok: false, msg: '不能删除自己' });
  await query('DELETE FROM s_user WHERE id = ?', [id]);
  res.json({ ok: true, msg: '已删除' });
});

// ---------------- 社团管理 ----------------
// GET /api/admin/clubs
router.get('/clubs', async (req, res) => {
  const rows = await query(
    `SELECT c.id, c.name, c.category AS cat, c.leader AS owner, c.found_date AS date,
            c.member_limit AS memberLimit, c.recruit,
            COALESCE(m.members, 0) AS members,
            COALESCE(ap.pending, 0) AS pending
     FROM s_club c
     LEFT JOIN (
       SELECT club_id, COUNT(*) AS members
       FROM s_club_member
       GROUP BY club_id
     ) m ON m.club_id = c.id
     LEFT JOIN (
       SELECT club_id, COUNT(*) AS pending
       FROM s_club_application
       WHERE status = '审核中'
       GROUP BY club_id
     ) ap ON ap.club_id = c.id
     ORDER BY c.id ASC`,
  );
  res.json({
    ok: true,
    data: rows.map((c) => ({
      id: c.id,
      name: c.name,
      cat: c.cat,
      owner: c.owner || '—',
      members: c.members,
      memberLimit: c.memberLimit,
      date: c.date || fmtDate(c.found_date),
      pending: c.pending,
      recruit: !!c.recruit,
      status: '已通过',
      statusKey: 'approved',
    })),
  });
});

// POST /api/admin/clubs  新建社团
router.post('/clubs', async (req, res) => {
  const b = req.body || {};
  const name = (b.name || '').toString().trim();
  const category = (b.category || '').toString().trim();
  if (!name) return res.status(400).json({ ok: false, msg: '社团名称不能为空' });
  if (name.length > 100) return res.status(400).json({ ok: false, msg: '社团名称过长' });
  const CATS = ['学术科技', '体育竞技', '文化艺术', '志愿公益', '创新创业'];
  if (!CATS.includes(category))
    return res.status(400).json({ ok: false, msg: '分类必须为：' + CATS.join('/') });
  const dup = await query('SELECT id FROM s_club WHERE name = ? LIMIT 1', [name]);
  if (dup.length) return res.status(400).json({ ok: false, msg: '该社团名称已存在' });

  if (b.memberLimit === undefined || b.memberLimit === null || b.memberLimit === '')
    return res.status(400).json({ ok: false, msg: '请填写人数上限' });
  const memberLimit = Number(b.memberLimit);
  if (!Number.isInteger(memberLimit) || memberLimit < 1 || memberLimit > 5000)
    return res.status(400).json({ ok: false, msg: '人数上限需在 1~5000 之间' });

  const icon = (b.icon || 'fa-users').toString().trim();
  const c1 = (b.c1 || '#6366f1').toString().trim();
  const c2 = (b.c2 || '#4f46e5').toString().trim();
  const cover = (b.cover || '').toString().trim() || null;
  const dept = (b.dept || '').toString().trim();
  const leader = (b.leader || '').toString().trim();
  const teacher = (b.teacher || '').toString().trim();
  if (!dept) return res.status(400).json({ ok: false, msg: '请选择挂靠单位' });
  if (!leader) return res.status(400).json({ ok: false, msg: '请填写社长' });
  if (!teacher) return res.status(400).json({ ok: false, msg: '请填写指导老师' });
  const brief = (b.brief || '').toString().trim() || null;
  const intro = b.intro ? String(b.intro) : null;
  const recruit = (b.recruit === false || b.recruit === 0) ? 0 : 1;
  const foundDate = (b.foundDate || '').toString().trim();
  if (!foundDate)
    return res.status(400).json({ ok: false, msg: '请填写成立月份' });
  if (!/^\d{4}-\d{2}$/.test(foundDate))
    return res.status(400).json({ ok: false, msg: '成立月份格式应为 YYYY-MM' });

  const r = await query(
    `INSERT INTO s_club (name, category, icon, c1, c2, cover, dept, leader, teacher,
                         brief, intro, member_limit, recruit, found_date)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [name, category, icon, c1, c2, cover, dept, leader, teacher, brief, intro, memberLimit, recruit, foundDate]
  );
  const clubId = r.insertId;

  const tags = (Array.isArray(b.tags) ? b.tags : [])
    .map((x) => String(x).trim()).filter(Boolean).slice(0, 10);
  if (tags.length) {
    await query(
      `INSERT INTO s_club_tag (club_id, tag) VALUES ${tags.map(() => '(?, ?)').join(', ')}`,
      tags.flatMap((t) => [clubId, t])
    );
  }
  const reqs = (Array.isArray(b.requirements) ? b.requirements : [])
    .map((x) => String(x).trim()).filter(Boolean).slice(0, 10);
  if (reqs.length) {
    await query(
      `INSERT INTO s_club_requirement (club_id, requirement) VALUES ${reqs.map(() => '(?, ?)').join(', ')}`,
      reqs.flatMap((t) => [clubId, t])
    );
  }

  // 社长 / 指导老师登记为成员，使其纳入主要成员与人数统计
  try {
    await attachStaffAsMember(clubId, leader, '社长', { kind: 'leader', dept });
    await attachStaffAsMember(clubId, teacher, '指导老师', { kind: 'teacher', dept });
  } catch (e) {
    console.error('登记社长/指导老师为成员失败:', e && e.message);
  }

  res.json({ ok: true, msg: '社团已创建', data: { id: clubId, name } });
});

// POST /api/admin/upload/cover  (multipart field: image)
router.post('/upload/cover', uploadClubCover.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, msg: '请选择图片文件' });
  const url = `/uploads/clubs/${req.file.filename}`;
  res.json({ ok: true, msg: '封面已上传', data: { url } });
});

// DELETE /api/admin/clubs/:id
router.delete('/clubs/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  await query('DELETE FROM s_club WHERE id = ?', [id]);
  res.json({ ok: true, msg: '已删除社团及其关联数据' });
});

// ---------------- 入团申请审批 ----------------
// GET /api/admin/applications?status=审核中|已通过|已驳回
router.get('/applications', async (req, res) => {
  const st = req.query.status;
  let sql = `SELECT ap.id, ap.status, ap.reason, ap.apply_time, ap.review_time,
                    c.name AS clubName, c.category AS clubCat,
                    u.real_name AS applicant, u.student_id AS applicantNo
             FROM s_club_application ap
             JOIN s_club c ON c.id = ap.club_id
             JOIN s_user u ON u.id = ap.user_id`;
  const params = [];
  if (st === '审核中' || st === '已通过' || st === '已驳回' || st === '已退出') {
    sql += ' WHERE ap.status = ?';
    params.push(st);
  }
  sql += ' ORDER BY ap.apply_time DESC';
  const rows = await query(sql, params);
  const KEY = { 审核中: 'pending', 已通过: 'approved', 已驳回: 'rejected', 已退出: 'left' };
  res.json({
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      applicant: r.applicant,
      applicantNo: r.applicantNo || '',
      clubName: r.clubName,
      clubCat: r.clubCat,
      applyTime: fmtDate(r.apply_time),
      reviewTime: fmtDate(r.review_time),
      reason: r.reason || '',
      status: r.status,
      statusKey: KEY[r.status] || 'pending',
    })),
  });
});

// POST /api/admin/applications/:id/review  body: { action:'approve'|'reject', reason? }
router.post('/applications/:id/review', async (req, res) => {
  const id = Number(req.params.id);
  const { action, reason } = req.body || {};
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  if (action !== 'approve' && action !== 'reject')
    return res.status(400).json({ ok: false, msg: 'action 必须是 approve 或 reject' });

  const rows = await query(
    `SELECT id, club_id, user_id, status FROM s_club_application WHERE id = ?`,
    [id],
  );
  if (!rows.length) return res.status(404).json({ ok: false, msg: '申请不存在' });
  const ap = rows[0];
  if (ap.status !== '审核中')
    return res.status(400).json({ ok: false, msg: '该申请已处理，无法重复操作' });

  if (action === 'approve') {
    await query(
      `UPDATE s_club_application SET status = '已通过', review_time = NOW(), reason = NULL
       WHERE id = ?`,
      [id],
    );
    // 加入成员（若已存在则忽略）
    try {
      await query(
        `INSERT INTO s_club_member (club_id, user_id, role, join_date)
         VALUES (?, ?, '成员', CURDATE())`,
        [ap.club_id, ap.user_id],
      );
    } catch (e) {
      if (e.code !== 'ER_DUP_ENTRY') throw e;
    }
    return res.json({ ok: true, msg: '已通过，学生已加入社团' });
  }

  await query(
    `UPDATE s_club_application SET status = '已驳回', review_time = NOW(), reason = ?
     WHERE id = ?`,
    [reason || '不符合招新要求', id],
  );
  res.json({ ok: true, msg: '已驳回' });
});

// ---------------- 活动管理 ----------------
// GET /api/admin/activities?kw=
router.get('/activities', async (req, res) => {
  const kw = (req.query.kw || '').toString().trim();
  let sql = `SELECT a.id, a.title AS name, c.name AS club,
                    CONCAT(a.month, '-', a.day) AS date,
                    COALESCE(s.signed, 0) AS signed,
                    COALESCE(s.pending, 0) AS pending,
                    a.limit_count AS \`limit\`, a.status
             FROM s_activity a
             JOIN s_club c ON c.id = a.club_id
             LEFT JOIN (
               SELECT activity_id,
                      COUNT(*) AS signed,
                      SUM(status = '待审批') AS pending
               FROM s_activity_signup
               GROUP BY activity_id
             ) s ON s.activity_id = a.id`;
  const params = [];
  if (kw) {
    sql += ' WHERE a.title LIKE ? OR c.name LIKE ?';
    const like = `%${kw}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY a.id DESC';
  const rows = await query(sql, params);
  res.json({
    ok: true,
    data: rows.map((r) => ({
      id: r.id,
      name: r.name,
      club: r.club,
      date: r.date,
      signed: r.signed,
      pending: Number(r.pending),
      limit: r.limit,
      status: r.status,
      statusKey: STATUS_KEY[r.status] || 'signup',
    })),
  });
});

// GET /api/admin/activities/:id  活动详情 + 报名学生列表
router.get('/activities/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  const rows = await query(
    `SELECT a.id, a.title, a.place, a.description, a.month, a.day,
            a.status, a.limit_count, a.created_at,
            c.name AS club_name, c.id AS club_id
     FROM s_activity a JOIN s_club c ON c.id = a.club_id
     WHERE a.id = ? LIMIT 1`,
    [id],
  );
  if (!rows.length) return res.status(404).json({ ok: false, msg: '活动不存在' });
  const a = rows[0];

  const signups = await query(
    `SELECT u.real_name, u.student_id, u.phone, s.signup_time, s.status, s.id AS signup_id
     FROM s_activity_signup s JOIN s_user u ON u.id = s.user_id
     WHERE s.activity_id = ? ORDER BY s.signup_time DESC`,
    [id],
  );

  res.json({
    ok: true,
    data: {
      id: a.id,
      title: a.title,
      place: a.place,
      description: a.description,
      date: `${a.month}-${a.day}`,
      status: a.status,
      statusKey: STATUS_KEY[a.status] || 'signup',
      limit: a.limit_count,
      signed: signups.filter((s) => s.status === '已通过').length,
      pending: signups.filter((s) => s.status === '待审批').length,
      clubName: a.club_name,
      clubId: a.club_id,
      createdAt: fmtSlash(a.created_at),
      signups: signups.map((s) => ({
        signupId: s.signup_id,
        name: s.real_name || '—',
        studentId: s.student_id || '—',
        phone: s.phone ? s.phone.slice(0, 3) + '****' + s.phone.slice(-4) : '—',
        time: fmtSlash(s.signup_time) || '—',
        status: s.status,
      })),
    },
  });
});

// POST /api/admin/activities  新建活动
router.post('/activities', async (req, res) => {
  const b = req.body || {};
  const clubId = Number(b.clubId);
  const title = (b.title || '').toString().trim();
  const place = (b.place || '').toString().trim() || null;
  const description = (b.description || '').toString().trim() || null;
  const month = (b.month || '').toString().trim();
  const day = (b.day || '').toString().trim();
  const status = (b.status || '报名中').toString().trim();
  const limit = Number(b.limit) || 50;

  if (!Number.isInteger(clubId) || clubId <= 0)
    return res.status(400).json({ ok: false, msg: '请选择所属社团' });
  const club = await query('SELECT id FROM s_club WHERE id = ? LIMIT 1', [clubId]);
  if (!club.length) return res.status(400).json({ ok: false, msg: '所属社团不存在' });
  if (!title) return res.status(400).json({ ok: false, msg: '活动标题不能为空' });
  if (title.length > 200) return res.status(400).json({ ok: false, msg: '活动标题过长' });
  if (!/^\d{1,2}$/.test(month) || Number(month) < 1 || Number(month) > 12)
    return res.status(400).json({ ok: false, msg: '月份应为 1~12' });
  if (!/^\d{1,2}$/.test(day) || Number(day) < 1 || Number(day) > 31)
    return res.status(400).json({ ok: false, msg: '日期应为 1~31' });
  const STATUSES = ['报名中', '进行中', '未开始', '已结束'];
  if (!STATUSES.includes(status))
    return res.status(400).json({ ok: false, msg: '状态必须为：' + STATUSES.join('/') });
  if (limit < 1 || limit > 5000)
    return res.status(400).json({ ok: false, msg: '人数上限需在 1~5000 之间' });

  const r = await query(
    `INSERT INTO s_activity (club_id, title, place, description, month, day, status, limit_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [clubId, title, place, description, month, day, status, limit]
  );
  res.json({ ok: true, msg: '活动已创建', data: { id: r.insertId, title } });
});

// DELETE /api/admin/activities/:id
router.delete('/activities/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  await query('DELETE FROM s_activity WHERE id = ?', [id]);
  res.json({ ok: true, msg: '已删除活动及其报名记录' });
});

// POST /api/admin/signups/:id/review  body: { action: 'approve'|'reject' }
router.post('/signups/:id/review', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ ok: false, msg: '无效 id' });
  const { action } = req.body || {};
  if (!['approve', 'reject'].includes(action))
    return res.status(400).json({ ok: false, msg: 'action 必须为 approve 或 reject' });

  const rows = await query('SELECT id, status FROM s_activity_signup WHERE id = ? LIMIT 1', [id]);
  if (!rows.length) return res.status(404).json({ ok: false, msg: '报名记录不存在' });
  if (rows[0].status !== '待审批')
    return res.status(400).json({ ok: false, msg: '该报名已被处理' });

  const newStatus = action === 'approve' ? '已通过' : '已驳回';
  await query('UPDATE s_activity_signup SET status = ? WHERE id = ?', [newStatus, id]);
  res.json({ ok: true, msg: action === 'approve' ? '已通过' : '已驳回', data: { status: newStatus } });
});

module.exports = router;
