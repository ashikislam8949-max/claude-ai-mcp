import { AuditEvent } from '../types';

export async function sha256Hex(str: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeEntryHash(
  prevHash: string,
  event: Pick<AuditEvent, 'id' | 'tenantId' | 'action' | 'detail' | 'timestamp'>
): Promise<string> {
  const payload = JSON.stringify({
    prev: prevHash,
    id: event.id,
    tenantId: event.tenantId,
    action: event.action,
    detail: event.detail,
    timestamp: event.timestamp
  });
  return sha256Hex(payload);
}

export async function verifyAuditChain(
  chain: AuditEvent[]
): Promise<{ valid: boolean; brokenAt: string | null; headHash: string }> {
  let expectedPrev = '0'.repeat(64);

  for (const entry of chain) {
    if (entry.prevHash !== expectedPrev) {
      return { valid: false, brokenAt: entry.id, headHash: entry.entryHash };
    }

    const recomputed = await computeEntryHash(entry.prevHash, {
      id: entry.id,
      tenantId: entry.tenantId,
      action: entry.action,
      detail: entry.detail,
      timestamp: entry.timestamp
    });

    if (recomputed !== entry.entryHash) {
      return { valid: false, brokenAt: entry.id, headHash: entry.entryHash };
    }

    expectedPrev = entry.entryHash;
  }

  return { valid: true, brokenAt: null, headHash: expectedPrev };
}
