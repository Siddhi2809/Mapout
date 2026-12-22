import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const boms = await prisma.bOM.findMany({
      include: { items: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ success: true, data: boms });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to fetch BOMs' },
      { status: 500 }
    );
  }
}

function calcMaterialUsage(qty: number) {
  return Number(qty) || 0;
}

async function adjustProductStock(productId: string, productName: string | undefined, delta: number) {
  if (!delta) return;
  const prod = await prisma.productMaster.findFirst({
    where: {
      OR: [
        { id: productId },
        { sku: productId },
        { productCode: productId },
        ...(productName ? [{ name: productName }] : []),
      ],
    },
  });
  if (prod) {
    await prisma.productMaster.update({
      where: { id: prod.id },
      data: {
        openingStock: Math.max(0, (prod.openingStock || 0) + delta),
        currentStock: Math.max(0, (prod.currentStock || 0) + delta),
      },
    });
    await prisma.finishedGood
      .updateMany({
        where: { OR: [{ sku: prod.sku }, { name: prod.name }] },
        data: { currentStock: Math.max(0, (prod.currentStock || 0) + delta) },
      })
      .catch(() => null);
  }
}

async function adjustRawMaterialStock(
  rawMaterialId: string,
  sku: string | undefined,
  rawMaterialName: string | undefined,
  usageDelta: number
) {
  if (!usageDelta) return;
  const rm = await prisma.rawMaterial.findFirst({
    where: {
      OR: [
        ...(rawMaterialId ? [{ id: rawMaterialId }] : []),
        ...(sku ? [{ sku }] : []),
        ...(rawMaterialName ? [{ name: rawMaterialName }] : []),
      ],
    },
  });
  if (rm) {
    await prisma.rawMaterial.update({
      where: { id: rm.id },
      data: {
        currentStock: Math.max(0, (rm.currentStock || 0) - usageDelta),
      },
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const buildQty = Math.max(1, Number(body.version) || 1);
    const itemsList = Array.isArray(body.items) ? body.items : [];

    const newBOMData = body;
    let bomNumber = newBOMData.bomNumber || `BOM-${Date.now()}`;
    const existingNum = await prisma.bOM.findUnique({ where: { bomNumber } }).catch(() => null);
    if (existingNum) {
      bomNumber = `${bomNumber}-${Date.now().toString().slice(-4)}`;
    }

    const newBOM = await prisma.bOM.create({
      data: {
        bomNumber,
        productId: body.productId,
        productName: body.productName,
        version: buildQty,
        status: body.status || 'Active',
        createdDate: body.createdDate || new Date().toISOString().split('T')[0],
        createdBy: body.createdBy || 'Admin',
        items: {
          create: itemsList.map((i: any) => ({
            rawMaterialId: i.rawMaterialId,
            rawMaterialName: i.rawMaterialName,
            sku: i.sku || '',
            unit: i.unit || 'PCS',
            quantity: Number(i.quantity || 1),
            wastagePercent: Number(i.wastagePercent || 0),
            notes: i.notes || '',
          })),
        },
      },
      include: { items: true },
    });

    // Add finished product quantity (matching BOM version / buildQty) to stock
    await adjustProductStock(newBOM.productId, newBOM.productName, buildQty);

    // Deduct exact entered quantity from each raw material
    for (const i of itemsList) {
      const deductQty = calcMaterialUsage(i.quantity);
      if (deductQty > 0) {
        await adjustRawMaterialStock(i.rawMaterialId, i.sku, i.rawMaterialName, deductQty);
      }
    }

    return NextResponse.json({ success: true, data: newBOM }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create BOM' },
      { status: 400 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, productId, productName, status, version, items } = body;
    if (!id) {
      return NextResponse.json({ success: false, message: 'Missing BOM ID' }, { status: 400 });
    }

    const existingBOM = await prisma.bOM.findUnique({
      where: { id },
      include: { items: true },
    });
    if (!existingBOM) {
      return NextResponse.json({ success: false, message: 'BOM not found' }, { status: 404 });
    }

    const oldQty = Number(existingBOM.version) || 0;
    const newQty = version !== undefined ? Math.max(1, Number(version) || 1) : oldQty;

    const updated = await prisma.bOM.update({
      where: { id },
      data: {
        ...(productId !== undefined ? { productId } : {}),
        ...(productName !== undefined ? { productName } : {}),
        ...(status !== undefined ? { status } : {}),
        ...(version !== undefined ? { version: newQty } : {}),
        ...(Array.isArray(items)
          ? {
              items: {
                deleteMany: {},
                create: items.map((i: any) => ({
                  rawMaterialId: i.rawMaterialId,
                  rawMaterialName: i.rawMaterialName,
                  sku: i.sku || '',
                  unit: i.unit || 'PCS',
                  quantity: Number(i.quantity || 1),
                  wastagePercent: Number(i.wastagePercent || 0),
                  notes: i.notes || '',
                })),
              },
            }
          : {}),
      },
      include: { items: true },
    });

    // Adjust product stock by delta when BOM version / product quantity changes
    const productDelta = newQty - oldQty;
    if (productDelta !== 0) {
      await adjustProductStock(updated.productId, updated.productName, productDelta);
    }

    // Adjust raw material stock by exact delta when items change (flat quantity, not multiplied by product qty)
    if (Array.isArray(items)) {
      const oldMap = new Map<string, { id: string; sku: string; name: string; usage: number }>();
      for (const i of existingBOM.items) {
        const key = i.rawMaterialId || i.sku || i.rawMaterialName;
        const prev = oldMap.get(key);
        const usage = calcMaterialUsage(i.quantity);
        oldMap.set(key, {
          id: i.rawMaterialId,
          sku: i.sku,
          name: i.rawMaterialName,
          usage: (prev?.usage || 0) + usage,
        });
      }

      const newMap = new Map<string, { id: string; sku: string; name: string; usage: number }>();
      for (const i of updated.items) {
        const key = i.rawMaterialId || i.sku || i.rawMaterialName;
        const prev = newMap.get(key);
        const usage = calcMaterialUsage(i.quantity);
        newMap.set(key, {
          id: i.rawMaterialId,
          sku: i.sku,
          name: i.rawMaterialName,
          usage: (prev?.usage || 0) + usage,
        });
      }

      const allKeys = new Set([...oldMap.keys(), ...newMap.keys()]);
      for (const key of allKeys) {
        const oldEntry = oldMap.get(key);
        const newEntry = newMap.get(key);
        const usageDelta = (newEntry?.usage || 0) - (oldEntry?.usage || 0);
        if (usageDelta !== 0) {
          const ref = newEntry || oldEntry!;
          await adjustRawMaterialStock(ref.id, ref.sku, ref.name, usageDelta);
        }
      }
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to update BOM' },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Missing BOM ID' }, { status: 400 });
    }
    await prisma.bOM.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'BOM deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to delete BOM' },
      { status: 400 }
    );
  }
}
