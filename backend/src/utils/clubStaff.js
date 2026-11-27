// 社长 / 指导老师：按姓名查找或创建用户，并登记为社团成员
// 供数据迁移脚本与「新建社团」接口共用
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('../db');

function genPhone() {
  const prefixes = ['130', '131', '132', '133', '135', '136', '137', '138', '139',
    '150', '151', '152', '155', '156', '157', '158', '159', '170', '176', '177',
    '178', '180', '181', '182', '185', '186', '187', '188', '189'];
  const p = prefixes[Math.floor(Math.random() * prefixes.length)];
  let rest = '';
  for (let i = 0; i < 8; i++) rest += Math.floor(Math.random() * 10);
  return p + rest;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// 下一个学生学号（沿用 20241531XXXX 数字块，取现有纯数字学号最大值 +1）
async function nextStudentId() {
  const rows = await query(
    "SELECT MAX(CAST(student_id AS UNSIGNED)) AS m FROM s_user WHERE student_id REGEXP '^[0-9]+$'"
  );
  const max = Number(rows[0] && rows[0].m) || 202415310151;
  return String(max + 1).padStart(12, '0');
}

// 下一个教工工号（JS 前缀，取现有 JS 工号最大序号 +1）
async function nextStaffId() {
  const rows = await query(
    "SELECT MAX(CAST(SUBSTRING(student_id, 3) AS UNSIGNED)) AS m FROM s_user WHERE student_id LIKE 'JS%'"
  );
  const max = Number(rows[0] && rows[0].m) || 0;
  return 'JS' + String(max + 1).padStart(4, '0');
}

async function uniqueInsert({ realName, password, studentId, phone, college }) {
  // 学号/工号或用户名若冲突则顺延，最多重试 20 次
  let sid = studentId;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const r = await query(
        `INSERT INTO s_user (username, password, real_name, student_id, phone, college, role, status)
         VALUES (?, ?, ?, ?, ?, ?, 'student', 1)`,
        [sid, password, realName, sid, phone, college]
      );
      return r.insertId;
    } catch (e) {
      if (e && e.code === 'ER_DUP_ENTRY') {
        if (String(sid).startsWith('JS')) sid = await nextStaffId();
        else sid = await nextStudentId();
        continue;
      }
      throw e;
    }
  }
  throw new Error('生成唯一账号失败：' + realName);
}

// 按姓名查找用户，找不到则创建（kind: 'leader' | 'teacher'）
async function ensureUserByName(name, { kind = 'leader', dept = null } = {}) {
  const trimmed = (name || '').toString().trim();
  if (!trimmed || trimmed.length < 2) return null; // 跳过明显脏数据（如 "1"）
  const found = await query('SELECT id FROM s_user WHERE real_name = ? LIMIT 1', [trimmed]);
  if (found.length) return found[0].id;
  // 自动创建的社长/教师账号只用于成员关系，不提供可预测的公开登录密码。
  const password = await bcrypt.hash(crypto.randomBytes(24).toString('base64url'), 10);
  const studentId = kind === 'teacher' ? await nextStaffId() : await nextStudentId();
  return uniqueInsert({
    realName: trimmed,
    password,
    studentId,
    phone: genPhone(),
    college: (dept || '').toString().trim() || null,
  });
}

// 幂等写入成员：无则插入，有且为普通成员则提升为指定角色
async function ensureMemberRow(clubId, userId, role) {
  if (!clubId || !userId) return;
  const ex = await query(
    'SELECT id, role FROM s_club_member WHERE club_id = ? AND user_id = ? LIMIT 1',
    [clubId, userId]
  );
  if (ex.length) {
    if (ex[0].role !== role && (ex[0].role === '成员' || !ex[0].role)) {
      await query('UPDATE s_club_member SET role = ? WHERE id = ?', [role, ex[0].id]);
    }
    return;
  }
  await query(
    'INSERT INTO s_club_member (club_id, user_id, role, join_date) VALUES (?, ?, ?, ?)',
    [clubId, userId, role, today()]
  );
}

// 把某位姓名登记为该社团指定角色的成员
async function attachStaffAsMember(clubId, name, role, { kind = 'leader', dept = null } = {}) {
  const userId = await ensureUserByName(name, { kind, dept });
  if (!userId) return null;
  await ensureMemberRow(clubId, userId, role);
  return userId;
}

module.exports = { ensureUserByName, ensureMemberRow, attachStaffAsMember, genPhone };
