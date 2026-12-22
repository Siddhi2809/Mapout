import type {
  BOM,
  Customer,
  Lead,
  MaterialConsumption,
  MaterialReceipt,
  ProductMaster,
  ProductReturn,
  PurchaseOrder,
  Quotation,
  RawMaterial,
  SalesDispatch,
  SalesInvoice,
  SalesOrder,
  Supplier,
} from '@/types/erp';

export type SearchCategory =
  | 'quotation'
  | 'invoice'
  | 'order'
  | 'product'
  | 'raw_material'
  | 'purchase_order'
  | 'bom'
  | 'dispatch'
  | 'return'
  | 'receipt'
  | 'consumption'
  | 'customer'
  | 'lead'
  | 'supplier';

export interface ParsedSearchQuery {
  raw: string;
  quantity: number | null;
  hasExplicitQtyKeyword: boolean;
  isPureNumber: boolean;
  categoryFilter: SearchCategory | 'ALL';
  textTerms: string[];
}

export interface SearchResultItem {
  id: string;
  category: SearchCategory;
  categoryLabel: string;
  refNumber: string;
  title: string;
  subtitle: string;
  party?: string;
  matchedItems: Array<{ name: string; sku?: string; qty: number; unit?: string; isMatch: boolean }>;
  totalQty?: number;
  amount?: number;
  date?: string;
  status?: string;
  href: string;
}

export interface SearchDataset {
  quotations: Quotation[];
  invoices: SalesInvoice[];
  salesOrders: SalesOrder[];
  products: ProductMaster[];
  rawMaterials: RawMaterial[];
  purchaseOrders: PurchaseOrder[];
  boms: BOM[];
  dispatches: SalesDispatch[];
  productReturns: ProductReturn[];
  materialReceipts: MaterialReceipt[];
  materialConsumptions: MaterialConsumption[];
  customers: Customer[];
  leads: Lead[];
  suppliers: Supplier[];
}

export const SEARCH_CATEGORY_META: Record<
  SearchCategory,
  { label: string; plural: string; badgeClass: string; href: string }
> = {
  quotation: {
    label: 'Quotation',
    plural: 'Quotations',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    href: '/sales/quotations',
  },
  invoice: {
    label: 'Invoice',
    plural: 'Invoices',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    href: '/sales/invoices',
  },
  order: {
    label: 'Sales Order',
    plural: 'Sales Orders',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    href: '/sales/orders',
  },
  product: {
    label: 'Product',
    plural: 'Products',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    href: '/product/products',
  },
  raw_material: {
    label: 'Raw Material',
    plural: 'Raw Materials',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    href: '/raw-material/materials',
  },
  purchase_order: {
    label: 'Purchase Order',
    plural: 'Purchase Orders',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
    href: '/raw-material/purchase',
  },
  bom: {
    label: 'BOM',
    plural: 'BOMs',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    href: '/product/bom',
  },
  dispatch: {
    label: 'Dispatch',
    plural: 'Dispatches',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    href: '/sales/orders',
  },
  return: {
    label: 'Return',
    plural: 'Returns',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    href: '/product/returns',
  },
  receipt: {
    label: 'Material Receipt',
    plural: 'Material Receipts',
    badgeClass: 'bg-lime-50 text-lime-800 border-lime-200',
    href: '/raw-material/receipts',
  },
  consumption: {
    label: 'Consumption',
    plural: 'Consumption',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    href: '/raw-material/consumption',
  },
  customer: {
    label: 'Customer',
    plural: 'Customers',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    href: '/sales/customers',
  },
  lead: {
    label: 'Lead',
    plural: 'Leads',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    href: '/sales/leads',
  },
  supplier: {
    label: 'Supplier',
    plural: 'Suppliers',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-300',
    href: '/raw-material/suppliers',
  },
};

export const SEARCH_CATEGORY_ORDER: SearchCategory[] = [
  'quotation',
  'invoice',
  'order',
  'product',
  'raw_material',
  'purchase_order',
  'bom',
  'dispatch',
  'return',
  'receipt',
  'consumption',
  'customer',
  'lead',
  'supplier',
];

