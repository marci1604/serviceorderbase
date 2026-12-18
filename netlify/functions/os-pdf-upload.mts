import { getStore } from '@netlify/blobs'
import type { Config } from '@netlify/functions'

// Limite abaixo dos 6 MB aceitos por requisição em Netlify Functions.
const TAMANHO_MAXIMO = 5.5 * 1024 * 1024

function nomeSeguro(nome: string | null): string {
  const base = (nome || 'Ordem_de_Servico')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\.pdf$/i, '')
    .replace(/[^\w.-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 80)
  return `${base || 'Ordem_de_Servico'}.pdf`
}

export default async (req: Request) => {
  const tipo = req.headers.get('content-type') || ''
  if (!tipo.startsWith('application/pdf')) {
    return Response.json({ erro: 'Envie o arquivo como application/pdf.' }, { status: 415 })
  }

  const dados = await req.arrayBuffer()
  if (dados.byteLength === 0) {
    return Response.json({ erro: 'Arquivo vazio.' }, { status: 400 })
  }
  if (dados.byteLength > TAMANHO_MAXIMO) {
    return Response.json({ erro: 'PDF muito grande. Reduza a quantidade de fotos.' }, { status: 413 })
  }

  const cabecalho = new TextDecoder().decode(new Uint8Array(dados, 0, 5))
  if (cabecalho !== '%PDF-') {
    return Response.json({ erro: 'O arquivo enviado não é um PDF válido.' }, { status: 400 })
  }

  const id = crypto.randomUUID()
  const nome = nomeSeguro(new URL(req.url).searchParams.get('nome'))
  await getStore('os-pdfs').set(id, dados)

  const url = new URL(`/os/${id}/${encodeURIComponent(nome)}`, req.url).toString()
  return Response.json({ url, id, nome }, { status: 201 })
}

export const config: Config = {
  path: '/api/os-pdf',
  method: 'POST',
}
