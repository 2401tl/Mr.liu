<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue";
import { useUserStore } from "../../stores/user";
import {
  listApplications,
  reviewApplication,
  listClubsAdmin,
  createClub,
  deleteClub,
  uploadClubCover,
} from "../../api/admin";

const store = useUserStore();
const displayName = computed(() => store.displayName || "管理员");
const avatarInitial = computed(() => (displayName.value || "A").slice(0, 1));

const view = ref<"apps" | "clubs">("apps");

const appStates = [
  { key: "", label: "全部" },
  { key: "审核中", label: "待审批" },
  { key: "已通过", label: "已通过" },
  { key: "已驳回", label: "已拒绝" },
  { key: "已退出", label: "已退出" },
];
const appState = ref("");
const apps = ref<any[]>([]);
const appsLoading = ref(false);

const clubs = ref<any[]>([]);
const clubsLoading = ref(false);
const totalPending = computed(() => clubs.value.reduce((s, c) => s + (c.pending || 0), 0));

// 新建社团
const CATS = ["学术科技", "体育竞技", "文化艺术", "志愿公益", "创新创业"];
const DEPTS = [
  "信息工程学院",
  "文学院",
  "艺术学院",
  "经济管理学院",
  "体育教学部",
  "校团委",
];
const createVisible = ref(false);
const creating = ref(false);
const emptyForm = () => {
  const n = new Date();
  const curMonth = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
  return {
    name: "",
    category: "",
    cover: "",
    dept: "",
    leader: "",
    teacher: "",
    foundDate: curMonth,
    memberLimit: 100,
    recruit: true,
    brief: "",
    intro: "",
    tags: "",
    requirements: "",
  };
};
const form = reactive<Record<string, any>>(emptyForm());

function openCreate() {
  Object.assign(form, emptyForm());
  createVisible.value = true;
}
function closeCreate() {
  createVisible.value = false;
}

