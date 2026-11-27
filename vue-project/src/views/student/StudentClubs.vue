<script setup>
import { ref, computed, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { listClubs } from '../../api/club'

const kw = ref('')
const cat = ref('全部')
const clubs = ref([])
const loading = ref(true)
const errorMsg = ref('')

const categories = computed(() => [...new Set(clubs.value.map((c) => c.category))])
const filtered = computed(() =>
  clubs.value.filter(
    (c) =>
      (cat.value === '全部' || c.category === cat.value) &&
      (!kw.value || c.name.includes(kw.value) || (c.brief || '').includes(kw.value)),
  ),
)

async function load() {
  loading.value = true
  errorMsg.value = ''
  try {
    const res = await listClubs()
    clubs.value = res.data || []
  } catch (e) {
    errorMsg.value = e.message || '加载社团失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="page">
    <div class="wrap">
      <div class="intro">
        <div class="eyebrow">DISCOVER CLUBS</div>
        <h1>发现感兴趣的社团</h1>
        <p v-if="loading">正在加载社团数据…</p>
        <p v-else-if="errorMsg" style="color:#dc2626">{{ errorMsg }}</p>
        <p v-else>共 {{ clubs.length }} 个社团 · 点击卡片进入社团详情</p>
      </div>

      <div class="toolbar">
        <div class="search">
          <i class="fas fa-magnifying-glass"></i>
          <input v-model="kw" placeholder="搜索社团名称或简介…" />
        </div>
        <div class="cats">
          <button class="chip" :class="{ on: cat === '全部' }" @click="cat = '全部'">全部</button>
          <button v-for="c in categories" :key="c" class="chip" :class="{ on: cat === c }" @click="cat = c">
            {{ c }}
          </button>
        </div>
      </div>

      <div class="grid" v-if="!loading && !errorMsg">
        <RouterLink
          v-for="c in filtered"
          :key="c.id"
          class="card"
          :to="`/student/clubs/${c.id}`"
        >
          <div
            class="cover"
            :class="{ 'has-img': c.cover }"
            :style="
              c.cover
                ? { backgroundImage: 'linear-gradient(rgba(0,0,0,0.10),rgba(0,0,0,0.30)), url(' + c.cover + ')' }
                : { background: 'linear-gradient(135deg,' + c.c1 + ',' + c.c2 + ')' }
            "
          >
            <span class="cat">{{ c.category }}</span>
            <span class="recruit" :class="c.recruit ? 'on' : 'off'">
              {{ c.recruit ? '招新中' : '招新已满' }}
            </span>
            <div class="emblem" v-if="!c.cover"><i :class="c.icon"></i></div>
          </div>
          <div class="body">
            <h3>{{ c.name }}</h3>
            <div class="brief">{{ c.brief }}</div>
            <div class="foot">
              <span class="m"><i class="fas fa-user-group"></i> {{ c.memberCount }} 名成员</span>
              <span class="go">查看详情 <i class="fas fa-arrow-right"></i></span>
            </div>
          </div>
        </RouterLink>
        <div v-if="!filtered.length" class="empty">没有匹配的社团</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page {
  background: #faf7f2;
  color: #2a2620;
  min-height: calc(100vh - 71px);
}
.wrap {
  max-width: 1120px;
  margin: 0 auto;
  padding: 2rem 1.5rem 3.5rem;
}
.intro {
  text-align: center;
  margin-bottom: 2rem;
}
.intro .eyebrow {
  font-size: 0.8rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #c026d3;
  font-weight: 700;
}
.intro h1 {
  font-size: 2rem;
  margin: 0.5rem 0 0.4rem;
}
.intro p {
  color: #6b6156;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  background: #fff;
  border: 1px solid #ece5da;
  border-radius: 16px;
  padding: 0.7rem;
  margin-bottom: 1.8rem;
}
.search {
  position: relative;
  flex: 1;
  min-width: 220px;
}
.search i {
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #b0a89b;
}
.search input {
  width: 100%;
  padding: 0.8rem 1rem 0.8rem 2.5rem;
  border: none;
  outline: none;
  font-size: 0.95rem;
  border-radius: 12px;
  background: #faf7f2;
}
.cats {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}
.chip {
  padding: 0.55rem 1rem;
  border-radius: 999px;
  border: 1px solid #ece5da;
  background: #fff;
  color: #6b6156;
  cursor: pointer;
  font-size: 0.88rem;
}
.chip.on {
  background: #2a2620;
  color: #fff;
  border-color: #2a2620;
}
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.4rem;
}
a.card {
  text-decoration: none;
  color: inherit;
  background: #fff;
  border: 1px solid #ece5da;
  border-radius: 20px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.2s, box-shadow 0.2s;
}
a.card:hover {
  transform: translateY(-6px);
  box-shadow: 0 20px 40px rgba(120, 90, 60, 0.14);
}
.card .cover {
  height: 130px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.card .cover.has-img {
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}
.card .cover .emblem {
  width: 66px;
  height: 66px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.9rem;
}
.card .cover .cat {
  position: absolute;
  left: 1rem;
  top: 1rem;
  font-size: 0.72rem;
  padding: 0.25rem 0.7rem;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.22);
}
.card .cover .recruit {
  position: absolute;
  right: 1rem;
  top: 1rem;
  font-size: 0.72rem;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  font-weight: 700;
}
.recruit.on {
  color: #15803d;
}
.recruit.off {
  color: #94a3b8;
}
.card .body {
  padding: 1.2rem 1.3rem 1.4rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.card h3 {
  font-size: 1.15rem;
  margin-bottom: 0.4rem;
}
.card .brief {
  font-size: 0.88rem;
  color: #6b6156;
  line-height: 1.6;
  flex: 1;
  margin-bottom: 1rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card .foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px dashed #ece5da;
  padding-top: 0.9rem;
}
.card .foot .m {
  font-size: 0.84rem;
  color: #9a8f80;
}
.card .foot .go {
  font-size: 0.86rem;
  font-weight: 700;
  color: #a21caf;
}
.empty {
  grid-column: 1 / -1;
  text-align: center;
  color: #9a8f80;
  padding: 3rem;
}
@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 620px) {
  .wrap {
    padding: 1.35rem 1rem calc(2rem + env(safe-area-inset-bottom));
  }
  .intro {
    margin-bottom: 1.25rem;
    text-align: left;
  }
  .intro .eyebrow {
    font-size: 0.7rem;
    letter-spacing: 2px;
  }
  .intro h1 {
    margin-top: 0.35rem;
    font-size: 1.6rem;
    line-height: 1.3;
  }
  .intro p {
    font-size: 0.9rem;
  }
  .toolbar {
    display: block;
    padding: 0.7rem;
    margin-bottom: 1.15rem;
  }
  .search {
    min-width: 0;
  }
  .search input {
    min-height: 46px;
  }
  .cats {
    margin-top: 0.65rem;
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 0.15rem;
    scrollbar-width: none;
  }
  .cats::-webkit-scrollbar {
    display: none;
  }
  .chip {
    min-height: 40px;
    flex: 0 0 auto;
    white-space: nowrap;
  }
  .grid {
    grid-template-columns: 1fr;
    gap: 1rem;
  }
  a.card {
    border-radius: 17px;
  }
  a.card:hover {
    transform: none;
  }
  .card .cover {
    height: 150px;
  }
  .card .body {
    padding: 1rem 1.1rem 1.15rem;
  }
  .card h3 {
    font-size: 1.08rem;
  }
}
</style>
