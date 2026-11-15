<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import Chart from "chart.js/auto";
import { useUserStore } from "../../stores/user";
import { getDashboard } from "../../api/admin";

const store = useUserStore();
const displayName = computed(() => store.displayName || "管理员");
const avatarInitial = computed(() => (displayName.value || "A").slice(0, 1));

const range = ref("近半年");
const ranges = ["本月", "近半年", "本年", "全部"];
const toasts = ref<{ id: number; msg: string }[]>([]);
let tid = 0;

const loading = ref(true);
const errorMsg = ref("");

const stats = ref({ users: 0, clubs: 0, activities: 0, pending: 0 });
const activities = ref<any[]>([]);
const trend = ref<{ labels: string[]; members: number[]; acts: number[] }>({
  labels: [],
  members: [],
  acts: [],
});
const category = ref<{ labels: string[]; counts: number[] }>({
  labels: [],
  counts: [],
});

const lineCanvas = ref<HTMLCanvasElement>();
const donutCanvas = ref<HTMLCanvasElement>();
let lineChart: Chart | null = null;
let donutChart: Chart | null = null;

function t(msg: string) {
  const id = ++tid;
  toasts.value.push({ id, msg });
  setTimeout(
    () => (toasts.value = toasts.value.filter((x) => x.id !== id)),
    2000
  );
}

async function load(r = range.value) {
  loading.value = true;
  errorMsg.value = "";
  try {
    const res: any = await getDashboard(r);
    const d = res.data || {};
    stats.value = d.stats || { users: 0, clubs: 0, activities: 0, pending: 0 };
    activities.value = d.activities || [];
    trend.value = d.trend || { labels: [], members: [], acts: [] };
    category.value = d.category || { labels: [], counts: [] };
    renderLine();
    renderDonut();
  } catch (e: any) {
    errorMsg.value = e?.message || "加载失败";
  } finally {
    loading.value = false;
  }
}

async function setRange(r: string) {
  range.value = r;
  await load(r);
  t("已切换到：" + r);
}

function renderLine() {
  if (!lineCanvas.value) return;
  if (lineChart) lineChart.destroy();
  lineChart = new Chart(lineCanvas.value, {
    type: "line",
    data: {
      labels: trend.value.labels,
      datasets: [
        {
          label: "新增成员",
          data: trend.value.members,
          borderColor: "#10b981",
          backgroundColor: "rgba(16,185,129,.12)",
          fill: true,
          tension: 0.4,
          pointRadius: 3,
        },
        {
          label: "新增活动",
          data: trend.value.acts,
          borderColor: "#667eea",
          backgroundColor: "rgba(102,126,234,.10)",
          fill: true,
          tension: 0.4,
          pointRadius: 3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "top" } },
      scales: { y: { beginAtZero: true } },
    },
  });
}

