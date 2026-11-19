// F020 · Admin inicial da consultoria, criado a partir de segredos (nunca senha no código).
// Sem os segredos PUB_ADMIN_EMAIL e PUB_ADMIN_SENHA, não cria nada.
migrate(
  (app) => {
    if (!$secrets.has('PUB_ADMIN_EMAIL') || !$secrets.has('PUB_ADMIN_SENHA')) return
    const email = $secrets.get('PUB_ADMIN_EMAIL')
    const senha = $secrets.get('PUB_ADMIN_SENHA')
    if (!email || !senha || senha.length < 10) return
    try {
      app.findAuthRecordByEmail('admins', email)
      return
    } catch (_) {}
    const r = new Record(app.findCollectionByNameOrId('admins'))
    r.setEmail(email)
    r.setPassword(senha)
    r.setVerified(true)
    r.set('nome', 'Consultoria')
    app.save(r)
  },
  (app) => {},
)
