// 活动路由
const express = require('express');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const { activityShape } = require('../utils/shape');

const router = express.Router();

function softAuth(req) {
  const h = req.headers['authorization'] || '';
  const t = h.startsWith('Bearer ') ? h.slice(7).trim() : null;
  if (!t) return null;
  try {
    return jwt.verify(t, process.env.JWT_SECRET).id || null;
  } catch {
    return null;
  }
}

// GET /api/activities?status=&club_id=
router.get('/', async (req, res) => {
  const { status, club_id } = req.query;
  let sql = `
    SELECT a.id, a.club_id, a.title, a.place, a.description,
           a.month, a.day, a.status, a.limit_count,
           c.name AS club_name, c.icon AS club_icon, c.c1, c.c2,
           COALESCE(signup_stats.signed_count, 0) AS signed_count
    FROM s_activity a
    JOIN s_club c ON c.id = a.club_id
    LEFT JOIN (
      SELECT activity_id, COUNT(*) AS signed_count
      FROM s_activity_signup
      WHERE status = '已通过'
      GROUP BY activity_id
    ) signup_stats ON signup_stats.activity_id = a.id
    WHERE 1=1`;
  const params = [];
  if (status && status !== '全部') {
    sql += ' AND a.status = ?';
    params.push(status);
  }
  if (club_id) {
    sql += ' AND a.club_id = ?';
    params.push(Number(club_id));
  }
  sql += ` ORDER BY
            FIELD(a.status, '进行中', '报名中', '未开始', '已结束'),
            CAST(a.month AS UNSIGNED) ASC,
            CAST(a.day AS UNSIGNED) ASC`;
  const rows = await query(sql, params);

  const uid = softAuth(req);
  let signupMap = new Map();
  if (uid && rows.length) {
    const ids = rows.map((r) => r.id);
    const s = await query(
      `SELECT activity_id, status FROM s_activity_signup WHERE user_id = ? AND activity_id IN (${ids.map(() => '?').join(',')})`,
      [uid, ...ids],
    );
    signupMap = new Map(s.map((r) => [r.activity_id, r.status]));
  }

  res.json({ ok: true, data: rows.map((a) => activityShape(a, signupMap.get(a.id) || null)) });
});

// GET /api/activities/:id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const rows = await query(
    `SELECT a.id, a.club_id, a.title, a.place, a.description,
            a.month, a.day, a.status, a.limit_count,
            c.name AS club_name, c.icon AS club_icon, c.c1, c.c2,
            (SELECT COUNT(*) FROM s_activity_signup s WHERE s.activity_id = a.id AND s.status = '已通过') AS signed_count
     FROM s_activity a JOIN s_club c ON c.id = a.club_id
     WHERE a.id = ? LIMIT 1`,
    [id],
  );
  if (!rows.length) return res.status(404).json({ ok: false, msg: '活动不存在' });

  const uid = softAuth(req);
  let signupStatus = null;
  if (uid) {
    const s = await query(
      'SELECT status FROM s_activity_signup WHERE activity_id = ? AND user_id = ? LIMIT 1',
      [id, uid],
    );
    signupStatus = s.length ? s[0].status : null;
  }
  res.json({ ok: true, data: activityShape(rows[0], signupStatus) });
});

module.exports = router;
