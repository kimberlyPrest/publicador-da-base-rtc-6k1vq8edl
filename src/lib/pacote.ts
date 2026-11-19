/* F020 · RF-F020-005/006/012: lê o .zip no navegador, confere manifest e hashes e o relatório do teste diferencial. */
import { unzipSync } from 'fflate'
import { z } from 'zod'

const sha = z.string().regex(/^[0-9a-f]{64}$/)

export const esquemaManifest = z.object({
  pacote_id: z.string().regex(/^V\d{4}\+a\d+$/),
  versao_base: z.string().regex(/^V\d{4}$/),
  commit_rr: z.string().regex(/^[0-9a-f]{7,40}$/),
  commit_sn: z.string().regex(/^[0-9a-f]{7,40}$/),
  sistema_minimo: z.string().regex(/^\d+\.\d+\.\d+$/),
  gerado_em: z.string().min(10),
  arquivos: z.record(z.string(), sha),
})
export type Manifest = z.infer<typeof esquemaManifest>

/** Formato do relatório gerado pelo teste diferencial (F013). */
export const esquemaRelatorio = z.object({
  versao_base: z.string().regex(/^V\d{4}$/),
  total_casos: z.number().int().positive(),
  divergencias: z.number().int().min(0),
  gerado_em: z.string().min(10),
})
export type Relatorio = z.infer<typeof esquemaRelatorio>

export interface PacoteConferido {
  manifest: Manifest
  sha256: string
  tamanho: number
}

export class ErroPacote extends Error {}

export async function sha256Hex(dados: Uint8Array | ArrayBuffer): Promise<string> {
  const bytes = dados instanceof Uint8Array ? dados : new Uint8Array(dados)
  const copia = new Uint8Array(bytes.byteLength)
  copia.set(bytes)
  const h = await crypto.subtle.digest('SHA-256', copia)
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('')
}

export async function conferirPacote(arquivo: File): Promise<PacoteConferido> {
  if (!arquivo.name.toLowerCase().endsWith('.zip'))
    throw new ErroPacote('Envie o arquivo .zip gerado pelo montar-pacote.')
  const bruto = new Uint8Array(await arquivo.arrayBuffer())
  let entradas: Record<string, Uint8Array>
  try {
    entradas = unzipSync(bruto)
  } catch {
    throw new ErroPacote('Não foi possível abrir o .zip. O arquivo pode estar corrompido.')
  }
  const bytesManifest = entradas['manifest.json']
  if (!bytesManifest) throw new ErroPacote('O pacote não tem manifest.json.')
  let json: unknown
  try {
    json = JSON.parse(new TextDecoder().decode(bytesManifest))
  } catch {
    throw new ErroPacote('O manifest.json não é um JSON válido.')
  }
  const r = esquemaManifest.safeParse(json)
  if (!r.success) {
    const p = r.error.issues[0]
    throw new ErroPacote(
      `O manifest.json está incompleto: ${p?.path.join('.') || 'raiz'} inválido.`,
    )
  }
  const manifest = r.data
  if (!manifest.arquivos['base.db']) throw new ErroPacote('O manifest não lista o base.db.')
  for (const [nome, esperado] of Object.entries(manifest.arquivos)) {
    const conteudo = entradas[nome]
    if (!conteudo) throw new ErroPacote(`O arquivo ${nome} está no manifest, mas não no pacote.`)
    if ((await sha256Hex(conteudo)) !== esperado)
      throw new ErroPacote(`O hash de ${nome} não confere com o manifest.`)
  }
  return { manifest, sha256: await sha256Hex(bruto), tamanho: bruto.byteLength }
}

export async function conferirRelatorio(arquivo: File, versaoBase: string): Promise<Relatorio> {
  let json: unknown
  try {
    json = JSON.parse(await arquivo.text())
  } catch {
    throw new ErroPacote('O relatório do teste diferencial não é um JSON válido.')
  }
  const r = esquemaRelatorio.safeParse(json)
  if (!r.success || r.data.versao_base !== versaoBase || r.data.divergencias !== 0) {
    throw new ErroPacote('O teste diferencial desta versão não está aprovado.')
  }
  return r.data
}
