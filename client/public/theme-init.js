// Aplica o tema guardado antes de a app arrancar, para não piscar no tema errado.
// Ficheiro externo (e não inline) porque a CSP do servidor só aceita scripts do próprio domínio.
try {
  var theme = window.localStorage.getItem('skillbridge.theme')

  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme
  }
} catch {
  // sem localStorage segue o tema do sistema
}
