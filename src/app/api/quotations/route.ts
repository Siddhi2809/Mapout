import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

let isTableReady = false;
async function ensureQuotationTables() {
  if (isTableReady) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Quotation" (
        "id" TEXT PRIMARY KEY,
        "quotationNumber" TEXT UNIQUE NOT NULL,
        "customerId" TEXT NOT NULL,
        "customerName" TEXT NOT NULL,
        "quotationDate" TEXT NOT NULL,
        "validUntil" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'Draft',
        "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "taxAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "termsAndConditions" TEXT,
        "notes" TEXT,
        "salesperson" TEXT,
        "salesOrderId" TEXT,
        "orderNumber" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "QuotationItem" (
        "id" TEXT PRIMARY KEY,
        "quotationId" TEXT NOT NULL,
        "itemType" TEXT NOT NULL DEFAULT 'PRODUCT',
        "productId" TEXT NOT NULL,
        "productName" TEXT NOT NULL,
        "sku" TEXT NOT NULL,
        "unit" TEXT DEFAULT 'PCS',
        "quantity" INTEGER NOT NULL DEFAULT 1,
        "rate" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "discount" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "gstPercent" DOUBLE PRECISION NOT NULL DEFAULT 18,
        "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0
      );
    `);

    // Ensure quotationId and quotationNumber columns exist on SalesOrder
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "SalesOrder" ADD COLUMN IF NOT EXISTS "quotationId" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "SalesOrder" ADD COLUMN IF NOT EXISTS "quotationNumber" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "warrantyPeriod" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "QuotationItem" ADD COLUMN IF NOT EXISTS "warrantyPeriod" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "paymentMode" TEXT DEFAULT 'Prepaid';
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "SalesOrder" ADD COLUMN IF NOT EXISTS "paymentMode" TEXT DEFAULT 'Prepaid';
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "freightCharges" DOUBLE PRECISION DEFAULT 0;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "adjustment" DOUBLE PRECISION DEFAULT 0;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "contactPerson" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "invoiceId" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "invoiceNumber" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "shippingAddress" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "shippingCity" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "shippingState" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "shippingPincode" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "billingAddress" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "billingCity" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "billingState" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "billingPincode" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "customerGst" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "customerPhone" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "deliveryTerms" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "warrantyTerms" TEXT;
    `);
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Quotation" ADD COLUMN IF NOT EXISTS "signatory" TEXT DEFAULT 'Ms. Mayuri Shinde';
    `);

    isTableReady = true;
  } catch (err) {
    console.error('Error ensuring Quotation tables:', err);
  }
}

export async function GET(request: Request) {
  try {
    await ensureQuotationTables();

    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get('page');
    const limitParam = searchParams.get('limit');
    const statsOnly = searchParams.get('statsOnly') === 'true';
    const search = searchParams.get('search')?.trim() || '';

    // 1. Fast Stats Aggregation
    const statsResult: any[] = await prisma.$queryRawUnsafe(`
      SELECT
        COUNT(*)::int as total,
        COUNT(CASE WHEN status IN ('Draft', 'Sent to Customer', 'Sent to Client', 'Sent') THEN 1 END)::int as drafts,
        COUNT(CASE WHEN status IN ('Customer Approved', 'Approved', 'Confirmed') THEN 1 END)::int as approved,
        COUNT(CASE WHEN status IN ('Invoice Generated', 'Payment Pending', 'Payment Completed') THEN 1 END)::int as "invoiceGenerated",
        COUNT(CASE WHEN status IN ('Sent to Production', 'Sent to Product', 'In Production', 'Production Completed', 'Packing', 'Packed', 'Ready for Dispatch') THEN 1 END)::int as "inProduction",
        COUNT(CASE WHEN status IN ('Dispatched', 'Completed') THEN 1 END)::int as dispatched
      FROM "Quotation"
    `);

    const stats = statsResult[0] || {
      total: 0,
      drafts: 0,
      approved: 0,
      invoiceGenerated: 0,
      inProduction: 0,
      dispatched: 0,
    };

    if (statsOnly) {
      return NextResponse.json({
        success: true,
        stats,
        total: stats.total,
        data: [],
      });
    }

    // Determine pagination / batching
    const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1;
    const isAll = limitParam === 'all';
    const limit = isAll ? 0 : (limitParam ? Math.max(1, parseInt(limitParam, 10)) : 20);
    const offset = isAll ? 0 : (page - 1) * limit;

    let rawQuotations: any[] = [];
    let effectiveTotal = stats.total;

    if (search) {
      const searchPattern = `%${search}%`;
      // Count total matching quotations for this search across all records
      const searchCountRes: any[] = await prisma.$queryRawUnsafe(`
        SELECT COUNT(q.id)::int as count FROM "Quotation" q
        WHERE (
          q."quotationNumber" ILIKE $1
          OR q."customerName" ILIKE $1
          OR q."customerId" ILIKE $1
          OR q."orderNumber" ILIKE $1
          OR q."salesperson" ILIKE $1
          OR EXISTS (
            SELECT 1 FROM "QuotationItem" qi
            WHERE qi."quotationId" = q.id
            AND (qi."productName" ILIKE $1 OR qi.sku ILIKE $1)
          )
        )
      `, searchPattern);
      effectiveTotal = searchCountRes[0]?.count ?? 0;

      if (isAll) {
        rawQuotations = await prisma.$queryRawUnsafe(`
          SELECT q.* FROM "Quotation" q
          WHERE (
            q."quotationNumber" ILIKE $1
            OR q."customerName" ILIKE $1
            OR q."customerId" ILIKE $1
            OR q."orderNumber" ILIKE $1
            OR q."salesperson" ILIKE $1
            OR EXISTS (
              SELECT 1 FROM "QuotationItem" qi
              WHERE qi."quotationId" = q.id
              AND (qi."productName" ILIKE $1 OR qi.sku ILIKE $1)
            )
          )
          ORDER BY q."createdAt" DESC
        `, searchPattern);
      } else {
        rawQuotations = await prisma.$queryRawUnsafe(`
          SELECT q.* FROM "Quotation" q
          WHERE (
            q."quotationNumber" ILIKE $1
            OR q."customerName" ILIKE $1
            OR q."customerId" ILIKE $1
            OR q."orderNumber" ILIKE $1
            OR q."salesperson" ILIKE $1
            OR EXISTS (
              SELECT 1 FROM "QuotationItem" qi
              WHERE qi."quotationId" = q.id
              AND (qi."productName" ILIKE $1 OR qi.sku ILIKE $1)
            )
          )
          ORDER BY q."createdAt" DESC
          LIMIT $2 OFFSET $3
        `, searchPattern, limit, offset);
      }
    } else {
      if (isAll) {
        rawQuotations = await prisma.$queryRawUnsafe(
          `SELECT * FROM "Quotation" ORDER BY "createdAt" DESC`
        );
      } else {
        rawQuotations = await prisma.$queryRawUnsafe(
          `SELECT * FROM "Quotation" ORDER BY "createdAt" DESC LIMIT $1 OFFSET $2`,
          limit,
          offset
        );
      }
    }

    const quotationIds = rawQuotations.map((q) => q.id).filter(Boolean);

    // Fetch items only for the quotations in this batch
    let allItems: any[] = [];
    if (quotationIds.length > 0) {
      allItems = await prisma.$queryRawUnsafe(
        `SELECT * FROM "QuotationItem" WHERE "quotationId" = ANY($1)`,
        quotationIds
      );
    }

    const itemsByQuotationId = new Map<string, any[]>();
    allItems.forEach((item) => {
      const arr = itemsByQuotationId.get(item.quotationId) || [];
      arr.push(item);
      itemsByQuotationId.set(item.quotationId, arr);
    });

    const quotations = rawQuotations.map((q) => ({
      ...q,
      items: itemsByQuotationId.get(q.id) || [],
    }));

    return NextResponse.json({
      success: true,
      data: quotations,
      total: effectiveTotal,
      grandTotal: stats.total,
      page,
      limit: isAll ? effectiveTotal : limit,
      stats,
      hasMore: !isAll && offset + quotations.length < effectiveTotal,
    });
  } catch (error: any) {
    console.error('Failed to fetch quotations:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch quotations', data: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureQuotationTables();
    const body = await request.json();

    const id = body.id || `qt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const quotationNumber = body.quotationNumber || `QT-${Date.now().toString().slice(-4)}`;
    const now = new Date().toISOString();

    const subtotal = parseFloat(body.subtotal || 0);
    const discountAmount = parseFloat(body.discountAmount || 0);
    const taxAmount = parseFloat(body.taxAmount || 0);
    const totalAmount = parseFloat(body.totalAmount || body.grandTotal || subtotal + taxAmount - discountAmount || 0);

    await prisma.$executeRawUnsafe(
      `INSERT INTO "Quotation" (
        "id", "quotationNumber", "customerId", "customerName", "quotationDate",
        "validUntil", "status", "subtotal", "discountAmount", "taxAmount",
        "totalAmount", "warrantyPeriod", "paymentMode", "termsAndConditions", "notes", "salesperson", "salesOrderId",
        "orderNumber", "freightCharges", "adjustment", "contactPerson",
        "shippingAddress", "shippingCity", "shippingState", "shippingPincode",
        "billingAddress", "billingCity", "billingState", "billingPincode",
        "customerGst", "customerPhone", "deliveryTerms", "warrantyTerms", "signatory", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16,
        $17, $18, $19, $20, $21,
        $22, $23, $24, $25,
        $26, $27, $28, $29,
        $30, $31, $32, $33, $34,
        $35::timestamp, $36::timestamp
      )
      ON CONFLICT ("quotationNumber") DO UPDATE SET
        "customerId" = EXCLUDED."customerId",
        "customerName" = EXCLUDED."customerName",
        "quotationDate" = EXCLUDED."quotationDate",
        "validUntil" = EXCLUDED."validUntil",
        "status" = EXCLUDED."status",
        "subtotal" = EXCLUDED."subtotal",
        "discountAmount" = EXCLUDED."discountAmount",
        "taxAmount" = EXCLUDED."taxAmount",
        "totalAmount" = EXCLUDED."totalAmount",
        "warrantyPeriod" = EXCLUDED."warrantyPeriod",
        "paymentMode" = EXCLUDED."paymentMode",
        "termsAndConditions" = EXCLUDED."termsAndConditions",
        "notes" = EXCLUDED."notes",
        "salesperson" = EXCLUDED."salesperson",
        "salesOrderId" = COALESCE(EXCLUDED."salesOrderId", "Quotation"."salesOrderId"),
        "orderNumber" = COALESCE(EXCLUDED."orderNumber", "Quotation"."orderNumber"),
        "freightCharges" = EXCLUDED."freightCharges",
        "adjustment" = EXCLUDED."adjustment",
        "contactPerson" = EXCLUDED."contactPerson",
        "shippingAddress" = EXCLUDED."shippingAddress",
        "shippingCity" = EXCLUDED."shippingCity",
        "shippingState" = EXCLUDED."shippingState",
        "shippingPincode" = EXCLUDED."shippingPincode",
        "billingAddress" = EXCLUDED."billingAddress",
        "billingCity" = EXCLUDED."billingCity",
        "billingState" = EXCLUDED."billingState",
        "billingPincode" = EXCLUDED."billingPincode",
        "customerGst" = EXCLUDED."customerGst",
        "customerPhone" = EXCLUDED."customerPhone",
        "deliveryTerms" = EXCLUDED."deliveryTerms",
        "warrantyTerms" = EXCLUDED."warrantyTerms",
        "signatory" = EXCLUDED."signatory",
        "updatedAt" = EXCLUDED."updatedAt"`,
      id,
      quotationNumber,
      body.customerId || '',
      body.customerName || '',
      body.quotationDate || now.split('T')[0],
      body.validUntil || now.split('T')[0],
      body.status || 'Draft',
      subtotal,
      discountAmount,
      taxAmount,
      totalAmount,
      body.warrantyPeriod || '1 Year',
      body.paymentMode || 'Prepaid',
      body.termsAndConditions || null,
      body.notes || null,
      body.salesperson || null,
      body.salesOrderId || null,
      body.orderNumber || null,
      parseFloat(body.freightCharges || 0),
      parseFloat(body.adjustment || 0),
      body.contactPerson || null,
      body.shippingAddress || null,
      body.shippingCity || null,
      body.shippingState || null,
      body.shippingPincode || null,
      body.billingAddress || null,
      body.billingCity || null,
      body.billingState || null,
      body.billingPincode || null,
      body.customerGst || null,
      body.customerPhone || null,
      body.deliveryTerms || null,
      body.warrantyTerms || null,
      body.signatory || 'Ms. Mayuri Shinde',
      now,
      now
    );

    // Find actual quotation id (in case updated via existing quotationNumber)
    const existingRec: any[] = await prisma.$queryRawUnsafe(
      `SELECT "id" FROM "Quotation" WHERE "quotationNumber" = $1 LIMIT 1`,
      quotationNumber
    );
    const targetQuotationId = existingRec?.[0]?.id || id;

    // Clear old items for this quotation ID before inserting fresh ones
    await prisma.$executeRawUnsafe(
      `DELETE FROM "QuotationItem" WHERE "quotationId" = $1`,
      targetQuotationId
    );

    // Insert line items
    const items = body.items || [];
    for (const item of items) {
      const itemId = item.id || `qti_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await prisma.$executeRawUnsafe(
        `INSERT INTO "QuotationItem" (
          "id", "quotationId", "itemType", "productId", "productName",
          "sku", "unit", "quantity", "rate", "discount",
          "gstPercent", "totalAmount", "warrantyPeriod"
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13
        )`,
        itemId,
        targetQuotationId,
        item.itemType || 'PRODUCT',
        item.productId || `prod_${Date.now()}`,
        item.productName || 'Item',
        item.sku || item.productId || 'SKU-DEFAULT',
        item.unit || 'PCS',
        parseInt(item.quantity || 1, 10),
        parseFloat(item.rate || item.unitPrice || item.sellingPrice || 0),
        parseFloat(item.discount || 0),
        parseFloat(item.gstPercent || 18),
        parseFloat(item.totalAmount || item.totalPrice || 0),
        item.warrantyPeriod || body.warrantyPeriod || '1 Year'
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Quotation created successfully',
        data: {
          id,
          quotationNumber,
          ...body,
          subtotal,
          discountAmount,
          taxAmount,
          totalAmount,
          warrantyPeriod: body.warrantyPeriod || '1 Year',
          createdAt: now,
          updatedAt: now,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Failed to create quotation:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create quotation' },
      { status: 400 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    await ensureQuotationTables();
    const body = await request.json();
    const {
      id,
      status,
      salesOrderId,
      orderNumber,
      invoiceId,
      invoiceNumber,
      notes,
      termsAndConditions,
      warrantyPeriod,
      paymentMode,
      billingAddress,
      billingCity,
      billingState,
      billingPincode,
      shippingAddress,
      shippingCity,
      shippingState,
      shippingPincode,
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, message: 'Missing quotation ID' }, { status: 400 });
    }

    const now = new Date().toISOString();

    await prisma.$executeRawUnsafe(
      `UPDATE "Quotation"
       SET "status" = COALESCE($2, "status"),
           "salesOrderId" = COALESCE($3, "salesOrderId"),
           "orderNumber" = COALESCE($4, "orderNumber"),
           "notes" = COALESCE($5, "notes"),
           "termsAndConditions" = COALESCE($6, "termsAndConditions"),
           "warrantyPeriod" = COALESCE($7, "warrantyPeriod"),
           "paymentMode" = COALESCE($8, "paymentMode"),
           "billingAddress" = COALESCE($9, "billingAddress"),
           "billingCity" = COALESCE($10, "billingCity"),
           "billingState" = COALESCE($11, "billingState"),
           "billingPincode" = COALESCE($12, "billingPincode"),
           "shippingAddress" = COALESCE($13, "shippingAddress"),
           "shippingCity" = COALESCE($14, "shippingCity"),
           "shippingState" = COALESCE($15, "shippingState"),
           "shippingPincode" = COALESCE($16, "shippingPincode"),
           "invoiceId" = COALESCE($18, "invoiceId"),
           "invoiceNumber" = COALESCE($19, "invoiceNumber"),
           "updatedAt" = $17::timestamp
       WHERE "id" = $1`,
      id,
      status || null,
      salesOrderId || null,
      orderNumber || null,
      notes || null,
      termsAndConditions || null,
      warrantyPeriod || null,
      paymentMode || null,
      billingAddress !== undefined ? billingAddress : null,
      billingCity !== undefined ? billingCity : null,
      billingState !== undefined ? billingState : null,
      billingPincode !== undefined ? billingPincode : null,
      shippingAddress !== undefined ? shippingAddress : null,
      shippingCity !== undefined ? shippingCity : null,
      shippingState !== undefined ? shippingState : null,
      shippingPincode !== undefined ? shippingPincode : null,
      now,
      invoiceId || null,
      invoiceNumber || null
    );

    return NextResponse.json({ success: true, message: 'Quotation updated successfully' });
  } catch (error: any) {
    console.error('Failed to update quotation:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update quotation' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    await ensureQuotationTables();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Missing quotation ID' }, { status: 400 });
    }

    await prisma.$executeRawUnsafe(`DELETE FROM "QuotationItem" WHERE "quotationId" = $1`, id);
    await prisma.$executeRawUnsafe(`DELETE FROM "Quotation" WHERE "id" = $1`, id);

    return NextResponse.json({ success: true, message: 'Quotation deleted successfully' });
  } catch (error: any) {
    console.error('Failed to delete quotation:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete quotation' },
      { status: 400 }
    );
  }
}
