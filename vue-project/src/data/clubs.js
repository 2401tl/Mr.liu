// src/data/clubs.js
// 学生端社团数据（演示用）。将来接 Node.js 接口时，把这里换成 axios 请求即可，
// 组件里的字段结构保持不变，改动最小。
import { reactive } from 'vue'

export const clubs = reactive([
  {
    id: 1, name: 'ACM 程序设计协会', category: '学术科技', icon: 'fas fa-code',
    c1: '#6366f1', c2: '#4f46e5',
    dept: '信息工程学院', foundDate: '2015-09', leader: '王浩', teacher: '李文博',
    memberCount: 128, memberLimit: 150, recruit: true, joined: false,
    brief: '面向全校学生的算法与编程兴趣社团，承担程序设计竞赛的校内选拔与训练。',
    intro: 'ACM 程序设计协会以算法训练和程序设计竞赛为核心，每周组织刷题训练赛，并负责蓝桥杯、ACM-ICPC 等竞赛的校内选拔与集训。社团设有基础班与进阶班，新成员可从入门题单开始，由老成员一对一带训。',
    requirements: ['能坚持参加每周训练赛', '对算法与编程有基本兴趣', '零基础可从入门题单开始，不要求竞赛经验'],
    tags: ['算法', '程序设计竞赛', '蓝桥杯', '刷题'],
    members: [
      { name: '王浩', role: '社长' }, { name: '陈立', role: '副社长' },
      { name: '周敏', role: '竞赛组长' }, { name: '李想', role: '成员' },
    ],
    acts: [
      { month: '10', day: '12', title: '秋季程序设计月赛', place: '实验楼 A305', desc: '校内每月一场的算法比赛。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '20', title: '蓝桥杯校内选拔', place: '实验楼机房', desc: '选拔省赛参赛名单。', status: '报名中', statusClass: 'open', signed: false },
      { month: '09', day: '28', title: '新生编程入门讲座', place: '主楼报告厅', desc: '面向零基础，讲解环境配置与题单使用。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
  {
    id: 2, name: '篮球社', category: '体育竞技', icon: 'fas fa-basketball',
    c1: '#f59e0b', c2: '#ef4444',
    dept: '体育教学部', foundDate: '2012-03', leader: '张恒', teacher: '赵国强',
    memberCount: 96, memberLimit: 120, recruit: true, joined: true,
    brief: '以篮球训练和校内联赛为主的体育类社团，面向全校篮球爱好者。',
    intro: '篮球社每周固定两次训练，内容包括基本功、战术配合与分组对抗，并组队参加校内班级联赛和校际友谊赛。社团按水平分组，基础组侧重运球、投篮等基本功，提高组侧重战术与实战。',
    requirements: ['热爱篮球，身体健康', '每周能参加至少一次训练', '自备运动装备，社团提供训练用球'],
    tags: ['篮球', '校内联赛', '体能训练'],
    members: [
      { name: '张恒', role: '社长' }, { name: '刘宇', role: '副队长' },
      { name: '孙浩', role: '前锋' }, { name: '吴迪', role: '后卫' },
    ],
    acts: [
      { month: '11', day: '03', title: '迎新篮球友谊赛', place: '体育馆副馆', desc: '新老成员混合组队对抗。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '15', title: '每周常规训练', place: '室外篮球场', desc: '基本功与分组对抗训练。', status: '进行中', statusClass: 'new', signed: false },
      { month: '09', day: '20', title: '校内联赛组队', place: '各学院代表队', desc: '选拔队员参加班级联赛。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
  {
    id: 3, name: '汉服文化社', category: '文化艺术', icon: 'fas fa-fan',
    c1: '#c026d3', c2: '#7c3aed',
    dept: '文学院', foundDate: '2018-04', leader: '林悦', teacher: '陈慧',
    memberCount: 52, memberLimit: 80, recruit: true, joined: false,
    brief: '传承传统服饰与礼仪文化的艺术类社团，举办节令雅集与汉服出行。',
    intro: '汉服文化社围绕传统服饰、礼仪与节令文化开展活动，定期举办汉服出行、花朝节雅集与手工体验，并配合学校文化节进行展演。社团备有若干套汉服与配饰，新成员可免费借用参与集体活动。',
    requirements: ['对传统文化有兴趣', '愿意参与社团展演与志愿活动', '无需自备汉服，社团可提供借用'],
    tags: ['汉服', '传统礼仪', '手工', '文化节'],
    members: [
      { name: '林悦', role: '社长' }, { name: '苏晴', role: '副社长' },
      { name: '何雨', role: '成员' }, { name: '江雪', role: '成员' },
    ],
    acts: [
      { month: '10', day: '18', title: '秋季汉服出行', place: '市区历史文化街区', desc: '集体出行与摄影记录。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '02', title: '香囊手工制作', place: '文科楼 B201', desc: '传统香囊制作体验。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
  {
    id: 4, name: '青年志愿者协会', category: '志愿公益', icon: 'fas fa-hand-holding-heart',
    c1: '#10b981', c2: '#059669',
    dept: '校团委', foundDate: '2010-05', leader: '郑琳', teacher: '孙雅琴',
    memberCount: 210, memberLimit: 260, recruit: true, joined: false,
    brief: '组织支教、敬老与社区服务等公益活动的志愿服务类社团。',
    intro: '青年志愿者协会以志愿服务和公益实践为主，长期开展社区支教、敬老院陪伴、校园文明劝导与大型活动志愿保障等服务，并为成员记录志愿服务时长。加入后需参加基础培训，按项目报名参与。',
    requirements: ['有志愿服务热情，责任心强', '能遵守服务纪律并按时到岗', '加入后需完成一次志愿者基础培训'],
    tags: ['支教', '敬老', '社区服务', '志愿时长'],
    members: [
      { name: '郑琳', role: '会长' }, { name: '冯倩', role: '副会长' },
      { name: '许阳', role: '支教组长' }, { name: '何佳', role: '社区组长' }, { name: '罗宇', role: '成员' },
    ],
    acts: [
      { month: '10', day: '18', title: '周末社区支教', place: '阳光社区', desc: '为社区小学生进行课业辅导。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '25', title: '敬老院陪伴', place: '夕阳红敬老院', desc: '陪伴老人并表演文艺小节目。', status: '报名中', statusClass: 'open', signed: false },
      { month: '09', day: '15', title: '校园文明劝导', place: '各教学楼', desc: '引导文明停车与秩序维护。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
  {
    id: 5, name: '摄影协会', category: '文化艺术', icon: 'fas fa-camera',
    c1: '#0ea5e9', c2: '#2563eb',
    dept: '艺术学院', foundDate: '2014-11', leader: '高远', teacher: '马晨',
    memberCount: 74, memberLimit: 80, recruit: false, joined: false,
    brief: '面向摄影爱好者的技术交流社团，定期组织外拍、后期教学与作品影展。',
    intro: '摄影协会围绕摄影技术与审美开展活动，定期组织校园及城市外拍、构图与后期（Lightroom、Photoshop）教学，并在学期末举办作品影展。本学期报名人数已满，招新将于下学期重新开放。',
    requirements: ['热爱摄影，自备或借用相机均可', '愿意参与外拍与作品交流', '本学期招新已满，下学期重新开放'],
    tags: ['摄影', '外拍', '后期', '影展'],
    members: [
      { name: '高远', role: '社长' }, { name: '范晓', role: '副社长' }, { name: '秦朗', role: '成员' },
    ],
    acts: [
      { month: '10', day: '12', title: '秋季校园外拍', place: '校园银杏道', desc: '人像与风光外拍。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '26', title: '后期修图工作坊', place: '艺术楼机房', desc: 'Lightroom 调色入门。', status: '报名中', statusClass: 'open', signed: false },
      { month: '09', day: '30', title: '学期作品评图', place: '摄影工作室', desc: '成员作品互评与讲评。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
  {
    id: 6, name: '创业孵化社', category: '创新创业', icon: 'fas fa-rocket',
    c1: '#8b5cf6', c2: '#6d28d9',
    dept: '经济管理学院', foundDate: '2016-06', leader: '唐骏', teacher: '侯建国',
    memberCount: 41, memberLimit: 60, recruit: true, joined: false,
    brief: '面向创业实践的商业计划与项目路演社团，对接校内外创业资源。',
    intro: '创业孵化社以商业计划打磨和项目路演为核心，组织创业沙龙、商业模式工作坊，并对接学校创业学院与孵化基地资源，为有想法的团队提供组队、指导与比赛推荐。适合已有项目或想体验创业流程的同学。',
    requirements: ['有创业兴趣或已有初步项目想法', '愿意参与商业计划书撰写与路演', '可组队加入，也可个人加入后匹配团队'],
    tags: ['创业', '商业计划', '路演', '孵化'],
    members: [
      { name: '唐骏', role: '社长' }, { name: '石磊', role: '合伙人' }, { name: '白露', role: '成员' },
    ],
    acts: [
      { month: '11', day: '08', title: '创业沙龙：如何验证需求', place: '创业学院路演厅', desc: '邀请校友创业者分享经验。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '22', title: '商业模式工作坊', place: '经管楼 305', desc: '商业画布工具与团队讨论。', status: '报名中', statusClass: 'open', signed: false },
      { month: '10', day: '05', title: '校创业大赛宣讲', place: '主楼报告厅', desc: '介绍参赛流程与资源支持。', status: '已结束', statusClass: 'over', signed: false },
    ],
  },
])
