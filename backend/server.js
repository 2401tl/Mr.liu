// 高校社团管理系统 · 后端入口
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRouter = require('./src/routes/auth');
const clubRouter = require('./src/routes/club');
const activityRouter = require('./src/routes/activity');
const meRouter = require('./src/routes/me');
const adminRouter = require('./src/routes/admin');
const { pool } = require('./src/db');

if (!process.env.JWT_SECRET) {
  console.error('缺少 JWT_SECRET，请先在 .env 中配置安全的随机密钥');
  process.exit(1);
}

const app = express();
let server;

const allowedOrigins = (
  process.env.CORS_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // 同源请求和 curl / 服务端请求没有 Origin 头，应正常放行。
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// 健康检查
app.get('/', (req, res) => res.json({ ok: true, msg: 'club-management backend up' }));
app.get('/api/ping', (req, res) => res.json({ ok: true, ts: Date.now() }));

// 业务路由
app.use('/api/auth', authRouter);
app.use('/api/clubs', clubRouter);
app.use('/api/activities', activityRouter);
app.use('/api/me', meRouter);
app.use('/api/admin', adminRouter);

// 统一 404
app.use((req, res) => res.status(404).json({ ok: false, msg: '接口不存在' }));

// 统一错误
app.use((err, req, res, next) => {
  const isBadJson = err?.type === 'entity.parse.failed';
  const isFileTooLarge = err?.code === 'LIMIT_FILE_SIZE';
  const isUploadError = /^仅支持|请选择图片/.test(err?.message || '');
  const status = isBadJson || isFileTooLarge || isUploadError ? 400 : 500;

  if (status >= 500) console.error('[unhandled]', err);
  const msg = isBadJson
    ? '请求内容格式错误'
    : isFileTooLarge
      ? '图片大小不能超过 2MB'
      : isUploadError
        ? err.message
        : '服务器内部错误';
  res.status(status).json({ ok: false, msg });
});

const PORT = Number(process.env.PORT) || 8000;

// 启动前测试数据库连接
(async () => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    server = app.listen(PORT, () => {
      console.log(`数据库连接成功backend listening on http://localhost:${PORT}`);
      console.log(`database connected: ${process.env.DB_NAME}`);
    });
  } catch (e) {
    console.error('数据库连接失败,请检查.env 配置或启动 MySQL 服务');
    console.error(e.message);
    process.exit(1);
  }
})();

async function shutdown(signal) {
  console.log(`收到 ${signal}，正在关闭服务...`);
  if (!server) {
    await pool.end().catch(() => {});
    process.exit(0);
  }

  server.close(async () => {
    await pool.end().catch(() => {});
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
