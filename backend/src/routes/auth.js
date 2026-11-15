// 认证路由: 注册 / 登录 / 当前用户
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
// body: { studentId, password, realName, college?, phone?, role?, username? }
// 学生：username 可省略，会自动等于 studentId（用学号登录）
router.post('/register', async (req, res) => {
  try {
    let { username, password, realName, studentId, college, phone, role } =
      req.body || {};
    role = role === 'admin' ? 'admin' : 'student';

    // 学号规范化
    const sid = (studentId || '').trim();
    // 学生必须以学号做账号；username 未填时 = 学号
    if (!username || !String(username).trim()) username = sid;
    username = String(username).trim();

    // 基础校验
    if (!username)
      return res.status(400).json({ ok: false, msg: '请填写学号' });
    if (!password || !realName)
      return res
        .status(400)
        .json({ ok: false, msg: '姓名、密码为必填项' });
    if (role === 'student' && !sid)
      return res.status(400).json({ ok: false, msg: '请填写学号' });
    if (username.length < 4 || username.length > 20)
      return res
        .status(400)
        .json({ ok: false, msg: '账号长度需 4-20 字符' });
    if (password.length < 6)
      return res
        .status(400)
        .json({ ok: false, msg: '密码至少 6 位' });

    const hash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO s_user
        (username, password, real_name, student_id, phone, college, role, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        username,
        hash,
        realName,
        sid || null,
        phone || null,
        college || null,
        role,
      ],
    );

    return res.json({
      ok: true,
      msg: '注册成功',
      data: { id: result.insertId, username, realName },
    });
  } catch (e) {
    // MySQL 唯一键冲突
    if (e.code === 'ER_DUP_ENTRY') {
      const m = (e.sqlMessage || '').toLowerCase();
      // 学生注册时 username 会自动 = 学号，所以两种冲突都视作"学号已占用"
      let msg = '账号已存在';
      if (m.includes('student_id') || m.includes('uk_student_id'))
        msg = '该学号已被注册';
      else if (m.includes('username'))
        msg = /for key '.*username'/i.test(e.sqlMessage || '')
          ? '该学号（账号）已被注册'
          : '账号已存在';
      return res.status(409).json({ ok: false, msg });
    }
    console.error('[register]', e);
    return res.status(500).json({ ok: false, msg: '服务器内部错误' });
  }
});

// POST /api/auth/login
// body: { username, password } — username 可以是账号或学号（同一字段接受两种输入）
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const account = (username || '').trim();
    if (!account || !password)
      return res
        .status(400)
        .json({ ok: false, msg: '请输入账号/学号和密码' });

    const rows = await query(
      `SELECT id, username, password, real_name, student_id, phone, college, role, status, avatar
       FROM s_user WHERE username = ? OR student_id = ? LIMIT 1`,
      [account, account],
    );
    if (!rows.length)
      return res.status(401).json({ ok: false, msg: '用户名或密码错误' });

    const user = rows[0];
    if (Number(user.status) === 0)
      return res.status(403).json({ ok: false, msg: '账号已被禁用' });

    const passOk = await bcrypt.compare(password, user.password);
    if (!passOk)
      return res.status(401).json({ ok: false, msg: '用户名或密码错误' });

    const payload = {
      id: user.id,
      username: user.username,
      realName: user.real_name,
      role: user.role,
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });

    return res.json({
      ok: true,
      msg: '登录成功',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          realName: user.real_name,
          studentId: user.student_id,
          phone: user.phone,
          college: user.college,
          avatar: user.avatar,
          role: user.role,
        },
      },
    });
  } catch (e) {
    console.error('[login]', e);
    return res.status(500).json({ ok: false, msg: '服务器内部错误' });
  }
});

// GET /api/auth/me  (需带 Bearer)
router.get('/me', requireAuth, async (req, res) => {
  const rows = await query(
    `SELECT id, username, real_name, student_id, phone, college, role, created_at, avatar
     FROM s_user WHERE id = ? LIMIT 1`,
    [req.user.id],
  );
  if (!rows.length) return res.status(404).json({ ok: false, msg: '用户不存在' });
  const u = rows[0];
  return res.json({
    ok: true,
    data: {
      id: u.id,
      username: u.username,
      realName: u.real_name,
      studentId: u.student_id,
      phone: u.phone,
      college: u.college,
      avatar: u.avatar,
      role: u.role,
      createdAt: u.created_at,
    },
  });
});

module.exports = router;
