;(() => {
  let preference = 'system'
  try {
    preference = localStorage.getItem('flow-learn-theme') || 'system'
  } catch {}
  if (!['light', 'dark', 'system'].includes(preference)) preference = 'system'
  document.documentElement.dataset.preference = preference
  document.documentElement.dataset.theme =
    preference === 'system'
      ? matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : preference
})()
