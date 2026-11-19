/* F020 · RF-F020-005/006/007/010/012: enviar, conferir e publicar um pacote. */
import { useState } from 'react'
import { ClientResponseError } from 'pocketbase'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { conferirPacote, conferirRelatorio, ErroPacote } from '@/lib/pacote'
import type { PacoteConferido, Relatorio } from '@/lib/pacote'

interface Props {
  aberto: boolean
  aoFechar: () => void
  aoPublicar: (pacoteId: string) => void
}

export default function EnviarPacote({ aberto, aoFechar, aoPublicar }: Props) {
  const [zip, setZip] = useState<File | null>(null)
  const [conferido, setConferido] = useState<PacoteConferido | null>(null)
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null)
  const [notas, setNotas] = useState('')
  const [conferindo, setConferindo] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [erro, setErro] = useState('')

  const limpar = () => {
    setZip(null)
    setConferido(null)
    setRelatorio(null)
    setNotas('')
    setErro('')
  }

  const escolherZip = async (f: File | undefined) => {
    limpar()
    if (!f) return
    setZip(f)
    setConferindo(true)
    try {
      setConferido(await conferirPacote(f))
    } catch (e) {
      setErro(e instanceof ErroPacote ? e.message : 'Não foi possível conferir o pacote.')
    } finally {
      setConferindo(false)
    }
  }

  const escolherRelatorio = async (f: File | undefined) => {
    setRelatorio(null)
    setErro('')
    if (!f || !conferido) return
    try {
      setRelatorio(await conferirRelatorio(f, conferido.manifest.versao_base))
    } catch (e) {
      setErro(e instanceof ErroPacote ? e.message : 'Não foi possível ler o relatório.')
    }
  }

  const publicar = async () => {
    if (!zip || !conferido || !relatorio) return
    setPublicando(true)
    setErro('')
    try {
      const m = conferido.manifest
      const dados = new FormData()
      dados.append('pacote_id', m.pacote_id)
      dados.append('versao_base', m.versao_base)
      dados.append('sistema_minimo', m.sistema_minimo)
      dados.append('sha256', conferido.sha256)
      dados.append('manifest', JSON.stringify(m))
      dados.append('arquivo', zip)
      dados.append(
        'notas_mudanca',
        JSON.stringify(
          notas
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
        ),
      )
      dados.append('teste_diferencial', JSON.stringify(relatorio))
      dados.append('status', 'publicado')
      dados.append('publicado_em', new Date().toISOString())
      await pb.collection('pacotes').create(dados)
      limpar()
      aoPublicar(m.pacote_id)
    } catch (e) {
      const repetido =
        e instanceof ClientResponseError && JSON.stringify(e.response).includes('pacote_id')
      setErro(
        repetido
          ? 'Já existe um pacote com este id. Aumente a revisão no montar-pacote.'
          : 'Não foi possível publicar. Tente de novo.',
      )
    } finally {
      setPublicando(false)
    }
  }

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        if (!v) {
          limpar()
          aoFechar()
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Enviar pacote</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 text-sm">
          <div className="grid gap-1.5">
            <Label htmlFor="zip">Pacote (.zip do montar-pacote)</Label>
            <input
              id="zip"
              type="file"
              accept=".zip"
              onChange={(e) => void escolherZip(e.target.files?.[0])}
              disabled={conferindo || publicando}
            />
          </div>
          {conferindo && <p className="text-[#5f6573]">Conferindo o pacote…</p>}
          {conferido && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl bg-[#f4f5f7] p-3">
              <dt className="text-[#5f6573]">Pacote</dt>
              <dd className="font-semibold">{conferido.manifest.pacote_id}</dd>
              <dt className="text-[#5f6573]">Base</dt>
              <dd>{conferido.manifest.versao_base}</dd>
              <dt className="text-[#5f6573]">Sistema mínimo</dt>
              <dd>{conferido.manifest.sistema_minimo}</dd>
              <dt className="text-[#5f6573]">Arquivos</dt>
              <dd>{Object.keys(conferido.manifest.arquivos).length} conferidos</dd>
              <dt className="text-[#5f6573]">Tamanho</dt>
              <dd>{(conferido.tamanho / 1024 / 1024).toFixed(2)} MB</dd>
            </dl>
          )}
          {conferido && (
            <div className="grid gap-1.5">
              <Label htmlFor="relatorio">Relatório do teste diferencial (.json)</Label>
              <input
                id="relatorio"
                type="file"
                accept=".json"
                onChange={(e) => void escolherRelatorio(e.target.files?.[0])}
                disabled={publicando}
              />
              {relatorio && (
                <p className="text-[#0b6b4f]">
                  Aprovado: {relatorio.total_casos} casos, zero divergência.
                </p>
              )}
            </div>
          )}
          {conferido && (
            <div className="grid gap-1.5">
              <Label htmlFor="notas">O que mudou (uma linha por item)</Label>
              <Textarea
                id="notas"
                rows={4}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                disabled={publicando}
              />
            </div>
          )}
          {erro && (
            <p className="rounded-xl bg-[#fde9e7] p-3 text-[#b42318]" role="alert">
              {erro}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            onClick={() => void publicar()}
            disabled={!conferido || !relatorio || conferindo || publicando}
            className="rounded-full bg-[#002fe3] hover:bg-[#0b2ea4]"
          >
            {publicando ? 'Publicando…' : 'Publicar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
