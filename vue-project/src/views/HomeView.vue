<template>
  <div class="login-page">
    <!-- Toast 通知 -->
    <div class="toast-wrap">
      <div v-for="t in toasts" :key="t.id" :class="['toast-item', t.type]">
        <div :class="t.icon" class="toast-icon"></div>
        {{ t.msg }}
      </div>
    </div>

    <!-- 主卡片 -->
    <div class="login-card">
      <!-- 左侧品牌区 -->
      <div class="brand">
        <div class="fas fa-people-group brand-icon"></div>
        <h2>高校社团管理<br />高效便捷</h2>
        <p>一站式社团管理平台，助力校园社团招新、活动组织与成员协作。</p>
        <ul>
          <li>
            <div class="fas fa-user-plus li-icon"></div>
            在线招新，高效管理
          </li>
          <li>
            <div class="fas fa-calendar-check li-icon"></div>
            活动发布，一键报名
          </li>
          <li>
            <div class="fas fa-bullhorn li-icon"></div>
            社团公告，实时触达
          </li>
          <li>
            <div class="fas fa-chart-bar li-icon"></div>
            数据统计，运营清晰
          </li>
        </ul>
      </div>

      <!-- 右侧表单区 -->
      <div class="form-area">
        <!-- 切换标签 -->
        <div class="tabs">
          <button :class="{ active: tab === 'login' }" @click="tab = 'login'">
            登录
          </button>
          <button
            :class="{ active: tab === 'register' }"
            @click="tab = 'register'"
          >
            注册
          </button>
        </div>

        <!-- 登录面板 -->
        <div v-show="tab === 'login'">
          <form @submit.prevent="handleLogin">
            <div class="field">
              <label>账号</label>
              <div class="input-box">
                <div class="fas fa-user input-icon"></div>
                <input
                  type="text"
                  v-model="loginForm.username"
                  placeholder="学号 / 工号"
                />
              </div>
            </div>
            <div class="field">
              <label>密码</label>
              <div class="input-box">
                <div class="fas fa-lock input-icon"></div>
                <input
                  :type="showPwd ? 'text' : 'password'"
                  v-model="loginForm.password"
                  placeholder="密码"
                />
                <div
                  :class="
                    showPwd
                      ? 'fas fa-eye toggle-eye'
                      : 'fas fa-eye-slash toggle-eye'
                  "
                  @click="showPwd = !showPwd"
                ></div>
              </div>
            </div>
            <div class="options">
              <label
                ><input type="checkbox" v-model="loginForm.remember" />
                记住我</label
              >
              <a
                href="#"
                @click.prevent="showToast('请联系管理员重置密码', 'info')"
                >忘记密码？</a
              >
            </div>
            <button type="submit" class="btn-primary" :disabled="loading">
              <span v-if="loading" class="spinner"></span>
              {{ loading ? "登录中..." : "登 录" }}
            </button>
            <button
              type="button"
              class="btn-guest"
              :disabled="loading || guestLoading"
              @click="handleGuestLogin"
            >
              <i v-if="!guestLoading" class="fas fa-compass"></i>
              {{ guestLoading ? "正在进入体验..." : "游客体验（无需账号）" }}
            </button>
            <p class="guest-hint">无需输入账号密码，可直接浏览学生端页面</p>
          </form>

          <div class="divider">或使用其他方式登录</div>
          <div class="social-row">
            <a href="#" title="微信">
              <div class="fab fa-weixin"></div>
            </a>
            <a href="#" title="QQ">
              <div class="fab fa-qq"></div>
            </a>
            <a href="#" title="校园认证">
              <div class="fas fa-university"></div>
            </a>
          </div>
        </div>

        <!-- 注册面板（用学号做登录账号，无独立用户名） -->
        <div v-show="tab === 'register'">
          <form @submit.prevent="handleRegister">
            <div class="field-row">
              <div class="field">
                <label>学号 / 工号</label>
                <div class="input-box">
                  <div class="fas fa-id-card input-icon"></div>
                  <input
                    type="text"
                    v-model="regForm.studentId"
                    placeholder="作为登录账号"
                  />
                </div>
              </div>
              <div class="field">
                <label>真实姓名</label>
                <div class="input-box">
                  <div class="fas fa-id-badge input-icon"></div>
                  <input
                    type="text"
                    v-model="regForm.realName"
                    placeholder="请输入真实姓名"
                  />
                </div>
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label>学院</label>
                <div class="input-box">
                  <div class="fas fa-building-columns input-icon"></div>
                  <select v-model="regForm.college">
                    <option value="" disabled selected>请选择学院</option>
                    <option value="信息工程学院">信息工程学院</option>
                    <option value="经济管理学院">经济管理学院</option>
                    <option value="文学院">文学院</option>
                    <option value="艺术学院">艺术学院</option>
                    <option value="体育学院">体育学院</option>
                    <option value="外国语学院">外国语学院</option>
                    <option value="机械工程学院">机械工程学院</option>
                    <option value="教育科学学院">教育科学学院</option>
                    <option value="新闻与传播学院">新闻与传播学院</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label>手机号</label>
                <div class="input-box">
                  <div class="fas fa-phone input-icon"></div>
                  <input
                    type="text"
                    v-model="regForm.phone"
                    placeholder="11位手机号"
                  />
                </div>
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label>密码</label>
                <div class="input-box">
                  <div class="fas fa-lock input-icon"></div>
                  <input
                    :type="showPwd ? 'text' : 'password'"
                    v-model="regForm.password"
                    placeholder="至少6位"
                  />
                  <div
                    :class="
                      showPwd
                        ? 'fas fa-eye toggle-eye'
                        : 'fas fa-eye-slash toggle-eye'
                    "
                    @click="showPwd = !showPwd"
                  ></div>
                </div>
              </div>
              <div class="field">
                <label>确认密码</label>
                <div class="input-box">
                  <div class="fas fa-check-circle input-icon"></div>
                  <input
                    :type="showPwd ? 'text' : 'password'"
                    v-model="regForm.confirmPassword"
                    placeholder="再次输入密码"
                  />
                </div>
              </div>
            </div>
            <div class="options">
              <label
                ><input type="checkbox" v-model="regForm.agree" />
                同意《用户协议》</label
              >
            </div>
            <button type="submit" class="btn-primary" :disabled="loading">
              <span v-if="loading" class="spinner"></span>
              {{ loading ? "注册中..." : "立即注册" }}
            </button>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useUserStore } from "../stores/user";

