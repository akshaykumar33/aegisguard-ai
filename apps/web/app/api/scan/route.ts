import { NextResponse } from 'next/server';
import { SecurityOrchestrator } from '@codeguard/security-scanner';
import { PolicyEngine } from '@codeguard/policy-engine/engine';
import type { Policy } from '@codeguard/types';

export const dynamic = 'force-dynamic';

const MAX_CODE_CHARS = 50_000;
const MAX_LINE_CHARS = 2_000; // the rules are regular expressions; very long lines make them slow
const FILE_PATH = /^[\w.@/-]{1,200}$/;

const now = new Date(0);
const DEMO_POLICY: Policy = {
  id: 'demo-policy',
  organizationId: 'demo',
  name: 'Block secrets and high-severity findings',
  version: '1.0.0',
  level: 'ORGANIZATION',
  isDefault: true,
  enabled: true,
  rules: [
    { id: 'r1', policyId: 'demo-policy', name: 'No secrets', ruleType: 'SECRET_BLOCK', condition: {}, action: 'BLOCK', enabled: true },
    { id: 'r2', policyId: 'demo-policy', name: 'No high severity', ruleType: 'SEVERITY_THRESHOLD', condition: { minSeverity: 'HIGH' }, action: 'BLOCK', enabled: true },
  ],
  createdAt: now,
  updatedAt: now,
};

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Scans submitted code with the same rules the CLI and worker use. Nothing is stored or logged. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const code = body?.code;
  const filePath = body?.filePath;
  if (typeof code !== 'string' || !code.trim()) return bad('Paste some code to scan.');
  if (code.length > MAX_CODE_CHARS) return bad(`The demo scans up to ${MAX_CODE_CHARS.toLocaleString('en')} characters.`, 413);
  if (typeof filePath !== 'string' || !FILE_PATH.test(filePath)) return bad('Enter a file path such as src/server.ts.');
  if (code.split('\n').some((line) => line.length > MAX_LINE_CHARS)) {
    return bad(`Lines can be up to ${MAX_LINE_CHARS.toLocaleString('en')} characters. Minified code can't be scanned here.`);
  }

  const started = performance.now();
  const findings = new SecurityOrchestrator().scanFiles([{ filePath, content: code }], 'demo', 'demo');
  const policy = PolicyEngine.evaluate(DEMO_POLICY, findings);

  return NextResponse.json(
    {
      verdict: policy.outcome === 'BLOCK' ? 'BLOCKED' : 'APPROVED',
      reasons: policy.reasons,
      policyName: DEMO_POLICY.name,
      lines: code.split('\n').length,
      durationMs: Math.round((performance.now() - started) * 10) / 10,
      findings: findings.map((f) => ({
        id: f.id,
        severity: f.severity,
        category: f.category,
        ruleId: f.ruleId ?? null,
        title: f.title,
        description: f.description,
        file: f.filePath,
        line: f.startLine,
        evidence: f.evidence ?? null,
        recommendation: f.recommendation ?? null,
      })),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
