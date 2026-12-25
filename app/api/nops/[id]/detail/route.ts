import { NextRequest, NextResponse } from 'next/server';
import { getNopDetail } from '@/lib/queries';
import { getSismiopUrl } from '@/lib/sismiop';
import https from 'https';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  // Await params carefully for Next 15 compatibility
  const resolvedParams = await params;
  const id = resolvedParams.id;

  try {
    // 1. Fetch DB detail (geometry etc)
    const detail = await getNopDetail(id);
    
    // 2. Fetch SISMIOP API
    let pbbData = null;
    const formattedNop = formatNop(id);
    const targetUrl = getSismiopUrl('GetsPublicData/InformasiOp');
    
    let pathDisplay = targetUrl;
    try {
      pathDisplay = new URL(targetUrl).pathname;
    } catch {}

    console.log(`\n[GET DETAIL NOP] ---------------------------------------------`);
    console.log(`[GET DETAIL NOP] NOP: ${id} (Formatted: ${formattedNop})`);
    console.log(`[GET DETAIL NOP] Path: ${pathDisplay}`);
    console.log(`[GET DETAIL NOP] Full URL: ${targetUrl}`);
    console.log(`--------------------------------------------------------------`);

    try {
        const apiResponse = await makeHttpsRequest(
            targetUrl,
            formattedNop
        );
        // Bapenda API returns the actual payload nested in data.data or data
        if (apiResponse && apiResponse.data && apiResponse.data.INFORMASI_RINCI_OBJEK_PAJAK) {
            pbbData = apiResponse.data;
        } else if (apiResponse && apiResponse.data && apiResponse.data.data) {
            pbbData = apiResponse.data.data;
        } else if (apiResponse && apiResponse.INFORMASI_RINCI_OBJEK_PAJAK) {
            pbbData = apiResponse;
        } else if (apiResponse && apiResponse.data) {
            pbbData = apiResponse.data;
        }
    } catch (e: any) {
        console.error(`[GET DETAIL NOP] Failed fetching SISMIOP from ${targetUrl}:`, e?.message || e);
    }

    if (!detail && !pbbData) {
      return NextResponse.json({ 
        error: 'NOP not found',
        sismiop_url: targetUrl 
      }, { status: 404 });
    }

    return NextResponse.json({
        ...(detail || {}),
        pbb: pbbData,
        sismiop_url: targetUrl
    });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// Make HTTPS request with SSL verification disabled
function makeHttpsRequest(url: string, nop: string): Promise<any> {
    return new Promise((resolve, reject) => {
        console.log(`[SISMIOP Request] POST ${url} | Payload NOP: "${nop}"`);
        const urlObj = new URL(url);
        const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
        const body = `--${boundary}\r\nContent-Disposition: form-data; name="NOP"\r\n\r\n${nop}\r\n--${boundary}--\r\n`;

        const options: https.RequestOptions = {
            hostname: urlObj.hostname,
            port: urlObj.port || 443,
            path: urlObj.pathname,
            method: 'POST',
            rejectUnauthorized: false,
            timeout: 8000, // 8 detik timeout yang cukup untuk response SISMIOP Bapenda
            headers: {
                'Content-Type': `multipart/form-data; boundary=${boundary}`,
                'Content-Length': Buffer.byteLength(body),
            },
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                console.log(`[SISMIOP Response] Status ${res.statusCode} from ${url}`);
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    console.warn(`[SISMIOP Response] Non-JSON data returned from ${url}:`, data.substring(0, 150));
                    reject(new Error('Invalid JSON response'));
                }
            });
        });

        req.on('timeout', () => {
            console.error(`[SISMIOP Request] Timeout after 8s connecting to ${url}`);
            req.destroy(new Error('SISMIOP request timeout'));
        });

        req.on('error', (err) => {
            console.error(`[SISMIOP Request] Connection error to ${url}:`, err.message);
            reject(err);
        });
        req.write(body);
        req.end();
    });
}

function formatNop(nop: string): string {
    const cleanNop = nop.replace(/[.\-]/g, '');
    if (cleanNop.length !== 18) return nop;
    return [
        cleanNop.substring(0, 2), cleanNop.substring(2, 4), cleanNop.substring(4, 7),
        cleanNop.substring(7, 10), cleanNop.substring(10, 13), cleanNop.substring(13, 17),
        cleanNop.substring(17, 18)
    ].join('.');
}

