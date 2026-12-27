'use client';

import React, { useState } from 'react';
import { CheckCircle2, FileCode, Play, ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import type { ScanResult } from '@/lib/types';

// The token below is assembled at run time so no secret-shaped string sits in the source.
const FAKE_TOKEN = ['ghp', 'aB3dE5fG7hJ9kL1mN3pQ5rS7tU9vW1xY3zA5'].join('_');

const SAMPLES = {
  Vulnerable: {
    filePath: 'src/orders.ts',
    code: `import { exec } from 'node:child_process';
import { createHash } from 'node:crypto';

const githubToken = '${FAKE_TOKEN}';

export async function findOrder(db, req) {
  return db.query(\`SELECT * FROM orders WHERE id = \${req.params.id}\`);
}

export function archive(req) {
  exec('tar -czf backup.tgz ' + req.query.folder);
}

export const fingerprint = (body) => createHash('md5').update(body).digest('hex');
`,
  },
  Fixed: {
    filePath: 'src/orders.ts',
    code: `import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';

const githubToken = process.env.GITHUB_TOKEN;

export async function findOrder(db, req) {
  return db.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
}

export function archive(folder) {
  execFile('tar', ['-czf', 'backup.tgz', '--', folder]);
}

export const fingerprint = (body) => createHash('sha256').update(body).digest('hex');
`,
  },
};

export function LiveScan() {
  const [filePath, setFilePath] = useState(SAMPLES.Vulnerable.filePath);
  const [code, setCode] = useState(SAMPLES.Vulnerable.code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  const load = (name: keyof typeof SAMPLES) => {
    setFilePath(SAMPLES[name].filePath);
    setCode(SAMPLES[name].code);
    setResult(null);
    setError(null);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api.scanCode(filePath, code));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The scan failed. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            Scan your own code <Badge variant="success" size="sm">Live</Badge>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Runs the real secret, vulnerability and policy rules. Your code isn&apos;t stored. The AI review step is off in this demo.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {(Object.keys(SAMPLES) as (keyof typeof SAMPLES)[]).map((name) => (
            <Button key={name} variant="outline" size="sm" onClick={() => load(name)}>
              {name} example
            </Button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="scan-path" className="block text-xs font-medium text-foreground mb-1">File path</label>
        <input
          id="scan-path"
          value={filePath}
          onChange={(e) => setFilePath(e.target.value)}
          className="w-full sm:w-80 px-3 py-1.5 rounded-lg bg-input border border-border focus:border-ring text-xs font-mono text-foreground outline-none"
        />
      </div>
      <div>
        <label htmlFor="scan-code" className="block text-xs font-medium text-foreground mb-1">Code</label>
        <textarea
          id="scan-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          spellCheck={false}
          rows={16}
          className="w-full px-3 py-2 rounded-lg bg-input border border-border focus:border-ring text-xs font-mono text-foreground outline-none resize-y"
        />
      </div>
      <Button variant="primary" size="sm" isLoading={busy} leftIcon={<Play className="w-3.5 h-3.5" />} onClick={run}>
        Run scan
      </Button>

      <div aria-live="polite" className="space-y-3">
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        {result && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs text-foreground">
              {result.verdict === 'BLOCKED'
                ? <ShieldAlert className="w-4 h-4 text-destructive" />
                : <CheckCircle2 className="w-4 h-4 text-success" />}
              <strong>{result.verdict === 'BLOCKED' ? 'Merge blocked' : 'Merge allowed'}</strong>
              <span className="text-muted-foreground">
                {result.findings.length} {result.findings.length === 1 ? 'finding' : 'findings'} in {result.lines} lines, {result.durationMs} ms. Policy: {result.policyName}.
              </span>
            </div>
            {result.findings.map((f) => (
              <div key={f.id} className="rounded-lg border border-border p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={f.severity === 'CRITICAL' ? 'danger' : f.severity === 'HIGH' ? 'warning' : 'secondary'} size="sm">
                    {f.severity}
                  </Badge>
                  <h3 className="text-xs font-semibold text-foreground">{f.title}</h3>
                  {f.ruleId && <span className="text-[10px] font-mono text-muted-foreground">{f.ruleId}</span>}
                </div>
                <p className="text-xs text-muted-foreground">{f.description}</p>
                {f.evidence && (
                  <pre className="rounded bg-black/40 p-2 font-mono text-[11px] text-rose-300 whitespace-pre-wrap break-all">
                    <FileCode className="inline w-3 h-3 mr-1" />{f.file} {f.evidence}
                  </pre>
                )}
                {f.recommendation && <p className="text-xs text-success">{f.recommendation}</p>}
              </div>
            ))}
          </>
        )}
      </div>
    </Card>
  );
}
