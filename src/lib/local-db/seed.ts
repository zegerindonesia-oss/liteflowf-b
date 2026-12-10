import { localDB } from './storage';

export const DEFAULT_TENANT_ID = '00000000-0000-0000-0000-000000000001';
export const DEFAULT_BRANCH_ID = '11111111-1111-1111-1111-111111111101';
export const DEFAULT_OWNER_USER_ID = '22222222-2222-2222-2222-222222222201';
export const DEFAULT_OWNER_PROFILE_ID = '33333333-3333-3333-3333-333333333301';
export const DEFAULT_CASHIER_PROFILE_ID = '33333333-3333-3333-3333-333333333302';

let seeded = false;

export async function ensureSeedData(): Promise<void> {
  await localDB.init();
  if (seeded) return;
  seeded = true;

  const existingBranches = localDB.getTable('branches');
  if (existingBranches.length > 0) return;

  const now = new Date().toISOString();

  await localDB.setTable('tenants', [
    {
      id: DEFAULT_TENANT_ID,
      name: 'Outlet Saya',
      slug: 'outlet-saya',
      plan: 'enterprise',
      is_active: true,
      created_at: now,
    },
  ], true);

  await localDB.setTable('branches', [
    {
      id: DEFAULT_BRANCH_ID,
      tenant_id: DEFAULT_TENANT_ID,
      name: 'Outlet Utama',
      code: 'MAIN-01',
      address: 'Jl. Merdeka No. 1',
      city: 'Jakarta',
      phone: '081234567890',
      branch_type: 'hub',
      is_active: true,
      tax_rate: 0,
      service_charge_rate: 0,
      receipt_header: 'Selamat Datang',
      receipt_footer: 'Terima Kasih Atas Kunjungan Anda',
      created_at: now,
      updated_at: now,
    },
  ], true);

  await localDB.setTable('profiles', [
    {
      id: DEFAULT_OWNER_PROFILE_ID,
      user_id: DEFAULT_OWNER_USER_ID,
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: DEFAULT_BRANCH_ID,
      full_name: 'Owner / Admin',
      email: 'owner@toko.local',
      phone: '081234567890',
      role: 'ho_admin',
      is_active: true,
      pos_pin_hash: '1234',
      created_at: now,
      updated_at: now,
    },
    {
      id: DEFAULT_CASHIER_PROFILE_ID,
      user_id: '22222222-2222-2222-2222-222222222202',
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: DEFAULT_BRANCH_ID,
      full_name: 'Kasir 1',
      email: 'kasir1@toko.local',
      phone: '081234567891',
      role: 'bh_kasir',
      is_active: true,
      pos_pin_hash: '1234',
      created_at: now,
      updated_at: now,
    },
  ], true);

  await localDB.setTable('tenant_users', [
    {
      id: 'tu-001',
      tenant_id: DEFAULT_TENANT_ID,
      user_id: DEFAULT_OWNER_USER_ID,
      role: 'owner',
      created_at: now,
    },
  ], true);

  const starterProducts = [
    {
      id: 'prod-001',
      tenant_id: DEFAULT_TENANT_ID,
      name: 'Kopi Susu Gula Aren',
      code: 'KOP-001',
      category: 'Coffee',
      price: 18000,
      ck_price: 9000,
      cost_price: 7500,
      description: 'Espresso dengan susu segar dan gula aren pilihan',
      is_active: true,
      has_variants: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prod-002',
      tenant_id: DEFAULT_TENANT_ID,
      name: 'Americano Iced',
      code: 'KOP-002',
      category: 'Coffee',
      price: 15000,
      ck_price: 7000,
      cost_price: 5500,
      description: 'Double shot espresso dengan air dingin',
      is_active: true,
      has_variants: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prod-003',
      tenant_id: DEFAULT_TENANT_ID,
      name: 'Matcha Latte',
      code: 'NCF-001',
      category: 'Non-Coffee',
      price: 22000,
      ck_price: 11000,
      cost_price: 9500,
      description: 'Matcha premium Jepang dengan susu creamy',
      is_active: true,
      has_variants: false,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'prod-004',
      tenant_id: DEFAULT_TENANT_ID,
      name: 'Croissant Butter',
      code: 'FD-001',
      category: 'Pastry & Food',
      price: 20000,
      ck_price: 11000,
      cost_price: 10000,
      description: 'Croissant renyah dengan mentega premium',
      is_active: true,
      has_variants: false,
      created_at: now,
      updated_at: now,
    },
  ];

  await localDB.setTable('products', starterProducts, true);

  await localDB.setTable(
    'inventory',
    starterProducts.map((p, idx) => ({
      id: `inv-00${idx + 1}`,
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: DEFAULT_BRANCH_ID,
      product_id: p.id,
      rider_id: null,
      stock_quantity: 50,
      min_stock: 10,
      last_updated: now,
    })),
    true
  );

  await localDB.setTable('pos_branch_settings', [
    {
      id: 'pbs-001',
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: DEFAULT_BRANCH_ID,
      order_modes: ['dine_in', 'takeaway', 'delivery'],
      order_mode_pricing: {},
      hidden_menu_items: [],
      cash_categories: ['Belanja Bahan', 'Operasional', 'Lain-lain'],
      updated_at: now,
    },
  ], true);

  await localDB.setTable('pos_table_sections', [
    {
      id: 'sec-001',
      tenant_id: DEFAULT_TENANT_ID,
      branch_id: DEFAULT_BRANCH_ID,
      name: 'Indoor',
      sort_order: 1,
      created_at: now,
    },
  ], true);

  await localDB.setTable('pos_tables', [
    { id: 'tbl-001', tenant_id: DEFAULT_TENANT_ID, branch_id: DEFAULT_BRANCH_ID, section_id: 'sec-001', table_number: '1', capacity: 4, status: 'available', created_at: now },
    { id: 'tbl-002', tenant_id: DEFAULT_TENANT_ID, branch_id: DEFAULT_BRANCH_ID, section_id: 'sec-001', table_number: '2', capacity: 4, status: 'available', created_at: now },
    { id: 'tbl-003', tenant_id: DEFAULT_TENANT_ID, branch_id: DEFAULT_BRANCH_ID, section_id: 'sec-001', table_number: '3', capacity: 2, status: 'available', created_at: now },
    { id: 'tbl-004', tenant_id: DEFAULT_TENANT_ID, branch_id: DEFAULT_BRANCH_ID, section_id: 'sec-001', table_number: '4', capacity: 6, status: 'available', created_at: now },
  ], true);

  await localDB.setTable('app_settings', [
    {
      id: 'app-set-001',
      tenant_id: DEFAULT_TENANT_ID,
      key: 'customer_category_order',
      value: ['Coffee', 'Non-Coffee', 'Pastry & Food'],
      updated_at: now,
    },
  ], true);

  await localDB.setTable('coa_accounts', [
    { id: 'coa-101', tenant_id: DEFAULT_TENANT_ID, code: '1101', name: 'Kas Kasir', type: 'asset', normal_balance: 'debit', is_active: true },
    { id: 'coa-102', tenant_id: DEFAULT_TENANT_ID, code: '1102', name: 'Bank / QRIS', type: 'asset', normal_balance: 'debit', is_active: true },
    { id: 'coa-103', tenant_id: DEFAULT_TENANT_ID, code: '1201', name: 'Persediaan Barang', type: 'asset', normal_balance: 'debit', is_active: true },
    { id: 'coa-201', tenant_id: DEFAULT_TENANT_ID, code: '2101', name: 'Hutang Usaha', type: 'liability', normal_balance: 'credit', is_active: true },
    { id: 'coa-301', tenant_id: DEFAULT_TENANT_ID, code: '3101', name: 'Modal Pemilik', type: 'equity', normal_balance: 'credit', is_active: true },
    { id: 'coa-401', tenant_id: DEFAULT_TENANT_ID, code: '4101', name: 'Pendapatan Penjualan', type: 'revenue', normal_balance: 'credit', is_active: true },
    { id: 'coa-501', tenant_id: DEFAULT_TENANT_ID, code: '5101', name: 'Harga Pokok Penjualan (HPP)', type: 'expense', normal_balance: 'debit', is_active: true },
    { id: 'coa-502', tenant_id: DEFAULT_TENANT_ID, code: '5201', name: 'Beban Operasional', type: 'expense', normal_balance: 'debit', is_active: true },
  ], true);
}

