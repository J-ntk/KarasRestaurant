import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const alt = 'Karas Restaurant, Greek tavern by the sea in Limenas, Thassos';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** The picture shown when the site is shared on WhatsApp, Facebook or Messenger. */
export default async function Image() {
  const logo = await readFile(join(process.cwd(), 'public/logo.png'));
  const src = `data:image/png;base64,${logo.toString('base64')}`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#f8f5ef', position: 'relative' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 210, background: '#1d5fa0', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 196, height: 28, display: 'flex',
          backgroundImage: 'radial-gradient(circle at 20px 0, #f8f5ef 20px, transparent 21px)', backgroundSize: '40px 28px' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 48, padding: '70px 90px', width: '100%' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} width={196} height={301} alt="" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 30, letterSpacing: 6, color: '#1d5fa0', fontWeight: 700 }}>LIMENAS, THASSOS</div>
            <div style={{ fontSize: 104, color: '#1b2a3a', lineHeight: 1, marginTop: 10 }}>Karas</div>
            <div style={{ fontSize: 56, color: '#1b2a3a', lineHeight: 1.1 }}>Restaurant</div>
            <div style={{ fontSize: 32, color: '#fff', marginTop: 70 }}>Greek tavern by the sea. Menu and table booking online.</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
