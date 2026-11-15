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

const app = express();

app.use(cors({ origin: true, credentials: true }));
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
  console.error('[unhandled]', err);
  res.status(500).json({ ok: false, msg: '服务器内部错误' });
});

const PORT = Number(process.env.PORT) || 8000;

// 启动前测试数据库连接
(async () => {
  try {
    const conn = await pool.getConnection();
    await conn.ping();
    conn.release();
    app.listen(PORT, () => {
      console.log(`数据库连接成功backend listening on http://localhost:${PORT}`);
      console.log(`database connected: ${process.env.DB_NAME}`);
    });
  } catch (e) {
    console.error('数据库连接失败,请检查.env 配置或启动 MySQL 服务');
    console.error(e.message);
    process.exit(1);
  }
})();
