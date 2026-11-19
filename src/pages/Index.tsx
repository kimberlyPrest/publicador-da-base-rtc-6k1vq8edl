/* F020 · Publicador da base: login (RF-003), lista (RF-004/011), enviar (RF-005/006/007/010/012/013), retirar (RF-008). */
import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ClientResponseError } from 'pocketbase'
import type { RecordModel } from 'pocketbase'
import { toast } from 'sonner'
import { Package, Upload, LogOut } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import EnviarPacote from '@/components/EnviarPacote'
import RetirarPacote from '@/components/RetirarPacote'

function Login({ aoEntrar }: { aoEntrar: () => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      await pb.collection('admins').authWithPassword(email.trim().toLowerCase(), senha)
      aoEntrar()
    } catch (err) {
      setErro(
        err instanceof ClientResponseError && err.status === 0
          ? 'Não foi possível conectar.'
          : 'E-mail ou senha não conferem.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="min-h-screen grid place-items-center bg-[#f7f7f7] p-4">
      <form
        onSubmit={entrar}
        className="w-full max-w-sm rounded-2xl border bg-white p-7 grid gap-4 shadow-sm"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#5f6573]">
            Calculadora RTC
          </p>
          <h1 className="text-xl font-semibold">Publicador da base</h1>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={enviando}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            disabled={enviando}
          />
        </div>
        {erro && (
          <p className="text-sm text-[#b42318]" role="alert">
            {erro}
          </p>
        )}
        <Button
          type="submit"
          disabled={enviando || !email || !senha}
          className="rounded-full bg-[#002fe3] hover:bg-[#0b2ea4]"
        >
          {enviando ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </main>
  )
}

function dataBr(iso: string): string {
  return iso
    ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—'
}

function Pacotes({ aoSair }: { aoSair: () => void }) {
  const [itens, setItens] = useState<RecordModel[] | null>(null)
  const [erro, setErro] = useState(false)
  const [enviar, setEnviar] = useState(false)
  const [retirar, setRetirar] = useState<RecordModel | null>(null)

  const carregar = useCallback(async () => {
    setErro(false)
    try {
      setItens(await pb.collection('pacotes').getFullList({ sort: '-publicado_em' }))
    } catch {
      setErro(true)
    }
  }, [])

  useEffect(() => {
    void carregar()
  }, [carregar])

  return (
    <main className="min-h-screen bg-[#f7f7f7] p-4 md:p-8">
      <div className="mx-auto max-w-5xl grid gap-6">
        <header className="flex flex-wrap items-end gap-3 justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5f6573]">
              Calculadora RTC
            </p>
            <h1 className="text-2xl font-semibold">Publicador da base</h1>
            <p className="text-sm text-[#5f6573]">
              Pacotes da base oficial que as instâncias dos clientes podem instalar.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setEnviar(true)}
              className="rounded-full bg-[#002fe3] hover:bg-[#0b2ea4]"
            >
              <Upload className="h-4 w-4" strokeWidth={1.5} /> Enviar pacote
            </Button>
            <Button variant="outline" className="rounded-full" onClick={aoSair}>
              <LogOut className="h-4 w-4" strokeWidth={1.5} /> Sair
            </Button>
          </div>
        </header>

        <section className="rounded-2xl border bg-white">
          {itens === null && !erro && <p className="p-6 text-sm text-[#5f6573]">Carregando…</p>}
          {erro && (
            <div className="p-6 flex gap-3 items-center text-sm">
              Não foi possível carregar. Verifique sua conexão.
              <Button
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => void carregar()}
              >
                Tentar de novo
              </Button>
            </div>
          )}
          {itens?.length === 0 && (
            <div className="p-12 grid justify-items-center gap-3 text-center">
              <span className="grid place-items-center h-12 w-12 rounded-2xl bg-[#e7f3ff] text-[#002fe3]">
                <Package className="h-6 w-6" strokeWidth={1.5} />
              </span>
              <p className="font-semibold">Nenhum pacote publicado ainda.</p>
              <Button
                onClick={() => setEnviar(true)}
                className="rounded-full bg-[#002fe3] hover:bg-[#0b2ea4]"
              >
                Enviar pacote
              </Button>
            </div>
          )}
          {itens && itens.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[#f4f5f7] text-left text-[#454b57]">
                  <tr>
                    <th className="px-4 py-2.5">Pacote</th>
                    <th className="px-4 py-2.5">Base</th>
                    <th className="px-4 py-2.5">Sistema mínimo</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Publicado em</th>
                    <th className="px-4 py-2.5">Teste diferencial</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {itens.map((p) => {
                    const t = p.teste_diferencial as {
                      total_casos?: number
                      divergencias?: number
                    } | null
                    return (
                      <tr key={p.id} className="border-t">
                        <td className="px-4 py-3 font-semibold">{p.pacote_id}</td>
                        <td className="px-4 py-3">{p.versao_base}</td>
                        <td className="px-4 py-3">{p.sistema_minimo}</td>
                        <td className="px-4 py-3">
                          {p.status === 'publicado' ? (
                            <Badge className="bg-[#e2f4ee] text-[#0b6b4f] hover:bg-[#e2f4ee]">
                              Publicado
                            </Badge>
                          ) : (
                            <Badge
                              className="bg-[#fde9e7] text-[#b42318] hover:bg-[#fde9e7]"
                              title={p.motivo_retirada}
                            >
                              Retirado
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">{dataBr(p.publicado_em)}</td>
                        <td className="px-4 py-3">
                          {t
                            ? `${t.total_casos ?? '?'} casos, ${t.divergencias ?? '?'} divergências`
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.status === 'publicado' && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-full"
                              onClick={() => setRetirar(p)}
                            >
                              Retirar
                            </Button>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
      <EnviarPacote
        aberto={enviar}
        aoFechar={() => setEnviar(false)}
        aoPublicar={(id) => {
          setEnviar(false)
          toast.success(`Pacote ${id} publicado.`)
          void carregar()
        }}
      />
      <RetirarPacote
        pacote={retirar}
        aoFechar={() => setRetirar(null)}
        aoRetirar={() => {
          setRetirar(null)
          toast.success('Pacote retirado.')
          void carregar()
        }}
      />
    </main>
  )
}

export default function Index() {
  const [logado, setLogado] = useState(
    pb.authStore.isValid && pb.authStore.record?.collectionName === 'admins',
  )
  if (!logado) return <Login aoEntrar={() => setLogado(true)} />
  return (
    <Pacotes
      aoSair={() => {
        pb.authStore.clear()
        setLogado(false)
      }}
    />
  )
}
