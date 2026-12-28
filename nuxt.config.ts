// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vueuse/nuxt'
  ],

  devtools: {
    enabled: true
  },

  css: ['~/assets/css/main.css'],

  runtimeConfig: {
    // Server-only. Переопределяется через NUXT_STUDY_URL / NUXT_PROGRESS_URL.
    studyUrl: 'http://localhost:6060',
    progressUrl: 'http://localhost:8002',
    sessionPassword: '',
    oidc: {
      authorizeUrl: 'https://auth.plyglo.com/application/o/authorize/',
      tokenUrl: 'https://auth.plyglo.com/application/o/token/',
      userinfoUrl: 'https://auth.plyglo.com/application/o/userinfo/',
      endSessionUrl: 'https://auth.plyglo.com/application/o/plyglo/end-session/',
      clientId: 'ID9FYsYcnUzeANxL5larGz4wULb1MaP0korxulss',
      adminGroup: 'admins'
    },
    public: {
      siteUrl: 'http://localhost:3000'
    }
  },

  compatibilityDate: '2024-07-11',

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  }
})
