/* F020 · RF-F020-008: retirar um pacote com motivo obrigatório. O arquivo continua guardado. */
import { useState } from 'react'
import type { RecordModel } from 'pocketbase'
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

interface Props {
  pacote: RecordModel | null
  aoFechar: () => void
  aoRetirar: () => void
}

export default function RetirarPacote({ pacote, aoFechar, aoRetirar }: Props) {
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  const retirar = async () => {
    if (!pacote || motivo.trim().length < 5) return
    setSalvando(true)
    setErro('')
    try {
      await pb
        .collection('pacotes')
        .update(pacote.id, { status: 'retirado', motivo_retirada: motivo.trim() })
      setMotivo('')
      aoRetirar()
    } catch {
      setErro('Não foi possível retirar. Tente de novo.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={pacote !== null} onOpenChange={(v) => !v && aoFechar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Retirar {pacote?.pacote_id}?</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-[#454b57]">
          As instâncias passam a ver o pacote como retirado e não instalam mais. Quem já instalou
          recebe um aviso.
        </p>
        <div className="grid gap-1.5">
          <Label htmlFor="motivo">Motivo (obrigatório)</Label>
          <Textarea
            id="motivo"
            rows={3}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            disabled={salvando}
          />
        </div>
        {erro && <p className="text-sm text-[#b42318]">{erro}</p>}
        <DialogFooter>
          <Button variant="outline" className="rounded-full" onClick={aoFechar}>
            Cancelar
          </Button>
          <Button
            onClick={() => void retirar()}
            disabled={salvando || motivo.trim().length < 5}
            className="rounded-full bg-[#b42318] hover:bg-[#8f1c13]"
          >
            {salvando ? 'Retirando…' : 'Retirar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
