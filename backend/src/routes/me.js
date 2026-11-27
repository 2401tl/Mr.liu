// 用户上下文路由：我的社团 / 申请 / 报名 / 修改资料 / 改密码
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const { query, pool } = require('../db');
const { requireAuth, requireNonGuestWrite } = require('../middleware/auth');
const { clubShape, activityShape } = require('../utils/shape');

const router = express.Router();
router.use(requireAuth, requireNonGuestWrite);

// ---------- 头像上传配置 ----------
const storage = multer.diskStorage({
  destination: path.join(__dirname, '../../uploads/avatars'),
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${req.user.id}_${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (/^image\/(jpeg|png|gif|webp)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('仅支持 jpg/png/gif/webp 图片'));
  },
});

// ---------------- 我的社团 ----------------
// GET /api/me/clubs
router.get('/clubs', async (req, res) => {
  const rows = await query(
    `SELECT c.*, m.role AS my_role, m.join_date AS my_join_date,
            COALESCE(member_stats.member_count, 0) AS member_count
     FROM s_club_member m
     JOIN s_club c ON c.id = m.club_id
     LEFT JOIN (
       SELECT club_id, COUNT(*) AS member_count
       FROM s_club_member
       GROUP BY club_id
     ) member_stats ON member_stats.club_id = c.id
     WHERE m.user_id = ?
     ORDER BY m.join_date DESC`,
    [req.user.id],
  );
  res.json({
    ok: true,
    data: rows.map((c) => ({
      ...clubShape(c, { joined: true }),
      myRole: c.my_role,
      joinDate: c.my_join_date ? String(c.my_join_date).slice(0, 10) : null,
    })),
  });
});

// DELETE /api/me/clubs/:id/leave  退出社团
router.delete('/clubs/:id/leave', async (req, res) => {
  const clubId = Number(req.params.id);
  const r = await query(
    'DELETE FROM s_club_member WHERE club_id = ? AND user_id = ?',
    [clubId, req.user.id],
  );
  if (!r.affectedRows) return res.status(404).json({ ok: false, msg: '你不在该社团中' });

  // 同步入团申请状态：一人一社团只保留一条记录，直接把该条改成"已退出"；
  // 若确实没有申请记录（如种子数据直接成为成员）才补插一条，保证详情页能显示"已退出"
  const app = await query(
    'SELECT id FROM s_club_application WHERE club_id = ? AND user_id = ? LIMIT 1',
    [clubId, req.user.id],
  );
  if (app.length) {
    await query(
      `UPDATE s_club_application SET status = '已退出', reason = NULL, review_time = NOW() WHERE id = ?`,
      [app[0].id],
    );
  } else {
    await query(
      `INSERT INTO s_club_application (club_id, user_id, status, apply_time, review_time)
       VALUES (?, ?, '已退出', NOW(), NOW())`,
      [clubId, req.user.id],
    );
  }

  res.json({ ok: true, msg: '已退出' });
});

// ---------------- 入团申请 ----------------
// GET /api/me/applications
router.get('/applications', async (req, res) => {
  const rows = await query(
    `SELECT a.*, c.name AS club_name, c.icon, c.c1, c.c2
     FROM s_club_application a JOIN s_club c ON c.id = a.club_id
     WHERE a.user_id = ? ORDER BY a.apply_time DESC`,
    [req.user.id],
  );
  res.json({
    ok: true,
    data: rows.map((a) => ({
      id: a.id,
      clubId: a.club_id,
      clubName: a.club_name,
      icon: a.icon,
      c1: a.c1,
      c2: a.c2,
      status: a.status,
      reason: a.reason,
      applyTime: a.apply_time,
      reviewTime: a.review_time,
    })),
  });
});

// POST /api/me/clubs/:id/apply
router.post('/clubs/:id/apply', async (req, res) => {
  const clubId = Number(req.params.id);
  const clubs = await query('SELECT id, recruit FROM s_club WHERE id = ? LIMIT 1', [clubId]);
  if (!clubs.length) return res.status(404).json({ ok: false, msg: '社团不存在' });
  if (!Number(clubs[0].recruit))
    return res.status(400).json({ ok: false, msg: '该社团未开放招新' });

  const already = await query(
    'SELECT id FROM s_club_member WHERE club_id = ? AND user_id = ? LIMIT 1',
    [clubId, req.user.id],
  );
  if (already.length)
    return res.status(400).json({ ok: false, msg: '你已经加入该社团' });

  const pending = await query(
    `SELECT id FROM s_club_application
     WHERE club_id = ? AND user_id = ? AND status = '审核中' LIMIT 1`,
    [clubId, req.user.id],
  );
  if (pending.length)
    return res.status(400).json({ ok: false, msg: '已有待审核的申请，请勿重复提交' });

  const existing = await query(
    'SELECT id FROM s_club_application WHERE club_id = ? AND user_id = ? LIMIT 1',
    [clubId, req.user.id],
  );
  if (existing.length) {
    await query(
      `UPDATE s_club_application
       SET status = '审核中', reason = NULL, review_time = NULL, apply_time = NOW()
       WHERE id = ?`,
      [existing[0].id],
    );
    return res.json({ ok: true, msg: '申请已提交', data: { id: existing[0].id } });
  }

  const r = await query(
    `INSERT INTO s_club_application (club_id, user_id, status, apply_time)
     VALUES (?, ?, '审核中', NOW())`,
    [clubId, req.user.id],
  );
  res.json({ ok: true, msg: '申请已提交', data: { id: r.insertId } });
});

