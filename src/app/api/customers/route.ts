import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const ADDRESS_COLUMNS = [
  'billingAddress',
  'billingCity',
  'billingState',
  'billingPincode',
  'shippingAddress',
  'shippingCity',
  'shippingState',
  'shippingPincode',
] as const;

let isCustomerColumnsReady = false;
async function ensureCustomerColumns() {
  if (isCustomerColumnsReady) return;
  try {
    for (const col of ADDRESS_COLUMNS) {
      await prisma.$executeRawUnsafe(
        `ALTER TABLE "Customer" ADD COLUMN IF NOT EXISTS "${col}" TEXT;`
      );
    }
    isCustomerColumnsReady = true;
  } catch {
    // Non-fatal if columns already exist or DB user lacks ALTER privileges
  }
}

async function persistAddressColumns(customerId: string, body: Record<string, any>) {
  const bAddr = body.billingAddress ?? body.address ?? '';
  const bCity = body.billingCity ?? body.city ?? '';
  const bState = body.billingState ?? body.state ?? '';
  const bPin = body.billingPincode ?? body.pincode ?? '';
  const sAddr = body.shippingAddress ?? bAddr;
  const sCity = body.shippingCity ?? bCity;
  const sState = body.shippingState ?? bState;
  const sPin = body.shippingPincode ?? bPin;

  const pairs: Array<[string, string]> = [
    ['billingAddress', String(bAddr)],
    ['billingCity', String(bCity)],
    ['billingState', String(bState)],
    ['billingPincode', String(bPin)],
    ['shippingAddress', String(sAddr)],
    ['shippingCity', String(sCity)],
    ['shippingState', String(sState)],
    ['shippingPincode', String(sPin)],
  ];

  for (const [col, val] of pairs) {
    await prisma
      .$executeRawUnsafe(`UPDATE "Customer" SET "${col}" = $1 WHERE id = $2`, val, customerId)
      .catch(() => null);
  }

  return {
    billingAddress: bAddr,
    billingCity: bCity,
    billingState: bState,
    billingPincode: bPin,
    shippingAddress: sAddr,
    shippingCity: sCity,
    shippingState: sState,
    shippingPincode: sPin,
  };
}