const router = useRouter();
const route = useRoute();
const store = useUserStore();

// 状态
const tab = ref("login");
const showPwd = ref(false);
const loading = ref(false);
const guestLoading = ref(false);
const toasts = ref([]);
let toastId = 0;

const loginForm = reactive({
  username: "",
  password: "",
  remember: false,
});

const regForm = reactive({
  realName: "",
  studentId: "",
  college: "",
  phone: "",
  password: "",
  confirmPassword: "",
  agree: false,
});

// Toast 消息
function showToast(msg, type = "info") {
  const icons = {
    success: "fas fa-check-circle",
    error: "fas fa-exclamation-circle",
    info: "fas fa-info-circle",
  };
  const id = ++toastId;
  toasts.value.push({ id, msg, type, icon: icons[type] || icons.info });
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }, 2800);
}

// 登录逻辑
async function handleLogin() {
  if (!loginForm.username) return showToast("请输入账号", "error");
  if (!loginForm.password) return showToast("请输入密码", "error");
  if (loginForm.password.length < 6) return showToast("密码至少6位", "error");

  loading.value = true;
  try {
    const u = await store.login(loginForm.username, loginForm.password);
    showToast(`欢迎回来，${u.realName || u.username}`, "success");
    const redirect = route.query.redirect;
    setTimeout(() => {
      if (typeof redirect === "string" && redirect.startsWith("/")) {
        router.push(redirect);
      } else if (u.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/student/clubs");
      }
    }, 500);
  } catch (e) {
    showToast(e.message || "登录失败", "error");
  } finally {
    loading.value = false;
  }
}

// 游客体验：后端签发只读学生身份，直接进入学生端
async function handleGuestLogin() {
  if (guestLoading.value) return;
  guestLoading.value = true;
  try {
    await store.guestLogin();
    showToast("已进入游客体验，页面数据仅供浏览", "success");
    const redirect = route.query.redirect;
    setTimeout(() => {
      if (typeof redirect === "string" && redirect.startsWith("/student")) {
        router.push(redirect);
      } else {
        router.push("/student/clubs");
      }
    }, 400);
  } catch (e) {
    showToast(e.message || "游客体验进入失败", "error");
  } finally {
    guestLoading.value = false;
  }
}

