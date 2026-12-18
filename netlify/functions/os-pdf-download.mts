import { getStore } from '@netlify/blobs'
import type { Config, Context } from '@netlify/functions'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export default async (_req: Request, context: Context) => {
  const { id, arquivo } = context.params
  if (!UUID.test(id || '')) {
    return new Response('Ordem de serviço não encontrada.', { status: 404 })
  }

  const pdf = await getStore('os-pdfs').get(id, { type: 'arrayBuffer' })
  if (!pdf) {
    return new Response('Ordem de serviço não encontrada.', { status: 404 })
  }

  const nome = (arquivo || 'Ordem_de_Servico.pdf').replace(/[^\w.-]+/g, '_')
  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${nome}"`,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Robots-Tag': 'noindex',
    },
  })
}

export const config: Config = {
  path: ['/os/:id', '/os/:id/:arquivo'],
  method: 'GET',
}