// DELETE /api/me/applications/:id  撤销申请
router.delete('/applications/:id', async (req, res) => {
  const id = Number(req.params.id);
  const r = await query(
    `DELETE FROM s_club_application WHERE id = ? AND user_id = ? AND status = '审核中'`,
    [id, req.user.id],
  );
  if (!r.affectedRows)
    return res.status(404).json({ ok: false, msg: '找不到可撤销的申请' });
  res.json({ ok: true, msg: '已撤销' });
});

// ---------------- 活动报名 ----------------
// GET /api/me/signups
router.get('/signups', async (req, res) => {
  const rows = await query(
    `SELECT s.id AS signup_id, s.signup_time, s.status AS signup_status, a.*
     FROM s_activity_signup s JOIN s_activity a ON a.id = s.activity_id
     WHERE s.user_id = ? ORDER BY s.signup_time DESC`,
    [req.user.id],
  );
  res.json({ ok: true, data: rows.map((a) => activityShape(a, a.signup_status || '待审批')) });
});

// POST /api/me/activities/:id/signup
router.post('/activities/:id/signup', async (req, res) => {
  const aid = Number(req.params.id);
  const acts = await query(
    'SELECT id, club_id, status, limit_count FROM s_activity WHERE id = ? LIMIT 1',
    [aid],
  );
  if (!acts.length) return res.status(404).json({ ok: false, msg: '活动不存在' });
  if (acts[0].status === '已结束')
    return res.status(400).json({ ok: false, msg: '活动已结束' });

  // 报名前校验：必须是该活动所属社团的成员
  const membership = await query(
    'SELECT id FROM s_club_member WHERE club_id = ? AND user_id = ? LIMIT 1',
    [acts[0].club_id, req.user.id],
  );
  if (!membership.length) {
    const club = await query('SELECT name FROM s_club WHERE id = ? LIMIT 1', [
      acts[0].club_id,
    ]);
    const clubName = club.length ? club[0].name : '该社团';
    return res
      .status(403)
      .json({ ok: false, msg: `请先加入「${clubName}」后再报名` });
  }

  const cnt = await query(
    "SELECT COUNT(*) AS c FROM s_activity_signup WHERE activity_id = ? AND status = '已通过'",
    [aid],
  );
  if (Number(cnt[0].c) >= Number(acts[0].limit_count))
    return res.status(400).json({ ok: false, msg: '报名人数已满' });

  const dup = await query(
    'SELECT id, status FROM s_activity_signup WHERE activity_id = ? AND user_id = ? LIMIT 1',
    [aid, req.user.id],
  );
  if (dup.length) {
    if (dup[0].status === '已驳回') {
      await query(
        "UPDATE s_activity_signup SET status = '待审批', signup_time = NOW() WHERE id = ?",
        [dup[0].id],
      );
      return res.json({ ok: true, msg: '已重新提交报名，等待审批' });
    }
    return res.status(400).json({ ok: false, msg: '已报名过该活动' });
  }

  await query(
    "INSERT INTO s_activity_signup (activity_id, user_id, signup_time, status) VALUES (?, ?, NOW(), '待审批')",
    [aid, req.user.id],
  );
  res.json({ ok: true, msg: '报名成功' });
});

// DELETE /api/me/activities/:id/signup
router.delete('/activities/:id/signup', async (req, res) => {
  const aid = Number(req.params.id);
  const r = await query(
    'DELETE FROM s_activity_signup WHERE activity_id = ? AND user_id = ?',
    [aid, req.user.id],
  );
  if (!r.affectedRows) return res.status(404).json({ ok: false, msg: '未找到报名记录' });
  res.json({ ok: true, msg: '已取消报名' });
});

// ---------------- 个人资料 ----------------
// PUT /api/me/profile  body: { realName?, college?, phone? }
router.put('/profile', async (req, res) => {
  const { realName, college, phone } = req.body || {};
  const fields = [];
  const params = [];
  if (realName !== undefined) {
    fields.push('real_name = ?');
    params.push(realName);
  }
  if (college !== undefined) {
    fields.push('college = ?');
    params.push(college);
  }
  if (phone !== undefined) {
    fields.push('phone = ?');
    params.push(phone);
  }
  if (!fields.length) return res.status(400).json({ ok: false, msg: '没有需要修改的字段' });
  params.push(req.user.id);
  await query(`UPDATE s_user SET ${fields.join(', ')} WHERE id = ?`, params);
  const u = await query(
    `SELECT id, username, real_name, student_id, phone, college, role FROM s_user WHERE id = ?`,
    [req.user.id],
  );
  const row = u[0];
  // 与 GET /auth/me 保持一致：返回 camelCase，前端 store.user 可直接覆盖
  res.json({
    ok: true,
    msg: '已保存',
    data: {
      id: row.id,
      username: row.username,
      realName: row.real_name,
      studentId: row.student_id,
      phone: row.phone,
      college: row.college,
      role: row.role,
    },
  });
});

// PUT /api/me/password  body: { oldPassword, newPassword }
router.put('/password', async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword)
    return res.status(400).json({ ok: false, msg: '原密码和新密码均必填' });
  if (newPassword.length < 6)
    return res.status(400).json({ ok: false, msg: '新密码至少 6 位' });

  const rows = await query('SELECT password FROM s_user WHERE id = ?', [req.user.id]);
  const ok = await bcrypt.compare(oldPassword, rows[0].password);
  if (!ok) return res.status(401).json({ ok: false, msg: '原密码不正确' });

  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE s_user SET password = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ ok: true, msg: '密码已更新' });
});

// POST /api/me/avatar  上传头像（multipart/form-data，字段名 avatar）
router.post('/avatar', upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ ok: false, msg: '请选择图片文件' });
  const url = `/uploads/avatars/${req.file.filename}`;
  await query('UPDATE s_user SET avatar = ? WHERE id = ?', [url, req.user.id]);
  res.json({ ok: true, msg: '头像已更新', data: { avatar: url } });
});

module.exports = router;