export async function GET() {
  try {
    await ensureCustomerColumns();
    let customers: any[] = [];
    try {
      customers = (await prisma.$queryRawUnsafe(
        `SELECT * FROM "Customer" ORDER BY "createdAt" DESC`
      )) as any[];
    } catch {
      customers = await prisma.customer.findMany({
        orderBy: { createdAt: 'desc' },
      });
    }
    return NextResponse.json({ success: true, data: customers });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch customers' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureCustomerColumns();
    const body = await request.json();

    // Check if bulk batch array was sent
    if (Array.isArray(body)) {
      const recordsToInsert = body.map((c: any, idx: number) => ({
        customerCode: c.customerCode || c.customerNumber || `CUS-${101 + idx}`,
        name: c.name || c.companyName || 'Valued Customer',
        companyName: c.companyName || c.name || 'Valued Customer',
        customerType: c.customerType || c.category || 'Distributor',
        contactPerson: c.contactPerson || c.name || 'Contact Person',
        mobile: c.mobile || '',
        alternateMobile: c.alternateMobile || '',
        email: c.email || '',
        gstNumber: c.gstNumber || '',
        panNumber: c.panNumber || '',
        gstType: c.gstType || (c.gstNumber ? 'Regular' : 'Unregistered'),
        address: c.billingAddress || c.address || '',
        city: c.billingCity || c.city || '',
        state: c.billingState || c.state || '',
        pincode: c.billingPincode || c.pincode || '',
        country: c.country || (c.city || c.state ? 'India' : ''),
        category: c.category || c.customerType || 'Distributor',
        paymentTerms: c.paymentTerms || '',
        creditLimit: parseFloat(c.creditLimit || 0),
        assignedSalesUser: c.assignedSalesUser || '',
        status: c.status || 'ACTIVE',
      }));

      await prisma.customer.createMany({
        data: recordsToInsert,
        skipDuplicates: true,
      });

      return NextResponse.json({
        success: true,
        message: `Successfully imported ${recordsToInsert.length} customers into database`,
        count: recordsToInsert.length,
      });
    }

    let requestedCode = (body.customerCode || body.customerNumber || '').trim();
    if (requestedCode) {
      const exists = await prisma.customer
        .findUnique({ where: { customerCode: requestedCode } })
        .catch(() => null);
      if (exists) {
        requestedCode = '';
      }
    }
    if (!requestedCode) {
      const allCodes = await prisma.customer.findMany({ select: { customerCode: true } });
      let maxNum = 100;
      for (const c of allCodes) {
        const m = (c.customerCode || '').match(/(\d+)$/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
      requestedCode = `CUS-${maxNum + 1}`;
    }

    const billingAddr = body.billingAddress ?? body.address ?? '';
    const billingCity = body.billingCity ?? body.city ?? '';
    const billingState = body.billingState ?? body.state ?? '';
    const billingPincode = body.billingPincode ?? body.pincode ?? '';

    const newCustomer = await prisma.customer.create({
      data: {
        customerCode: requestedCode,
        name: body.name || body.companyName || 'Valued Customer',
        companyName: body.companyName || body.name || 'Valued Customer',
        customerType: body.customerType || 'Distributor',
        contactPerson: body.contactPerson || body.name || 'Contact Person',
        mobile: body.mobile || '',
        alternateMobile: body.alternateMobile || '',
        email: body.email || '',
        gstNumber: body.gstNumber || body.gstin || '',
        panNumber: body.panNumber || '',
        gstType: body.gstType || (body.gstNumber || body.gstin ? 'Regular' : 'Unregistered'),
        address: billingAddr,
        city: billingCity,
        state: billingState,
        pincode: billingPincode,
        country: body.country || 'India',
        category: body.category || 'Distributor',
        paymentTerms: body.paymentTerms || '',
        creditLimit: parseFloat(body.creditLimit || 0) || 0,
        assignedSalesUser: body.assignedSalesUser || '',
        status: body.status || 'ACTIVE',
      },
    });

    const addressData = await persistAddressColumns(newCustomer.id, body);

    return NextResponse.json(
      { success: true, data: { ...newCustomer, ...addressData } },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create customer' },
      { status: 400 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    await ensureCustomerColumns();
    const body = await request.json();
    const { id, customerCode, customerNumber, ...data } = body;

    if (!id && !customerCode && !customerNumber) {
      return NextResponse.json(
        { success: false, message: 'Customer ID or Code is required for update' },
        { status: 400 }
      );
    }

    const codeLookup = customerCode || customerNumber;
    const existing = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(id ? [{ id }] : []),
          ...(codeLookup ? [{ customerCode: codeLookup }] : []),
        ],
      },
    });

    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Customer not found in database' },
        { status: 404 }
      );
    }

    const billingAddr = data.billingAddress ?? data.address;
    const billingCity = data.billingCity ?? data.city;
    const billingState = data.billingState ?? data.state;
    const billingPincode = data.billingPincode ?? data.pincode;

    const updated = await prisma.customer.update({
      where: { id: existing.id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.companyName !== undefined && { companyName: data.companyName }),
        ...(data.customerType !== undefined && { customerType: data.customerType }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.contactPerson !== undefined && { contactPerson: data.contactPerson }),
        ...(data.mobile !== undefined && { mobile: data.mobile }),
        ...(data.alternateMobile !== undefined && { alternateMobile: data.alternateMobile }),
        ...(data.email !== undefined && { email: data.email }),
        ...((data.gstNumber !== undefined || data.gstin !== undefined) && {
          gstNumber: data.gstNumber ?? data.gstin ?? '',
        }),
        ...(data.panNumber !== undefined && { panNumber: data.panNumber }),
        ...(data.gstType !== undefined && { gstType: data.gstType }),
        ...(billingAddr !== undefined && { address: billingAddr }),
        ...(billingCity !== undefined && { city: billingCity }),
        ...(billingState !== undefined && { state: billingState }),
        ...(billingPincode !== undefined && { pincode: billingPincode }),
        ...(data.country !== undefined && { country: data.country }),
        ...(data.paymentTerms !== undefined && { paymentTerms: data.paymentTerms }),
        ...(data.creditLimit !== undefined && { creditLimit: parseFloat(data.creditLimit) || 0 }),
        ...(data.assignedSalesUser !== undefined && { assignedSalesUser: data.assignedSalesUser }),
        ...(data.nextFollowUpDate !== undefined && { nextFollowUpDate: data.nextFollowUpDate }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    const hasAddressUpdate =
      ADDRESS_COLUMNS.some((col) => data[col] !== undefined) ||
      data.address !== undefined ||
      data.city !== undefined ||
      data.state !== undefined ||
      data.pincode !== undefined;

    let addressData: Record<string, any> = {};
    if (hasAddressUpdate) {
      addressData = await persistAddressColumns(existing.id, {
        ...existing,
        ...data,
        billingAddress: billingAddr ?? existing.address,
        billingCity: billingCity ?? existing.city,
        billingState: billingState ?? existing.state,
        billingPincode: billingPincode ?? existing.pincode,
      });
    }

    return NextResponse.json({ success: true, data: { ...updated, ...addressData } });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update customer' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      await prisma.customer.delete({ where: { id } });
      return NextResponse.json({ success: true, message: 'Customer deleted successfully' });
    } else {
      const res = await prisma.customer.deleteMany({});
      return NextResponse.json({
        success: true,
        message: 'All customer records deleted successfully',
        count: res.count,
      });
    }
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete customer(s)' },
      { status: 500 }
    );
  }
}
