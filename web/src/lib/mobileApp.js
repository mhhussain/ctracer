// web/src/lib/mobileApp.js
// The paid Flutter companion app (mobile/). Store links and the price come from build
// settings (repository variables in CI), so the plug can ship before the listings exist:
// with no store link set, it says the app is coming soon.
export const MOBILE_APP = {
  appStoreUrl: import.meta.env.VITE_APP_STORE_URL || '',
  playStoreUrl: import.meta.env.VITE_PLAY_STORE_URL || '',
  price: import.meta.env.VITE_MOBILE_APP_PRICE || '',
}

export const isMobileAppLive = (app = MOBILE_APP) => Boolean(app.appStoreUrl || app.playStoreUrl)

// What the app adds over the free web app.
export const MOBILE_APP_FEATURES = [
  { title: 'Study offline', desc: 'Every certification and its domain reading material on your phone. No account and no connection needed.' },
  { title: 'Practice drills', desc: 'Pick 10, 20 or 40 questions from the full bank, with the answer and explanation after each one.' },
  { title: 'Flash cards', desc: 'Glossary terms, decision rules and exam traps, with spaced repetition that brings back what you miss.' },
]
