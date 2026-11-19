// F020 · Publicador da base (constituição 4.2).
// admins: login da consultoria, sem cadastro aberto (só o superusuário cria).
// pacotes: leitura pública (instâncias da Calculadora RTC), escrita só de admins.
migrate(
  (app) => {
    const admins = new Collection({
      name: 'admins',
      type: 'auth',
      listRule: 'id = @request.auth.id',
      viewRule: 'id = @request.auth.id',
      createRule: null,
      updateRule: 'id = @request.auth.id',
      deleteRule: null,
      fields: [{ name: 'nome', type: 'text', max: 120 }],
      passwordAuth: { enabled: true, identityFields: ['email'] },
    })
    app.save(admins)

    const soAdmin = "@request.auth.collectionName = 'admins'"
    const pacotes = new Collection({
      name: 'pacotes',
      type: 'base',
      listRule: "status = 'publicado' || status = 'retirado' || " + soAdmin,
      viewRule: "status = 'publicado' || status = 'retirado' || " + soAdmin,
      createRule: soAdmin,
      updateRule:
        soAdmin +
        ' && @request.body.arquivo:changed = false && @request.body.sha256:changed = false',
      deleteRule: null,
      fields: [
        { name: 'pacote_id', type: 'text', required: true, pattern: '^V\\d{4}\\+a\\d+$' },
        { name: 'versao_base', type: 'text', required: true, pattern: '^V\\d{4}$' },
        { name: 'sistema_minimo', type: 'text', required: true, pattern: '^\\d+\\.\\d+\\.\\d+$' },
        { name: 'sha256', type: 'text', required: true, pattern: '^[0-9a-f]{64}$' },
        { name: 'manifest', type: 'json', required: true, maxSize: 20000 },
        {
          name: 'arquivo',
          type: 'file',
          required: true,
          maxSelect: 1,
          maxSize: 52428800,
          mimeTypes: [
            'application/zip',
            'application/x-zip-compressed',
            'application/octet-stream',
          ],
        },
        { name: 'notas_mudanca', type: 'json', maxSize: 50000 },
        { name: 'teste_diferencial', type: 'json', required: true, maxSize: 200000 },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['publicado', 'retirado'],
          maxSelect: 1,
        },
        { name: 'motivo_retirada', type: 'text', max: 500 },
        { name: 'publicado_em', type: 'date', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_pacotes_pacote_id ON pacotes (pacote_id)',
        'CREATE INDEX idx_pacotes_status_publicado ON pacotes (status, publicado_em DESC)',
      ],
    })
    app.save(pacotes)
  },
  (app) => {
    app.delete(app.findCollectionByNameOrId('pacotes'))
    app.delete(app.findCollectionByNameOrId('admins'))
  },
)
