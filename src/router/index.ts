import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/games/:slug', name: 'game', component: () => import('@/views/GameView.vue') },
  { path: '/journal', name: 'journal', component: () => import('@/views/JournalView.vue') },
  { path: '/journal/:slug', name: 'journal-post', component: () => import('@/views/JournalPostView.vue') },
  { path: '/resume', name: 'resume', component: () => import('@/views/ResumeView.vue') },
  { path: '/bluff-price', name: 'bluff-price', component: () => import('@/views/BluffPriceView.vue') },
  { path: '/marker-slip', name: 'marker-slip', component: () => import('@/views/MarkerSlipView.vue') },
  // Redirect old template paths cleanly
  { path: '/game-projects', redirect: '/#games' },
  { path: '/about', redirect: '/#about' },
  { path: '/contact', redirect: '/#contact' },
  { path: '/blogs', redirect: '/journal' }
]

// Dev-only Editor route — completely excluded from production / GitHub builds!
if (import.meta.env.DEV) {
  routes.push({
    path: '/editor',
    name: 'editor',
    component: () => import('@/views/EditorView.vue')
  })
}

routes.push({ path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') })

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from) {
    // Keep scroll position when only switching query params (e.g. ?tab=systems)
    if (to.path === from.path && to.hash === from.hash) {
      return false
    }
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }
    return { top: 0 }
  }
})

export default router
