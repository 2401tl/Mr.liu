-- ============================================================
-- 高校社团管理系统 · 数据库初始化脚本
-- 环境: MySQL 8.0 / utf8mb4
-- 用法: mysql -u root -p < init.sql
-- ============================================================

DROP DATABASE IF EXISTS club_management;
CREATE DATABASE club_management DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE club_management;

-- ------------------------------------------------------------
-- 1. 用户表
-- ------------------------------------------------------------
CREATE TABLE s_user (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(50)  NOT NULL UNIQUE COMMENT '登录账号（学生=学号，管理员=admin）',
    password    VARCHAR(255) NOT NULL COMMENT 'bcrypt hash',
    real_name   VARCHAR(50)  NOT NULL COMMENT '真实姓名',
    student_id  VARCHAR(20)  DEFAULT NULL UNIQUE COMMENT '学号/工号',
    phone       VARCHAR(20)  DEFAULT NULL,
    college     VARCHAR(100) DEFAULT NULL COMMENT '学院',
    role        ENUM('student','admin') DEFAULT 'student',
    status      TINYINT DEFAULT 1 COMMENT '1正常 0禁用',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_user_role_status (role, status)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. 社团主表
-- ------------------------------------------------------------
CREATE TABLE s_club (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL,
    category    VARCHAR(50)  NOT NULL COMMENT '分类: 学术科技/体育竞技/文化艺术/志愿公益/创新创业',
    icon        VARCHAR(50)  DEFAULT NULL COMMENT 'Font Awesome class',
    c1          VARCHAR(20)  DEFAULT '#6366f1' COMMENT '主题色1',
    c2          VARCHAR(20)  DEFAULT '#4f46e5' COMMENT '主题色2',
    dept        VARCHAR(100) DEFAULT NULL COMMENT '挂靠单位',
    leader      VARCHAR(50)  DEFAULT NULL COMMENT '社长姓名',
    teacher     VARCHAR(50)  DEFAULT NULL COMMENT '指导老师',
    brief       VARCHAR(500) DEFAULT NULL COMMENT '一句话简介',
    intro       TEXT         DEFAULT NULL COMMENT '详细介绍',
    member_limit INT DEFAULT 100 COMMENT '成员人数上限',
    recruit     TINYINT DEFAULT 1 COMMENT '1开放招新 0已满',
    found_date  VARCHAR(10)  DEFAULT NULL COMMENT '成立日期 YYYY-MM',
    cover       VARCHAR(255) DEFAULT NULL COMMENT '封面图URL',
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_club_category (category),
    KEY idx_club_recruit (recruit)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. 社团标签
-- ------------------------------------------------------------
CREATE TABLE s_club_tag (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    club_id INT NOT NULL,
    tag     VARCHAR(50) NOT NULL,
    FOREIGN KEY (club_id) REFERENCES s_club(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. 社团招新要求
-- ------------------------------------------------------------
CREATE TABLE s_club_requirement (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    club_id     INT NOT NULL,
    requirement VARCHAR(200) NOT NULL,
    FOREIGN KEY (club_id) REFERENCES s_club(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. 社团成员关系
-- ------------------------------------------------------------
CREATE TABLE s_club_member (
    id        INT AUTO_INCREMENT PRIMARY KEY,
    club_id   INT NOT NULL,
    user_id   INT NOT NULL,
    role      VARCHAR(20) DEFAULT '成员' COMMENT '社长/副社长/组长/成员',
    join_date DATE DEFAULT NULL,
    KEY idx_member_user (user_id),
    KEY idx_member_join_date (join_date),
    FOREIGN KEY (club_id) REFERENCES s_club(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES s_user(id) ON DELETE CASCADE,
    UNIQUE KEY uk_club_user (club_id, user_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. 入团申请
-- ------------------------------------------------------------
CREATE TABLE s_club_application (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    club_id     INT NOT NULL,
    user_id     INT NOT NULL,
    status      ENUM('审核中','已通过','已驳回','已退出') DEFAULT '审核中',
    reason      VARCHAR(200) DEFAULT NULL COMMENT '驳回原因',
    apply_time  DATETIME DEFAULT CURRENT_TIMESTAMP,
    review_time DATETIME DEFAULT NULL,
    UNIQUE KEY uk_club_user (club_id, user_id),
    KEY idx_app_user_status (user_id, status),
    KEY idx_app_club_status (club_id, status),
    KEY idx_app_apply_time (apply_time),
    FOREIGN KEY (club_id) REFERENCES s_club(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES s_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. 社团活动
-- ------------------------------------------------------------
CREATE TABLE s_activity (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    club_id     INT NOT NULL,
    title       VARCHAR(200) NOT NULL,
    place       VARCHAR(200) DEFAULT NULL,
    description VARCHAR(500) DEFAULT NULL,
    month       VARCHAR(10)  DEFAULT NULL COMMENT '月份 如 10',
    day         VARCHAR(10)  DEFAULT NULL COMMENT '日 如 12',
    status      ENUM('报名中','进行中','未开始','已结束') DEFAULT '报名中',
    limit_count INT DEFAULT 50,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_activity_club_status (club_id, status),
    KEY idx_activity_created_at (created_at),
    FOREIGN KEY (club_id) REFERENCES s_club(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. 活动报名记录
-- ------------------------------------------------------------
CREATE TABLE s_activity_signup (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    activity_id INT NOT NULL,
    user_id     INT NOT NULL,
    signup_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    status      ENUM('待审批','已通过','已驳回') NOT NULL DEFAULT '待审批',
    KEY idx_signup_user_time (user_id, signup_time),
    KEY idx_signup_activity_status (activity_id, status),
    FOREIGN KEY (activity_id) REFERENCES s_activity(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES s_user(id) ON DELETE CASCADE,
    UNIQUE KEY uk_act_user (activity_id, user_id)
) ENGINE=InnoDB;


-- ============================================================
-- 初始化数据（仅管理员 + 社团/活动展示数据）
-- 学生账号通过前端注册功能自行创建
-- ============================================================

-- 管理员账号（密码: admin123）
INSERT INTO s_user (id, username, password, real_name, role, status) VALUES
(1, 'admin', '$2b$10$YxVoJrAAXv4h99jWxxAb/.kRBJ1xIO9vwXgucdNiPuyzySupJj7ae', '系统管理员', 'admin', 1);

-- 社团（6个，供浏览和测试）
INSERT INTO s_club (id, name, category, icon, c1, c2, dept, leader, teacher, brief, intro, member_limit, recruit, found_date) VALUES
(1, 'ACM 程序设计协会', '学术科技', 'fas fa-code', '#6366f1', '#4f46e5', '信息工程学院', '王浩', '李文博',
 '面向全校学生的算法与编程兴趣社团，承担程序设计竞赛的校内选拔与训练。',
 'ACM 程序设计协会以算法训练和程序设计竞赛为核心，每周组织刷题训练赛，并负责蓝桥杯、ACM-ICPC 等竞赛的校内选拔与集训。社团设有基础班与进阶班，新成员可从入门题单开始，由老成员一对一带训。',
 150, 1, '2026-09'),
(2, '篮球社', '体育竞技', 'fas fa-basketball', '#f59e0b', '#ef4444', '体育教学部', '张恒', '赵国强',
 '以篮球训练和校内联赛为主的体育类社团，面向全校篮球爱好者。',
 '篮球社每周固定两次训练，内容包括基本功、战术配合与分组对抗，并组队参加校内班级联赛和校际友谊赛。社团按水平分组，基础组侧重运球、投篮等基本功，提高组侧重战术与实战。',
 120, 1, '2026-03'),
(3, '汉服文化社', '文化艺术', 'fas fa-fan', '#c026d3', '#7c3aed', '文学院', '林悦', '陈慧',
 '传承传统服饰与礼仪文化的艺术类社团，举办节令雅集与汉服出行。',
 '汉服文化社围绕传统服饰、礼仪与节令文化开展活动，定期举办汉服出行、花朝节雅集与手工体验，并配合学校文化节进行展演。社团备有若干套汉服与配饰，新成员可免费借用参与集体活动。',
 80, 1, '2026-04'),
(4, '青年志愿者协会', '志愿公益', 'fas fa-hand-holding-heart', '#10b981', '#059669', '校团委', '郑琳', '孙雅琴',
 '组织支教、敬老与社区服务等公益活动的志愿服务类社团。',
 '青年志愿者协会以志愿服务和公益实践为主，长期开展社区支教、敬老院陪伴、校园文明劝导与大型活动志愿保障等服务，并为成员记录志愿服务时长。加入后需参加基础培训，按项目报名参与。',
 260, 1, '2026-05'),
(5, '摄影协会', '文化艺术', 'fas fa-camera', '#0ea5e9', '#2563eb', '艺术学院', '高远', '马晨',
 '面向摄影爱好者的技术交流社团，定期组织外拍、后期教学与作品影展。',
 '摄影协会围绕摄影技术与审美开展活动，定期组织校园及城市外拍、构图与后期（Lightroom、Photoshop）教学，并在学期末举办作品影展。本学期报名人数已满，招新将于下学期重新开放。',
 80, 0, '2026-11'),
(6, '创业孵化社', '创新创业', 'fas fa-rocket', '#8b5cf6', '#6d28d9', '经济管理学院', '唐骏', '侯建国',
 '面向创业实践的商业计划与项目路演社团，对接校内外创业资源。',
 '创业孵化社以商业计划打磨和项目路演为核心，组织创业沙龙、商业模式工作坊，并对接学校创业学院与孵化基地资源，为有想法的团队提供组队、指导与比赛推荐。适合已有项目或想体验创业流程的同学。',
 60, 1, '2026-06');

-- 社团封面（示例：篮球社招新海报 / ACM 机房训练照 / 汉服社出行活动照 / 青协志愿合影 / 摄影协会招新摊位 / 创业孵化社创业集市）
UPDATE s_club SET cover = '/club/basketball.jpg' WHERE id = 2;
UPDATE s_club SET cover = '/club/acm.jpg' WHERE id = 1;
UPDATE s_club SET cover = '/club/hanfu.jpg' WHERE id = 3;
UPDATE s_club SET cover = '/club/volunteer.jpg' WHERE id = 4;
UPDATE s_club SET cover = '/club/photo.jpg' WHERE id = 5;
UPDATE s_club SET cover = '/club/startup.jpg' WHERE id = 6;

-- 社团标签
INSERT INTO s_club_tag (club_id, tag) VALUES
(1, '算法'), (1, '程序设计竞赛'), (1, '蓝桥杯'), (1, '刷题'),
(2, '篮球'), (2, '校内联赛'), (2, '体能训练'),
(3, '汉服'), (3, '传统礼仪'), (3, '手工'), (3, '文化节'),
(4, '支教'), (4, '敬老'), (4, '社区服务'), (4, '志愿时长'),
(5, '摄影'), (5, '外拍'), (5, '后期'), (5, '影展'),
(6, '创业'), (6, '商业计划'), (6, '路演'), (6, '孵化');

-- 招新要求
INSERT INTO s_club_requirement (club_id, requirement) VALUES
(1, '能坚持参加每周训练赛'), (1, '对算法与编程有基本兴趣'), (1, '零基础可从入门题单开始，不要求竞赛经验'),
(2, '热爱篮球，身体健康'), (2, '每周能参加至少一次训练'), (2, '自备运动装备，社团提供训练用球'),
(3, '对传统文化有兴趣'), (3, '愿意参与社团展演与志愿活动'), (3, '无需自备汉服，社团可提供借用'),
(4, '有志愿服务热情，责任心强'), (4, '能遵守服务纪律并按时到岗'), (4, '加入后需完成一次志愿者基础培训'),
(5, '热爱摄影，自备或借用相机均可'), (5, '愿意参与外拍与作品交流'), (5, '本学期招新已满，下学期重新开放'),
(6, '有创业兴趣或已有初步项目想法'), (6, '愿意参与商业计划书撰写与路演'), (6, '可组队加入，也可个人加入后匹配团队');

-- 社团活动
INSERT INTO s_activity (id, club_id, title, place, description, month, day, status, limit_count) VALUES
(1,  1, '秋季程序设计月赛',   '实验楼 A305',       '校内每月一场的算法比赛。',         '10', '12', '报名中', 80),
(2,  1, '蓝桥杯校内选拔',     '实验楼机房',        '选拔省赛参赛名单。',               '10', '20', '报名中', 40),
(3,  1, '新生编程入门讲座',   '主楼报告厅',        '面向零基础，讲解环境配置与题单使用。','09','28','已结束', 200),
(4,  2, '迎新篮球友谊赛',     '体育馆副馆',        '新老成员混合组队对抗。',           '11', '03', '报名中', 30),
(5,  2, '每周常规训练',       '室外篮球场',        '基本功与分组对抗训练。',           '10', '15', '进行中', 50),
(6,  2, '校内联赛组队',       '各学院代表队',      '选拔队员参加班级联赛。',           '09', '20', '已结束', 20),
(7,  3, '秋季汉服出行',       '市区历史文化街区',  '集体出行与摄影记录。',             '10', '18', '报名中', 40),
(8,  3, '香囊手工制作',       '文科楼 B201',       '传统香囊制作体验。',               '10', '02', '已结束', 25),
(9,  4, '周末社区支教',       '阳光社区',          '为社区小学生进行课业辅导。',       '10', '18', '报名中', 20),
(10, 4, '敬老院陪伴',         '夕阳红敬老院',      '陪伴老人并表演文艺小节目。',       '10', '25', '报名中', 30),
(11, 4, '校园文明劝导',       '各教学楼',          '引导文明停车与秩序维护。',         '09', '15', '已结束', 50),
(12, 5, '秋季校园外拍',       '校园银杏道',        '人像与风光外拍。',                 '10', '12', '报名中', 35),
(13, 5, '后期修图工作坊',     '艺术楼机房',        'Lightroom 调色入门。',             '10', '26', '报名中', 25),
(14, 5, '学期作品评图',       '摄影工作室',        '成员作品互评与讲评。',             '09', '30', '已结束', 20),
(15, 6, '创业沙龙：如何验证需求','创业学院路演厅',  '邀请校友创业者分享经验。',         '11', '08', '报名中', 60),
(16, 6, '商业模式工作坊',     '经管楼 305',        '商业画布工具与团队讨论。',         '10', '22', '报名中', 30),
(17, 6, '校创业大赛宣讲',     '主楼报告厅',        '介绍参赛流程与资源支持。',         '10', '05', '已结束', 150);
