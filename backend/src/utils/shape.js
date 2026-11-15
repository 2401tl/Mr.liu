// 响应形状工具：DB字段(snakе_case) → 前端期望字段(camelCase) + 状态色 class

const STATUS_CLASS = {
  报名中: 'open',
  进行中: 'new',
  未开始: 'upcoming',
  已结束: 'over',
};

function activityShape(a, signupStatus = null) {
  const signed = signupStatus === '待审批' || signupStatus === '已通过';
  return {
    id: a.id,
    clubId: a.club_id,
    title: a.title,
    place: a.place,
    desc: a.description,
    month: a.month,
    day: a.day,
    status: a.status,
    statusClass: STATUS_CLASS[a.status] || 'open',
    limit: a.limit_count,
    signedCount: Number(a.signed_count || 0),
    signed,
    signupStatus,
    // 详情页需要展示所属社团信息
    clubName: a.club_name,
    clubIcon: a.club_icon,
    c1: a.c1,
    c2: a.c2,
  };
}

function clubShape(c, extras = {}) {
  return {
    id: c.id,
    name: c.name,
    category: c.category,
    icon: c.icon,
    c1: c.c1,
    c2: c.c2,
    dept: c.dept,
    leader: c.leader,
    teacher: c.teacher,
    brief: c.brief,
    intro: c.intro,
    memberCount: Number(c.member_count || 0),
    memberLimit: c.member_limit,
    recruit: !!Number(c.recruit),
    foundDate: c.found_date,
    cover: c.cover || '',
    // 上下文相关字段（当前登录用户）
    joined: extras.joined ?? false,
    applicationStatus: extras.applicationStatus ?? null, // 审核中/已通过/已驳回
    // 详情才带
    tags: extras.tags,
    requirements: extras.requirements,
    members: extras.members,
    acts: extras.acts,
  };
}

module.exports = { clubShape, activityShape, STATUS_CLASS };
