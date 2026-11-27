<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from "vue";
import { useUserStore } from "../../stores/user";
import {
  listActivitiesAdmin,
  createActivity,
  listClubsAdmin,
  getActivityDetail,
  deleteActivity,
  reviewSignup,
} from "../../api/admin";

const store = useUserStore();
const displayName = computed(() => store.displayName || "管理员");
const avatarInitial = computed(() => (displayName.value || "A").slice(0, 1));

const kw = ref("");
const acts = ref<any[]>([]);
const loading = ref(false);
const errorMsg = ref("");
let loadId = 0;
const toasts = ref<{ id: number; msg: string }[]>([]);
let tid = 0;
function t(msg: string) {
  const id = ++tid;
  toasts.value.push({ id, msg });
  setTimeout(
    () => (toasts.value = toasts.value.filter((x) => x.id !== id)),
    2000
  );
}

// ---------- 新建活动 ----------
const STATUSES = ["报名中", "进行中", "未开始", "已结束"];
const createVisible = ref(false);
const creating = ref(false);
const clubOptions = ref<any[]>([]);
const clubsLoading = ref(false);
const emptyForm = () => ({
  clubId: 0,
  title: "",
  place: "",
  month: "",
  day: "",
  status: "报名中",
  limit: 50,
  description: "",
});
const form = reactive<Record<string, any>>(emptyForm());

async function ensureClubOptions() {
  if (clubOptions.value.length || clubsLoading.value) return;
  clubsLoading.value = true;
  try {
    const res: any = await listClubsAdmin();
    clubOptions.value = res.data || [];
  } catch (e: any) {
    t(e?.message || "加载社团列表失败");
  } finally {
    clubsLoading.value = false;
  }
}

async function openCreate() {
  Object.assign(form, emptyForm());
  createVisible.value = true;
  await ensureClubOptions();
}
function closeCreate() {
  createVisible.value = false;
}
async function submitCreate() {
  if (!form.clubId) return t("请选择所属社团");
  if (!form.title || !String(form.title).trim()) return t("请填写活动标题");
  const m = String(form.month).trim();
  const d = String(form.day).trim();
  if (!/^\d{1,2}$/.test(m) || Number(m) < 1 || Number(m) > 12) return t("月份应为 1~12");
  if (!/^\d{1,2}$/.test(d) || Number(d) < 1 || Number(d) > 31) return t("日期应为 1~31");
  if (!STATUSES.includes(form.status)) return t("请选择活动状态");
  if (form.limit < 1 || form.limit > 5000) return t("人数上限需在 1~5000 之间");
  creating.value = true;
  try {
    const res: any = await createActivity({ ...form, month: m, day: d });
    t("已创建活动：" + res.data.title);
    createVisible.value = false;
    await load();
  } catch (e: any) {
    t(e?.message || "创建失败");
  } finally {
    creating.value = false;
  }
}

// ---------- 详情弹窗 ----------
const detailVisible = ref(false);
const detailLoading = ref(false);
const detailData = ref<any>(null);

async function openDetail(id: number) {
  detailVisible.value = true;
  detailLoading.value = true;
  detailData.value = null;
  try {
    const res: any = await getActivityDetail(id);
    detailData.value = res.data;
  } catch (e: any) {
    t(e?.message || "获取详情失败");
    detailVisible.value = false;
  } finally {
    detailLoading.value = false;
  }
}

function closeDetail() {
  detailVisible.value = false;
}

async function reviewSignupAction(signupId: number, action: 'approve' | 'reject') {
  try {
    await reviewSignup(signupId, action);
    t(action === 'approve' ? '已通过' : '已驳回');
    // 刷新详情
    if (detailData.value) {
      const res: any = await getActivityDetail(detailData.value.id);
      detailData.value = res.data;
    }
  } catch (e: any) {
    t(e?.message || '操作失败');
  }
}

