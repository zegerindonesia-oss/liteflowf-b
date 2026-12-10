import { localDB } from './storage';
import { ensureSeedData, DEFAULT_TENANT_ID } from './seed';

type FilterFn = (row: Record<string, any>) => boolean;

interface OrderSpec {
  column: string;
  ascending: boolean;
  nullsFirst?: boolean;
}

interface QueryResult<T = any> {
  data: T | null;
  error: { message: string; code?: string; details?: string } | null;
  count?: number | null;
  status: number;
  statusText: string;
}

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getNestedValue(obj: Record<string, any>, path: string): any {
  if (!obj || !path) return undefined;
  if (path in obj) return obj[path];
  const parts = path.split('.');
  let cur: any = obj;
  for (const p of parts) {
    if (cur == null) return undefined;
    cur = cur[p];
  }
  return cur;
}

function matchPattern(val: any, pattern: string, caseInsensitive: boolean): boolean {
  if (val == null) return false;
  const str = String(val);
  const regexStr = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/%/g, '.*')
    .replace(/_/g, '.');
  const regex = new RegExp(`^${regexStr}$`, caseInsensitive ? 'i' : '');
  return regex.test(str);
}

function parseOrCondition(expr: string): FilterFn {
  // Parse PostgREST `or` expression like "name.ilike.%abc%,code.eq.123"
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());

  const subFilters: FilterFn[] = parts.map((part) => {
    const firstDot = part.indexOf('.');
    if (firstDot === -1) return () => true;
    const col = part.slice(0, firstDot);
    const rest = part.slice(firstDot + 1);
    const secondDot = rest.indexOf('.');
    if (secondDot === -1) return () => true;
    const op = rest.slice(0, secondDot);
    let rawVal = rest.slice(secondDot + 1);

    return (row: Record<string, any>) => {
      const val = getNestedValue(row, col);
      switch (op) {
        case 'eq':
          return String(val) === rawVal || val === (rawVal === 'true' ? true : rawVal === 'false' ? false : rawVal);
        case 'neq':
          return String(val) !== rawVal;
        case 'ilike':
          return matchPattern(val, rawVal, true);
        case 'like':
          return matchPattern(val, rawVal, false);
        case 'is':
          if (rawVal === 'null') return val == null;
          if (rawVal === 'true') return val === true;
          if (rawVal === 'false') return val === false;
          return val === rawVal;
        case 'gt':
          return val != null && val > rawVal;
        case 'gte':
          return val != null && val >= rawVal;
        case 'lt':
          return val != null && val < rawVal;
        case 'lte':
          return val != null && val <= rawVal;
        case 'in': {
          const list = rawVal.replace(/^\(|\)$/g, '').split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
          return list.includes(String(val));
        }
        default:
          return true;
      }
    };
  });

  return (row) => subFilters.some((fn) => fn(row));
}

/**
 * Resolves simple PostgREST relation embeds like:
 * - `products(name, category)` (belongs-to via product_id -> products.id)
 * - `pos_transaction_items(*)` (has-many via transaction_id -> id)
 * - `items:pos_transaction_items(*)` (aliased relation)
 */
