# 高校社团管理系统

这是一个基于 Vue3 + Node.js 开发的高校社团管理系统，作为本人的毕业设计项目。

## 🛠️ 技术栈

- **前端**：Vue3 + Vite + TypeScript，Vue Router（路由）、Pinia（状态管理）、Axios（接口请求）、Chart.js（数据图表）
- **后端**：Node.js + Express，mysql2（数据库连接池）、JWT（登录鉴权）、bcryptjs（密码加密）、multer（文件上传）
- **数据库**：MySQL 8.0（字符集 utf8mb4）

## ✨ 核心功能

- [x] 用户/管理员登录鉴权（基于 JWT），支持学生注册
- [x] 管理员功能：数据看板统计、学生信息管理（启用/禁用、删除）、社团管理（新增、删除、封面上传）、入社申请审核、活动管理（发布、删除）、活动报名审核
- [x] 学生功能：浏览社团、查看社团详情、申请加入/撤销申请/退出社团、查看社团活动、活动报名/取消报名、个人资料与密码修改、头像上传
- [x] 社团信息维护、招新要求、封面图片上传
- [x] 路由级权限控制（学生端 / 管理端分离）
- [ ] 公告发布与管理（规划中）

## 📂 目录结构

```
.
├── backend/                 # 后端源代码
│   ├── server.js            # 服务入口（Express 实例、端口监听）
│   ├── .env                 # 环境变量（数据库、JWT、端口）
│   ├── .env.example         # 环境变量示例
│   ├── sql/
│   │   └── init.sql         # 数据库初始化脚本（建库建表 + 测试数据）
│   ├── uploads/             # 上传文件（社团封面等）静态目录
│   └── src/
│       ├── db.js            # MySQL 连接池
│       ├── middleware/      # 鉴权中间件
│       ├── routes/          # 接口路由：auth / club / activity / me / admin
│       └── utils/           # 公共工具函数
└── vue-project/             # 前端源代码
    ├── vite.config.ts       # Vite 配置（开发端口、/api 与 /uploads 代理）
    └── src/
        ├── api/             # 接口封装（request.ts 统一 axios 实例）
        ├── router/          # 路由与权限守卫
        ├── stores/          # Pinia 状态（用户信息等）
        ├── views/
        │   ├── student/     # 学生端页面
        │   └── admin/       # 管理端页面
        └── assets/          # 全局样式与静态资源
```

## 🚀 本地运行指南

先运行启动后端，再backend目录下，终端运行npm start或node server.js
再启动前端，在vue-project目录下，终端运行npm run dev

完整步骤如下。

### 1. 环境要求

- Node.js（前端 `engines` 要求 `^22.18.0 || >=24.12.0`；后端建议 Node 18+）
- MySQL 8.0 及以上，并已启动服务

### 2. 初始化数据库

在 MySQL 8.0 客户端（命令行或 Navicat 等工具）中执行初始化脚本：

```bash
cd backend
mysql -u root -p < sql/init.sql
```

脚本会自动创建数据库 `club_management`、建立各业务表并写入测试数据，默认管理员账号为 `admin`，密码 `admin123`。

如果数据库已经初始化过，不要重复执行会清空数据的 `init.sql`，改为执行可重复运行的性能升级脚本：

```bash
cd backend
mysql -u root -p < sql/upgrade-performance.sql
```

该脚本会补齐活动报名状态字段和列表查询索引，不会删除现有业务数据。

### 3. 配置后端环境变量

复制 `backend/.env.example` 为 `backend/.env`（仓库中已存在 `.env`，可直接修改），按本机情况填写：

```ini
# MySQL 连接
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=你的MySQL密码
DB_NAME=club_management

# JWT
JWT_SECRET=换成你自己的随机串
JWT_EXPIRES_IN=7d

# 服务端口
PORT=8000

# 允许访问后端的前端地址，多个地址用英文逗号分隔
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 4. 启动后端

```bash
cd backend
npm install        # 首次运行或依赖变更后执行
npm start          # 等价于 node server.js
```

开发时希望改代码自动重启，可用：

```bash
npm run dev        # 等价于 nodemon server.js
```

启动成功时终端会输出 `数据库连接成功backend listening on http://localhost:8000`，随后接口地址为 `http://localhost:8000`。
注意：`server.js` 会读取当前目录下的 `.env`，因此必须在 `backend` 目录中启动。

### 5. 启动前端

另开一个终端：

```bash
cd vue-project
npm install        # 首次运行或依赖变更后执行
npm run dev
```

启动后访问终端提示的地址（默认 `http://localhost:5173`）。

前端已通过 Vite 代理把 `/api` 和 `/uploads` 转发到 `http://127.0.0.1:8000`，因此无需额外配置跨域；请先启动后端，再启动前端。

### 6. 打包部署（可选）

```bash
cd vue-project
npm run build      # 类型检查 + 构建，产物输出到 vue-project/dist
npm run preview    # 本地预览构建产物
```

## 📌 说明

- 登录成功后返回的 token 由前端保存在本地，请求时通过请求头携带，后端 `middleware/auth.js` 校验。
- 上传的社团封面等文件写入 `backend/uploads`，并由后端以静态资源方式提供访问。
- 若后端启动报数据库连接失败，优先检查 MySQL 是否已启动、`.env` 中账号密码与库名是否正确。
