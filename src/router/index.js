import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import VolunteerView from '../views/VolunteerView.vue'
import PlantingTutorialsView from '../views/PlantingTutorialsView.vue'
import SponsorTreeView from '../views/SponsorTreeView.vue'
import SponsorCartView from '../views/SponsorCartView.vue'
import UnderDevelopmentView from '../views/UnderDevelopmentView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import AdminPortalView from '../views/AdminPortalView.vue'
import AccessDeniedView from '../views/AccessDeniedView.vue'
import ProfileView from '../views/ProfileView.vue'
import { useAuth } from '../composables/useAuth'

const routes = [
  // Home Page
  {
    path: '/',
    name: 'Home',
    component: HomeView,
    meta: { title: 'Home - More Trees' }
  },

  // Authentication & Member Profile
  {
    path: '/login',
    name: 'Login',
    component: LoginView,
    meta: { title: 'Log In' }
  },
  {
    path: '/register',
    name: 'Register',
    component: RegisterView,
    meta: { title: 'Register' }
  },
  {
    path: '/profile',
    name: 'Profile',
    component: ProfileView,
    meta: { title: 'Personal Information', requiresAuth: true }
  },
  {
    path: '/admin',
    name: 'AdminPortal',
    component: AdminPortalView,
    meta: { title: 'Admin Portal', requiresAuth: true, roles: ['admin'] }
  },
  {
    path: '/403',
    name: 'AccessDenied',
    component: AccessDeniedView,
    meta: { title: 'Access Denied' }
  },

  // Volunteer
  {
    path: '/volunteer',
    redirect: '/volunteer/register'
  },
  {
    path: '/volunteer/register',
    name: 'VolunteerRegister',
    component: VolunteerView,
    meta: { title: 'Become a Volunteer', category: 'Volunteer', requiresAuth: true }
  },
  {
    path: '/volunteer/events',
    name: 'UpcomingEvents',
    component: () => import('../views/UpcomingEventsView.vue'),
    meta: { title: 'Upcoming Events', category: 'Volunteer' }
  },
  {
    path: '/volunteer/group',
    name: 'OrganizeGroupEvent',
    component: UnderDevelopmentView,
    meta: { title: 'Organize a Group Event', category: 'Volunteer' }
  },
  {
    path: '/volunteer/faq',
    name: 'PreparationAndFAQs',
    component: UnderDevelopmentView,
    meta: { title: 'Preparation & FAQs', category: 'Volunteer' }
  },

  // Native Plant Guide
  {
    path: '/plants',
    redirect: '/plants/tutorials'
  },
  {
    path: '/plants/tutorials',
    name: 'PlantingTutorials',
    component: PlantingTutorialsView,
    meta: { title: 'Planting Tutorials', category: 'Native Plant Guide' }
  },
  {
    path: '/plants/catalog',
    name: 'PlantCatalog',
    component: UnderDevelopmentView,
    meta: { title: 'Plant Catalog', category: 'Native Plant Guide' }
  },
  {
    path: '/plants/catalog/:id',
    name: 'PlantDetail',
    component: UnderDevelopmentView,
    meta: { title: 'Plant Detail', category: 'Native Plant Guide' }
  },

  // Sponsor Us
  {
    path: '/sponsor',
    redirect: '/sponsor/tree'
  },
  {
    path: '/sponsor/tree',
    name: 'SponsorTree',
    component: SponsorTreeView,
    meta: { title: 'Sponsor a Tree (Individual Donation)', category: 'Sponsor Us' }
  },
  {
    path: '/sponsor/cart',
    name: 'SponsorCart',
    component: SponsorCartView,
    meta: { title: 'Sponsorship Cart', category: 'Sponsor Us', requiresAuth: true }
  },
  {
    path: '/sponsor/forest',
    name: 'SponsorForest',
    component: UnderDevelopmentView,
    meta: { title: 'Sponsor a Forest (Corporate Support)', category: 'Sponsor Us' }
  },

  // About Us
  {
    path: '/about',
    redirect: '/about/intro'
  },
  {
    path: '/about/intro',
    name: 'AboutIntro',
    component: UnderDevelopmentView,
    meta: { title: 'Introduction & Achievements', category: 'About Us' }
  },
  {
    path: '/about/contact',
    redirect: '/about/resources'
  },
  {
    path: '/about/resources',
    name: 'AboutResources',
    component: () => import('../views/ResourcesView.vue'),
    meta: { title: 'Resources', category: 'About Us' }
  },

  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 }
  }
})

let hasCompletedInitialNavigation = false

// Navigation Guard for authentication and role-based access control
router.beforeEach(async to => {
  if (to.meta.requiresAuth || to.meta.roles) {
    const { currentUser, waitForAuthReady } = useAuth()
    await waitForAuthReady()

    if (!currentUser.value) {
      return { path: '/login', query: { redirect: to.fullPath } }
    }

    if (to.meta.roles && !to.meta.roles.includes(currentUser.value.role)) {
      return { path: '/403' }
    }
  }
})

// Update browser document title dynamically
router.afterEach(async (to) => {
  const pageTitle = to.meta.title ? `${to.meta.title} | More Trees` : 'More Trees - Melbourne Climate Action'
  document.title = pageTitle

  if (!hasCompletedInitialNavigation) {
    hasCompletedInitialNavigation = true
    return
  }

  await nextTick()
  requestAnimationFrame(() => {
    document.getElementById('main-content')?.focus({ preventScroll: true })
  })
})

export default router
