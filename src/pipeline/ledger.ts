// Append-only spend ledger, one JSONL file per month in ledger/ (committed).
import {appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';

export type Service = 'openai' | 'elevenlabs';
export type LedgerEntry = {
  ts: string;
  service: Service;
  amount: number;
  unit: 'usd' | 'credits';
  purpose: string;
  episode?: string;
};
type Opts = {dir?: string; now?: Date};

export const BUDGET: Record<Service, number> = {openai: 10, elevenlabs: 121000};
const DEFAULT_DIR = 'ledger';

export class BudgetExceededError extends Error {
  constructor(
    public service: Service,
    public spent: number,
    public requested: number,
    public cap: number,
  ) {
    super(
      `${service} budget exceeded: spent ${spent} this month, requested ${requested}, cap ${cap}. ` +
        'Ask the owner before going further.',
    );
    this.name = 'BudgetExceededError';
  }
}

const monthKey = (d: Date) => d.toISOString().slice(0, 7);

function readFile(path: string): LedgerEntry[] {
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l) as LedgerEntry);
}

export function recordSpend(entry: Omit<LedgerEntry, 'ts'>, opts: Opts = {}): void {
  const dir = opts.dir ?? DEFAULT_DIR;
  const now = opts.now ?? new Date();
  mkdirSync(dir, {recursive: true});
  const line: LedgerEntry = {ts: now.toISOString(), ...entry};
  appendFileSync(join(dir, `${monthKey(now)}.jsonl`), JSON.stringify(line) + '\n');
}

export function monthTotal(service: Service, opts: Opts = {}): number {
  const dir = opts.dir ?? DEFAULT_DIR;
  const now = opts.now ?? new Date();
  return readFile(join(dir, `${monthKey(now)}.jsonl`))
    .filter((e) => e.service === service)
    .reduce((s, e) => s + e.amount, 0);
}

export function totalByPurposePrefix(service: Service, prefix: string, opts: {dir?: string} = {}): number {
  const dir = opts.dir ?? DEFAULT_DIR;
  if (!existsSync(dir)) return 0;
  return readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .flatMap((f) => readFile(join(dir, f)))
    .filter((e) => e.service === service && e.purpose.startsWith(prefix))
    .reduce((s, e) => s + e.amount, 0);
}

export function assertWithinBudget(
  service: Service,
  requested: number,
  opts: Opts & {override?: boolean} = {},
): void {
  if (opts.override) return;
  const spent = monthTotal(service, opts);
  const cap = BUDGET[service];
  if (spent + requested > cap + 1e-9) throw new BudgetExceededError(service, spent, requested, cap);
}