// 社团封面上传
const uploadingCover = ref(false);
const coverInput = ref<HTMLInputElement | null>(null);
async function onCoverPick(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type))
    return t("仅支持 jpg/png/gif/webp 图片");
  if (file.size > 2 * 1024 * 1024) return t("图片大小不能超过 2MB");
  uploadingCover.value = true;
  try {
    const res: any = await uploadClubCover(file);
    form.cover = res?.data?.url || res?.url || "";
    t("封面已上传");
  } catch (err: any) {
    t(err?.message || "封面上传失败");
    input.value = "";
  } finally {
    uploadingCover.value = false;
  }
}
function clearCover() {
  form.cover = "";
  if (coverInput.value) coverInput.value.value = "";
}
async function submitCreate() {
  if (!form.name.trim()) return t("请填写社团名称");
  if (!form.category) return t("请选择分类");
  if (!form.foundDate) return t("请填写成立月份");
  if (!/^\d{4}-\d{2}$/.test(String(form.foundDate)))
    return t("成立月份格式应为 YYYY-MM");
  if (!form.dept) return t("请选择挂靠单位");
  if (!String(form.leader || "").trim()) return t("请填写社长");
  if (!String(form.teacher || "").trim()) return t("请填写指导老师");
  const ml = Number(form.memberLimit);
  if (!Number.isFinite(ml) || ml < 1 || ml > 5000)
    return t("请填写人数上限（1~5000）");
  creating.value = true;
  try {
    const payload = {
      ...form,
      tags: String(form.tags)
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      requirements: String(form.requirements)
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const res: any = await createClub(payload);
    t("已创建社团：" + res.data.name);
    createVisible.value = false;
    view.value = "clubs";
    await loadClubs();
  } catch (e: any) {
    t(e?.message || "创建失败");
  } finally {
    creating.value = false;
  }
}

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

async function loadApps() {
  appsLoading.value = true;
  try {
    const res: any = await listApplications(appState.value || undefined);
    apps.value = res.data || [];
  } catch (e: any) {
    t(e?.message || "加载申请失败");
  } finally {
    appsLoading.value = false;
  }
}
async function loadClubs() {
  clubsLoading.value = true;
  try {
    const res: any = await listClubsAdmin();
    clubs.value = res.data || [];
  } catch (e: any) {
    t(e?.message || "加载社团失败");
  } finally {
    clubsLoading.value = false;
  }
}

async function act(a: any) {
  if (!confirm(`确认通过「${a.applicant}」加入「${a.clubName}」的申请？`))
    return;
  try {
    await reviewApplication(a.id, "approve");
    t(a.applicant + " 已通过：" + a.clubName);
    await loadApps();
    await loadClubs();
  } catch (e: any) {
    t(e?.message || "操作失败");
  }
}

// 驳回（页面内弹窗，避免使用不被预览环境支持的 prompt()）
const rejectVisible = ref(false);
const rejectTarget = ref<any>(null);
const rejectReason = ref("");
const rejecting = ref(false);

function openReject(a: any) {
  rejectTarget.value = a;
  rejectReason.value = "";
  rejectVisible.value = true;
}
function closeReject() {
  if (rejecting.value) return;
  rejectVisible.value = false;
  rejectTarget.value = null;
}
async function submitReject() {
  const a = rejectTarget.value;
  if (!a || rejecting.value) return;
  rejecting.value = true;
  try {
    await reviewApplication(
      a.id,
      "reject",
      rejectReason.value.trim() || undefined
    );
    t(a.applicant + " 已驳回：" + a.clubName);
    rejectVisible.value = false;
    rejectTarget.value = null;
    await loadApps();
  } catch (e: any) {
    t(e?.message || "操作失败");
  } finally {
    rejecting.value = false;
  }
}

async function del(c: any) {
  if (
    !confirm(
      `确认删除「${c.name}」？该操作会级联删除该社团的成员、申请、活动及报名记录，不可恢复。`
    )
  )
    return;
  try {
    await deleteClub(c.id);
    t("已删除社团：" + c.name);
    await loadClubs();
    await loadApps();
  } catch (e: any) {
    t(e?.message || "删除失败");
  }
}

function switchView(v: "apps" | "clubs") {
  view.value = v;
  if (v === "apps") loadApps();
  else loadClubs();
}
function switchAppState(s: string) {
  appState.value = s;
  loadApps();
}

onMounted(() => {
  loadApps();
  loadClubs();
});
</script>

<template>
  <main class="main">
    <div class="topbar">
      <div class="topbar-left">
        <h1>社团管理</h1>
        <button class="btn primary" @click="openCreate">
          <i class="fas fa-plus"></i> 新建社团
        </button>
      </div>
      <div class="user-chip">
        <span>管理员：{{ displayName }}</span>
        <div class="avatar">{{ avatarInitial }}</div>
      </div>
    </div>

    <div class="view-tabs">
      <button :class="{ active: view === 'apps' }" @click="switchView('apps')">
        入团申请
        <span class="badge" v-if="totalPending">{{ totalPending }}</span>
      </button>
      <button :class="{ active: view === 'clubs' }" @click="switchView('clubs')">
        社团列表
        <span class="badge gray">{{ clubs.length }}</span>
      </button>
    </div>

    <!-- 入团申请审批 -->
    <div v-if="view === 'apps'" class="panel">
      <div class="tabs">
        <button
          v-for="s in appStates"
          :key="s.key"
          :class="{ active: appState === s.key }"
          @click="switchAppState(s.key)"
        >
          {{ s.label }}
        </button>
      </div>
      <div v-if="appsLoading" class="notice">加载中…</div>
      <div v-else class="table-wrap">
        <table class="data-table">
        <thead>
          <tr>
            <th>申请人</th>
            <th>学号</th>
            <th>申请社团</th>
            <th>社团分类</th>
            <th>申请时间</th>
            <th>状态</th>
            <th>备注</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in apps" :key="a.id">
            <td data-label="申请人">{{ a.applicant }}</td>
            <td data-label="学号">{{ a.applicantNo }}</td>
            <td data-label="申请社团">{{ a.clubName }}</td>
            <td data-label="社团分类">{{ a.clubCat }}</td>
            <td data-label="申请时间">{{ a.applyTime }}</td>
            <td data-label="状态">
              <span class="tag" :class="a.statusKey">{{ a.status }}</span>
            </td>
            <td data-label="备注">{{ a.reason || "—" }}</td>
            <td data-label="操作">
              <template v-if="a.status === '审核中'">
                <button class="btn ok" @click="act(a)">通过</button>
                <button class="btn no" @click="openReject(a)">驳回</button>
              </template>
              <span v-else class="muted">已处理</span>
            </td>
          </tr>
          <tr v-if="!apps.length">
            <td colspan="8" class="empty">暂无申请</td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>

    <!-- 社团列表 -->
    <div v-if="view === 'clubs'" class="panel">
      <div v-if="clubsLoading" class="notice">加载中…</div>
      <div v-else class="table-wrap">
        <table class="data-table">
        <thead>
          <tr>
            <th>社团名称</th>
            <th>分类</th>
            <th>负责人</th>
            <th>成员数</th>
            <th>待审批</th>
            <th>成立日期</th>
            <th>招新状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in clubs" :key="c.id">
            <td data-label="社团名称">{{ c.name }}</td>
            <td data-label="分类">{{ c.cat }}</td>
            <td data-label="负责人">{{ c.owner }}</td>
            <td data-label="成员数">{{ c.members }} / {{ c.memberLimit }}</td>
            <td data-label="待审批">
              <span v-if="c.pending > 0" class="badge">{{ c.pending }}</span>
              <span v-else class="muted">—</span>
            </td>
            <td data-label="成立日期">{{ c.date }}</td>
            <td data-label="招新状态">
              <span class="tag" :class="c.recruit ? 'approved' : 'rejected'">
                {{ c.recruit ? "开放招新" : "已停招" }}
              </span>
            </td>
            <td data-label="操作">
              <button class="btn danger" @click="del(c)">删除</button>
            </td>
          </tr>
          <tr v-if="!clubs.length">
            <td colspan="8" class="empty">暂无社团</td>
          </tr>
        </tbody>
      </table>
      </div>
    </div>

    <div class="toast-wrap">
      <div class="toast" v-for="x in toasts" :key="x.id">{{ x.msg }}</div>
    </div>
  </main>

  <Teleport to="body">
    <div v-if="createVisible" class="modal-mask" @click.self="closeCreate">
      <div class="modal">
        <div class="modal-header">
          <h3>新建社团</h3>
          <button class="modal-close" @click="closeCreate">
            <i class="fas fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body">
          <div class="frow">
            <div class="fcell">
              <label>社团名称 *</label>
              <input v-model="form.name" maxlength="100" placeholder="例如：计算机科学社" />
            </div>
            <div class="fcell">
              <label>分类 *</label>
              <select v-model="form.category">
                <option value="" disabled>请选择</option>
                <option v-for="c in CATS" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
          </div>
          <div class="fcell full">
            <label>社团封面</label>
            <div class="cover-upload">
              <div v-if="form.cover" class="cover-preview">
                <img :src="form.cover" alt="封面预览" />
                <button
                  type="button"
                  class="cover-remove"
                  title="移除封面"
                  @click="clearCover"
                >
                  <i class="fas fa-xmark"></i>
                </button>
              </div>
              <label v-else class="cover-picker">
                <input
                  ref="coverInput"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  class="cover-file"
                  :disabled="uploadingCover"
                  @change="onCoverPick"
                />
                <span v-if="!uploadingCover" class="cover-hint">
                  <i class="fas fa-image"></i>
                  <em>点击上传封面图片</em>
                  <small>支持 jpg / png / gif / webp，不超过 2MB</small>
                </span>
                <span v-else class="cover-hint">
                  <i class="fas fa-spinner fa-spin"></i>
                  <em>上传中…</em>
                </span>
              </label>
            </div>
          </div>
          <div class="frow">
            <div class="fcell">
              <label>成立月份 *</label>
              <input v-model="form.foundDate" maxlength="7" placeholder="YYYY-MM" />
            </div>
            <div class="fcell">
              <label>人数上限 *</label>
              <input type="number" v-model.number="form.memberLimit" min="1" max="5000" />
            </div>
          </div>
          <div class="frow">
            <div class="fcell">
              <label>挂靠单位 *</label>
              <select v-model="form.dept">
                <option value="" disabled>请选择</option>
                <option v-for="d in DEPTS" :key="d" :value="d">{{ d }}</option>
              </select>
            </div>
            <div class="fcell">
              <label>社长 *</label>
              <input v-model="form.leader" />
            </div>
          </div>
          <div class="frow">
            <div class="fcell">
              <label>指导老师 *</label>
              <input v-model="form.teacher" />
            </div>
            <div class="fcell chk-cell">
              <label class="chk">
                <input type="checkbox" v-model="form.recruit" /> 开放招新
              </label>
            </div>
          </div>
          <div class="fcell full">
            <label>一句话简介</label>
            <input v-model="form.brief" maxlength="500" />
          </div>
          <div class="fcell full">
            <label>详细介绍</label>
            <textarea v-model="form.intro" rows="3"></textarea>
          </div>
          <div class="fcell full">
            <label>标签（英文/中文逗号分隔，最多 10 个）</label>
            <input v-model="form.tags" placeholder="编程,算法,开源" />
          </div>
          <div class="fcell full">
            <label>招新要求（每行一条，最多 10 条）</label>
            <textarea v-model="form.requirements" rows="2" placeholder="对编程有浓厚兴趣&#10;每周能参加一次活动"></textarea>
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

  <!-- 驳回入团申请 -->
  <Teleport to="body">
    <div v-if="rejectVisible" class="modal-mask" @click.self="closeReject">
      <div class="modal" style="max-width: 440px">
        <div class="modal-header">
          <h3>驳回入团申请</h3>
          <button class="modal-close" @click="closeReject">
            <i class="fas fa-xmark"></i>
          </button>
        </div>
        <div class="modal-body">
          <p style="margin: 0 0 0.9rem; color: #475569; font-size: 0.92rem">
            确定驳回
            <b>{{ rejectTarget?.applicant }}</b> 加入
            <b>{{ rejectTarget?.clubName }}</b> 的申请吗？
          </p>
          <div class="fcell">
            <label>拒绝原因（可选）</label>
            <textarea
              v-model="rejectReason"
              rows="3"
              maxlength="200"
              placeholder="例如：不符合本社团招新要求"
            ></textarea>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn ghost" :disabled="rejecting" @click="closeReject">
            取消
          </button>
          <button class="btn no" :disabled="rejecting" @click="submitReject">
            {{ rejecting ? "提交中…" : "确认驳回" }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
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
.view-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.view-tabs button {
  padding: 0.6rem 1.3rem;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  cursor: pointer;
  font-size: 0.9rem;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.view-tabs button.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  border-color: transparent;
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
.badge.gray {
  background: rgba(148, 163, 184, 0.35);
  color: #475569;
}
.view-tabs button.active .badge.gray {
  background: rgba(255, 255, 255, 0.28);
  color: #fff;
}
.tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.1rem;
}
.tabs button {
  padding: 0.55rem 1.2rem;
  border-radius: 999px;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #64748b;
  cursor: pointer;
  font-size: 0.88rem;
}
.tabs button.active {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  border-color: transparent;
}
.panel {
  background: #fff;
  border-radius: 16px;
  padding: 1.3rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
}
.table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 0.9rem;
}
thead th {
  text-align: left;
  color: #94a3b8;
  font-weight: 600;
  padding: 0.8rem;
  border-bottom: 2px solid #eef1f7;
  white-space: nowrap;
}
tbody td {
  padding: 0.9rem 0.8rem;
  border-bottom: 1px solid #f3f5fa;
  color: #334155;
  white-space: nowrap;
}
tbody tr:hover {
  background: #f8fafc;
}
.empty {
  text-align: center;
  color: #94a3b8;
  padding: 2rem;
}
.muted {
  color: #94a3b8;
  font-size: 0.85rem;
}
.tag {
  display: inline-block;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}
.tag.pending {
  background: #fef3c7;
  color: #d97706;
}
.tag.approved {
  background: #dcfce7;
  color: #16a34a;
}
.tag.rejected {
  background: #fee2e2;
  color: #b91c1c;
}
.tag.left {
  background: #f1f5f9;
  color: #64748b;
}
.btn {
  padding: 0.42rem 0.9rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
  margin-right: 0.3rem;
  transition: transform 0.15s;
}
.btn:hover {
  transform: translateY(-1px);
}
.btn.ok {
  background: #dcfce7;
  color: #16a34a;
}
.btn.no {
  background: #fef3c7;
  color: #d97706;
}
.btn.danger {
  background: #fee2e2;
  color: #b91c1c;
}
.btn.ghost {
  background: #f1f5f9;
  color: #475569;
}
.notice {
  background: #f1f5f9;
  color: #64748b;
  padding: 0.9rem 1.2rem;
  border-radius: 12px;
  font-size: 0.9rem;
  margin-bottom: 1rem;
}
.notice.warn {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fde68a;
  font-weight: 600;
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
}
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal {
  width: min(720px, 92vw);
  max-height: 90vh;
  overflow: auto;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35);
}
.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.5rem;
  border-bottom: 1px solid #eef1f7;
  position: sticky;
  top: 0;
  background: #fff;
}
.modal-header h3 {
  font-size: 1.1rem;
  font-weight: 700;
}
.modal-close {
  background: none;
  border: none;
  font-size: 1.1rem;
  color: #64748b;
  cursor: pointer;
}
.modal-body {
  padding: 1.2rem 1.5rem;
}
.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid #eef1f7;
  background: #f8fafc;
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
.fcell input[type="color"] {
  padding: 0.2rem;
  height: 38px;
  width: 100%;
}
.chk {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #475569;
  font-size: 0.9rem;
  margin-top: 0.3rem;
  cursor: pointer;
}
/* 开放招新勾选框（已移入 fcell，重置通用 input 文本框样式） */
.chk-cell {
  justify-content: flex-end;
}
.chk-cell .chk {
  margin-top: 1.35rem;
}
.chk-cell input[type="checkbox"] {
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 0;
  background: none;
  accent-color: #6366f1;
  cursor: pointer;
}
/* 社团封面上传 */
.cover-upload {
  position: relative;
}
.cover-picker {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 130px;
  border: 1.5px dashed #cbd5e1;
  border-radius: 10px;
  background: #f8fafc;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.cover-picker:hover {
  border-color: #818cf8;
  background: #eef2ff;
}
.cover-file {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  border: none;
  opacity: 0;
  pointer-events: none;
}
.cover-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  color: #64748b;
  pointer-events: none;
}
.cover-hint i {
  font-size: 1.4rem;
  color: #94a3b8;
}
.cover-hint em {
  font-style: normal;
  font-weight: 600;
  font-size: 0.9rem;
  color: #475569;
}
.cover-hint small {
  font-size: 0.75rem;
  color: #94a3b8;
}
.cover-preview {
  position: relative;
  width: 100%;
  height: 170px;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid #e2e8f0;
}
.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.cover-remove {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 50%;
  background: rgba(15, 23, 42, 0.6);
  color: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
  transition: background 0.15s;
}
.cover-remove:hover {
  background: #ef4444;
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
    margin-bottom: 0.85rem;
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
  .view-tabs {
    gap: 0.5rem;
    margin-bottom: 0.8rem;
  }
  .view-tabs button {
    min-height: 42px;
    flex: 1;
    justify-content: center;
    padding: 0.5rem 0.7rem;
  }
  .panel {
    padding: 0.85rem;
    border-radius: 14px;
  }
  .tabs {
    gap: 0.4rem;
    margin-bottom: 0.9rem;
    overflow-x: auto;
    padding-bottom: 0.15rem;
    scrollbar-width: none;
  }
  .tabs::-webkit-scrollbar {
    display: none;
  }
  .tabs button {
    min-height: 38px;
    flex: 0 0 auto;
    padding: 0.45rem 0.9rem;
    white-space: nowrap;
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
    white-space: normal;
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
    margin-right: 0;
    padding: 0.4rem 1rem;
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
    width: 100%;
    max-width: none !important;
    max-height: 92dvh;
    border-radius: 20px 20px 0 0;
  }
  .modal-header {
    padding: 0.9rem 1rem;
  }
  .modal-close {
    width: 40px;
    height: 40px;
  }
  .modal-body {
    padding: 1rem;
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
  .fcell input,
  .fcell select,
  .fcell textarea {
    min-height: 46px;
  }
  .chk-cell {
    justify-content: flex-start;
    min-height: 46px;
  }
  .chk-cell .chk {
    margin-top: 0;
  }
  .cover-preview {
    height: 145px;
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