// Multi-word phrases first so "purchase order" matches before "order", "raw material" before "material", etc.
const CATEGORY_PATTERNS: Array<{ pattern: RegExp; category: SearchCategory }> = [
  { pattern: /\b(purchase\s+orders?|purchase|p\.o\.?|pos?)\b/i, category: 'purchase_order' },
  { pattern: /\b(sales\s+orders?|amazon\s+orders?|cod\s+orders?|orders?|s\.o\.?|so)\b/i, category: 'order' },
  { pattern: /\b(raw\s+materials?|materials?|r\.m\.?|rm)\b/i, category: 'raw_material' },
  { pattern: /\b(material\s+receipts?|receipts?|grn)\b/i, category: 'receipt' },
  { pattern: /\b(bill\s+of\s+materials?|boms?)\b/i, category: 'bom' },
  { pattern: /\b(quotations?|quotes?|qts?)\b/i, category: 'quotation' },
  { pattern: /\b(invoices?|invs?|bills?)\b/i, category: 'invoice' },
  { pattern: /\b(finished\s+goods?|products?|prd|skus?)\b/i, category: 'product' },
  { pattern: /\b(dispatches?|dispatch|shipped|shipping)\b/i, category: 'dispatch' },
  { pattern: /\b(returns?|replacements?)\b/i, category: 'return' },
  { pattern: /\b(consumptions?|consumed)\b/i, category: 'consumption' },
  { pattern: /\b(customers?|clients?|buyers?)\b/i, category: 'customer' },
  { pattern: /\b(leads?|enquir(?:y|ies)|inquir(?:y|ies))\b/i, category: 'lead' },
  { pattern: /\b(suppliers?|vendors?)\b/i, category: 'supplier' },
];

export function parseGlobalSearchQuery(rawInput: string): ParsedSearchQuery {
  const raw = rawInput.trim();
  if (!raw) {
    return {
      raw: '',
      quantity: null,
      hasExplicitQtyKeyword: false,
      isPureNumber: false,
      categoryFilter: 'ALL',
      textTerms: [],
    };
  }

  let working = raw;
  let quantity: number | null = null;
  let hasExplicitQtyKeyword = false;

  // 1. Check explicit quantity expressions: "5 quantity", "5 qty", "5 pcs", "5 units", "qty 5", "qty:5", "quantity=5"
  const afterNumRegex = /\b(\d+(?:\.\d+)?)\s*(?:quantities|quantity|qtys?|pcs?|pieces?|units?|nos?)\b/i;
  const beforeNumRegex = /\b(?:quantities|quantity|qtys?)\s*(?:[:=\-]|\bof\b)?\s*(\d+(?:\.\d+)?)\b/i;

  const afterMatch = working.match(afterNumRegex);
  const beforeMatch = !afterMatch ? working.match(beforeNumRegex) : null;

  if (afterMatch) {
    quantity = Number(afterMatch[1]);
    hasExplicitQtyKeyword = true;
    working = working.replace(afterMatch[0], ' ');
  } else if (beforeMatch) {
    quantity = Number(beforeMatch[1]);
    hasExplicitQtyKeyword = true;
    working = working.replace(beforeMatch[0], ' ');
  }

  // 2. Detect category filter keyword
  let categoryFilter: SearchCategory | 'ALL' = 'ALL';
  for (const entry of CATEGORY_PATTERNS) {
    const match = working.match(entry.pattern);
    if (match) {
      categoryFilter = entry.category;
      working = working.replace(match[0], ' ');
      break;
    }
  }

  // Strip noise words when a qty or category filter is active
  if (hasExplicitQtyKeyword || categoryFilter !== 'ALL') {
    working = working.replace(/\b(all|only|just|show|find|with|of|for|in|the|and|by)\b/gi, ' ');
  }

  // 3. If no explicit qty keyword yet, check if the remaining text is a standalone number (e.g. "5" or "5 quotation" -> "5")
  let isPureNumber = false;
  const trimmedWorking = working.replace(/\s+/g, ' ').trim();
  if (quantity === null && /^\d+(?:\.\d+)?$/.test(trimmedWorking)) {
    quantity = Number(trimmedWorking);
    isPureNumber = true;
    working = '';
  }

  const textTerms = working
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  return {
    raw,
    quantity: quantity !== null && !Number.isNaN(quantity) ? quantity : null,
    hasExplicitQtyKeyword,
    isPureNumber,
    categoryFilter,
    textTerms,
  };
}