function renderDonut() {
  if (!donutCanvas.value) return;
  if (donutChart) donutChart.destroy();
  donutChart = new Chart(donutCanvas.value, {
    type: "doughnut",
    data: {
      labels: category.value.labels,
      datasets: [
        {
          data: category.value.counts,
          backgroundColor: [
            "#667eea",
            "#f59e0b",
            "#10b981",
            "#ef4444",
            "#8b5cf6",
          ],
          borderWidth: 0,
          hoverOffset: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: { legend: { position: "bottom" } },
    },
  });
}

onMounted(() => load(range.value));
onBeforeUnmount(() => {
  lineChart?.destroy();
  donutChart?.destroy();
});
watch(
  () => [trend.value.labels.length, category.value.labels.length],
  () => {
    renderLine();
    renderDonut();
  }
);
</script>

<template>
  <main class="main">
    <div class="topbar">
      <h1>数据概览</h1>
      <div class="user-chip">
        <span>管理员：{{ displayName }}</span>
        <div class="avatar">{{ avatarInitial }}</div>
      </div>
    </div>

    <div class="filter-card">
      <span class="flabel"><i class="far fa-clock"></i> 时间范围</span>
      <button
        v-for="r in ranges"
        :key="r"
        class="pill"
        :class="{ active: range === r }"
        @click="setRange(r)"
      >
        {{ r }}
      </button>
    </div>

    <div v-if="errorMsg" class="notice error">
      <i class="fas fa-triangle-exclamation"></i> {{ errorMsg }}
    </div>

    <div class="stats">
      <div class="stat-card c-green">
        <div class="ico"><i class="fas fa-users"></i></div>
        <div class="label">用户总数</div>
        <div class="value">{{ stats.users }}</div>
        <div class="sub">
          <span class="up"><i class="fas fa-arrow-trend-up"></i> 全部用户</span>
        </div>
      </div>
      <div class="stat-card c-blue">
        <div class="ico"><i class="fas fa-building"></i></div>
        <div class="label">社团总数</div>
        <div class="value">{{ stats.clubs }}</div>
        <div class="sub">
          <span class="up"><i class="fas fa-arrow-trend-up"></i> 已创建</span>
        </div>
      </div>
      <div class="stat-card c-orange">
        <div class="ico"><i class="fas fa-calendar-check"></i></div>
        <div class="label">活动总数</div>
        <div class="value">{{ stats.activities }}</div>
        <div class="sub">
          <span class="up"><i class="fas fa-arrow-trend-up"></i> 已发布</span>
        </div>
      </div>
    </div>

    <div class="charts">
      <div class="panel">
        <h3><i class="fas fa-chart-line"></i> 成员与活动增长趋势</h3>
        <div class="chart-box"><canvas ref="lineCanvas"></canvas></div>
      </div>
      <div class="panel">
        <h3><i class="fas fa-chart-pie"></i> 社团分类分布</h3>
        <div class="chart-box"><canvas ref="donutCanvas"></canvas></div>
      </div>
    </div>

    <div class="panel">
      <h3><i class="fas fa-list-check"></i> 近期活动</h3>
      <div v-if="loading" class="notice">加载中…</div>
      <table v-else>
        <thead>
          <tr>
            <th>活动名称</th>
            <th>所属社团</th>
            <th>举办日期</th>
            <th>报名人数</th>
            <th>状态</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in activities" :key="a.id">
            <td>{{ a.name }}</td>
            <td>{{ a.club }}</td>
            <td>{{ a.date }}</td>
            <td>{{ a.signed }} / {{ a.limit }}</td>
            <td>
              <span class="tag" :class="a.statusKey">{{ a.status }}</span>
            </td>
          </tr>
          <tr v-if="!activities.length">
            <td colspan="5" class="empty">暂无活动</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="toast-wrap">
      <div class="toast" v-for="x in toasts" :key="x.id">{{ x.msg }}</div>
    </div>
  </main>
</template>

<style scoped>
.main {
  flex: 1;
  padding: 1.5rem 2rem 2.5rem;
  min-width: 0;
}
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-radius: 16px;
  padding: 1.1rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
  margin-bottom: 1.3rem;
}
.topbar h1 {
  font-size: 1.3rem;
  font-weight: 700;
}
.user-chip {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  font-size: 0.9rem;
  color: #475569;
}
.user-chip .avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
}
.filter-card {
  background: #fff;
  border-radius: 16px;
  padding: 1rem 1.2rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
  margin-bottom: 1.3rem;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  flex-wrap: wrap;
}
.flabel {
  color: #94a3b8;
  font-size: 0.85rem;
  margin-right: 0.3rem;
}
.pill {
  padding: 0.5rem 1.2rem;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  font-size: 0.88rem;
  cursor: pointer;
  transition: all 0.2s;
}
.pill:hover {
  border-color: #c7d2fe;
}
.pill.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  border-color: transparent;
}
.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.2rem;
  margin-bottom: 1.3rem;
}
.stat-card {
  background: #fff;
  border-radius: 16px;
  padding: 1.4rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
}
.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 26px rgba(31, 41, 82, 0.12);
}
.stat-card .label {
  font-size: 0.85rem;
  color: #94a3b8;
  margin-bottom: 0.6rem;
}
.stat-card .value {
  font-size: 2rem;
  font-weight: 800;
  line-height: 1;
}
.stat-card .sub {
  font-size: 0.78rem;
  color: #94a3b8;
  margin-top: 0.7rem;
}
.stat-card .sub .up {
  color: #10b981;
}
.stat-card .sub .down {
  color: #ef4444;
}
.stat-card .ico {
  position: absolute;
  right: 1.1rem;
  top: 1.1rem;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: #fff;
}
.c-blue .value {
  color: #4f46e5;
}
.c-blue .ico {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
}
.c-green .value {
  color: #10b981;
}
.c-green .ico {
  background: linear-gradient(135deg, #34d399, #10b981);
}
.c-orange .value {
  color: #f59e0b;
}
.c-orange .ico {
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
}
.c-red .value {
  color: #ef4444;
}
.c-red .ico {
  background: linear-gradient(135deg, #f87171, #ef4444);
}
.charts {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1.2rem;
  margin-bottom: 1.3rem;
}
.panel {
  background: #fff;
  border-radius: 16px;
  padding: 1.3rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
}
.panel h3 {
  font-size: 1.02rem;
  font-weight: 700;
  margin-bottom: 1rem;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.panel h3 i {
  color: #667eea;
}
.chart-box {
  position: relative;
  height: 300px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
thead th {
  text-align: left;
  color: #94a3b8;
  font-weight: 600;
  padding: 0.7rem 0.8rem;
  border-bottom: 1px solid #eef1f7;
}
tbody td {
  padding: 0.85rem 0.8rem;
  border-bottom: 1px solid #f3f5fa;
  color: #334155;
}
tbody tr:hover {
  background: #f8fafc;
}
.empty {
  text-align: center;
  color: #94a3b8;
  padding: 2rem;
}
.tag {
  display: inline-block;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
}
.tag.ongoing {
  background: #dcfce7;
  color: #16a34a;
}
.tag.signup {
  background: #dbeafe;
  color: #2563eb;
}
.tag.upcoming {
  background: #fef3c7;
  color: #d97706;
}
.tag.ended {
  background: #e2e8f0;
  color: #64748b;
}
.notice {
  background: #f1f5f9;
  color: #64748b;
  padding: 0.9rem 1.2rem;
  border-radius: 12px;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}
.notice.error {
  background: #fee2e2;
  color: #b91c1c;
}
.toast-wrap {
  position: fixed;
  top: 1.5rem;
  right: 1.5rem;
  z-index: 99;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.toast {
  background: #1e293b;
  color: #fff;
  padding: 0.7rem 1.3rem;
  border-radius: 10px;
  font-size: 0.88rem;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
}
@media (max-width: 1100px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
  .charts {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 720px) {
  .stats {
    grid-template-columns: 1fr;
  }
  .main {
    padding: 1rem;
  }
}
</style>