async function load() {
  const currentLoad = ++loadId;
  loading.value = true;
  errorMsg.value = "";
  try {
    const res: any = await listActivitiesAdmin(kw.value ? { kw: kw.value } : {});
    if (currentLoad !== loadId) return;
    acts.value = res.data || [];
  } catch (e: any) {
    if (currentLoad !== loadId) return;
    errorMsg.value = e?.message || "加载失败";
  } finally {
    if (currentLoad === loadId) loading.value = false;
  }
}

async function del(a: any) {
  if (!confirm(`确认删除活动「${a.name}」？将同时清除该活动的所有报名记录。`))
    return;
  try {
    await deleteActivity(a.id);
    t("已删除：" + a.name);
    await load();
  } catch (e: any) {
    t(e?.message || "删除失败");
  }
}

let timer: any = null;
watch(kw, () => {
  clearTimeout(timer);
  timer = setTimeout(load, 300);
});

onMounted(load);
</script>

<template>
  <main class="main">
    <div class="topbar">
      <div class="topbar-left">
        <h1>活动管理</h1>
        <button class="btn primary" @click="openCreate">
          <i class="fas fa-plus"></i> 新建活动
        </button>
      </div>
      <div class="user-chip">
        <span>管理员：{{ displayName }}</span>
        <div class="avatar">{{ avatarInitial }}</div>
      </div>
    </div>
    <div class="panel">
      <div class="toolbar">
        <div class="search">
          <i class="fas fa-magnifying-glass"></i
          ><input v-model="kw" placeholder="搜索活动名称 / 社团" />
        </div>
      </div>
      <div v-if="errorMsg" class="notice error">
        <i class="fas fa-triangle-exclamation"></i> {{ errorMsg }}
      </div>
      <div v-else-if="loading && !acts.length" class="notice">加载中…</div>
      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>活动名称</th>
              <th>所属社团</th>
              <th>举办时间</th>
              <th>报名人数</th>
              <th>待审批</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in acts" :key="a.id">
              <td data-label="活动名称">{{ a.name }}</td>
              <td data-label="所属社团">{{ a.club }}</td>
              <td data-label="举办时间">{{ a.date }}</td>
              <td data-label="报名人数">{{ a.signed }} / {{ a.limit }}</td>
              <td data-label="待审批">
                <span v-if="a.pending > 0" class="badge">{{ a.pending }}</span>
                <span v-else class="muted">—</span>
              </td>
              <td data-label="状态">
                <span class="tag" :class="a.statusKey">{{ a.status }}</span>
              </td>
              <td data-label="操作">
                <button class="btn ghost" @click="openDetail(a.id)">
                  详情</button
                ><button class="btn danger" @click="del(a)">删除</button>
              </td>
            </tr>
            <tr v-if="!acts.length">
              <td colspan="7" class="empty">暂无活动</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="toast-wrap">
      <div class="toast" v-for="x in toasts" :key="x.id">{{ x.msg }}</div>
    </div>

    <!-- 详情弹窗 -->
    <Teleport to="body">
      <div v-if="detailVisible" class="modal-mask" @click.self="closeDetail">
        <div class="modal">
          <div class="modal-header">
            <h3>活动详情</h3>
            <button class="modal-close" @click="closeDetail"><i class="fas fa-xmark"></i></button>
          </div>
          <div class="modal-body" v-if="detailLoading">
            <div class="notice">加载中…</div>
          </div>
          <div class="modal-body" v-else-if="detailData">
            <div class="detail-grid">
              <div class="detail-item"><label>活动名称</label><span>{{ detailData.title }}</span></div>
              <div class="detail-item"><label>所属社团</label><span>{{ detailData.clubName }}</span></div>
              <div class="detail-item"><label>举办时间</label><span>{{ detailData.date }}</span></div>
              <div class="detail-item"><label>举办地点</label><span>{{ detailData.place || '—' }}</span></div>
              <div class="detail-item"><label>状态</label><span class="tag" :class="detailData.statusKey">{{ detailData.status }}</span></div>
              <div class="detail-item"><label>报名人数</label><span>{{ detailData.signed }} / {{ detailData.limit }}</span></div>
              <div class="detail-item" v-if="detailData.pending"><label>待审批</label><span style="color:#d97706;font-weight:600">{{ detailData.pending }} 人</span></div>
              <div class="detail-item full"><label>活动描述</label><span>{{ detailData.description || '暂无描述' }}</span></div>
              <div class="detail-item full" v-if="detailData.createdAt"><label>创建时间</label><span>{{ detailData.createdAt }}</span></div>
            </div>
            <h4 class="section-title">报名学生（{{ detailData.signups.length }}人）</h4>
            <div class="modal-table-wrap">
              <table class="sub-table">
                <thead><tr><th>#</th><th>姓名</th><th>学号</th><th>手机号</th><th>报名时间</th><th>状态</th><th>操作</th></tr></thead>
                <tbody>
                  <tr v-for="(s, idx) in detailData.signups" :key="idx">
                    <td>{{ Number(idx) + 1 }}</td>
                    <td>{{ s.name }}</td>
                    <td>{{ s.studentId }}</td>
                    <td>{{ s.phone }}</td>
                    <td>{{ s.time }}</td>
                    <td><span class="tag" :class="s.status==='已通过'?'ongoing':s.status==='已驳回'?'ended':'upcoming'">{{ s.status }}</span></td>
                    <td v-if="s.status==='待审批'">
                      <button class="btn approve" @click="reviewSignupAction(s.signupId,'approve')">通过</button>
                      <button class="btn reject" @click="reviewSignupAction(s.signupId,'reject')">驳回</button>
                    </td>
                    <td v-else>—</td>
                  </tr>
                  <tr v-if="!detailData.signups.length"><td colspan="7" class="empty">暂无报名记录</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 新建活动弹窗 -->
    <Teleport to="body">
      <div v-if="createVisible" class="modal-mask" @click.self="closeCreate">
        <div class="modal">
          <div class="modal-header">
            <h3>新建活动</h3>
            <button class="modal-close" @click="closeCreate">
              <i class="fas fa-xmark"></i>
            </button>
          </div>
          <div class="modal-body">
            <div class="frow">
              <div class="fcell">
                <label>所属社团 *</label>
                <select v-model.number="form.clubId">
                  <option :value="0" disabled>
                    {{ clubsLoading ? "加载中…" : "请选择" }}
                  </option>
                  <option v-for="c in clubOptions" :key="c.id" :value="c.id">
                    {{ c.name }}（{{ c.cat }}）
                  </option>
                </select>
              </div>
              <div class="fcell">
                <label>活动标题 *</label>
                <input v-model="form.title" maxlength="200" placeholder="例如：程序设计大赛" />
              </div>
            </div>
            <div class="frow">
              <div class="fcell">
                <label>举办地点</label>
                <input v-model="form.place" maxlength="200" placeholder="例如：实训楼 A101" />
              </div>
              <div class="fcell">
                <label>活动状态</label>
                <select v-model="form.status">
                  <option v-for="s in STATUSES" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
            </div>
            <div class="frow">
              <div class="fcell">
                <label>月份 *</label>
                <input type="number" v-model.number="form.month" min="1" max="12" placeholder="10" />
              </div>
              <div class="fcell">
                <label>日期 *</label>
                <input type="number" v-model.number="form.day" min="1" max="31" placeholder="20" />
              </div>
            </div>
            <div class="frow">
              <div class="fcell">
                <label>人数上限</label>
                <input type="number" v-model.number="form.limit" min="1" max="5000" />
              </div>
              <div class="fcell" aria-hidden="true"></div>
            </div>
            <div class="fcell full">
              <label>活动描述</label>
              <textarea v-model="form.description" rows="3" maxlength="500"></textarea>
            </div>
          </div>
          <div class="modal-foot">
            <button class="btn ghost" @click="closeCreate">取消</button>
            <button class="btn primary" :disabled="creating" @click="submitCreate">
              {{ creating ? "提交中…" : "确认创建" }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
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
.panel {
  background: #fff;
  border-radius: 16px;
  padding: 1.3rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
}
.toolbar {
  display: flex;
  gap: 0.8rem;
  align-items: center;
  margin-bottom: 1.1rem;
  flex-wrap: wrap;
}
.search {
  flex: 1;
  min-width: 220px;
  position: relative;
}
.search i {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
}
.search input {
  width: 100%;
  padding: 0.7rem 1rem 0.7rem 2.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  outline: none;
  font-size: 0.9rem;
  background: #f8fafc;
}
.search input:focus {
  border-color: #818cf8;
  background: #fff;
}
.table-wrap,
.modal-table-wrap {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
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
  padding: 0.8rem;
  border-bottom: 2px solid #eef1f7;
}
tbody td {
  padding: 0.9rem 0.8rem;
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
  font-size: 0.78rem;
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
.btn {
  padding: 0.45rem 0.9rem;
  border: none;
  border-radius: 8px;
  font-size: 0.82rem;
  cursor: pointer;
  margin-right: 0.4rem;
}
.btn.ghost {
  background: #eef2ff;
  color: #4f46e5;
}
.btn.danger {
  background: #fee2e2;
  color: #dc2626;
}
.btn:hover {
  filter: brightness(0.96);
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
.notice.warn {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fde68a;
  font-weight: 600;
}
.badge {
  display: inline-block;
  min-width: 1.5rem;
  text-align: center;
  background: #ffedd5;
  color: #ea580c;
  border-radius: 999px;
  padding: 0.15rem 0.55rem;
  font-size: 0.78rem;
  font-weight: 700;
}
.muted {
  color: #94a3b8;
}
.toast {
  background: #1e293b;
  color: #fff;
  padding: 0.7rem 1.3rem;
  border-radius: 10px;
  font-size: 0.88rem;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
}
/* 详情弹窗 */
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
  padding: 1.5rem;
}
.modal {
  background: #fff;
  border-radius: 16px;
  width: 100%;
  max-width: 640px;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.18);
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid #f1f5f9;
  position: sticky;
  top: 0;
  background: #fff;
  border-radius: 16px 16px 0 0;
  z-index: 1;
}
.modal-header h3 {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e293b;
}
.modal-close {
  border: none;
  background: #f1f5f9;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 1rem;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: 0.15s;
}
.modal-close:hover {
  background: #fee2e2;
  color: #dc2626;
}
.modal-body {
  padding: 1.5rem;
}
.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.detail-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}
.detail-item.full {
  grid-column: 1 / -1;
}
.detail-item label {
  font-size: 0.78rem;
  color: #94a3b8;
  font-weight: 600;
}
.detail-item span {
  font-size: 0.92rem;
  color: #334155;
}
.section-title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #1e293b;
  margin-bottom: 0.8rem;
}
.sub-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}
.sub-table thead th {
  text-align: left;
  color: #94a3b8;
  font-weight: 600;
  padding: 0.6rem 0.5rem;
  border-bottom: 2px solid #eef1f7;
}
.sub-table tbody td {
  padding: 0.6rem 0.5rem;
  border-bottom: 1px solid #f3f5fa;
  color: #334155;
}
.btn.approve {
  background: #dcfce7;
  color: #16a34a;
  padding: 0.3rem 0.6rem;
  font-size: 0.78rem;
  margin-right: 0.3rem;
}
.btn.reject {
  background: #fee2e2;
  color: #dc2626;
  padding: 0.3rem 0.6rem;
  font-size: 0.78rem;
}
.topbar-left {
  display: flex;
  align-items: center;
  gap: 1rem;
}
.btn.primary {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 1rem;
  font-weight: 600;
}
.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid #f1f5f9;
  background: #f8fafc;
  border-radius: 0 0 16px 16px;
  position: sticky;
  bottom: 0;
}
.frow {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
  margin-bottom: 0.9rem;
}
.fcell {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-bottom: 0.9rem;
}
.frow .fcell {
  margin-bottom: 0;
}
.fcell label {
  font-size: 0.85rem;
  color: #475569;
  font-weight: 500;
}
.fcell input,
.fcell select,
.fcell textarea {
  padding: 0.55rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.9rem;
  outline: none;
  background: #fff;
  color: #334155;
  font-family: inherit;
}
.fcell input:focus,
.fcell select:focus,
.fcell textarea:focus {
  border-color: #818cf8;
}
@media (max-width: 720px) {
  .main {
    padding: 1rem 1rem calc(1.5rem + env(safe-area-inset-bottom));
  }
  .topbar {
    align-items: flex-start;
    gap: 0.6rem;
    padding: 0.9rem 1rem;
    border-radius: 14px;
    margin-bottom: 0.9rem;
  }
  .topbar-left {
    min-width: 0;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .topbar h1 {
    font-size: 1.15rem;
  }
  .user-chip {
    font-size: 0;
  }
  .user-chip .avatar {
    width: 34px;
    height: 34px;
    font-size: 0.85rem;
  }
  .btn.primary {
    min-height: 40px;
    padding: 0.45rem 0.8rem;
  }
  .panel {
    padding: 0.9rem;
    border-radius: 14px;
  }
  .toolbar {
    margin-bottom: 0.8rem;
  }
  .search {
    min-width: 0;
  }
  .search input {
    min-height: 44px;
  }
  .data-table {
    min-width: 0;
  }
  .data-table thead {
    display: none;
  }
  .data-table,
  .data-table tbody,
  .data-table tr,
  .data-table td {
    display: block;
    width: 100%;
  }
  .data-table tbody tr {
    margin-bottom: 0.75rem;
    padding: 0.75rem;
    border: 1px solid #eef1f7;
    border-radius: 12px;
  }
  .data-table tbody tr:last-child {
    margin-bottom: 0;
  }
  .data-table tbody tr:hover {
    background: #fff;
  }
  .data-table tbody td {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 1rem;
    padding: 0.55rem 0.1rem;
    border-bottom: 1px dashed #eef1f7;
    text-align: right;
    overflow-wrap: anywhere;
  }
  .data-table tbody td:last-child {
    border-bottom: none;
    padding-top: 0.7rem;
  }
  .data-table tbody td::before {
    content: attr(data-label);
    margin-right: auto;
    flex: 0 0 auto;
    color: #94a3b8;
    font-size: 0.76rem;
    text-align: left;
  }
  .data-table .btn {
    min-height: 38px;
    margin-right: 0.4rem;
    padding: 0.4rem 0.9rem;
  }
  .data-table .btn:last-child {
    margin-right: 0;
  }
  .data-table .empty {
    display: block !important;
    padding: 2rem 0;
    border: none;
    text-align: center;
  }
  .data-table .empty::before {
    display: none;
  }
  .modal-mask {
    align-items: flex-end;
    padding: 0;
  }
  .modal {
    max-width: none;
    max-height: 92dvh;
    border-radius: 20px 20px 0 0;
  }
  .modal-header {
    padding: 0.95rem 1rem;
    border-radius: 20px 20px 0 0;
  }
  .modal-close {
    width: 40px;
    height: 40px;
  }
  .modal-body {
    padding: 1rem;
  }
  .detail-grid {
    grid-template-columns: 1fr;
    gap: 0.8rem;
  }
  .detail-item.full {
    grid-column: auto;
  }
  .modal-table-wrap {
    margin: 0 -1rem;
    padding: 0 1rem;
  }
  .sub-table {
    min-width: 640px;
  }
  .sub-table .btn {
    min-height: 36px;
  }
  .modal-foot {
    gap: 0.5rem;
    padding: 0.8rem 1rem calc(0.8rem + env(safe-area-inset-bottom));
  }
  .modal-foot .btn {
    min-height: 44px;
    flex: 1;
    margin-right: 0;
  }
  .frow {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .fcell {
    margin-bottom: 0.8rem;
  }
  .fcell[aria-hidden="true"] {
    display: none;
  }
  .fcell input,
  .fcell select,
  .fcell textarea {
    min-height: 46px;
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