function resolveRelations(rows: Record<string, any>[], mainTable: string, selectStr: string): Record<string, any>[] {
  if (!selectStr || selectStr.trim() === '*') return rows;

  // Match relation tokens like `alias:table(cols)` or `table!fk(cols)` or `table(cols)`
  const relRegex = /(?:(\w+)\s*:\s*)?(\w+)(?:!(\w+))?\s*\(([^)]*)\)/g;
  const relations: { alias: string; targetTable: string; fkHint?: string; cols: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = relRegex.exec(selectStr)) !== null) {
    relations.push({
      alias: match[1] || match[2],
      targetTable: match[2],
      fkHint: match[3],
      cols: match[4].trim(),
    });
  }

  if (relations.length === 0) return rows;

  return rows.map((row) => {
    const enriched = { ...row };
    for (const rel of relations) {
      const targetRows = localDB.getTable(rel.targetTable);
      const singular = rel.targetTable.replace(/ies$/, 'y').replace(/s$/, '');
      const candidateFk = rel.fkHint || `${singular}_id`;

      // Case 1: Many-to-one (row has e.g. product_id, branch_id, customer_id, rider_id, profile_id)
      const fkCandidates = [candidateFk, `${rel.alias}_id`, 'user_id', 'branch_id', 'product_id', 'customer_id', 'rider_id', 'supplier_id'];
      let matchedFk: string | null = null;
      for (const fk of fkCandidates) {
        if (fk in row && row[fk] != null) {
          matchedFk = fk;
          break;
        }
      }

      if (matchedFk) {
        const found = targetRows.find((t) => t.id === row[matchedFk!] || t.user_id === row[matchedFk!]) || null;
        enriched[rel.alias] = found ? pickColumns(found, rel.cols) : null;
      } else {
        // Case 2: One-to-many (targetTable has e.g. transaction_id, order_id, purchase_order_id, ticket_id, bundle_id)
        const mainSingular = mainTable.replace(/ies$/, 'y').replace(/s$/, '');
        const reverseFks = [
          `${mainSingular}_id`,
          'transaction_id',
          'order_id',
          'purchase_order_id',
          'ticket_id',
          'bundle_id',
          'invoice_id',
          'request_id',
          'branch_id',
          'product_id',
        ];
        const children = targetRows.filter((t) =>
          reverseFks.some((rfk) => rfk in t && t[rfk] === row.id)
        );
        enriched[rel.alias] = children.map((c) => pickColumns(c, rel.cols));
      }
    }
    return enriched;
  });
}

function pickColumns(row: Record<string, any>, cols: string): Record<string, any> {
  if (!cols || cols === '*') return { ...row };
  const parts = cols.split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.includes('*')) return { ...row };
  const out: Record<string, any> = {};
  for (const p of parts) {
    const clean = p.split('(')[0].split(':')[0].trim();
    if (clean in row) out[clean] = row[clean];
  }
  return out;
}

