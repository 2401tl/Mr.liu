<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useUserStore } from "../../stores/user";
import { listUsers, setUserStatus } from "../../api/admin";

const store = useUserStore();
const displayName = computed(() => store.displayName || "管理员");
const avatarInitial = computed(() => (displayName.value || "A").slice(0, 1));

const kw = ref("");
const role = ref(""); // "" | 学生 | 管理员
const status = ref(""); // "" | on | off
const toasts = ref<{ id: number; msg: string }[]>([]);
let tid = 0;

const users = ref<any[]>([]);
const loading = ref(true);
const errorMsg = ref("");
let loadId = 0;

function t(msg: string) {
  const id = ++tid;
  toasts.value.push({ id, msg });
  setTimeout(
    () => (toasts.value = toasts.value.filter((x) => x.id !== id)),
    2000
  );
}

async function load() {
  const currentLoad = ++loadId;
  loading.value = true;
  errorMsg.value = "";
  try {
    const params: any = {};
    if (kw.value) params.kw = kw.value;
    if (role.value) params.role = role.value === "管理员" ? "admin" : "student";
    if (status.value) params.status = status.value;
    const res: any = await listUsers(params);
    if (currentLoad !== loadId) return;
    users.value = res.data || [];
  } catch (e: any) {
    if (currentLoad !== loadId) return;
    errorMsg.value = e?.message || "加载失败";
  } finally {
    if (currentLoad === loadId) loading.value = false;
  }
}

async function toggle(u: any) {
  try {
    await setUserStatus(u.id, !u.enabled);
    t((u.enabled ? "已禁用 " : "已启用 ") + u.name);
    await load();
  } catch (e: any) {
    t(e?.message || "操作失败");
  }
}

let timer: any = null;
watch([kw, role, status], () => {
  clearTimeout(timer);
  timer = setTimeout(load, 300);
});

onMounted(load);
</script>

<template>
  <main class="main">
    <div class="topbar">
      <h1>用户管理</h1>
      <div class="user-chip">
        <span>管理员：{{ displayName }}</span>
        <div class="avatar">{{ avatarInitial }}</div>
      </div>
    </div>
    <div class="panel">
      <div class="toolbar">
        <div class="search">
          <i class="fas fa-magnifying-glass"></i
          ><input v-model="kw" placeholder="搜索用户名 / 学号" />
        </div>
        <select v-model="role">
          <option value="">全部角色</option>
          <option>学生</option>
          <option>管理员</option>
        </select>
        <select v-model="status">
          <option value="">全部状态</option>
          <option value="on">正常</option>
          <option value="off">已禁用</option>
        </select>
      </div>
      <div v-if="errorMsg" class="notice error">
        <i class="fas fa-triangle-exclamation"></i> {{ errorMsg }}
      </div>
      <div v-else-if="loading && !users.length" class="notice">加载中…</div>
      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>用户</th>
              <th>学号/工号</th>
              <th>角色</th>
              <th>手机号</th>
              <th>注册时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td data-label="用户">
                <div class="u">
                  <div class="av">{{ u.name ? u.name[0] : u.username[0] }}</div>
                  {{ u.name || u.username }}
                </div>
              </td>
              <td data-label="学号/工号">{{ u.no }}</td>
              <td data-label="角色">{{ u.role }}</td>
              <td data-label="手机号">{{ u.phone }}</td>
              <td data-label="注册时间">{{ u.date }}</td>
              <td data-label="状态">
                <span class="tag" :class="u.enabled ? 'on' : 'off'">{{
                  u.enabled ? "正常" : "已禁用"
                }}</span>
              </td>
              <td data-label="操作">
                <button
                  class="btn"
                  :class="u.enabled ? 'warn' : 'ok'"
                  @click="toggle(u)"
                >
                  {{ u.enabled ? "禁用" : "启用" }}
                </button>
              </td>
            </tr>
            <tr v-if="!users.length">
              <td colspan="7" class="empty">没有匹配的用户</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="pager">
        <span>共 {{ users.length }} 条</span>
      </div>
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
.panel {
  background: #fff;
  border-radius: 16px;
  padding: 1.3rem 1.5rem;
  box-shadow: 0 4px 14px rgba(31, 41, 82, 0.05);
}
.toolbar {
  display: flex;
  gap: 0.7rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}
.search {
  flex: 1;
  min-width: 200px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: #f1f5f9;
  border-radius: 10px;
  padding: 0.5rem 0.9rem;
}
.search i {
  color: #94a3b8;
}
.search input {
  flex: 1;
  border: none;
  background: transparent;
  outline: none;
  font-size: 0.9rem;
}
select {
  padding: 0.5rem 0.9rem;
  border-radius: 10px;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 0.88rem;
  color: #475569;
  cursor: pointer;
}
.table-wrap {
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
.u {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}
.av {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 0.9rem;
}
.tag {
  display: inline-block;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}
.tag.on {
  background: #dcfce7;
  color: #16a34a;
}
.tag.off {
  background: #fee2e2;
  color: #b91c1c;
}
.btn {
  padding: 0.4rem 0.9rem;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  font-size: 0.82rem;
  font-weight: 600;
  transition: transform 0.15s;
}
.btn:hover {
  transform: translateY(-1px);
}
.btn.ok {
  background: #dcfce7;
  color: #16a34a;
}
.btn.warn {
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
.empty {
  text-align: center;
  color: #94a3b8;
  padding: 2rem;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.4rem;
  padding-top: 1rem;
  color: #94a3b8;
  font-size: 0.85rem;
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
  .panel {
    padding: 0.9rem;
    border-radius: 14px;
  }
  .toolbar {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 0.55rem;
    margin-bottom: 0.9rem;
  }
  .search {
    grid-column: 1 / -1;
    min-width: 0;
  }
  .search input {
    min-height: 28px;
  }
  select {
    width: 100%;
    min-width: 0;
    min-height: 42px;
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
    justify-content: space-between;
    gap: 1rem;
    padding: 0.55rem 0.1rem;
    border-bottom: 1px dashed #eef1f7;
    text-align: right;
    overflow-wrap: anywhere;
  }
  .data-table tbody td:last-child {
    border-bottom: none;
  }
  .data-table tbody td::before {
    content: attr(data-label);
    flex: 0 0 auto;
    color: #94a3b8;
    font-size: 0.76rem;
    text-align: left;
  }
  .data-table .u {
    justify-content: flex-end;
  }
  .data-table .btn {
    min-height: 38px;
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
  .pager {
    padding-top: 0.75rem;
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
