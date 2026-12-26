import { localDB } from './storage';
import { ensureSeedData, DEFAULT_TENANT_ID } from './seed';

export async function executeLocalRPC(fnName: string, params: Record<string, any> = {}): Promise<{ data: any; error: any }> {
  await ensureSeedData();
  const now = new Date().toISOString();

  try {
    switch (fnName) {
      case 'current_tenant_id':
        return { data: DEFAULT_TENANT_ID, error: null };

      case 'list_branch_cashiers': {
        const branchId = params._branch_id;
        const profiles = localDB.getTable('profiles').filter(
          (p) => p.is_active !== false && (!branchId || p.branch_id === branchId || p.role === 'ho_admin')
        );
        return {
          data: profiles.map((p) => ({
            id: p.id,
            full_name: p.full_name,
            role: p.role,
            has_pin: Boolean(p.pos_pin_hash),
          })),
          error: null,
        };
      }

      case 'verify_cashier_pin': {
        const { _profile_id, _branch_id, _pin } = params;
        const profiles = localDB.getTable('profiles').filter((p) => p.is_active !== false);
        const matches = profiles.filter((p) => {
          const pinOk = String(p.pos_pin_hash || '1234') === String(_pin);
          if (!pinOk) return false;
          if (_profile_id) return p.id === _profile_id || p.user_id === _profile_id;
          if (_branch_id) return p.branch_id === _branch_id || p.role === 'ho_admin';
          return true;
        });
        if (matches.length === 0) {
          return { data: [], error: { message: 'PIN salah' } };
        }
        const profile = matches[0];
        return {
          data: [
            {
              profile_id: profile.id,
              id: profile.id,
              full_name: profile.full_name,
              role: profile.role,
              branch_id: profile.branch_id,
              valid: true,
            },
          ],
          error: null,
        };
      }

      case 'set_cashier_pin': {
        const { _profile_id, _pin } = params;
        const profiles = localDB.getTable('profiles');
        const next = profiles.map((p) =>
          p.id === _profile_id || p.user_id === _profile_id ? { ...p, pos_pin_hash: String(_pin), updated_at: now } : p
        );
        await localDB.setTable('profiles', next);
        return { data: true, error: null };
      }

      case 'deduct_recipe_for_transaction': {
        const txId = params._transaction_id;
        const txItems = localDB.getTable('pos_transaction_items').filter((i) => i.transaction_id === txId);
        const recipes = localDB.getTable('product_recipes');
        const materials = [...localDB.getTable('raw_materials')];
        if (recipes.length && materials.length) {
          for (const item of txItems) {
            const itemRecipes = recipes.filter((r) => r.product_id === item.product_id);
            for (const rec of itemRecipes) {
              const idx = materials.findIndex((m) => m.id === rec.raw_material_id);
              if (idx >= 0) {
                const deduct = (Number(rec.quantity) || 0) * (Number(item.quantity) || 1);
                materials[idx] = {
                  ...materials[idx],
                  stock_quantity: Math.max(0, (Number(materials[idx].stock_quantity) || 0) - deduct),
                  updated_at: now,
                };
              }
            }
          }
          await localDB.setTable('raw_materials', materials);
        }
        return { data: true, error: null };
      }

      case 'void_pos_transaction': {
        const { _transaction_id, _reason } = params;
        const txs = localDB.getTable('pos_transactions');
        const nextTxs = txs.map((t) =>
          t.id === _transaction_id
            ? { ...t, is_voided: true, status: 'voided', void_reason: _reason || 'Void', voided_at: now, updated_at: now }
            : t
        );
        await localDB.setTable('pos_transactions', nextTxs);
        return { data: true, error: null };
      }

      case 'get_customer_category_order': {
        const settings = localDB.getTable('app_settings').find((s) => s.key === 'customer_category_order');
        return { data: settings?.value || [], error: null };
      }

      case 'tv_pairing_code': {
        const branchId = params._branch_id;
        const settings = localDB.getTable('pos_display_settings');
        let found = settings.find((s) => s.branch_id === branchId);
        if (!found || params._rotate) {
          const code = Math.random().toString(36).substring(2, 8).toUpperCase();
          if (found) {
            found = { ...found, pairing_code: code, updated_at: now };
            await localDB.setTable('pos_display_settings', settings.map((s) => (s.branch_id === branchId ? found : s)));
          } else {
            found = { id: `tv-${branchId}`, branch_id: branchId, pairing_code: code, updated_at: now };
            await localDB.setTable('pos_display_settings', [...settings, found]);
          }
        }
        return { data: found.pairing_code, error: null };
      }

      case 'get_queue_display': {
        const branchId = params._branch_id;
        const tickets = localDB.getTable('pos_kds_tickets').filter(
          (t) => (!branchId || t.branch_id === branchId) && ['pending', 'preparing', 'ready'].includes(t.status)
        );
        const display = localDB.getTable('pos_display_settings').find((d) => d.branch_id === branchId) || null;
        return { data: { tickets, display }, error: null };
      }

      case 'kds_kiosk_tickets': {
        const branchId = params._branch_id;
        const tickets = localDB.getTable('pos_kds_tickets').filter((t) => !branchId || t.branch_id === branchId);
        const items = localDB.getTable('pos_kds_ticket_items');
        return {
          data: tickets.map((t) => ({ ...t, items: items.filter((i) => i.ticket_id === t.id) })),
          error: null,
        };
      }

      case 'kds_kiosk_toggle_item': {
        const { _item_id, _done } = params;
        const items = localDB.getTable('pos_kds_ticket_items').map((i) =>
          i.id === _item_id ? { ...i, is_done: _done, updated_at: now } : i
        );
        await localDB.setTable('pos_kds_ticket_items', items);
        return { data: true, error: null };
      }

      case 'kds_kiosk_update': {
        const { _ticket_id, _status } = params;
        const tickets = localDB.getTable('pos_kds_tickets').map((t) =>
          t.id === _ticket_id ? { ...t, status: _status, updated_at: now } : t
        );
        await localDB.setTable('pos_kds_tickets', tickets);
        return { data: true, error: null };
      }

      case 'get_public_receipt': {
        const txId = params._transaction_id || params._id;
        const tx = localDB.getTable('pos_transactions').find((t) => t.id === txId);
        if (!tx) return { data: null, error: { message: 'Struk tidak ditemukan' } };
        const items = localDB.getTable('pos_transaction_items').filter((i) => i.transaction_id === txId);
        const branch = localDB.getTable('branches').find((b) => b.id === tx.branch_id) || null;
        return { data: { ...tx, items, branch }, error: null };
      }

      case 'lookup_member':
      case 'pos_quick_member': {
        const phone = String(params._phone || params.phone || '').trim();
        const customers = localDB.getTable('customer_users');
        let found = customers.find((c) => c.phone === phone);
        if (!found && fnName === 'pos_quick_member' && phone) {
          found = {
            id: crypto.randomUUID ? crypto.randomUUID() : `cust-${Date.now()}`,
            tenant_id: DEFAULT_TENANT_ID,
            name: params._name || `Member ${phone.slice(-4)}`,
            phone,
            points: 0,
            total_spent: 0,
            tier: 'bronze',
            created_at: now,
          };
          await localDB.setTable('customer_users', [...customers, found]);
        }
        return { data: found || null, error: null };
      }

      case 'award_loyalty_points': {
        const { _customer_id, _points } = params;
        const pts = Number(_points) || 0;
        const customers = localDB.getTable('customer_users').map((c) =>
          c.id === _customer_id ? { ...c, points: (Number(c.points) || 0) + pts, updated_at: now } : c
        );
        await localDB.setTable('customer_users', customers);
        return { data: true, error: null };
      }

      case 'crm_customer_list': {
        const customers = localDB.getTable('customer_users');
        const txs = localDB.getTable('pos_transactions').filter((t) => !t.is_voided && t.status !== 'voided');
        const branches = localDB.getTable('branches');
        const branchMap = new Map(branches.map((b) => [b.id, b.name]));
        const cutoff30d = Date.now() - 30 * 86400000;

        const enriched = customers.map((c) => {
          const myTxs = txs.filter(
            (t) =>
              (t.customer_id && t.customer_id === c.id) ||
              (c.phone && t.customer_phone && String(t.customer_phone).trim() === String(c.phone).trim())
          );
          let totalSpent = 0;
          let spent30d = 0;
          let lastOrderAt: string | null = null;
          for (const t of myTxs) {
            const amt = Number(t.final_amount ?? t.total_amount ?? 0) || 0;
            totalSpent += amt;
            const ts = t.transaction_date || t.created_at;
            if (ts) {
              const ms = new Date(ts).getTime();
              if (!Number.isNaN(ms)) {
                if (ms >= cutoff30d) spent30d += amt;
                if (!lastOrderAt || ms > new Date(lastOrderAt).getTime()) lastOrderAt = ts;
              }
            }
          }
          return {
            ...c,
            points: Number(c.points) || 0,
            is_active: c.is_active !== false,
            branch_name: c.branch_id ? branchMap.get(c.branch_id) || null : branches[0]?.name || null,
            order_count: myTxs.length,
            total_spent: totalSpent,
            spent_30d: spent30d,
            last_order_at: lastOrderAt,
          };
        });
        return { data: enriched, error: null };
      }

      case 'crm_customer_history': {
        const cid = params._customer_id;
        const cust = localDB.getTable('customer_users').find((c) => c.id === cid);
        const branches = localDB.getTable('branches');
        const branchMap = new Map(branches.map((b) => [b.id, b.name]));
        const txItems = localDB.getTable('pos_transaction_items');
        const products = localDB.getTable('products');
        const prodMap = new Map(products.map((p) => [p.id, p.name]));

        const txs = localDB
          .getTable('pos_transactions')
          .filter(
            (t) =>
              (t.customer_id && t.customer_id === cid) ||
              (cust?.phone && t.customer_phone && String(t.customer_phone).trim() === String(cust.phone).trim())
          )
          .sort((a, b) => new Date(b.transaction_date || b.created_at || 0).getTime() - new Date(a.transaction_date || a.created_at || 0).getTime())
          .map((t) => {
            const items = txItems
              .filter((it) => it.transaction_id === t.id)
              .map((it) => ({
                name: it.product_name || prodMap.get(it.product_id) || 'Menu',
                qty: Number(it.quantity) || 1,
                subtotal: Number(it.total_price ?? it.subtotal ?? 0) || 0,
              }));
            return {
              channel: 'pos',
              ref: t.transaction_number || t.id,
              at: t.transaction_date || t.created_at || now,
              amount: Number(t.final_amount ?? t.total_amount ?? 0) || 0,
              branch_name: t.branch_id ? branchMap.get(t.branch_id) || null : null,
              payment: t.payment_method || 'cash',
              items,
            };
          });
        return { data: txs, error: null };
      }

      case 'crm_upsert_customer': {
        const customers = [...localDB.getTable('customer_users')];
        const phone = String(params._phone || '').trim();
        const idx = customers.findIndex(
          (c) => (params._id && c.id === params._id) || (phone && c.phone && String(c.phone).trim() === phone)
        );
        const existing = idx >= 0 ? customers[idx] : null;
        const record = {
          id: existing ? existing.id : `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tenant_id: DEFAULT_TENANT_ID,
          name: params._name || existing?.name || 'Pelanggan',
          phone: phone || existing?.phone || null,
          email: params._email ?? existing?.email ?? null,
          address: params._address ?? existing?.address ?? null,
          birthday: params._birthday ?? existing?.birthday ?? null,
          gender: params._gender ?? existing?.gender ?? null,
          branch_id: params._branch_id ?? existing?.branch_id ?? null,
          source_channel: params._source_channel ?? existing?.source_channel ?? 'backoffice',
          member_code: existing?.member_code || `MBR-${String(Date.now()).slice(-6)}`,
          notes: params._notes ?? existing?.notes ?? null,
          points: existing ? Number(existing.points) || 0 : 0,
          is_active: existing ? existing.is_active !== false : true,
          updated_at: now,
          created_at: existing ? existing.created_at : now,
        };
        if (idx >= 0) customers[idx] = { ...existing, ...record };
        else customers.push(record);
        await localDB.setTable('customer_users', customers);
        return { data: record, error: null };
      }

      case 'create_accounting_journal': {
        const journals = localDB.getTable('accounting_journals');
        const entry = {
          id: `jrn-${Date.now()}`,
          tenant_id: DEFAULT_TENANT_ID,
          ...params,
          created_at: now,
        };
        await localDB.setTable('accounting_journals', [...journals, entry]);
        return { data: entry, error: null };
      }

      case 'receive_purchase_order': {
        const poId = params._po_id || params.po_id;
        const pos = localDB.getTable('purchase_orders').map((p) =>
          p.id === poId ? { ...p, status: 'received', received_at: now, updated_at: now } : p
        );
        await localDB.setTable('purchase_orders', pos);
        return { data: true, error: null };
      }

      case 'crm_has_owner_pin': {
        const stored = localStorage.getItem('flow_crm_owner_pin_v1') || (await localDB.getMeta<string>('flow_crm_owner_pin_v1'));
        return { data: Boolean(stored), error: null };
      }

      case 'crm_set_owner_pin': {
        const pin = String(params._pin || '').trim();
        if (!/^[0-9]{4,6}$/.test(pin)) {
          return { data: null, error: { message: 'PIN Owner harus 4–6 digit angka' } };
        }
        localStorage.setItem('flow_crm_owner_pin_v1', pin);
        await localDB.setMeta('flow_crm_owner_pin_v1', pin);
        return { data: true, error: null };
      }

      case 'crm_adjust_customer_points': {
        const storedPin = localStorage.getItem('flow_crm_owner_pin_v1') || (await localDB.getMeta<string>('flow_crm_owner_pin_v1'));
        if (!storedPin) {
          return { data: null, error: { message: 'PIN Owner belum diatur' } };
        }
        if (String(params._pin || '').trim() !== storedPin) {
          return { data: null, error: { message: 'PIN Owner salah' } };
        }
        const cid = params._customer_id;
        const delta = Math.trunc(Number(params._delta) || 0);
        const reason = String(params._reason || 'Adjustment manual').trim();
        const customers = [...localDB.getTable('customer_users')];
        const idx = customers.findIndex((c) => c.id === cid);
        if (idx < 0) return { data: null, error: { message: 'Pelanggan tidak ditemukan' } };
        const prevPts = Number(customers[idx].points) || 0;
        const nextPts = Math.max(0, prevPts + delta);
        customers[idx] = { ...customers[idx], points: nextPts, updated_at: now };
        await localDB.setTable('customer_users', customers);

        const hist = localDB.getTable('loyalty_points_history');
        await localDB.setTable('loyalty_points_history', [
          {
            id: `lph-${Date.now()}`,
            tenant_id: DEFAULT_TENANT_ID,
            customer_id: cid,
            points_change: delta,
            balance_after: nextPts,
            type: delta >= 0 ? 'earn' : 'adjust',
            description: `Adjustment Owner: ${reason}`,
            created_at: now,
          },
          ...hist,
        ]);
        return { data: nextPts, error: null };
      }

      case 'push_customer_display_state': {
        const bId = params._branch_id || localDB.getTable('branches')[0]?.id || 'default';
        const rows = [...localDB.getTable('pos_display_settings')];
        const idx = rows.findIndex((r) => r.branch_id === bId);
        if (idx >= 0) {
          rows[idx] = { ...rows[idx], cfd_live_state: params._state, cfd_updated_at: now };
        } else {
          rows.push({ id: `cfd-${bId}`, branch_id: bId, cfd_layout: 'left', cfd_promo_items: [], cfd_live_state: params._state, cfd_updated_at: now });
        }
        await localDB.setTable('pos_display_settings', rows, true);
        return { data: true, error: null };
      }

      case 'get_customer_display_payload': {
        const code = String(params._code || '').trim();
        const rows = localDB.getTable('pos_display_settings');
        const cfg = (code ? rows.find((r) => r.pairing_code === code) : null) || rows[0] || null;
        const branch = localDB.getTable('branches').find((b) => b.id === cfg?.branch_id) || localDB.getTable('branches')[0];
        const tenant = localDB.getTable('tenants')[0];
        return {
          data: {
            branch_id: branch?.id || cfg?.branch_id || 'default',
            branch_name: branch?.name || 'Outlet Utama',
            tenant_name: tenant?.name || 'Flow F&B Lite',
            cfd_layout: cfg?.cfd_layout || 'left',
            cfd_promo_items: Array.isArray(cfg?.cfd_promo_items) ? cfg.cfd_promo_items : [],
            cfd_welcome_title: cfg?.cfd_welcome_title || null,
            cfd_welcome_subtitle: cfg?.cfd_welcome_subtitle || null,
            cfd_running_text: cfg?.cfd_running_text || null,
            cfd_live_state: cfg?.cfd_live_state || null,
            cfd_updated_at: cfg?.cfd_updated_at || null,
            fallback_video_url: cfg?.video_url || null,
            fallback_media_items: Array.isArray(cfg?.media_items) ? cfg.media_items : [],
          },
          error: null,
        };
      }

      case 'kds_pairing_token': {
        const bId = params._branch_id || localDB.getTable('branches')[0]?.id || 'default';
        const rows = [...localDB.getTable('pos_display_settings')];
        const idx = rows.findIndex((r) => r.branch_id === bId);
        let token = idx >= 0 ? rows[idx].kds_token : '';
        if (!token || params._rotate) {
          token = `KDS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
          if (idx >= 0) rows[idx] = { ...rows[idx], kds_token: token, updated_at: now };
          else rows.push({ id: `cfd-${bId}`, branch_id: bId, kds_token: token, cfd_layout: 'left', cfd_promo_items: [], updated_at: now });
          await localDB.setTable('pos_display_settings', rows);
        }
        return { data: token, error: null };
      }

      case 'kds_kiosk_tickets': {
        const token = String(params._token || '').trim();
        const rows = localDB.getTable('pos_display_settings');
        const cfg = (token ? rows.find((r) => r.kds_token === token) : null) || rows[0] || null;
        const branch = localDB.getTable('branches').find((b) => b.id === cfg?.branch_id) || localDB.getTable('branches')[0];
        const bId = branch?.id || cfg?.branch_id || 'default';
        const allTk = localDB.getTable('pos_kds_tickets').filter((t) => !bId || t.branch_id === bId);
        const allItems = localDB.getTable('pos_kds_ticket_items');
        const prods = localDB.getTable('products');
        const catMap = new Map(prods.map((p) => [p.id, p.category || null]));
        const attach = (t: any) => ({
          ...t,
          items: allItems
            .filter((i) => i.ticket_id === t.id)
            .map((i) => ({ ...i, category: i.product_id ? catMap.get(i.product_id) ?? null : null })),
        });
        const active = allTk
          .filter((t) => ['queued', 'cooking', 'ready'].includes(t.status))
          .sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime())
          .map(attach);
        const since = Date.now() - 2 * 60 * 60 * 1000;
        const recent = allTk
          .filter((t) => t.status === 'served' && new Date(t.served_at || t.created_at || 0).getTime() >= since)
          .sort((a, b) => new Date(b.served_at || 0).getTime() - new Date(a.served_at || 0).getTime())
          .slice(0, 20)
          .map(attach);
        return {
          data: { branch_id: bId, branch_name: branch?.name || 'Outlet Utama', tickets: active, recent },
          error: null,
        };
      }

      case 'kds_kiosk_update': {
        const ticketId = params._ticket_id;
        const status = params._status;
        const patch: any = { status, updated_at: now };
        if (status === 'cooking') patch.started_at = now;
        if (status === 'ready') patch.ready_at = now;
        if (status === 'served') patch.served_at = now;
        const updated = localDB.getTable('pos_kds_tickets').map((t) => (t.id === ticketId ? { ...t, ...patch } : t));
        await localDB.setTable('pos_kds_tickets', updated);
        return { data: true, error: null };
      }

      case 'get_table_qr_info': {
        const branch = localDB.getTable('branches').find((b) => b.id === params._branch_id) || null;
        const table = localDB.getTable('pos_tables').find((t) => t.id === params._table_id || t.table_number === params._table_number) || null;
        return { data: { branch, table }, error: null };
      }

      case 'get_table_guest_menu': {
        const products = localDB.getTable('products').filter((p) => p.is_active !== false);
        return { data: products, error: null };
      }

      default:
        return { data: null, error: null };
    }
  } catch (err: any) {
    return { data: null, error: { message: err?.message || `RPC ${fnName} failed` } };
  }
}

