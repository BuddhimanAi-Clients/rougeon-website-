import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { currentOffer } from '../../../lib/share-offer'
import { absoluteUrl, DEFAULT_OG_IMAGE } from '../../../lib/site'

/** The picture chat apps show under our link while an offer runs. Drawn from the live offer, never from the address. */
export async function GET() {
  const offer = await currentOffer()
  if (!offer) return new Response(null, { status: 307, headers: { Location: absoluteUrl(DEFAULT_OG_IMAGE), 'Cache-Control': 'no-store' } })

  const [anton, inter, photo] = await Promise.all([
    readFile(join(process.cwd(), 'assets/og/anton-latin-400-normal.woff')),
    readFile(join(process.cwd(), 'assets/og/inter-latin-700-normal.woff')),
    readFile(join(process.cwd(), 'assets/og/sale.jpg')),
  ])
  const long = offer.title.length > 16

  // Chats show this about 250px wide, so it carries only a few, very large words.
  const card = new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: '#a80f1c', color: '#fff', fontFamily: 'Anton', position: 'relative' }}>
      <img src={`data:image/jpeg;base64,${photo.toString('base64')}`} width={600} height={630} style={{ position: 'absolute', right: 0, top: 0 }} alt="" />
      <div style={{ position: 'absolute', left: 600, top: 0, width: 260, height: 630, display: 'flex', background: 'linear-gradient(90deg, #a80f1c, rgba(168,15,28,0))' }} />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 800, padding: '44px 0 42px 52px' }}>
        <div style={{ display: 'flex', fontSize: long ? 50 : 76, lineHeight: 1.1, textTransform: 'uppercase' }}>{offer.title}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {offer.upTo && <div style={{ display: 'flex', fontSize: 76, lineHeight: 1.1 }}>UP TO</div>}
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <div style={{ display: 'flex', fontSize: 280, lineHeight: 1, letterSpacing: -4 }}>{`${offer.percent}%`}</div>
            <div style={{ display: 'flex', fontSize: 112, lineHeight: 1, marginLeft: 36, marginBottom: 32, color: '#0b0b0d', background: '#fff', padding: '8px 20px 12px' }}>OFF</div>
          </div>
        </div>
        <div style={{ display: 'flex', fontFamily: 'Inter', fontSize: 34 }}>{offer.ends ? `Ends ${offer.ends}  ·  rogueon.store` : 'rogueon.store'}</div>
      </div>
    </div>,
    { width: 1200, height: 630, fonts: [{ name: 'Anton', data: anton, weight: 400 }, { name: 'Inter', data: inter, weight: 700 }] },
  )
  const jpeg = await sharp(Buffer.from(await card.arrayBuffer())).jpeg({ quality: 86 }).toBuffer()
  return new Response(new Uint8Array(jpeg), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300, s-maxage=300' } })
}