export class LocalQueryBuilder implements PromiseLike<QueryResult<any>> {
  private table: string;
  private mode: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private selectCols = '*';
  private selectOpts: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean } = {};
  private filters: FilterFn[] = [];
  private orders: OrderSpec[] = [];
  private limitVal: number | null = null;
  private rangeVal: [number, number] | null = null;
  private singleMode: 'single' | 'maybeSingle' | null = null;
  private payload: any = null;
  private upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  private returnSelect = false;

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*', options?: { count?: 'exact' | 'planned' | 'estimated'; head?: boolean }) {
    if (this.mode === 'insert' || this.mode === 'update' || this.mode === 'upsert' || this.mode === 'delete') {
      this.returnSelect = true;
      this.selectCols = columns;
    } else {
      this.mode = 'select';
      this.selectCols = columns;
      if (options) this.selectOpts = options;
    }
    return this;
  }

  insert(values: Record<string, any> | Record<string, any>[]) {
    this.mode = 'insert';
    this.payload = values;
    return this;
  }

  update(values: Record<string, any>) {
    this.mode = 'update';
    this.payload = values;
    return this;
  }

  upsert(values: Record<string, any> | Record<string, any>[], options?: { onConflict?: string; ignoreDuplicates?: boolean }) {
    this.mode = 'upsert';
    this.payload = values;
    if (options) this.upsertOpts = options;
    return this;
  }

  delete() {
    this.mode = 'delete';
    return this;
  }

  eq(col: string, val: any) {
    this.filters.push((r) => getNestedValue(r, col) === val);
    return this;
  }

  neq(col: string, val: any) {
    this.filters.push((r) => getNestedValue(r, col) !== val);
    return this;
  }

  gt(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      return v != null && v > val;
    });
    return this;
  }

  gte(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      return v != null && v >= val;
    });
    return this;
  }

  lt(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      return v != null && v < val;
    });
    return this;
  }

  lte(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      return v != null && v <= val;
    });
    return this;
  }

  like(col: string, pattern: string) {
    this.filters.push((r) => matchPattern(getNestedValue(r, col), pattern, false));
    return this;
  }

  ilike(col: string, pattern: string) {
    this.filters.push((r) => matchPattern(getNestedValue(r, col), pattern, true));
    return this;
  }

  is(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      if (val === null) return v === null || v === undefined;
      return v === val;
    });
    return this;
  }

  in(col: string, vals: any[]) {
    const set = new Set(vals);
    this.filters.push((r) => set.has(getNestedValue(r, col)));
    return this;
  }

  contains(col: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      if (Array.isArray(v) && Array.isArray(val)) return val.every((x) => v.includes(x));
      if (typeof v === 'object' && v && typeof val === 'object') {
        return Object.entries(val).every(([k, x]) => v[k] === x);
      }
      return false;
    });
    return this;
  }

  containedBy(col: string, val: any[]) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      if (Array.isArray(v) && Array.isArray(val)) return v.every((x) => val.includes(x));
      return false;
    });
    return this;
  }

  or(expr: string) {
    this.filters.push(parseOrCondition(expr));
    return this;
  }

  not(col: string, op: string, val: any) {
    this.filters.push((r) => {
      const v = getNestedValue(r, col);
      if (op === 'is' && val === null) return v !== null && v !== undefined;
      if (op === 'eq') return v !== val;
      if (op === 'in') {
        const list = Array.isArray(val) ? val : String(val).replace(/^\(|\)$/g, '').split(',');
        return !list.includes(v);
      }
      return true;
    });
    return this;
  }

  match(query: Record<string, any>) {
    for (const [k, v] of Object.entries(query)) {
      this.eq(k, v);
    }
    return this;
  }

  filter(col: string, op: string, val: any) {
    if (op === 'eq') return this.eq(col, val);
    if (op === 'neq') return this.neq(col, val);
    if (op === 'gt') return this.gt(col, val);
    if (op === 'gte') return this.gte(col, val);
    if (op === 'lt') return this.lt(col, val);
    if (op === 'lte') return this.lte(col, val);
    if (op === 'ilike') return this.ilike(col, val);
    if (op === 'is') return this.is(col, val);
    if (op === 'in') return this.in(col, Array.isArray(val) ? val : []);
    return this;
  }

  order(column: string, opts?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orders.push({
      column,
      ascending: opts?.ascending ?? true,
      nullsFirst: opts?.nullsFirst,
    });
    return this;
  }

  limit(n: number) {
    this.limitVal = n;
    return this;
  }

  range(from: number, to: number) {
    this.rangeVal = [from, to];
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybeSingle';
    return this;
  }

  then<TResult1 = QueryResult<any>, TResult2 = never>(
    onfulfilled?: ((value: QueryResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<QueryResult<any>> {
    try {
      await ensureSeedData();
      const rows = [...localDB.getTable(this.table)];
      const now = new Date().toISOString();

      if (this.mode === 'select') {
        let filtered = rows.filter((r) => this.filters.every((fn) => fn(r)));

        if (this.orders.length > 0) {
          filtered.sort((a, b) => {
            for (const o of this.orders) {
              const av = getNestedValue(a, o.column);
              const bv = getNestedValue(b, o.column);
              if (av === bv) continue;
              if (av == null) return o.nullsFirst ? -1 : 1;
              if (bv == null) return o.nullsFirst ? 1 : -1;
              const cmp = av < bv ? -1 : 1;
              return o.ascending ? cmp : -cmp;
            }
            return 0;
          });
        }

        const totalCount = filtered.length;

        if (this.rangeVal) {
          filtered = filtered.slice(this.rangeVal[0], this.rangeVal[1] + 1);
        }
        if (this.limitVal !== null) {
          filtered = filtered.slice(0, this.limitVal);
        }

        if (this.selectOpts.head) {
          return { data: null, error: null, count: totalCount, status: 200, statusText: 'OK' };
        }

        const enriched = resolveRelations(filtered, this.table, this.selectCols);

        if (this.singleMode === 'single') {
          if (enriched.length === 0) {
            return {
              data: null,
              error: { message: 'Row not found', code: 'PGRST116' },
              count: totalCount,
              status: 406,
              statusText: 'Not Acceptable',
            };
          }
          return { data: enriched[0], error: null, count: totalCount, status: 200, statusText: 'OK' };
        }

        if (this.singleMode === 'maybeSingle') {
          return { data: enriched[0] ?? null, error: null, count: totalCount, status: 200, statusText: 'OK' };
        }

        return {
          data: enriched,
          error: null,
          count: this.selectOpts.count ? totalCount : undefined,
          status: 200,
          statusText: 'OK',
        };
      }

      if (this.mode === 'insert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted = items.map((item) => ({
          id: item.id || generateUUID(),
          tenant_id: item.tenant_id || DEFAULT_TENANT_ID,
          created_at: item.created_at || now,
          updated_at: item.updated_at || now,
          ...(this.table === 'pos_shifts'
            ? {
                opened_at: item.opened_at || now,
                total_cash_in: item.total_cash_in ?? 0,
                total_cash_out: item.total_cash_out ?? 0,
                total_sales: item.total_sales ?? 0,
                total_transactions: item.total_transactions ?? 0,
              }
            : {}),
          ...item,
        }));
        const nextRows = [...rows, ...inserted];
        await localDB.setTable(this.table, nextRows);
        const resData = this.singleMode ? inserted[0] ?? null : this.returnSelect ? inserted : inserted;
        return { data: resData, error: null, status: 201, statusText: 'Created' };
      }

      if (this.mode === 'update') {
        const updated: Record<string, any>[] = [];
        const nextRows = rows.map((r) => {
          if (this.filters.every((fn) => fn(r))) {
            const merged = { ...r, ...this.payload, updated_at: now };
            updated.push(merged);
            return merged;
          }
          return r;
        });
        await localDB.setTable(this.table, nextRows);
        const resData = this.singleMode ? updated[0] ?? null : updated;
        return { data: resData, error: null, status: 200, statusText: 'OK' };
      }

      if (this.mode === 'upsert') {
        const items = Array.isArray(this.payload) ? this.payload : [this.payload];
        const conflictKeys = (this.upsertOpts.onConflict || 'id')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const nextRows = [...rows];
        const resultRows: Record<string, any>[] = [];

        for (const item of items) {
          const idx = nextRows.findIndex((existing) =>
            conflictKeys.every((k) => existing[k] !== undefined && existing[k] === item[k])
          );
          if (idx >= 0) {
            if (!this.upsertOpts.ignoreDuplicates) {
              nextRows[idx] = { ...nextRows[idx], ...item, updated_at: now };
            }
            resultRows.push(nextRows[idx]);
          } else {
            const newRow = {
              id: item.id || generateUUID(),
              tenant_id: item.tenant_id || DEFAULT_TENANT_ID,
              created_at: item.created_at || now,
              updated_at: item.updated_at || now,
              ...item,
            };
            nextRows.push(newRow);
            resultRows.push(newRow);
          }
        }
        await localDB.setTable(this.table, nextRows);
        const resData = this.singleMode ? resultRows[0] ?? null : resultRows;
        return { data: resData, error: null, status: 200, statusText: 'OK' };
      }

      if (this.mode === 'delete') {
        const deleted: Record<string, any>[] = [];
        const nextRows = rows.filter((r) => {
          const match = this.filters.every((fn) => fn(r));
          if (match) deleted.push(r);
          return !match;
        });
        await localDB.setTable(this.table, nextRows);
        const resData = this.singleMode ? deleted[0] ?? null : deleted;
        return { data: resData, error: null, status: 200, statusText: 'OK' };
      }

      return { data: null, error: null, status: 200, statusText: 'OK' };
    } catch (err: any) {
      return {
        data: null,
        error: { message: err?.message || 'LocalDB query error' },
        status: 500,
        statusText: 'Internal Error',
      };
    }
  }
}

