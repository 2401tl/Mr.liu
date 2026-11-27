// JWT 鉴权中间件
const jwt = require('jsonwebtoken');

/**
 * 从请求头 Authorization: Bearer <token> 解出 payload
 * 成功: req.user = { id, username, role, real_name }
 * 失败: 401
 */
function requireAuth(req, res, next) {
  const header = req.headers['authorization'] || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token) return res.status(401).json({ ok: false, msg: '未登录或 token 缺失' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (e) {
    return res.status(401).json({ ok: false, msg: '登录已过期或 token 无效' });
  }
}

/**
 * 仅允许 admin 角色访问
 * 必须挂在 requireAuth 之后
 */
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ ok: false, msg: '需要管理员权限' });
  }
  next();
}

/**
 * 游客身份只读：允许 GET/HEAD/OPTIONS，拒绝资料修改、入团、报名等写操作。
 * 必须挂在 requireAuth 之后
 */
function requireNonGuestWrite(req, res, next) {
  const readOnlyMethod = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  if (req.user?.guest && !readOnlyMethod) {
    return res
      .status(403)
      .json({ ok: false, msg: '游客体验模式仅供浏览，请登录后操作' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin, requireNonGuestWrite };
