<script setup>
import { ref, computed, watch, onMounted } from "vue";
import { useRoute, RouterLink } from "vue-router";
import { useUserStore } from "../../stores/user";
import { getClub } from "../../api/club";
import {
  applyClub,
  leaveClub,
  cancelApplication,
  signupActivity,
  cancelSignup,
} from "../../api/me";

const route = useRoute();
const store = useUserStore();

const club = ref(null);
const loading = ref(true);
const errorMsg = ref("");
const pending = ref(false);

async function load() {
  loading.value = true;
  errorMsg.value = "";
  try {
    const res = await getClub(route.params.id);
    club.value = res.data;
  } catch (e) {
    errorMsg.value = e.message || "加载社团失败";
  } finally {
    loading.value = false;
  }
}

onMounted(load);
watch(() => route.params.id, load);

// 主题色变量
const themeVars = computed(() =>
  club.value ? { "--c1": club.value.c1, "--c2": club.value.c2 } : {}
);

// 左侧面板：有封面图时用图片+暗色遮罩，保证白字可读
const panelStyle = computed(() => {
  const c = club.value;
  if (c && c.cover) {
    return {
      backgroundImage:
        "linear-gradient(165deg,rgba(0,0,0,0.55),rgba(0,0,0,0.68)), url(" +
        c.cover +
        ")",
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  return {};
});

const toasts = ref([]);
let tid = 0;
function t(msg) {
  const id = ++tid;
  toasts.value.push({ id, msg });
  setTimeout(
    () => (toasts.value = toasts.value.filter((x) => x.id !== id)),
    2200
  );
}

async function toggle() {
  if (!club.value || pending.value) return;
  if (store.isGuest) return t("游客体验模式仅供浏览，请登录后再申请入团");
  const c = club.value;
  pending.value = true;
  try {
    if (c.joined) {
      await leaveClub(c.id);
      c.joined = false;
      c.applicationStatus = "已退出";
      c.memberCount = Math.max(c.memberCount - 1, 0);
      t(`已退出「${c.name}」`);
    } else if (c.applicationStatus === "审核中") {
      const apps = await (await import("../../api/me")).myApplications();
      const mine = apps.data.find((a) => a.clubId === c.id);
      if (mine) {
        await cancelApplication(mine.id);
        c.applicationStatus = null;
        t(`已撤销「${c.name}」的申请`);
      }
    } else if (c.applicationStatus === "已通过") {
      t("你已经在社团中");
    } else {
      if (!c.recruit) return t("本学期暂未开放招新");
      await applyClub(c.id);
      c.applicationStatus = "审核中";
      t(`已提交「${c.name}」的入团申请`);
    }
  } catch (e) {
    t(e.message || "操作失败");
  } finally {
    pending.value = false;
  }
}

const joinLabel = computed(() => {
  const c = club.value;
  if (!c) return "";
  if (store.isGuest) return "游客浏览 · 不可操作";
  if (c.joined) return "已加入 · 退出";
  if (c.applicationStatus === "审核中") return "申请审核中 · 撤销";
  if (c.applicationStatus === "已通过") return "已加入 · 退出";
  if (c.applicationStatus === "已退出")
    return c.recruit ? "已退出 · 重新申请" : "已退出";
  if (c.applicationStatus === "已驳回") return "重新申请";
  if (!c.recruit) return "暂未招新";
  return "申请加入";
});

async function signup(a) {
  if (store.isGuest) return t("游客体验模式仅供浏览，请登录后再报名");
  if (a.signupStatus === "已通过") {
    try {
      await cancelSignup(a.id);
      a.signed = false;
      a.signupStatus = null;
      a.signedCount = Math.max(a.signedCount - 1, 0);
      t(`已取消报名「${a.title}」`);
    } catch (e) {
      t(e.message || "取消失败");
    }
    return;
  }
  if (a.status !== "报名中") return;
  try {
    await signupActivity(a.id);
    a.signed = true;
    a.signupStatus = "待审批";
    t("已提交报名，等待审批");
  } catch (e) {
    t(e.message || "报名失败");
  }
}
</script>

<template>
  <div class="page">
    <div class="backbar">
      <RouterLink to="/student/clubs"
        ><i class="fas fa-arrow-left"></i> 返回社团列表</RouterLink
      >
    </div>

    <div v-if="loading" class="notice">正在加载社团信息…</div>
    <div v-else-if="errorMsg" class="notice error">{{ errorMsg }}</div>

    <div v-else-if="club" class="split" :style="themeVars">
      <!-- 左侧面板 -->
      <aside class="panel" :style="panelStyle">
        <div class="emblem" v-if="!club.cover"><i :class="club.icon"></i></div>
        <h1>{{ club.name }}</h1>
        <span class="cat">{{ club.category }}</span>
        <div class="vstats">
          <div class="v">
            <b>{{ club.memberCount }}</b
            ><span>当前成员</span>
          </div>
          <div class="v">
            <b>{{ club.memberLimit }}</b
            ><span>成员上限</span>
          </div>
          <div class="v">
            <b>{{ (club.acts || []).length }}</b
            ><span>近期活动</span>
          </div>
        </div>
        <div class="divider"></div>
        <div class="contact">
          <div><i class="fas fa-user-tie"></i> 社长:{{ club.leader }}</div>
          <div>
            <i class="fas fa-user-graduate"></i> 指导老师:{{ club.teacher }}
          </div>
          <div>
            <i class="fas fa-building-columns"></i> 学院:{{ club.dept }}
          </div>
          <div>
            <i class="fas fa-calendar-days"></i> 成立:{{ club.foundDate }}
          </div>
        </div>
        <button
          class="join"
          :class="{
            out:
              club.joined ||
              club.applicationStatus === '审核中' ||
              club.applicationStatus === '已通过',
            closed:
              !club.joined &&
              !club.recruit &&
              (!club.applicationStatus ||
                club.applicationStatus === '已退出' ||
                club.applicationStatus === '已驳回'),
            busy: pending,
          }"
          :disabled="pending || store.isGuest"
          @click="toggle"
        >
          {{ joinLabel }}
        </button>
      </aside>

      <!-- 右侧内容流 -->
      <main class="feed">
        <section class="paper">
          <div class="eyebrow">
            <i class="fas fa-feather"></i> 关于社团 / ABOUT
          </div>
          <div class="lead">{{ club.brief }}</div>
          <p class="body">{{ club.intro }}</p>
          <div class="tags">
            <span v-for="tag in club.tags" :key="tag"># {{ tag }}</span>
          </div>
        </section>

        <div class="grid2">
          <section class="paper">
            <div class="eyebrow">
              <i class="fas fa-circle-check"></i> 招新要求 / JOIN
            </div>
            <ul class="req">
              <li v-for="(r, i) in club.requirements" :key="i">
                <i class="fas fa-check"></i>{{ r }}
              </li>
            </ul>
          </section>
          <section class="paper">
            <div class="eyebrow">
              <i class="fas fa-users"></i> 主要成员 / MEMBERS
            </div>
            <div class="memrow">
              <div class="m" v-for="m in club.members.slice(0, 4)" :key="m.id || m.name">
                <div class="av">{{ m.name[0] }}</div>
                <div>
                  <div class="n">{{ m.name }}</div>
                  <div class="r">{{ m.role }}</div>
                </div>
              </div>
              <div class="m more">共{{ club.memberCount }}名成员</div>
            </div>
          </section>
        </div>

        <section class="paper">
          <div class="eyebrow">
            <i class="fas fa-calendar-check"></i> 近期活动 / EVENTS
          </div>
          <div class="acts">
            <div class="a" v-for="a in club.acts" :key="a.id">
              <div class="tag-date">{{ a.month }}/{{ a.day }}</div>
              <div class="g">
                <h4>
                  {{ a.title
                  }}<span class="st" :class="a.statusClass">{{
                    a.status
                  }}</span>
                </h4>
                <p>
                  {{ a.place }}｜{{ a.desc }}（{{ a.signedCount }}/{{
                    a.limit
                  }}
                  已报名）
                </p>
                <button
                  class="sg"
                  :class="{
                    signed: a.signupStatus === '已通过',
                    pending: a.signupStatus === '待审批',
                    rejected: a.signupStatus === '已驳回',
                  }"
                  :disabled="
                    store.isGuest ||
                    a.signupStatus === '待审批' ||
                    (!a.signed && a.status !== '报名中')
                  "
                  @click="signup(a)"
                >
                  {{
                    store.isGuest
                      ? "游客浏览"
                      : a.signupStatus === "已通过"
                      ? "已通过 · 取消"
                      : a.signupStatus === "待审批"
                      ? "待审批"
                      : a.signupStatus === "已驳回"
                      ? "已驳回 · 重新报名"
                      : a.status === "报名中"
                      ? "我要报名"
                      : a.status
                  }}
                </button>
              </div>
            </div>
            <div
              v-if="!club.acts || !club.acts.length"
              style="color: #9a8f80; text-align: center; padding: 1.5rem"
            >
              近期暂无活动安排
            </div>
          </div>
        </section>
      </main>
    </div>

    <div class="toast-wrap">
      <div class="toast" v-for="x in toasts" :key="x.id">{{ x.msg }}</div>
    </div>
  </div>