// 注册逻辑（用学号做登录账号）
async function handleRegister() {
  // 简单校验
  if (!regForm.studentId) return showToast("请输入学号/工号", "error");
  if (regForm.studentId.length < 4 || regForm.studentId.length > 20)
    return showToast("学号需4~20字符", "error");
  if (!regForm.realName) return showToast("请输入真实姓名", "error");
  if (!regForm.college) return showToast("请选择学院", "error");
  if (!regForm.phone) return showToast("请输入手机号", "error");
  if (!/^1[3-9]\d{9}$/.test(regForm.phone))
    return showToast("手机号格式不正确", "error");
  if (!regForm.password) return showToast("请输入密码", "error");
  if (regForm.password.length < 6) return showToast("密码至少6位", "error");
  if (regForm.password !== regForm.confirmPassword)
    return showToast("两次密码不一致", "error");
  if (!regForm.agree) return showToast("请同意用户协议", "error");

  loading.value = true;
  const account = regForm.studentId; // 学号即登录账号
  const pwd = regForm.password;
  try {
    await store.register({
      studentId: account,
      password: pwd,
      realName: regForm.realName,
      college: regForm.college,
      phone: regForm.phone,
      role: "student",
    });
    showToast("注册成功，正在自动登录...", "success");
    // 清空注册表单
    Object.assign(regForm, {
      realName: "",
      studentId: "",
      college: "",
      phone: "",
      password: "",
      confirmPassword: "",
      agree: false,
    });
    // 自动登录并跳转（用学号+密码）
    const u = await store.login(account, pwd);
    setTimeout(() => {
      if (u.role === "student") router.push("/student/clubs");
      else if (u.role === "admin") router.push("/admin");
      else tab.value = "login";
    }, 400);
  } catch (e) {
    showToast(e.message || "注册失败", "error");
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
/* 全局样式已在 App.vue 或全局样式中重置，此处不再包含 * 和 body */
.login-page {
  background: linear-gradient(145deg, #6366f1 0%, #8b5cf6 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.login-card {
  max-width: 900px;
  min-height: 660px;
  width: 100%;
  background: white;
  border-radius: 2rem;
  box-shadow: 0 25px 40px -12px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-wrap: wrap;
  overflow: hidden;
}

/* 左侧装饰区 */
.brand {
  flex: 1 1 260px;
  background: linear-gradient(135deg, #4f46e5, #7c3aed);
  padding: 2.5rem 2rem;
  color: white;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.brand .brand-icon {
  font-size: 3.2rem;
  margin-bottom: 1.2rem;
  opacity: 0.9;
}

.brand h2 {
  font-size: 1.8rem;
  font-weight: 600;
  line-height: 1.3;
  margin-bottom: 0.8rem;
}

.brand p {
  font-size: 0.95rem;
  opacity: 0.85;
  margin-bottom: 1.8rem;
  line-height: 1.5;
}

.brand ul {
  list-style: none;
  font-size: 0.9rem;
  padding-left: 0;
}

.brand li {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  opacity: 0.9;
}

.brand li .li-icon {
  font-size: 1rem;
  width: 1.2rem;
  margin-bottom: 0;
}

/* 右侧表单区 */
.form-area {
  flex: 1 1 360px;
  padding: 2.5rem 2rem;
  background: white;
}

.tabs {
  display: flex;
  background: #f1f5f9;
  border-radius: 3rem;
  padding: 0.25rem;
  margin-bottom: 2rem;
}

.tabs button {
  flex: 1;
  padding: 0.75rem;
  border: none;
  background: transparent;
  font-size: 1rem;
  font-weight: 600;
  border-radius: 3rem;
  cursor: pointer;
  color: #64748b;
  transition: all 0.2s;
}

.tabs button.active {
  background: white;
  color: #4f46e5;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

/* 输入框 */
.field {
  margin-bottom: 1.2rem;
}

/* 双列行：两个字段并排，节省表单高度 */
.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1.2rem;
}

.field-row > .field {
  margin-bottom: 0;
}

.field label {
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  color: #334155;
  margin-bottom: 0.3rem;
}

.input-box {
  position: relative;
}

.input-box .input-icon {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 1rem;
}

.input-box input {
  width: 100%;
  padding: 0.8rem 1rem 0.8rem 2.5rem;
  border: 2px solid #e2e8f0;
  border-radius: 0.8rem;
  font-size: 0.95rem;
  outline: none;
  background: #f8fafc;
  transition: border 0.2s;
}

.input-box input:focus {
  border-color: #818cf8;
  background: white;
}

.input-box select {
  width: 100%;
  padding: 0.8rem 1rem 0.8rem 2.5rem;
  border: 2px solid #e2e8f0;
  border-radius: 0.8rem;
  font-size: 0.95rem;
  outline: none;
  background: #f8fafc;
  color: #334155;
  appearance: auto;
  transition: border 0.2s;
}

.input-box select:focus {
  border-color: #818cf8;
  background: white;
}

.toggle-eye {
  position: absolute;
  right: 1rem;
  top: 1rem;
  left: auto;
  cursor: pointer;
  color: #94a3b8;
}

/* 选项行 */
.options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 1.2rem 0 1.5rem;
  font-size: 0.85rem;
}

.options label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: #475569;
  cursor: pointer;
}

.options a {
  color: #6366f1;
  text-decoration: none;
  font-weight: 500;
}

.options a:hover {
  text-decoration: underline;
}

/* 按钮 */
.btn-primary {
  width: 100%;
  padding: 0.9rem;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  border: none;
  border-radius: 0.8rem;
  color: white;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.btn-primary:hover {
  opacity: 0.95;
  transform: translateY(-1px);
}

.btn-primary:disabled {
  opacity: 0.7;
  transform: none;
  cursor: not-allowed;
}

.btn-guest {
  width: 100%;
  margin-top: 0.75rem;
  padding: 0.82rem;
  border: 1px solid #c7d2fe;
  border-radius: 0.8rem;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-guest i {
  margin-right: 0.4rem;
}

.btn-guest:hover:not(:disabled) {
  background: #e0e7ff;
  border-color: #a5b4fc;
  transform: translateY(-1px);
}

.btn-guest:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.guest-hint {
  margin-top: 0.55rem;
  color: #94a3b8;
  font-size: 0.76rem;
  text-align: center;
}

.spinner {
  width: 1.1rem;
  height: 1.1rem;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 分割线 & 小提示 */
.divider {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  margin: 1.5rem 0 1rem;
  font-size: 0.75rem;
  color: #94a3b8;
}

.divider::before,
.divider::after {
  content: "";
  flex: 1;
  height: 1px;
  background: #e2e8f0;
}

.social-row {
  display: flex;
  justify-content: center;
  gap: 1rem;
}

.social-row a {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #64748b;
  font-size: 1.2rem;
  transition: 0.2s;
}

.social-row a:hover {
  background: #e2e8f0;
  color: #4f46e5;
}

/* Toast */
.toast-wrap {
  position: fixed;
  top: 1.5rem;
  right: 1.5rem;
  z-index: 999;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.toast-item {
  background: #1e293b;
  color: white;
  padding: 0.8rem 1.5rem;
  border-radius: 0.8rem;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  box-shadow: 0 10px 20px rgba(0, 0, 0, 0.2);
  animation: slideIn 0.3s ease;
}

.toast-item.success {
  background: #10b981;
}

.toast-item.error {
  background: #ef4444;
}

.toast-item.info {
  background: #6366f1;
}

.toast-item .toast-icon {
  font-size: 1rem;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateX(30px);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.footer-note {
  text-align: center;
  margin-top: 1.2rem;
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.65);
}

/* 响应式 */
@media (max-width: 680px) {
  .login-page {
    min-height: 100svh;
    align-items: flex-start;
    padding:
      max(0.75rem, env(safe-area-inset-top))
      0.75rem
      max(1rem, env(safe-area-inset-bottom));
  }

  .login-card {
    min-height: 0;
    border-radius: 20px;
    display: block;
  }

  .brand {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.8rem;
    align-items: center;
    padding: 1.15rem 1.25rem;
    text-align: left;
  }

  .brand .brand-icon {
    grid-row: 1 / span 2;
    margin: 0;
    font-size: 2rem;
  }

  .brand h2 {
    font-size: 1.2rem;
    line-height: 1.3;
    margin: 0;
  }

  .brand p,
  .brand ul {
    display: none;
  }

  .form-area {
    padding: 1.15rem 1.15rem 1.4rem;
  }

  .tabs {
    margin-bottom: 1.35rem;
  }

  .tabs button {
    min-height: 44px;
  }

  .field {
    margin-bottom: 1rem;
  }

  .input-box input,
  .input-box select {
    min-height: 48px;
  }

  .toggle-eye {
    top: 50%;
    padding: 0.5rem;
    transform: translateY(-50%);
  }

  .btn-primary {
    min-height: 48px;
  }

  .btn-guest {
    min-height: 48px;
  }

  .toast-wrap {
    top: max(0.75rem, env(safe-area-inset-top));
    right: 0.75rem;
    left: 0.75rem;
  }

  .toast-item {
    padding: 0.8rem 1rem;
    border-radius: 12px;
  }

  @keyframes slideIn {
    from {
      opacity: 0;
      transform: translateY(-12px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}

@media (max-width: 600px) {
  /* 手机窄屏：双列退回单列，避免标签挤压 */
  .field-row {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .field-row > .field {
    margin-bottom: 1.2rem;
  }

  .field-row > .field:last-child {
    margin-bottom: 0;
  }
}

@media (max-width: 380px) {
  .login-page {
    padding-right: 0.5rem;
    padding-left: 0.5rem;
  }

  .brand {
    padding: 1rem;
  }

  .form-area {
    padding: 1rem;
  }

  .options {
    gap: 0.5rem;
    font-size: 0.8rem;
  }
}
</style>

