// Redefine a senha do admin da consultoria com o segredo PUB_ADMIN_SENHA (nunca no código).
migrate(
  (app) => {
    if (!$secrets.has('PUB_ADMIN_EMAIL') || !$secrets.has('PUB_ADMIN_SENHA')) return
    const senha = $secrets.get('PUB_ADMIN_SENHA')
    if (!senha || senha.length < 12) return
    let r = null
    try {
      r = app.findAuthRecordByEmail('admins', $secrets.get('PUB_ADMIN_EMAIL'))
    } catch (_) {
      return
    }
    r.setPassword(senha)
    app.save(r)
  },
  (app) => {},
)