</template>

<style scoped>
.page {
  background: #faf7f2;
  color: #2a2620;
  min-height: calc(100vh - 71px);
}
.backbar {
  max-width: 1120px;
  margin: 0 auto;
  padding: 1rem 1.5rem 0;
}
.backbar a {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: #6b6156;
  text-decoration: none;
  font-size: 0.9rem;
}
.backbar a:hover {
  color: #a21caf;
}
.split {
  max-width: 1120px;
  margin: 1rem auto 3rem;
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: 1.5rem;
  align-items: start;
  padding: 0 1.5rem;
}
/* 左侧信息面板（主题色随社团变化） */
.panel {
  background: linear-gradient(165deg, var(--c1), var(--c2));
  border-radius: 24px;
  padding: 2.2rem 1.8rem;
  color: #fff;
  position: sticky;
  top: 92px;
  overflow: hidden;
}
.panel::after {
  content: "";
  position: absolute;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.1);
  bottom: -90px;
  right: -60px;
}
.panel .emblem {
  width: 84px;
  height: 84px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.4rem;
  position: relative;
}
.panel h1 {
  font-size: 1.5rem;
  margin: 1rem 0 0.4rem;
  position: relative;
}
.panel .cat {
  display: inline-block;
  font-size: 0.76rem;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  position: relative;
}
.panel .vstats {
  position: relative;
  margin: 1.5rem 0;
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}
.panel .vstats .v {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.92rem;
  opacity: 0.95;
}
.panel .vstats .v b {
  font-size: 1.15rem;
}
.panel .vstats .v span {
  opacity: 0.8;
}
.panel .divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.2);
  margin: 0.2rem 0 1.1rem;
  position: relative;
}
.panel .contact {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  font-size: 0.85rem;
  opacity: 0.92;
}
.panel .contact div i {
  width: 20px;
}
.panel .join {
  position: relative;
  margin-top: 1.6rem;
  width: 100%;
  padding: 0.9rem;
  border: none;
  border-radius: 14px;
  background: #fff;
  color: var(--c2);
  font-weight: 800;
  cursor: pointer;
  font-size: 1rem;
}
.panel .join.out {
  background: rgba(255, 255, 255, 0.22);
  color: #fff;
}
.panel .join.closed {
  background: rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.6);
  cursor: default;
}
/* 右侧内容流 */
.feed {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}
.paper {
  background: #fff;
  border: 1px solid #ece5da;
  border-radius: 20px;
  padding: 1.8rem 2rem;
}
.paper .eyebrow {
  font-size: 0.8rem;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--c2);
  font-weight: 700;
  margin-bottom: 0.6rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.paper .lead {
  font-size: 1.15rem;
  line-height: 1.9;
  color: #3a352d;
  margin-bottom: 1rem;
}
.paper p.body {
  font-size: 0.96rem;
  line-height: 1.9;
  color: #57503f;
}
.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.2rem;
}
.tags span {
  font-size: 0.82rem;
  color: var(--c2);
  background: color-mix(in srgb, var(--c2) 12%, white);
  padding: 0.32rem 0.85rem;
  border-radius: 999px;
}
.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.4rem;
}
.req {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  padding-left: 0;
}
.req li {
  display: flex;
  gap: 0.6rem;
  color: #57503f;
  font-size: 0.94rem;
}
.req li i {
  color: #16a34a;
  margin-top: 0.3rem;
}
.memrow {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
}
.memrow .m {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  border: 1px solid #ece5da;
  border-radius: 999px;
  padding: 0.4rem 0.9rem 0.4rem 0.4rem;
}
.memrow .m .av {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--c1), var(--c2));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}
.memrow .m .n {
  font-size: 0.9rem;
  font-weight: 600;
}
.memrow .m .r {
  font-size: 0.74rem;
  color: var(--c2);
}
.memrow .more {
  border-style: dashed;
  color: var(--c2);
  font-size: 0.85rem;
  padding: 0.55rem 1rem;
  align-self: center;
}
.acts .a {
  display: flex;
  gap: 1.1rem;
  padding: 1rem 0;
  border-top: 1px dashed #e7ddcf;
}
.acts .a:first-child {
  border-top: none;
  padding-top: 0;
}
.acts .a .tag-date {
  font-family: "Segoe UI", sans-serif;
  font-size: 0.82rem;
  color: var(--c2);
  font-weight: 700;
  min-width: 64px;
}
.acts .a .g {
  flex: 1;
}
.acts .a h4 {
  font-size: 1.05rem;
  margin-bottom: 0.25rem;
}
.acts .a p {
  color: #6b6156;
  font-size: 0.9rem;
}
.st {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 0.1rem 0.5rem;
  border-radius: 5px;
  margin-left: 0.4rem;
}
.st.open {
  background: #dcfce7;
  color: #15803d;
}
.st.over {
  background: #f1f5f9;
  color: #94a3b8;
}
.st.new {
  background: #e0e7ff;
  color: #4338ca;
}
.st.upcoming {
  background: #fef3c7;
  color: #b45309;
}
.sg {
  margin-top: 0.5rem;
  padding: 0.4rem 1.1rem;
  border: 1px solid var(--c2);
  background: #fff;
  color: var(--c2);
  border-radius: 999px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.85rem;
}
.sg.signed {
  background: #dcfce7;
  color: #16a34a;
  border-color: #bbf7d0;
}
.sg.pending {
  background: #fef3c7;
  color: #d97706;
  border-color: #fde68a;
}
.sg.rejected {
  background: #fee2e2;
  color: #dc2626;
  border-color: #fecaca;
}
.sg:disabled {
  border-color: #ddd;
  color: #aaa;
  cursor: default;
  background: #fff;
}
.notice {
  max-width: 1120px;
  margin: 2rem auto;
  padding: 2rem;
  text-align: center;
  color: #6b6156;
  background: #fff;
  border: 1px dashed #ece5da;
  border-radius: 16px;
}
.notice.error {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fef2f2;
}
.toast-wrap {
  position: fixed;
  top: 1.2rem;
  right: 1.2rem;
  z-index: 99;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.toast {
  background: #2a2620;
  color: #fff;
  padding: 0.7rem 1.2rem;
  border-radius: 10px;
  font-size: 0.88rem;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
  animation: slide 0.3s ease;
}
@keyframes slide {
  from {
    opacity: 0;
    transform: translateX(30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
@media (max-width: 860px) {
  .split {
    grid-template-columns: 1fr;
  }
  .panel {
    position: static;
  }
  .grid2 {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 600px) {
  .backbar {
    padding: 0.85rem 1rem 0;
  }
  .backbar a {
    min-height: 40px;
    align-items: center;
  }
  .split {
    gap: 1rem;
    margin: 0.65rem auto 2rem;
    padding: 0 1rem;
  }
  .panel {
    padding: 1.35rem 1.2rem;
    border-radius: 19px;
  }
  .panel .emblem {
    width: 66px;
    height: 66px;
    border-radius: 18px;
    font-size: 1.8rem;
  }
  .panel h1 {
    font-size: 1.35rem;
    margin-top: 0.8rem;
  }
  .panel .vstats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.45rem;
    margin: 1.15rem 0;
  }
  .panel .vstats .v {
    min-width: 0;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.1rem;
    padding: 0.65rem 0.5rem;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.12);
  }
  .panel .vstats .v b {
    font-size: 1.05rem;
  }
  .panel .vstats .v span {
    font-size: 0.72rem;
    white-space: nowrap;
  }
  .panel .contact {
    gap: 0.7rem;
    line-height: 1.55;
  }
  .panel .join {
    min-height: 48px;
    margin-top: 1.3rem;
  }
  .feed {
    gap: 1rem;
  }
  .paper {
    padding: 1.2rem 1.05rem;
    border-radius: 17px;
  }
  .paper .eyebrow {
    font-size: 0.72rem;
    letter-spacing: 1px;
  }
  .paper .lead {
    font-size: 1.02rem;
    line-height: 1.75;
  }
  .paper p.body {
    font-size: 0.92rem;
    line-height: 1.8;
  }
  .req li {
    font-size: 0.9rem;
  }
  .memrow {
    gap: 0.6rem;
  }
  .memrow .m {
    max-width: 100%;
  }
  .acts .a {
    display: grid;
    grid-template-columns: 58px minmax(0, 1fr);
    gap: 0.7rem;
    padding: 0.95rem 0;
  }
  .acts .a .tag-date {
    min-width: 0;
    padding-top: 0.1rem;
  }
  .acts .a h4 {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3rem;
    font-size: 1rem;
  }
  .st {
    margin-left: 0;
  }
  .acts .a p {
    font-size: 0.84rem;
    line-height: 1.6;
  }
  .sg {
    width: 100%;
    min-height: 42px;
    margin-top: 0.7rem;
  }
  .notice {
    margin: 1rem;
  }
  .toast-wrap {
    top: auto;
    right: 0.75rem;
    bottom: calc(74px + env(safe-area-inset-bottom));
    left: 0.75rem;
  }
  .toast {
    text-align: center;
  }
}
</style>
