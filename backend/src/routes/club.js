// 社团路由（读接口 + 用户上下文）
const express = require('express');
const { query } = require('../db');
const { clubShape, activityShape } = require('../utils/shape');

const router = express.Router();

// 从 Authorization header 尽力解析 userId（不强制登录，游客也可读）
function softAuth(req) {
  const h = req.headers['authorization'] || '';
  const t = h.startsWith('Bearer ') ? h.slice(7).trim() : null;
  if (!t) return null;
  try {
    const jwt = require('jsonwebtoken');
    const p = jwt.verify(t, process.env.JWT_SECRET);
    return p.id || null;
  } catch {
    return null;
  }
}

async function loadUserClubContext(userId, clubIds) {
  if (!userId || !clubIds.length) return { joinedSet: new Set(), appMap: new Map() };
  const placeholders = clubIds.map(() => '?').join(',');
  const m2 = await query(
    `SELECT club_id FROM s_club_member WHERE user_id = ? AND club_id IN (${placeholders})`,
    [userId, ...clubIds],
  );
  const a2 = await query(
    `SELECT club_id, status, reason FROM s_club_application WHERE user_id = ? AND club_id IN (${placeholders}) ORDER BY id DESC`,
    [userId, ...clubIds],
  );
  const joinedSet = new Set(m2.map((r) => r.club_id));
  // 每个 club 只保留最新一条申请
  const appMap = new Map();
  for (const r of a2) {
    if (!appMap.has(r.club_id)) appMap.set(r.club_id, { status: r.status, reason: r.reason });
  }
  return { joinedSet, appMap };
}

// GET /api/clubs?category=&q=
router.get('/', async (req, res) => {
  const { category, q } = req.query;
  let sql = `
    SELECT id, name, category, icon, c1, c2, dept, leader, teacher,
           brief, member_limit, recruit, found_date, cover,
           COALESCE(member_stats.member_count, 0) AS member_count
    FROM s_club c
    LEFT JOIN (
      SELECT club_id, COUNT(*) AS member_count
      FROM s_club_member
      GROUP BY club_id
    ) member_stats ON member_stats.club_id = c.id
    WHERE 1=1`;
  const params = [];
  if (category && category !== '全部') {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (q) {
    sql += ' AND (name LIKE ? OR brief LIKE ?)';
    const like = `%${q}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY id ASC';
  const rows = await query(sql, params);

  const uid = softAuth(req);
  const { joinedSet, appMap } = await loadUserClubContext(uid, rows.map((r) => r.id));

  res.json({
    ok: true,
    data: rows.map((c) =>
      clubShape(c, {
        joined: joinedSet.has(c.id),
        applicationStatus: appMap.get(c.id)?.status ?? null,
      }),
    ),
  });
});

// GET /api/clubs/:id
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ ok: false, msg: 'id 无效' });

  const clubs = await query(
    `SELECT id, name, category, icon, c1, c2, dept, leader, teacher,
            brief, intro, member_limit, recruit, found_date, cover,
            (SELECT COUNT(*) FROM s_club_member m WHERE m.club_id = c.id) AS member_count
     FROM s_club c WHERE id = ? LIMIT 1`,
    [id],
  );
  if (!clubs.length) return res.status(404).json({ ok: false, msg: '社团不存在' });
  const club = clubs[0];

  const uid = softAuth(req);
  const [tags, requirements, members, activities, signedSet, ctx] = await Promise.all([
    query('SELECT tag FROM s_club_tag WHERE club_id = ?', [id]),
    query('SELECT requirement FROM s_club_requirement WHERE club_id = ?', [id]),
    query(
      `SELECT u.id, u.real_name AS name, m.role
       FROM s_club_member m JOIN s_user u ON u.id = m.user_id
       WHERE m.club_id = ?
       ORDER BY FIELD(m.role, '社长', '指导老师', '副社长', '组长', '成员'), m.join_date ASC`,
      [id],
    ),
    query(
      `SELECT id, club_id, title, place, description, month, day, status, limit_count,
              (SELECT COUNT(*) FROM s_activity_signup s WHERE s.activity_id = a.id AND s.status = '已通过') AS signed_count
       FROM s_activity a WHERE club_id = ?
       ORDER BY FIELD(status, '进行中', '报名中', '未开始', '已结束'),
                CAST(month AS UNSIGNED) ASC, CAST(day AS UNSIGNED) ASC`,
      [id],
    ),
    uid
      ? query(
          `SELECT activity_id, status FROM s_activity_signup WHERE user_id = ? AND activity_id IN
           (SELECT id FROM s_activity WHERE club_id = ?)`,
          [uid, id],
        )
      : Promise.resolve([]),
    loadUserClubContext(uid, [id]),
  ]);

  // 社长/指导老师作为"主要成员"兜底，避免空面板
  const memberList = members.length
    ? members
    : [
        { name: club.leader, role: '社长' },
        { name: club.teacher, role: '指导老师' },
      ];

  const signupMap = new Map(signedSet.map((r) => [r.activity_id, r.status]));

  res.json({
    ok: true,
    data: clubShape(club, {
      joined: ctx.joinedSet.has(id),
      applicationStatus: ctx.appMap.get(id)?.status ?? null,
      tags: tags.map((t) => t.tag),
      requirements: requirements.map((r) => r.requirement),
      members: memberList,
      acts: activities.map((a) => activityShape(a, signupMap.get(a.id) || null)),
    }),
  });
});

module.exports = router;
