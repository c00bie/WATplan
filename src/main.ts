import { createApp } from 'vue'
import './style.scss'
import App from './App.vue'
import { createPinia } from 'pinia'
import { setDefaultOptions } from 'date-fns'
import plPL from 'date-fns/locale/pl'
import { registerSW } from 'virtual:pwa-register'

setDefaultOptions({ locale: plPL, weekStartsOn: 1 })

createApp(App).use(createPinia()).mount('#app')

const UPDATE_INTERVAL = 15 * 60 * 1000

if ('serviceWorker' in navigator) {
  let controller = navigator.serviceWorker.controller
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controller !== null && !reloading) {
      reloading = true
      window.location.reload()
    }
    controller = navigator.serviceWorker.controller
  })
}

registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (registration === undefined)
      return
    const check = () => {
      if (registration.installing || !navigator.onLine)
        return
      registration.update().catch((err) => console.error(err))
    }
    setInterval(check, UPDATE_INTERVAL)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible')
        check()
    })
  }
})