function matchesAllTerms(haystack: string, terms: string[]): boolean {
  if (terms.length === 0) return true;
  const lower = haystack.toLowerCase();
  return terms.every((t) => lower.includes(t));
}

function qtyEquals(a: unknown, target: number): boolean {
  if (a === null || a === undefined || a === '') return false;
  const num = Number(a);
  if (Number.isNaN(num)) return false;
  return Math.abs(num - target) < 0.0001;
}

function isValidRef(val?: string | null): val is string {
  return Boolean(val && val.trim() !== '' && val.trim() !== 'N/A');
}

export function executeGlobalSearch(dataset: SearchDataset, parsed: ParsedSearchQuery): SearchResultItem[] {
  const { quantity, categoryFilter, textTerms, hasExplicitQtyKeyword, isPureNumber } = parsed;
  const hasAnyFilter = quantity !== null || categoryFilter !== 'ALL' || textTerms.length > 0;
  if (!hasAnyFilter) return [];

  const allowCategory = (cat: SearchCategory) => categoryFilter === 'ALL' || categoryFilter === cat;
  // When searching ONLY a category word (e.g. "quotation"), show all records in that category
  const onlyCategory = categoryFilter !== 'ALL' && quantity === null && textTerms.length === 0;
  const results: SearchResultItem[] = [];

  const {
    quotations,
    invoices,
    salesOrders,
    products,
    rawMaterials,
    purchaseOrders,
    boms,
    dispatches,
    productReturns,
    materialReceipts,
    materialConsumptions,
    customers,
    leads,
    suppliers,
  } = dataset;

  // Helpers to resolve items on invoices when DB doesn't embed them
  const findLinkedOrderForInvoice = (inv: SalesInvoice) =>
    salesOrders.find(
      (so) =>
        so.invoiceId === inv.id ||
        (isValidRef(inv.invoiceNumber) && so.invoiceNumber === inv.invoiceNumber) ||
        (isValidRef(inv.salesOrderId) && so.id === inv.salesOrderId) ||
        (isValidRef(inv.salesOrderNumber) && so.orderNumber === inv.salesOrderNumber) ||
        (isValidRef(inv.quotationId) && so.quotationId === inv.quotationId) ||
        (isValidRef(inv.quotationNumber) && so.quotationNumber === inv.quotationNumber)
    );

  const findLinkedQuoteForInvoice = (inv: SalesInvoice, linkedOrder?: SalesOrder) =>
    quotations.find(
      (q) =>
        (isValidRef(inv.quotationId) && q.id === inv.quotationId) ||
        (isValidRef(inv.quotationNumber) && q.quotationNumber === inv.quotationNumber) ||
        (linkedOrder?.quotationId && q.id === linkedOrder.quotationId) ||
        (linkedOrder?.quotationNumber && q.quotationNumber === linkedOrder.quotationNumber)
    );

  // For pure-number queries like "5", also match trailing exact ref digits like QT-105 / INV-5
  const matchesExactCodeNumber = (ref?: string | null) => {
    if (!isPureNumber || quantity === null || !ref) return false;
    const match = String(ref).match(/(\d+)$/);
    return match ? Number(match[1]) === quantity : false;
  };

  // 1. QUOTATIONS
  if (allowCategory('quotation')) {
    quotations.forEach((qt) => {
      const items = Array.isArray(qt.items) ? qt.items : [];
      const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const haystack = [
        qt.quotationNumber,
        qt.customerName,
        qt.customerNumber,
        qt.contactPerson,
        qt.customerPhone,
        qt.billingCity,
        qt.shippingCity,
        qt.billingState,
        qt.shippingState,
        qt.salesperson,
        qt.status,
        qt.notes,
        ...items.map((it) => `${it.productName} ${it.sku || ''} ${it.description || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? items.some((it) => qtyEquals(it.quantity, quantity)) ||
            (items.length > 0 && qtyEquals(totalQty, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(qt.quotationNumber))
          : true;

      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: qt.id,
          category: 'quotation',
          categoryLabel: 'Quotation',
          refNumber: qt.quotationNumber,
          title: `${qt.quotationNumber} — ${qt.customerName}`,
          subtitle: [
            qt.customerNumber,
            qt.shippingCity || qt.billingCity,
            qt.salesperson ? `By ${qt.salesperson}` : '',
          ]
            .filter(Boolean)
            .join(' · ') || 'Sales Quotation',
          party: qt.customerName,
          matchedItems: items.map((it) => ({
            name: it.productName,
            sku: it.sku,
            qty: Number(it.quantity) || 0,
            unit: it.unit || 'PCS',
            isMatch: quantity !== null && qtyEquals(it.quantity, quantity),
          })),
          totalQty,
          amount: Number(qt.totalAmount) || 0,
          date: qt.quotationDate,
          status: qt.status,
          href: '/sales/quotations',
        });
      }
    });
  }

  // 2. INVOICES
  if (allowCategory('invoice')) {
    invoices.forEach((inv) => {
      const linkedOrder = findLinkedOrderForInvoice(inv);
      const linkedQuote = findLinkedQuoteForInvoice(inv, linkedOrder);
      const items: Array<{ productName: string; sku?: string; quantity: number; unit?: string }> =
        Array.isArray(inv.items) && inv.items.length > 0
          ? inv.items
          : Array.isArray(linkedOrder?.items) && linkedOrder.items.length > 0
          ? linkedOrder.items
          : Array.isArray(linkedQuote?.items)
          ? linkedQuote.items
          : [];
      const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);

      const haystack = [
        inv.invoiceNumber,
        inv.salesOrderNumber,
        inv.quotationNumber,
        inv.customerName,
        inv.customerNumber,
        inv.gstNumber,
        inv.billingCity,
        inv.shippingCity,
        inv.billingState,
        inv.shippingState,
        inv.paymentStatus,
        inv.productionStatus,
        linkedOrder?.productionStatus,
        linkedOrder?.orderStatus,
        ...items.map((it) => `${it.productName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? items.some((it) => qtyEquals(it.quantity, quantity)) ||
            (items.length > 0 && qtyEquals(totalQty, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(inv.invoiceNumber))
          : true;

      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: inv.id,
          category: 'invoice',
          categoryLabel: 'Invoice',
          refNumber: inv.invoiceNumber,
          title: `${inv.invoiceNumber} — ${inv.customerName}`,
          subtitle: [
            inv.quotationNumber && inv.quotationNumber !== 'N/A' ? `Ref: ${inv.quotationNumber}` : '',
            inv.salesOrderNumber && inv.salesOrderNumber !== 'N/A' ? `SO: ${inv.salesOrderNumber}` : '',
            inv.paymentStatus,
          ]
            .filter(Boolean)
            .join(' · ') || 'Tax Invoice',
          party: inv.customerName,
          matchedItems: items.map((it) => ({
            name: it.productName,
            sku: it.sku,
            qty: Number(it.quantity) || 0,
            unit: it.unit || 'PCS',
            isMatch: quantity !== null && qtyEquals(it.quantity, quantity),
          })),
          totalQty,
          amount: Number(inv.grandTotal) || 0,
          date: inv.invoiceDate,
          status: linkedOrder?.productionStatus || inv.productionStatus || inv.paymentStatus,
          href: '/sales/invoices',
        });
      }
    });
  }

  // 3. SALES ORDERS
  if (allowCategory('order')) {
    salesOrders.forEach((so) => {
      const items = Array.isArray(so.items) ? so.items : [];
      const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const isAmazon = String((so as any).salesChannel || so.saleType || '').toLowerCase().includes('amazon');

      const haystack = [
        so.orderNumber,
        so.quotationNumber,
        so.invoiceNumber,
        so.customerName,
        so.customerNumber,
        so.orderStatus,
        so.productionStatus,
        so.paymentStatus,
        so.dispatchStatus,
        so.salesperson,
        (so as any).salesChannel,
        so.saleType,
        ...items.map((it) => `${it.productName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? items.some((it) => qtyEquals(it.quantity, quantity)) ||
            (items.length > 0 && qtyEquals(totalQty, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(so.orderNumber))
          : true;

      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: so.id,
          category: 'order',
          categoryLabel: 'Sales Order',
          refNumber: so.orderNumber,
          title: `${so.orderNumber} — ${so.customerName}`,
          subtitle: [
            (so as any).salesChannel || so.saleType || '',
            so.invoiceNumber ? `Inv: ${so.invoiceNumber}` : '',
            so.quotationNumber ? `QT: ${so.quotationNumber}` : '',
          ]
            .filter(Boolean)
            .join(' · ') || 'Sales Order',
          party: so.customerName,
          matchedItems: items.map((it) => ({
            name: it.productName,
            sku: it.sku,
            qty: Number(it.quantity) || 0,
            unit: 'PCS',
            isMatch: quantity !== null && qtyEquals(it.quantity, quantity),
          })),
          totalQty,
          amount: Number(so.grandTotal || so.totalAmount) || 0,
          date: so.orderDate,
          status: so.productionStatus || so.orderStatus,
          href: isAmazon ? '/product/amazon-orders' : '/sales/orders',
        });
      }
    });
  }

  // 4. PRODUCTS
  if (allowCategory('product')) {
    products.forEach((p) => {
      const rmList = Array.isArray(p.rawMaterialQuantities) ? p.rawMaterialQuantities : [];
      const haystack = [
        p.productCode,
        p.sku,
        p.name,
        p.category,
        p.subcategory,
        p.brand,
        p.connectorType,
        p.vehicleScannerCompatibility,
        p.hsnSac,
        p.status,
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? qtyEquals(p.currentStock, quantity) ||
            qtyEquals(p.openingStock, quantity) ||
            qtyEquals(p.minStock, quantity) ||
            rmList.some((rm) => qtyEquals(rm.quantityUsed, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(p.productCode))
          : true;

      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        const matchedItems: SearchResultItem['matchedItems'] = [
          {
            name: 'Current Stock',
            sku: p.sku,
            qty: Number(p.currentStock) || 0,
            unit: 'PCS',
            isMatch: quantity !== null && qtyEquals(p.currentStock, quantity),
          },
          ...rmList
            .filter((rm) => quantity !== null && qtyEquals(rm.quantityUsed, quantity))
            .map((rm) => ({
              name: `RM: ${rm.rawMaterialName}`,
              sku: rm.sku,
              qty: Number(rm.quantityUsed) || 0,
              unit: rm.unit || 'PCS',
              isMatch: true,
            })),
        ];
        results.push({
          id: p.id,
          category: 'product',
          categoryLabel: 'Product',
          refNumber: p.productCode || p.sku,
          title: p.name,
          subtitle: `${p.sku || p.productCode}${p.category ? ` · ${p.category}` : ''}`,
          matchedItems,
          totalQty: Number(p.currentStock) || 0,
          amount: Number(p.sellingPrice) || 0,
          status: p.status,
          href: '/product/products',
        });
      }
    });
  }

  // 5. RAW MATERIALS
  if (allowCategory('raw_material')) {
    rawMaterials.forEach((rm) => {
      const haystack = [rm.name, rm.sku, rm.materialCode, rm.category, rm.supplierName, rm.location, rm.status].join(' ');
      const qtyMatch =
        quantity !== null
          ? qtyEquals(rm.currentStock, quantity) ||
            qtyEquals(rm.minStock, quantity) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(rm.sku))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: rm.id,
          category: 'raw_material',
          categoryLabel: 'Raw Material',
          refNumber: rm.sku || rm.materialCode || rm.id,
          title: rm.name,
          subtitle: `${rm.sku || ''}${rm.category ? ` · ${rm.category}` : ''}`,
          party: rm.supplierName,
          matchedItems: [
            {
              name: 'Stock',
              sku: rm.sku,
              qty: Number(rm.currentStock) || 0,
              unit: rm.unit || 'PCS',
              isMatch: quantity !== null && qtyEquals(rm.currentStock, quantity),
            },
          ],
          totalQty: Number(rm.currentStock) || 0,
          amount: Number(rm.unitCost) || 0,
          status: rm.status,
          href: '/raw-material/materials',
        });
      }
    });
  }

  // 6. PURCHASE ORDERS
  if (allowCategory('purchase_order')) {
    purchaseOrders.forEach((po) => {
      const items = Array.isArray(po.items) ? po.items : [];
      const totalQty = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0);
      const haystack = [
        po.poNumber,
        po.invoiceNumber,
        po.supplierName,
        po.status,
        po.paymentStatus,
        po.notes,
        ...items.map((it) => `${it.rawMaterialName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? items.some((it) => qtyEquals(it.quantity, quantity)) ||
            (items.length > 0 && qtyEquals(totalQty, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(po.poNumber))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: po.id,
          category: 'purchase_order',
          categoryLabel: 'Purchase Order',
          refNumber: po.poNumber,
          title: `${po.poNumber} — ${po.supplierName}`,
          subtitle: po.invoiceNumber ? `Invoice: ${po.invoiceNumber}` : 'Raw Material Purchase Order',
          party: po.supplierName,
          matchedItems: items.map((it) => ({
            name: it.rawMaterialName,
            sku: it.sku,
            qty: Number(it.quantity) || 0,
            unit: it.unit || 'PCS',
            isMatch: quantity !== null && qtyEquals(it.quantity, quantity),
          })),
          totalQty,
          amount: Number(po.totalAmount) || 0,
          date: po.orderDate,
          status: po.status,
          href: '/raw-material/purchase',
        });
      }
    });
  }

  // 7. BOMs
  if (allowCategory('bom')) {
    boms.forEach((bom) => {
      const items = Array.isArray(bom.items) ? bom.items : [];
      const haystack = [
        bom.bomNumber,
        bom.productName,
        bom.status,
        ...items.map((it) => `${it.rawMaterialName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? qtyEquals(bom.version, quantity) ||
            items.some((it) => qtyEquals(it.quantity, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(bom.bomNumber))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: bom.id,
          category: 'bom',
          categoryLabel: 'BOM',
          refNumber: bom.bomNumber,
          title: `${bom.bomNumber} — ${bom.productName}`,
          subtitle: `Product Qty: ${bom.version} · ${items.length} raw material(s)`,
          matchedItems: [
            {
              name: `${bom.productName} (Product Qty)`,
              qty: Number(bom.version) || 0,
              unit: 'PCS',
              isMatch: quantity !== null && qtyEquals(bom.version, quantity),
            },
            ...items.map((it) => ({
              name: it.rawMaterialName,
              sku: it.sku,
              qty: Number(it.quantity) || 0,
              unit: it.unit || 'PCS',
              isMatch: quantity !== null && qtyEquals(it.quantity, quantity),
            })),
          ],
          totalQty: Number(bom.version) || 0,
          date: bom.createdDate,
          status: bom.status,
          href: '/product/bom',
        });
      }
    });
  }

  // 8. DISPATCHES
  if (allowCategory('dispatch')) {
    dispatches.forEach((d) => {
      const items = Array.isArray(d.items) ? d.items : [];
      const haystack = [
        d.dispatchNumber,
        d.salesOrderNumber,
        d.invoiceNumber,
        d.customerName,
        d.transporter,
        d.trackingNumber,
        d.deliveryStatus,
        ...items.map((it) => `${it.productName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? qtyEquals(d.totalQuantity, quantity) ||
            items.some((it) => qtyEquals(it.dispatchQuantity, quantity) || qtyEquals(it.orderedQuantity, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(d.dispatchNumber))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: d.id,
          category: 'dispatch',
          categoryLabel: 'Dispatch',
          refNumber: d.dispatchNumber,
          title: `${d.dispatchNumber} — ${d.customerName}`,
          subtitle: [d.salesOrderNumber ? `SO: ${d.salesOrderNumber}` : '', d.transporter].filter(Boolean).join(' · '),
          party: d.customerName,
          matchedItems: items.map((it) => ({
            name: it.productName,
            sku: it.sku,
            qty: Number(it.dispatchQuantity || it.orderedQuantity) || 0,
            unit: it.unit || 'PCS',
            isMatch:
              quantity !== null &&
              (qtyEquals(it.dispatchQuantity, quantity) || qtyEquals(it.orderedQuantity, quantity)),
          })),
          totalQty: Number(d.totalQuantity) || 0,
          date: d.dispatchDate,
          status: d.deliveryStatus,
          href: '/sales/orders',
        });
      }
    });
  }

  // 9. PRODUCT RETURNS
  if (allowCategory('return')) {
    productReturns.forEach((ret) => {
      const haystack = [
        ret.returnNumber,
        ret.customerName,
        ret.salesInvoice,
        ret.productName,
        ret.returnReason,
        ret.status,
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? qtyEquals(ret.quantity, quantity) ||
            qtyEquals(ret.returnedQuantity, quantity) ||
            qtyEquals(ret.replacementQuantity, quantity) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(ret.returnNumber))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: ret.id,
          category: 'return',
          categoryLabel: 'Return',
          refNumber: ret.returnNumber,
          title: `${ret.returnNumber} — ${ret.productName}`,
          subtitle: [ret.customerName, ret.returnReason].filter(Boolean).join(' · '),
          party: ret.customerName,
          matchedItems: [
            {
              name: ret.productName,
              qty: Number(ret.quantity) || 0,
              unit: 'PCS',
              isMatch: quantity !== null && qtyEquals(ret.quantity, quantity),
            },
          ],
          totalQty: Number(ret.quantity) || 0,
          date: ret.date,
          status: ret.status,
          href: '/product/returns',
        });
      }
    });
  }

  // 10. MATERIAL RECEIPTS
  if (allowCategory('receipt')) {
    materialReceipts.forEach((rec) => {
      const items = Array.isArray(rec.items) ? rec.items : [];
      const haystack = [
        rec.receiptNumber,
        rec.poNumber,
        rec.supplierName,
        rec.status,
        rec.remarks,
        ...items.map((it) => `${it.rawMaterialName} ${it.sku || ''}`),
      ].join(' ');

      const qtyMatch =
        quantity !== null
          ? qtyEquals(rec.receivedQuantity, quantity) ||
            qtyEquals(rec.acceptedQuantity, quantity) ||
            items.some((it) => qtyEquals(it.receivedQuantity, quantity) || qtyEquals(it.acceptedQuantity, quantity)) ||
            (!hasExplicitQtyKeyword && matchesExactCodeNumber(rec.receiptNumber))
          : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: rec.id,
          category: 'receipt',
          categoryLabel: 'Material Receipt',
          refNumber: rec.receiptNumber,
          title: `${rec.receiptNumber} — ${rec.supplierName}`,
          subtitle: `PO: ${rec.poNumber}`,
          party: rec.supplierName,
          matchedItems: items.map((it) => ({
            name: it.rawMaterialName,
            sku: it.sku,
            qty: Number(it.receivedQuantity) || 0,
            unit: 'PCS',
            isMatch:
              quantity !== null &&
              (qtyEquals(it.receivedQuantity, quantity) || qtyEquals(it.acceptedQuantity, quantity)),
          })),
          totalQty: Number(rec.receivedQuantity) || 0,
          date: rec.receiptDate,
          status: rec.status,
          href: '/raw-material/receipts',
        });
      }
    });
  }

  // 11. MATERIAL CONSUMPTION
  if (allowCategory('consumption')) {
    materialConsumptions.forEach((c) => {
      const haystack = [c.consumptionId, c.rawMaterialName, c.sku, c.productionOrderNumber, c.user, c.notes].join(' ');
      const qtyMatch = quantity !== null ? qtyEquals(c.quantity, quantity) : true;
      const textMatch = matchesAllTerms(haystack, textTerms);

      if (onlyCategory || (qtyMatch && textMatch)) {
        results.push({
          id: c.id,
          category: 'consumption',
          categoryLabel: 'Consumption',
          refNumber: c.consumptionId,
          title: `${c.consumptionId} — ${c.rawMaterialName}`,
          subtitle: [c.productionOrderNumber ? `PO: ${c.productionOrderNumber}` : '', c.notes].filter(Boolean).join(' · '),
          matchedItems: [
            {
              name: c.rawMaterialName,
              sku: c.sku,
              qty: Number(c.quantity) || 0,
              unit: c.unit || 'PCS',
              isMatch: quantity !== null && qtyEquals(c.quantity, quantity),
            },
          ],
          totalQty: Number(c.quantity) || 0,
          date: c.date,
          href: '/raw-material/consumption',
        });
      }
    });
  }

  // 12–14. CUSTOMERS, LEADS, SUPPLIERS (only when NOT explicitly filtering by quantity, unless pure text/number match)
  if (quantity === null || (!hasExplicitQtyKeyword && !isPureNumber)) {
    if (allowCategory('customer')) {
      customers.forEach((c) => {
        const haystack = [c.customerNumber, c.name, c.companyName, c.phone, c.mobile, c.email, c.city, c.state, c.gstNumber].join(' ');
        if (onlyCategory || matchesAllTerms(haystack, textTerms)) {
          results.push({
            id: c.id,
            category: 'customer',
            categoryLabel: 'Customer',
            refNumber: c.customerNumber || c.id,
            title: c.companyName || c.name,
            subtitle: [c.name !== c.companyName ? c.name : '', c.phone || c.mobile, c.city, c.state].filter(Boolean).join(' · '),
            party: c.name,
            matchedItems: [],
            href: '/sales/customers',
          });
        }
      });
    }

    if (allowCategory('lead')) {
      leads.forEach((l) => {
        const displayName = l.leadName || l.contactPerson || l.companyName || l.leadNumber;
        const haystack = [
          l.leadNumber,
          l.leadName,
          l.companyName,
          l.contactPerson,
          l.mobile,
          l.alternateMobile,
          l.email,
          l.city,
          l.state,
          l.source,
          l.status,
          l.requirement,
        ].join(' ');
        if (onlyCategory || matchesAllTerms(haystack, textTerms)) {
          results.push({
            id: l.id,
            category: 'lead',
            categoryLabel: 'Lead',
            refNumber: l.leadNumber || l.id,
            title: l.companyName || displayName,
            subtitle: [l.mobile, l.city, l.state, l.source].filter(Boolean).join(' · '),
            party: displayName,
            matchedItems: [],
            status: l.status,
            href: '/sales/leads',
          });
        }
      });
    }

    if (allowCategory('supplier')) {
      suppliers.forEach((s) => {
        const haystack = [s.supplierCode, s.name, s.contactPerson, s.phone, s.email, s.city, s.state, s.gstNumber].join(' ');
        if (onlyCategory || matchesAllTerms(haystack, textTerms)) {
          results.push({
            id: s.id,
            category: 'supplier',
            categoryLabel: 'Supplier',
            refNumber: s.supplierCode || s.id,
            title: s.name,
            subtitle: [s.contactPerson, s.phone, s.city, s.state].filter(Boolean).join(' · '),
            party: s.contactPerson,
            matchedItems: [],
            href: '/raw-material/suppliers',
          });
        }
      });
    }
  } else if (isPureNumber && quantity !== null) {
    // Pure number like "101" can still match Customer/Lead/Supplier code numbers
    if (allowCategory('customer')) {
      customers.forEach((c) => {
        if (matchesExactCodeNumber(c.customerNumber) || (c.phone && c.phone === String(quantity))) {
          results.push({
            id: c.id,
            category: 'customer',
            categoryLabel: 'Customer',
            refNumber: c.customerNumber || c.id,
            title: c.companyName || c.name,
            subtitle: [c.phone, c.city, c.state].filter(Boolean).join(' · '),
            party: c.name,
            matchedItems: [],
            href: '/sales/customers',
          });
        }
      });
    }
  }

  return results;
}
