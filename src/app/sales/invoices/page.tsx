'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/DashboardLayout';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { SALES_NAV } from '@/lib/nav';
import { useERP } from '@/context/ERPContext';
import { SalesInvoice, SalesOrder } from '@/types/erp';
import { numberToIndianWords } from '@/lib/numberToWords';
import {
  FileText,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  X,
  Printer,
  Eye,
  Plus,
  Building2,
  CreditCard,
  Send,
  Factory,
  Package,
  Image as ImageIcon,
  ShieldCheck,
  ArrowRight,
  DollarSign,
  Lock,
  Sparkles,
  ExternalLink,
  Receipt,
  PhoneCall,
  Clock,
  Layers,
  ChevronRight,
  Check,
  UploadCloud,
  FileUp,
  Download,
  FileCheck,
  Paperclip,
  Calendar,
  MapPin,
  Mail,
  Share2,
  MessageSquare,
} from 'lucide-react';

// Indian GST State Codes Reference
const INDIAN_STATE_CODES: Record<string, string> = {
  'JAMMU AND KASHMIR': '01',
  'HIMACHAL PRADESH': '02',
  'PUNJAB': '03',
  'CHANDIGARH': '04',
  'UTTARAKHAND': '05',
  'HARYANA': '06',
  'DELHI': '07',
  'RAJASTHAN': '08',
  'UTTAR PRADESH': '09',
  'BIHAR': '10',
  'SIKKIM': '11',
  'ARUNACHAL PRADESH': '12',
  'NAGALAND': '13',
  'MANIPUR': '14',
  'MIZORAM': '15',
  'TRIPURA': '16',
  'MEGHALAYA': '17',
  'ASSAM': '18',
  'WEST BENGAL': '19',
  'JHARKHAND': '20',
  'ODISHA': '21',
  'CHHATTISGARH': '22',
  'MADHYA PRADESH': '23',
  'GUJARAT': '24',
  'DADRA AND NAGAR HAVELI AND DAMAN AND DIU': '26',
  'MAHARASHTRA': '27',
  'ANDHRA PRADESH': '37',
  'KARNATAKA': '29',
  'GOA': '30',
  'LAKSHADWEEP': '31',
  'KERALA': '32',
  'TAMIL NADU': '33',
  'PUDUCHERRY': '34',
  'ANDAMAN AND NICOBAR ISLANDS': '35',
  'TELANGANA': '36',
  'LADAKH': '38',
};

function formatInvoiceDate(d?: string | Date): string {
  if (!d) return '12-May-26';
  const date = new Date(d);
  if (isNaN(date.getTime())) return String(d);
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = String(date.getFullYear()).slice(-2);
  return `${day}-${month}-${year}`;
}

export default function InvoicesPage() {
  const {
    invoices,
    salesOrders,
    quotations,
    customers,
    customerPayments,
    createInvoiceFromSO,
    sendInvoiceToProduction,
    updateInvoiceStatus,
    createCustomerPaymentFull,
    uploadCustomerPaymentProof,
    generateEntityCode,
    activeRole,
    scopedSalesperson,
  } = useERP();

  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [productionFilter, setProductionFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [cityFilter, setCityFilter] = useState('ALL');

  // Modal State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [activeViewTab, setActiveViewTab] = useState<'invoice' | 'proof' | 'production' | 'all'>('invoice');
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isUploadProofModalOpen, setIsUploadProofModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<SalesInvoice | null>(null);
  const [paymentTargetInvoice, setPaymentTargetInvoice] = useState<SalesInvoice | null>(null);
  const [proofTargetInvoice, setProofTargetInvoice] = useState<SalesInvoice | null>(null);
  const [selectedSoId, setSelectedSoId] = useState('');

  // Send Invoice Modal State (WhatsApp & Email with PDF instructions)
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [sendTargetInvoice, setSendTargetInvoice] = useState<SalesInvoice | null>(null);
  const [sendChannel, setSendChannel] = useState<'whatsapp' | 'email'>('email');
  const [sendRecipientName, setSendRecipientName] = useState('');
  const [sendPhone, setSendPhone] = useState('');
  const [sendEmail, setSendEmail] = useState('');
  const [sendMessageText, setSendMessageText] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const buildInvoiceMessage = (inv: SalesInvoice, custObj?: any) => {
    const contactName = custObj?.contactPerson || custObj?.name || inv.customerName || 'Valued Client';
    const itemsList = (inv.items || [])
      .map((it, idx) => `${idx + 1}. ${it.productName} (Qty: ${it.quantity} @ ₹${Number(it.rate || (it as any).unitPrice || 0).toLocaleString('en-IN')})`)
      .join('\n');

    return `Dear ${contactName},\n\nGreetings from SUNYASH MULTI TRADING PVT LTD!\n\nPlease find the Tax Invoice details attached:\n\n🧾 Tax Invoice Ref: ${inv.invoiceNumber}\n📅 Date: ${inv.invoiceDate}\n\n📦 Line Items:\n${itemsList}\n\n💰 Taxable Subtotal: ₹${Number(inv.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n🏛️ Total GST: ₹${Number(inv.gstAmount || (inv as any).taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n💵 Total Invoice Value: ₹${Number(inv.grandTotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\n📌 Payment Status: ${inv.paymentStatus || 'Payment Pending'}\n\n🏦 Payment Details (ICICI Bank):\nSUNYASH MULTI TRADING PVT LTD\nA/C: 003905001234 | IFSC: ICIC0000039\nUPI ID: sunyash@icici\n\n📄 Note: You can view or save this official Tax Invoice as a PDF by clicking "Save as PDF" / "Print / PDF" in your invoice portal.\n\nSUNYASH MULTI TRADING PVT LTD\nContact: 9503009988\n\nThank you for your business!`;
  };

  const handleOpenSendInvoiceModal = (inv: SalesInvoice, preferredChannel: 'whatsapp' | 'email' = 'whatsapp') => {
    const cust = customers.find((c) => c.id === inv.customerId || c.name === inv.customerName || c.companyName === inv.customerName);
    const phone = cust?.mobile || cust?.phone || (inv as any).customerPhone || '';
    const email = cust?.email || (inv as any).customerEmail || '';
    const name = cust?.contactPerson || cust?.name || inv.customerName;

    setSendTargetInvoice(inv);
    setSendChannel(preferredChannel);
    setSendRecipientName(name);
    setSendPhone(phone);
    setSendEmail(email);
    setSendMessageText(buildInvoiceMessage(inv, cust));
    setIsSendModalOpen(true);
  };

  const handleExecuteSendInvoice = async () => {
    if (!sendTargetInvoice) return;

    if (sendChannel === 'whatsapp') {
      let cleanPhone = sendPhone.replace(/[^0-9]/g, '');
      if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
      const encodedMsg = encodeURIComponent(sendMessageText);
      const waUrl = cleanPhone
        ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedMsg}`
        : `https://api.whatsapp.com/send?text=${encodedMsg}`;

      window.open(waUrl, '_blank');
      showToast('success', `Opening WhatsApp for Invoice ${sendTargetInvoice.invoiceNumber}...`);
      setIsSendModalOpen(false);
    } else {
      // Direct Email with PDF dispatch using server API
      if (!sendEmail || !sendEmail.includes('@')) {
        showToast('error', 'Please enter a valid recipient email address.');
        return;
      }

      setIsSendingEmail(true);
      try {
        const custObj = customers.find(
          (c) =>
            c.id === sendTargetInvoice.customerId ||
            c.name === sendTargetInvoice.customerName ||
            c.companyName === sendTargetInvoice.customerName
        );

        // 20 second timeout controller so it never hangs indefinitely
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        const res = await fetch('/api/invoices/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            type: 'invoice',
            data: sendTargetInvoice,
            customer: custObj,
            recipientEmail: sendEmail,
            recipientName: sendRecipientName,
            customMessage: sendMessageText,
          }),
        });

        clearTimeout(timeoutId);
        const result = await res.json();
        if (result.success) {
          showToast('success', `✓ Direct Tax Invoice PDF sent to ${sendEmail}!`);
          setIsSendModalOpen(false);
        } else {
          showToast('error', result.message || 'Failed to send invoice email.');
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          showToast('error', 'Request timed out after 20 seconds. Please check server connection.');
        } else {
          showToast('error', err.message || 'Network error sending invoice email.');
        }
      } finally {
        setIsSendingEmail(false);
      }
    }
  };

  const handleQuickDownloadPdf = (inv: SalesInvoice) => {
    setSelectedInvoice(inv);
    setActiveViewTab('invoice');
    setIsViewModalOpen(true);
    setTimeout(() => {
      window.print();
    }, 400);
  };

  // Payment Proof Upload Form State
  const [proofType, setProofType] = useState<string>('Payment Screenshot');
  const [proofMode, setProofMode] = useState<'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque' | 'Other'>('UPI');
  const [proofAmount, setProofAmount] = useState<number>(0);
  const [proofDate, setProofDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [proofRef, setProofRef] = useState('');
  const [proofNotes, setProofNotes] = useState('');
  const [proofFiles, setProofFiles] = useState<Array<{ name: string; url: string; type: string; size?: number }>>([]);
  const [sendToProductionImmediately, setSendToProductionImmediately] = useState<boolean>(true);
  const [isSubmittingProof, setIsSubmittingProof] = useState<boolean>(false);

  // Payment Form State
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payDate, setPayDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [payMode, setPayMode] = useState<'Cash' | 'Bank Transfer' | 'UPI' | 'Cheque' | 'Other'>('Bank Transfer');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // Preview Image Modal
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToastMessage({ type, message });
    setTimeout(() => setToastMessage(null), 5000);
  };

  const PRODUCTION_STAGES = [
    'Sent to Production',
    'In Production',
    'Production Completed',
    'Packing',
    'Packed',
    'Ready for Dispatch',
    'Dispatched',
    'Completed',
    'Delivered',
  ];

  // Merge payment proof files & payment status from both SalesInvoice and CustomerPayment records
  const getInvoiceProofFiles = (inv: SalesInvoice): string[] => {
    const direct = Array.isArray(inv.paymentProofFiles) ? inv.paymentProofFiles : [];
    const fromPayments = (customerPayments || [])
      .filter(
        (p) =>
          (p.invoiceId && p.invoiceId === inv.id) ||
          (inv.invoiceNumber && p.invoiceNumber === inv.invoiceNumber)
      )
      .flatMap((p) => (Array.isArray(p.proofFiles) ? p.proofFiles : []));
    return Array.from(new Set([...direct, ...fromPayments]));
  };

  const hasInvoicePaymentRecordPaid = (inv: SalesInvoice): boolean => {
    return (customerPayments || []).some(
      (p) =>
        ((p.invoiceId && p.invoiceId === inv.id) ||
          (inv.invoiceNumber && p.invoiceNumber === inv.invoiceNumber)) &&
        ['Paid', 'Completed', 'Payment Completed', 'Payment Verified', 'Payment Proof Uploaded'].includes(
          p.status as string
        )
    );
  };

  // Find linked SalesOrder for an invoice to get live production status & images
  const getLinkedOrder = (inv: SalesInvoice) => {
    return salesOrders.find(
      (so) =>
        so.invoiceId === inv.id ||
        (inv.invoiceNumber && so.invoiceNumber === inv.invoiceNumber) ||
        (inv.salesOrderId && inv.salesOrderId !== 'N/A' && so.id === inv.salesOrderId) ||
        (inv.salesOrderNumber && inv.salesOrderNumber !== 'N/A' && so.orderNumber === inv.salesOrderNumber) ||
        (inv.quotationId && so.quotationId === inv.quotationId) ||
        (inv.quotationNumber && inv.quotationNumber !== 'N/A' && so.quotationNumber === inv.quotationNumber)
    );
  };

  // Derive live production status from linked Sales Order first, falling back to invoice field
  const getEffectiveProductionStatus = (inv: SalesInvoice, linkedOrder?: SalesOrder) => {
    const dStatus = linkedOrder?.dispatchStatus as string | undefined;
    if (dStatus === 'DISPATCHED' || dStatus === 'Dispatched') {
      return 'Dispatched';
    }
    if (
      linkedOrder?.orderStatus &&
      ['Dispatched', 'Completed', 'Delivered', 'Ready for Dispatch'].includes(linkedOrder.orderStatus)
    ) {
      return linkedOrder.orderStatus;
    }
    if (dStatus === 'Ready to Dispatch') {
      return 'Ready for Dispatch';
    }
    if (linkedOrder?.productionStatus && linkedOrder.productionStatus.trim() !== '') {
      return linkedOrder.productionStatus;
    }
    if (linkedOrder?.orderStatus === 'Sent to Product') {
      return 'Sent to Production';
    }
    if (linkedOrder?.orderStatus && PRODUCTION_STAGES.includes(linkedOrder.orderStatus)) {
      return linkedOrder.orderStatus;
    }
    if (inv.productionStatus && inv.productionStatus.trim() !== '') {
      return inv.productionStatus;
    }
    return 'Not Sent';
  };

  const availableCities = useMemo(() => {
    const citySet = new Set<string>();
    invoices.forEach((inv) => {
      const cust = customers.find((c) => c.id === inv.customerId);
      const cCity = cust?.city || '';
      if (cCity) citySet.add(cCity);
    });
    customers.forEach((c) => {
      if (c.city && c.city.trim()) citySet.add(c.city.trim());
    });
    return Array.from(citySet).sort();
  }, [invoices, customers]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // Individual Salesperson Scoping
      if (scopedSalesperson) {
        const myName = scopedSalesperson.toLowerCase().trim();
        // Check invoice salesperson, or linked quotation's salesperson, or linked customer's assignedSalesUser
        const invSalesperson = (inv.salesperson || (inv as any).createdBy || '').toLowerCase().trim();
        const linkedQuote = quotations.find((q) => q.id === inv.quotationId || (inv.quotationNumber && q.quotationNumber === inv.quotationNumber));
        const quoteSalesperson = (linkedQuote?.salesperson || '').toLowerCase().trim();
        const cust = customers.find((c) => c.id === inv.customerId);
        const custSalesperson = (cust?.assignedSalesUser || '').toLowerCase().trim();

        const matchesUser =
          invSalesperson === myName ||
          quoteSalesperson === myName ||
          custSalesperson === myName;

        if (!matchesUser) {
          return false;
        }
      }

      const matchSearch =
        inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.customerNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (inv.quotationNumber || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        inv.salesOrderNumber.toLowerCase().includes(searchQuery.toLowerCase());

      const matchPayment = paymentFilter === 'ALL' || inv.paymentStatus === paymentFilter;

      let matchProd = true;
      if (productionFilter !== 'ALL') {
        const linked = getLinkedOrder(inv);
        const pStatus = getEffectiveProductionStatus(inv, linked);
        matchProd = pStatus === productionFilter;
      }

      // Date Filter
      const iDate = (inv.invoiceDate || '').split('T')[0];
      const matchStartDate = !startDate || iDate >= startDate;
      const matchEndDate = !endDate || iDate <= endDate;

      // City Filter
      let matchCity = true;
      if (cityFilter !== 'ALL') {
        const cust = customers.find((c) => c.id === inv.customerId);
        const cCity = (cust?.city || '').toLowerCase();
        const bAddress = (inv.billingAddress || '').toLowerCase();
        matchCity = cCity === cityFilter.toLowerCase() || bAddress.includes(cityFilter.toLowerCase());
      }

      return matchSearch && matchPayment && matchProd && matchStartDate && matchEndDate && matchCity;
    });
  }, [invoices, searchQuery, paymentFilter, productionFilter, startDate, endDate, cityFilter, customers, salesOrders, quotations, scopedSalesperson]);

  // Invoice Statistics
  const stats = useMemo(() => {
    const list = scopedSalesperson ? filteredInvoices : invoices;
    const total = list.length;
    const paid = list.filter((i) => i.paymentStatus === 'Paid' || i.invoiceStatus === 'Payment Completed').length;
    const pendingPayment = list.filter((i) => i.paymentStatus !== 'Paid' && i.invoiceStatus !== 'Payment Completed').length;
    const sentToProduction = list.filter((i) => {
      const linked = getLinkedOrder(i);
      const pStatus = getEffectiveProductionStatus(i, linked);
      return PRODUCTION_STAGES.includes(pStatus);
    }).length;
    return { total, paid, pendingPayment, sentToProduction };
  }, [invoices, salesOrders, scopedSalesperson, filteredInvoices]);

  const handleOpenViewModal = (inv: SalesInvoice) => {
    setSelectedInvoice(inv);
    setActiveViewTab('invoice');
    setIsViewModalOpen(true);
  };

  const handleOpenGenerateModal = () => {
    if (salesOrders.length > 0) setSelectedSoId(salesOrders[0].id);
    setIsGenerateModalOpen(true);
  };

  const handleGenerateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSoId) return;

    const res = createInvoiceFromSO(selectedSoId);
    if (!res.success) {
      showToast('error', res.message || 'Failed to generate invoice.');
    } else {
      showToast('success', 'New GST Tax Invoice generated successfully from Sales Order.');
      setIsGenerateModalOpen(false);
    }
  };

  // Open Quick Payment Modal
  const handleOpenPaymentModal = (inv: SalesInvoice) => {
    setPaymentTargetInvoice(inv);
    setPayAmount(inv.outstandingAmount > 0 ? inv.outstandingAmount : 0);
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayMode('Bank Transfer');
    setPayRef(`TXN-${Date.now().toString().slice(-6)}`);
    setPayNotes(`Payment received for Invoice ${inv.invoiceNumber}`);
    setIsPaymentModalOpen(true);
  };

  // Handle Save Payment
  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentTargetInvoice) return;

    if (payAmount <= 0) {
      showToast('error', 'Payment amount must be greater than ₹0.');
      return;
    }

    const res = createCustomerPaymentFull({
      customerId: paymentTargetInvoice.customerId,
      customerName: paymentTargetInvoice.customerName,
      customerNumber: paymentTargetInvoice.customerNumber,
      invoiceId: paymentTargetInvoice.id,
      invoiceNumber: paymentTargetInvoice.invoiceNumber,
      amount: Number(payAmount),
      paymentDate: payDate,
      paymentMode: payMode,
      referenceNumber: payRef || 'N/A',
      notes: payNotes,
      status: 'Completed',
    });

    if (res.success) {
      const remaining = Math.max(0, paymentTargetInvoice.outstandingAmount - payAmount);
      if (remaining === 0) {
        showToast(
          'success',
          `✓ Payment of ₹${Number(payAmount).toLocaleString('en-IN')} recorded! Invoice ${paymentTargetInvoice.invoiceNumber} is now "Payment Completed" and UNLOCKED for Production.`
        );
      } else {
        showToast(
          'info',
          `✓ Partial payment of ₹${Number(payAmount).toLocaleString('en-IN')} recorded. Pending balance: ₹${remaining.toLocaleString('en-IN')}. Full payment required before sending to Production.`
        );
      }
      setIsPaymentModalOpen(false);
      setPaymentTargetInvoice(null);
    } else {
      showToast('error', res.message || 'Failed to record payment.');
    }
  };

  // Open Payment Proof Upload Modal
  const handleOpenUploadProofModal = (inv: SalesInvoice) => {
    setProofTargetInvoice(inv);
    setProofAmount(inv.outstandingAmount > 0 ? inv.outstandingAmount : inv.grandTotal);
    setProofDate(new Date().toISOString().split('T')[0]);
    setProofType('Payment Screenshot');
    setProofMode('UPI');
    setProofRef('');
    setProofNotes('');
    setProofFiles([]);
    setIsUploadProofModalOpen(true);
  };

  const handleProofFilesSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImage =
        file.type === 'image/jpeg' ||
        file.type === 'image/png' ||
        file.type === 'image/jpg' ||
        Boolean(file.name.match(/\.(jpg|jpeg|png)$/i));
      if (!isPdf && !isImage) {
        showToast('error', `File ${file.name} is not allowed. Only JPG, JPEG, PNG, and PDF files are accepted.`);
        return;
      }
      if (isPdf) {
        if (file.size > 3 * 1024 * 1024) {
          showToast('error', `PDF "${file.name}" is larger than 3 MB. Please upload a smaller file.`);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            setProofFiles((prev) => [
              ...prev,
              { name: file.name, url: reader.result as string, type: 'application/pdf', size: file.size },
            ]);
          }
        };
        reader.readAsDataURL(file);
        return;
      }
      // Compress images via canvas so phone screenshots stay well under Vercel's 4.5 MB limit
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const img = new Image();
        img.onload = () => {
          const maxDim = 1400;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            setProofFiles((prev) => [
              ...prev,
              { name: file.name, url: reader.result as string, type: file.type || 'image/jpeg', size: file.size },
            ]);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const compressedUrl = canvas.toDataURL('image/jpeg', 0.75);
          setProofFiles((prev) => [
            ...prev,
            { name: file.name, url: compressedUrl, type: 'image/jpeg', size: compressedUrl.length },
          ]);
        };
        img.onerror = () => {
          setProofFiles((prev) => [
            ...prev,
            { name: file.name, url: reader.result as string, type: file.type || 'image/png', size: file.size },
          ]);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleRemoveProofFile = (index: number) => {
    setProofFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmitProofUpload = async (e?: React.FormEvent, forceSendToProduction?: boolean) => {
    if (e) e.preventDefault();
    if (!proofTargetInvoice) return;

    if (proofFiles.length === 0) {
      showToast('error', 'Please upload at least one payment proof screenshot or receipt document (JPG, PNG, or PDF).');
      return;
    }

    if (proofAmount <= 0) {
      showToast('error', 'Payment amount must be greater than ₹0.');
      return;
    }

    const shouldSendToProd = forceSendToProduction !== undefined ? forceSendToProduction : sendToProductionImmediately;
    setIsSubmittingProof(true);

    try {
      const res = await uploadCustomerPaymentProof({
        invoiceId: proofTargetInvoice.id,
        amount: Number(proofAmount),
        paymentDate: proofDate,
        paymentMode: proofMode,
        referenceNumber: proofRef || `TXN-${Date.now().toString().slice(-6)}`,
        proofFiles: proofFiles.map((f) => JSON.stringify(f)),
        notes: `${proofType}: ${proofNotes || 'Payment proof uploaded by sales person.'}`,
        uploadedBy: activeRole === 'ADMIN' ? 'Administrator' : 'Sales Person',
        sendToProductionImmediately: shouldSendToProd,
      });

      if (res.success) {
        const fullAmount = proofTargetInvoice.grandTotal;
        if (shouldSendToProd) {
          showToast(
            'success',
            `✓ Payment proof saved in database! Payment status marked as "Paid" (₹${fullAmount.toLocaleString('en-IN')}) & sent to Production successfully!`
          );
        } else {
          showToast(
            'success',
            `✓ Payment proof saved in database! Payment status marked as "Paid" (₹${fullAmount.toLocaleString('en-IN')}). Proof option removed.`
          );
        }

        if (selectedInvoice && selectedInvoice.id === proofTargetInvoice.id) {
          setSelectedInvoice((prev) =>
            prev
              ? {
                  ...prev,
                  paidAmount: fullAmount,
                  outstandingAmount: 0,
                  paymentStatus: 'Paid',
                  invoiceStatus: 'Payment Completed',
                  paymentProofFiles: proofFiles.map((f) => JSON.stringify(f)),
                  paymentProofUploadedBy: activeRole === 'ADMIN' ? 'Administrator' : 'Sales Person',
                  paymentProofUploadedDate: new Date().toISOString(),
                  ...(shouldSendToProd && { productionStatus: 'Sent to Production' }),
                }
              : null
          );
        }
        setIsUploadProofModalOpen(false);
        setProofTargetInvoice(null);
      } else {
        showToast('error', res.message || 'Failed to upload payment proof.');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Failed to save payment proof to database.');
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const parseProofFile = (item: string) => {
    try {
      if (item.startsWith('{')) {
        return JSON.parse(item);
      }
    } catch (e) {}
    const isPdf = item.includes('application/pdf') || item.toLowerCase().endsWith('.pdf');
    return {
      name: isPdf ? 'Payment_Document.pdf' : 'Payment_Screenshot.png',
      url: item,
      type: isPdf ? 'application/pdf' : 'image/png',
    };
  };

  // Handle Send Invoice to Production
  const handleSendToProduction = (inv: SalesInvoice) => {
    // Unlocked when Payment Proof is uploaded, verified, or payment completed
    const isEligible =
      inv.paymentStatus === 'Payment Proof Uploaded' ||
      inv.paymentStatus === 'Payment Verified' ||
      inv.paymentStatus === 'Payment Completed' ||
      inv.invoiceStatus === 'Payment Completed' ||
      hasInvoicePaymentRecordPaid(inv) ||
      getInvoiceProofFiles(inv).length > 0;

    if (!isEligible) {
      showToast(
        'error',
        `Production locked: Please upload payment proof first before sending to Production. Current status: "${inv.paymentStatus || 'Payment Pending'}".`
      );
      return;
    }

    const res = sendInvoiceToProduction(inv.id, activeRole === 'ADMIN' ? 'Administrator' : 'Sales Person');
    if (res.success) {
      showToast(
        'success',
        `✓ Invoice ${inv.invoiceNumber} successfully transferred to Production Team! Linked with Quote & Customer records.`
      );
      if (selectedInvoice && selectedInvoice.id === inv.id) {
        setSelectedInvoice((prev) => (prev ? { ...prev, productionStatus: 'Sent to Production' } : null));
      }
    } else {
      showToast('error', res.message || 'Failed to send invoice to production.');
    }
  };

  // Handle Send to Customer
  const handleSendToCustomer = (inv: SalesInvoice) => {
    const newStatus =
      inv.paymentStatus === 'Payment Completed' || inv.paymentStatus === 'Paid'
        ? 'Payment Completed'
        : 'Payment Pending';
    updateInvoiceStatus(inv.id, newStatus);
    showToast('success', `✓ Invoice ${inv.invoiceNumber} marked as "${newStatus}" and sent to customer.`);
    if (selectedInvoice && selectedInvoice.id === inv.id) {
      setSelectedInvoice((prev) => (prev ? { ...prev, invoiceStatus: newStatus as any } : null));
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const getPaymentBadge = (status?: string) => {
    switch (status) {
      case 'Payment Completed':
      case 'Paid':
        return 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold';
      case 'Payment Verified':
        return 'bg-blue-50 text-blue-800 border-blue-300 font-bold';
      case 'Payment Proof Uploaded':
        return 'bg-purple-50 text-purple-800 border-purple-300 font-bold';
      case 'Payment Rejected':
        return 'bg-rose-50 text-rose-800 border-rose-300 font-bold';
      case 'Payment Pending':
      case 'Pending':
      case 'Unpaid':
        return 'bg-amber-50 text-amber-800 border-amber-300 font-bold';
      case 'Partially Paid':
        return 'bg-indigo-50 text-indigo-800 border-indigo-300 font-bold';
      case 'Overdue':
        return 'bg-rose-50 text-rose-800 border-rose-300 font-bold';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300 font-semibold';
    }
  };

  const getProductionBadge = (status?: string) => {
    switch (status) {
      case 'Sent to Production':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'In Production':
        return 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse';
      case 'Production Completed':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Packing':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Packed':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Ready for Dispatch':
        return 'bg-cyan-50 text-cyan-800 border-cyan-300 font-bold';
      case 'Dispatched':
        return 'bg-teal-50 text-teal-800 border-teal-200 font-bold';
      case 'Completed':
        return 'bg-slate-100 text-slate-800 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-500 border-slate-200';
    }
  };

  return (
    <DashboardLayout roleTitle="Sales Management" roleBadge="Sales Manager" navItems={SALES_NAV}>
      <div className="space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div
            className={`fixed top-20 right-8 z-50 px-4 py-3 rounded-xl text-white font-semibold text-xs shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200 ${
              toastMessage.type === 'success'
                ? 'bg-emerald-600'
                : toastMessage.type === 'error'
                ? 'bg-rose-600'
                : 'bg-blue-600'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{toastMessage.message}</span>
          </div>
        )}

        {/* Workflow Pipeline Breadcrumb Banner */}
        {/* <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-2xl p-4 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 font-bold tracking-wide">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Full Sales to Production Pipeline:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <span className="opacity-70">1. Customer</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="opacity-70">2. Quotation</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="opacity-70">3. Follow-up</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="opacity-70">4. Customer Approval</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-white font-bold bg-white/20 px-2 py-0.5 rounded-md">5. Invoice</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-emerald-400 font-bold">6. Payment (100%)</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="text-amber-300 font-bold">7. Send to Production</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="opacity-70">8. Packing</span>
              <ChevronRight className="w-3 h-3 text-slate-500" />
              <span className="opacity-70">9. Dispatch</span>
            </div>
          </div>
        </div> */}

        {/* Salesperson Scoped View Banner */}
        {scopedSalesperson && (
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-blue-900 font-medium">
                  <strong>Personal Invoice Ledger:</strong> Displaying invoices created by or assigned to{' '}
                  <strong>{scopedSalesperson}</strong> ({filteredInvoices.length} invoices).
                </p>
                <p className="text-[11px] text-blue-600 mt-0.5">
                  General Sales Manager & Admins view all invoices across the entire sales department.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200 uppercase tracking-wider">
              Scoped Sales Rep
            </span>
          </div>
        )}

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tax Invoices & Payment Gate</h1>
            <p className="text-xs text-slate-600 mt-1 font-medium">
              Manage GST invoices generated from approved quotations, record customer payments, and unlock production upon 100% payment completion.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              onClick={handleOpenGenerateModal}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 transition shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Generate Invoice from SO
            </button>
          </div>
        </div>

        {/* Quick KPI Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Invoices</div>
            <div className="text-2xl font-black text-slate-900 mt-1">{stats.total}</div>
            <div className="text-[10px] text-slate-500 mt-1">Generated tax invoices</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs bg-emerald-50/20">
            <div className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider flex items-center justify-between">
              <span>Paid (Production Ready)</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-700 mt-1">{stats.paid}</div>
            <div className="text-[10px] text-emerald-700 font-semibold mt-1">100% Payment Received</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-amber-200 shadow-xs bg-amber-50/20">
            <div className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center justify-between">
              <span>Payment Pending</span>
              <Lock className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-700 mt-1">{stats.pendingPayment}</div>
            <div className="text-[10px] text-amber-700 font-semibold mt-1">Production Locked until paid</div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-blue-200 shadow-xs bg-blue-50/20">
            <div className="text-[11px] font-bold text-blue-800 uppercase tracking-wider flex items-center justify-between">
              <span>Sent to Production</span>
              <Factory className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-blue-700 mt-1">{stats.sentToProduction}</div>
            <div className="text-[10px] text-blue-700 font-semibold mt-1">Active in Production</div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Invoice #, Customer, CUS-101, QT-101..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                <Calendar className="w-3.5 h-3.5 text-slate-500" /> Date:
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                title="From Invoice Date"
              />
              <span className="text-slate-400 text-xs font-medium">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                title="To Invoice Date"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                <Filter className="w-3.5 h-3.5 text-slate-500" /> Payment:
              </div>
              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              >
                <option value="ALL">All Payments</option>
                <option value="Paid">Paid (100%)</option>
                <option value="Partially Paid">Partially Paid</option>
                <option value="Unpaid">Unpaid</option>
                <option value="Overdue">Overdue</option>
              </select>

              <div className="flex items-center gap-1.5 text-slate-600 font-semibold ml-1">
                <Factory className="w-3.5 h-3.5 text-slate-500" /> Production:
              </div>
              <select
                value={productionFilter}
                onChange={(e) => setProductionFilter(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
              >
                <option value="ALL">All Stages</option>
                <option value="Not Sent">Not Sent</option>
                <option value="Sent to Production">Sent to Production</option>
                <option value="In Production">In Production</option>
                <option value="Production Completed">Production Completed</option>
                <option value="Packing">Packing</option>
                <option value="Packed">Packed</option>
                <option value="Ready for Dispatch">Ready for Dispatch</option>
                <option value="Dispatched">Dispatched</option>
                <option value="Completed">Completed</option>
              </select>

              {(startDate || endDate || cityFilter !== 'ALL' || paymentFilter !== 'ALL' || productionFilter !== 'ALL' || searchQuery) && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setCityFilter('ALL');
                    setPaymentFilter('ALL');
                    setProductionFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                  title="Clear all filters"
                >
                  <X className="w-3.5 h-3.5" /> Clear Filters
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-500 font-medium ml-auto">
              Showing <strong className="text-slate-800">{filteredInvoices.length}</strong> of {invoices.length} invoices
            </div>
          </div>
        </div>

        {/* Invoices Table */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="table-fixed w-full min-w-[1020px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-bold text-[11px]">
                  <th className="py-3 px-3 w-[9%]">Invoice #</th>
                  <th className="py-3 px-2 w-[8%]">Date</th>
                  <th className="py-3 px-3 w-[14%]">Customer</th>
                  <th className="py-3 px-2 w-[8%]">Quotation Ref</th>
                  <th className="py-3 px-2.5 text-right w-[9%]">Grand Total</th>
                  <th className="py-3 px-2.5 text-right text-emerald-700 w-[7%]">Paid</th>
                  <th className="py-3 px-2.5 text-right text-rose-700 w-[7%]">Pending</th>
                  <th className="py-3 px-2 text-center w-[11%]">Payment Status</th>
                  <th className="py-3 px-2 text-center w-[13%]">Production</th>
                  <th className="py-3 px-2.5 text-center w-[14%]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => {
                  const linkedOrder = getLinkedOrder(inv);
                  // Production eligibility: Unlocked when Payment Proof is Uploaded, Verified, or Completed
                  const proofList = getInvoiceProofFiles(inv);
                  const isPaymentCompleted =
                    inv.paymentStatus === 'Payment Completed' ||
                    inv.paymentStatus === 'Paid' ||
                    inv.paymentStatus === 'PAID' ||
                    inv.invoiceStatus === 'Payment Completed' ||
                    hasInvoicePaymentRecordPaid(inv);

                  const hasProofOrPaid =
                    isPaymentCompleted ||
                    inv.paymentStatus === 'Payment Proof Uploaded' ||
                    inv.paymentStatus === 'Payment Verified' ||
                    proofList.length > 0;

                  const prodStatus = getEffectiveProductionStatus(inv, linkedOrder);

                  const isSentToProd = PRODUCTION_STAGES.includes(prodStatus);

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-2.5 px-3 align-middle truncate">
                        <div className="font-mono text-blue-700 font-extrabold text-[11px] truncate">{inv.invoiceNumber}</div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 font-medium text-[11px] whitespace-nowrap align-middle truncate">
                        {inv.invoiceDate}
                      </td>
                      <td className="py-2.5 px-3 align-middle truncate min-w-0">
                        <div className="font-bold text-slate-900 text-xs truncate" title={inv.customerName}>{inv.customerName}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="font-mono text-[9px] text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-200 font-semibold truncate">
                            {inv.customerNumber || 'CUS-101'}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 font-mono text-slate-600 font-semibold text-[11px] truncate align-middle">
                        {inv.quotationNumber || inv.salesOrderNumber || '—'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-black text-slate-900 font-mono text-xs whitespace-nowrap align-middle">
                        ₹{inv.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-bold text-emerald-700 font-mono text-xs whitespace-nowrap align-middle">
                        ₹{(hasProofOrPaid ? inv.grandTotal : inv.paidAmount).toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                      </td>
                      <td className={`py-2.5 px-2.5 text-right font-bold font-mono text-xs whitespace-nowrap align-middle ${(hasProofOrPaid ? 0 : inv.outstandingAmount) > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
                        ₹{(hasProofOrPaid ? 0 : inv.outstandingAmount).toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                      </td>
                      <td className="py-2.5 px-2 text-center align-middle">
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap border ${getPaymentBadge(
                              hasProofOrPaid ? 'Paid' : (inv.paymentStatus || 'Payment Pending')
                            )}`}
                          >
                            {hasProofOrPaid ? 'Paid' : (inv.paymentStatus || 'Pending')}
                          </span>
                          {proofList.length > 0 && (
                            <div className="flex items-center justify-center gap-1 text-[8.5px] text-emerald-700 font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                              <span>Proof Attached</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center align-middle">
                        <span
                          className={`inline-block max-w-full px-2 py-0.5 rounded-full text-[9px] font-bold leading-tight text-center border ${getProductionBadge(
                            prodStatus
                          )}`}
                          title={prodStatus}
                        >
                          {prodStatus}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-center align-middle">
                        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                          {/* One-time payment proof upload: hidden once uploaded, paid, or sent to production */}
                          {isSentToProd ? (
                            <span
                              className="px-1.5 py-0.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                              title="Transferred to Production Team"
                            >
                              <Check className="w-2.5 h-2.5 text-blue-600 shrink-0" />
                              <span>In Prod</span>
                            </span>
                          ) : hasProofOrPaid ? (
                            <button
                              onClick={() => handleSendToProduction(inv)}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-2xs inline-flex items-center gap-1 cursor-pointer transition shrink-0"
                              title="Payment proof uploaded! Click to send Invoice to Production"
                            >
                              <Factory className="w-3 h-3 shrink-0" />
                              <span>To Prod</span>
                            </button>
                          ) : (
                            <button
                              onClick={() => handleOpenUploadProofModal(inv)}
                              className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-[10px] shadow-2xs inline-flex items-center gap-1 cursor-pointer transition shrink-0"
                              title="Upload Customer Payment Proof / Screenshot"
                            >
                              <UploadCloud className="w-3 h-3 shrink-0" />
                              <span>Proof</span>
                            </button>
                          )}

                          {/* Send via WhatsApp / Email */}
                          <button
                            type="button"
                            onClick={() => handleOpenSendInvoiceModal(inv, 'whatsapp')}
                            className="p-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition cursor-pointer shrink-0"
                            title="Send Invoice via WhatsApp / Email (PDF format)"
                          >
                            <Share2 className="w-3 h-3" />
                          </button>

                          {/* Quick Download / Print PDF (only after payment proof is uploaded) */}
                          {(proofList.length > 0 || hasProofOrPaid) && (
                            <button
                              type="button"
                              onClick={() => handleQuickDownloadPdf(inv)}
                              className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer shrink-0"
                              title="Save / Download as PDF"
                            >
                              <Download className="w-3 h-3 text-slate-600" />
                            </button>
                          )}

                          <button
                            onClick={() => handleOpenViewModal(inv)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 font-bold text-[10px] inline-flex items-center gap-1 transition cursor-pointer shrink-0"
                            title="View full tax invoice and payment proof details"
                          >
                            <Eye className="w-3 h-3 shrink-0" />
                            <span>View</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredInvoices.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-12 text-center text-slate-500 text-xs font-medium">
                      No tax invoices matching current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* QUICK RECORD PAYMENT MODAL */}
        {isPaymentModalOpen && paymentTargetInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    <DollarSign className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Record Customer Payment</h3>
                    <p className="text-[10px] text-slate-500">Invoice: {paymentTargetInvoice.invoiceNumber} • {paymentTargetInvoice.customerName}</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSavePayment} className="p-4 space-y-3 text-xs">
                {/* Invoice & Outstanding Balance Card */}
                <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-blue-900 font-bold text-xs">
                    <span>Invoice: {paymentTargetInvoice.invoiceNumber}</span>
                    <span className="font-mono">Total: ₹{paymentTargetInvoice.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="text-slate-600 flex items-center justify-between text-[11px]">
                    <span>Customer: <strong>{paymentTargetInvoice.customerName}</strong></span>
                    <span>Paid: ₹{paymentTargetInvoice.paidAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-blue-200 text-rose-600 font-bold text-xs">
                    <span>Pending Amount:</span>
                    <span className="font-mono">₹{paymentTargetInvoice.outstandingAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Amount (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min="1"
                      max={paymentTargetInvoice.outstandingAmount}
                      value={payAmount}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col justify-end">
                    <button
                      type="button"
                      onClick={() => setPayAmount(paymentTargetInvoice.outstandingAmount)}
                      className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold cursor-pointer transition text-center"
                    >
                      Pay Full (₹{paymentTargetInvoice.outstandingAmount.toLocaleString('en-IN')})
                    </button>
                  </div>
                </div>

                {/* Live balance calculation preview */}
                <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500 font-medium">Remaining after payment:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{Math.max(0, paymentTargetInvoice.outstandingAmount - payAmount).toLocaleString('en-IN')}
                    {paymentTargetInvoice.outstandingAmount - payAmount <= 0 && (
                      <span className="ml-1 text-emerald-600 font-bold">✓ Paid</span>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Payment Date</label>
                    <input
                      type="date"
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Payment Method</label>
                    <select
                      value={payMode}
                      onChange={(e) => setPayMode(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none font-medium"
                    >
                      <option value="Bank Transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
                      <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                      <option value="Cash">Cash</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Reference / UTR / Cheque Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. UTR1029384756 or Cheque #987654"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Payment Notes</label>
                  <input
                    type="text"
                    placeholder="Remarks or payment notes..."
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsPaymentModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-xs cursor-pointer flex items-center gap-1.5 transition"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm Payment</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* GENERATE INVOICE FROM SO MODAL */}
        {isGenerateModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsGenerateModalOpen(false);
            }}
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/80">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" /> Generate Tax Invoice from Order
                </h3>
                <button
                  type="button"
                  onClick={() => setIsGenerateModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
                  title="Close Form"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleGenerateInvoice} className="p-6 space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Invoice Number <span className="text-slate-400 font-normal">(Auto-generated)</span>
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={generateEntityCode('INVOICE')}
                    className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-blue-700 font-mono focus:outline-none cursor-not-allowed opacity-90 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Select Confirmed Sales Order *</label>
                  <SearchableSelect
                    value={selectedSoId}
                    onChange={(id) => setSelectedSoId(id)}
                    placeholder="Search sales order by #, customer..."
                    options={salesOrders.map((so) => ({
                      id: so.id,
                      label: `${so.orderNumber} - ${so.customerName}`,
                      badge: `₹${so.grandTotal.toLocaleString('en-IN')}`,
                    }))}
                  />
                </div>

                <div className="p-3.5 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900 space-y-1 font-medium">
                  <div>* Auto-calculates Subtotal, 18% GST Tax Amount, and Grand Total.</div>
                  <div>* Links directly to Customer Account receivables ledger.</div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setIsGenerateModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 shadow-sm transition cursor-pointer"
                  >
                    Generate Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* PRINTABLE GST INVOICE MODAL + PRODUCTION TRACKING */}
        {isViewModalOpen && selectedInvoice && (() => {
          const liveSelectedInvoice =
            invoices.find(
              (i) =>
                i.id === selectedInvoice.id ||
                (selectedInvoice.invoiceNumber && i.invoiceNumber === selectedInvoice.invoiceNumber)
            ) || selectedInvoice;
          const modalProofFiles = getInvoiceProofFiles(liveSelectedInvoice);
          const linkedOrder = getLinkedOrder(liveSelectedInvoice);
          const isPaymentCompleted =
            liveSelectedInvoice.paymentStatus === 'Payment Completed' ||
            liveSelectedInvoice.paymentStatus === 'Paid' ||
            liveSelectedInvoice.paymentStatus === 'PAID' ||
            liveSelectedInvoice.invoiceStatus === 'Payment Completed' ||
            hasInvoicePaymentRecordPaid(liveSelectedInvoice);

          const hasProofOrPaid =
            isPaymentCompleted ||
            liveSelectedInvoice.paymentStatus === 'Payment Proof Uploaded' ||
            liveSelectedInvoice.paymentStatus === 'Payment Verified' ||
            modalProofFiles.length > 0;

          const prodStatus = getEffectiveProductionStatus(selectedInvoice, linkedOrder);

          const isSentToProd = PRODUCTION_STAGES.includes(prodStatus);

          const imagesToShow = selectedInvoice.packedImages || linkedOrder?.packedImages || [];
          const packNotes = selectedInvoice.packingNotes || linkedOrder?.packingNotes;
          const prodNotes = selectedInvoice.productionNotes || linkedOrder?.productionNotes;
          const sNum = selectedInvoice.serialNumber || linkedOrder?.serialNumber;
          const bNum = selectedInvoice.batchNumber || linkedOrder?.batchNumber;
          const wPeriod = selectedInvoice.warrantyPeriod || linkedOrder?.warrantyPeriod || '1 Year';

          const cust = customers.find(
            (c) =>
              c.id === selectedInvoice.customerId ||
              c.name === selectedInvoice.customerName ||
              c.companyName === selectedInvoice.customerName
          );
          const linkedQuote = quotations.find(
            (q) =>
              q.id === selectedInvoice.quotationId ||
              q.quotationNumber === selectedInvoice.quotationNumber
          );

          // Consignee and Buyer Details
          const companyTitle = 'SUNYASH MULTI TRADING PVT LTD 26-27';
          const consigneeName =
            cust?.companyName ||
            cust?.name ||
            selectedInvoice.customerName ||
            'NA';
          const buyerAddress =
            selectedInvoice.billingAddress ||
            linkedQuote?.billingAddress ||
            cust?.billingAddress ||
            cust?.address ||
            'NA';
          const buyerCity: string =
            selectedInvoice.billingCity?.trim() ||
            linkedQuote?.billingCity?.trim() ||
            cust?.billingCity?.trim() ||
            cust?.city?.trim() ||
            '';
          const buyerPincode: string =
            selectedInvoice.billingPincode?.trim() ||
            linkedQuote?.billingPincode?.trim() ||
            cust?.billingPincode?.trim() ||
            cust?.pincode?.trim() ||
            '';
          const buyerState: string =
            selectedInvoice.billingState?.trim() ||
            linkedQuote?.billingState?.trim() ||
            cust?.billingState?.trim() ||
            cust?.state?.trim() ||
            '';
          const consigneeAddress =
            selectedInvoice.shippingAddress ||
            linkedQuote?.shippingAddress ||
            cust?.shippingAddress ||
            buyerAddress;
          const consigneeCity: string =
            selectedInvoice.shippingCity?.trim() ||
            linkedQuote?.shippingCity?.trim() ||
            cust?.shippingCity?.trim() ||
            buyerCity;
          const consigneePincode: string =
            selectedInvoice.shippingPincode?.trim() ||
            linkedQuote?.shippingPincode?.trim() ||
            cust?.shippingPincode?.trim() ||
            buyerPincode;
          const consigneeState: string =
            selectedInvoice.shippingState?.trim() ||
            linkedQuote?.shippingState?.trim() ||
            cust?.shippingState?.trim() ||
            buyerState;
          const consigneeGstin =
            selectedInvoice.gstNumber?.trim() ||
            cust?.gstin?.trim() ||
            cust?.gstNumber?.trim() ||
            'NA';

          let consigneeStateCode = 'NA';
          if (
            consigneeGstin !== 'NA' &&
            consigneeGstin.length >= 2 &&
            !isNaN(Number(consigneeGstin.slice(0, 2)))
          ) {
            consigneeStateCode = consigneeGstin.slice(0, 2);
          } else if (consigneeState && consigneeState !== 'NA') {
            consigneeStateCode = INDIAN_STATE_CODES[consigneeState.toUpperCase().trim()] || 'NA';
          }

          let buyerStateCode = 'NA';
          if (
            consigneeGstin !== 'NA' &&
            consigneeGstin.length >= 2 &&
            !isNaN(Number(consigneeGstin.slice(0, 2)))
          ) {
            buyerStateCode = consigneeGstin.slice(0, 2);
          } else if (buyerState && buyerState !== 'NA') {
            buyerStateCode = INDIAN_STATE_CODES[buyerState.toUpperCase().trim()] || 'NA';
          }

          const buyerName = consigneeName;
          const buyerGstin = consigneeGstin;
          const placeOfSupply = consigneeState;

          // SUNYASH is in Maharashtra (Code 27). If buyer is outside Maharashtra => IGST 18%
          const isInterstate = consigneeStateCode !== '27';

          // Items breakdown
          const rawItems =
            selectedInvoice.items && Array.isArray(selectedInvoice.items) && selectedInvoice.items.length > 0
              ? selectedInvoice.items
              : linkedOrder?.items && linkedOrder.items.length > 0
              ? linkedOrder.items.map((i) => ({
                  productName: i.productName,
                  sku: i.sku || 'SKU-01',
                  quantity: i.quantity,
                  rate: i.sellingPrice || i.unitPrice || 0,
                  subtotal: i.totalPrice,
                  hsn: '85369090',
                }))
              : [
                  {
                    productName: 'BOSCH OBD-II Male to DB 26 Female Cable(Universal Cable)',
                    sku: 'BOSCH-CBL-01',
                    quantity: 6,
                    rate: 2459.18,
                    subtotal: 14755.08,
                    hsn: '85369090',
                  },
                ];

          const invoiceItems = rawItems.map((item) => {
            const qty = Number(item.quantity) || 1;
            const rate = Number(item.rate) || 0;
            const sub = Number(item.subtotal || (item as any).total || qty * rate);
            return {
              ...item,
              quantity: qty,
              rate,
              subtotal: sub,
              hsn: (item as any).hsn || '85369090',
            };
          });

          const totalQty = invoiceItems.reduce((acc, it) => acc + it.quantity, 0);
          const goodsTaxable = invoiceItems.reduce((acc, it) => acc + it.subtotal, 0);

          // Freight charges
          const freightAmount = Number(
            (selectedInvoice as any).freightCharges ??
            linkedQuote?.freightCharges ??
            (selectedInvoice.subtotal > goodsTaxable ? selectedInvoice.subtotal - goodsTaxable : 0)
          );

          const totalTaxable = goodsTaxable + freightAmount;

          // Tax amounts
          const goodsIgst = isInterstate ? Math.round(goodsTaxable * 0.18 * 100) / 100 : 0;
          const goodsCgst = !isInterstate ? Math.round(goodsTaxable * 0.09 * 100) / 100 : 0;
          const goodsSgst = !isInterstate ? Math.round(goodsTaxable * 0.09 * 100) / 100 : 0;
          const goodsTotalTax = isInterstate ? goodsIgst : goodsCgst + goodsSgst;

          const freightIgst = freightAmount > 0 && isInterstate ? Math.round(freightAmount * 0.18 * 100) / 100 : 0;
          const freightCgst = freightAmount > 0 && !isInterstate ? Math.round(freightAmount * 0.09 * 100) / 100 : 0;
          const freightSgst = freightAmount > 0 && !isInterstate ? Math.round(freightAmount * 0.09 * 100) / 100 : 0;
          const freightTotalTax = isInterstate ? freightIgst : freightCgst + freightSgst;

          const totalIgst = goodsIgst + freightIgst;
          const totalCgst = goodsCgst + freightCgst;
          const totalSgst = goodsSgst + freightSgst;
          const totalTax = isInterstate ? totalIgst : totalCgst + totalSgst;

          const rawGrandTotal = totalTaxable + totalTax;
          const grandTotal = Number(selectedInvoice.grandTotal) || Math.round(rawGrandTotal);
          const roundingOff = Math.round((grandTotal - rawGrandTotal) * 100) / 100;

          const invoiceNumber = selectedInvoice.invoiceNumber || 'SUN/26-27/83';
          const invoiceDateFormatted = formatInvoiceDate(selectedInvoice.invoiceDate);
          const paymentTerms =
            (selectedInvoice as any).paymentTerms || cust?.paymentTerms || '100 % Advance';
          const quotationNumber = selectedInvoice.quotationNumber || '';
          const buyersOrderNo = selectedInvoice.salesOrderNumber || '';
          const destination = [consigneeCity, consigneeState].filter(Boolean).join(' ') || 'NA';

          const remarksStr =
            sNum || bNum
              ? `Sr.No. ${sNum || ''}${bNum ? ` / Batch: ${bNum}` : ''}`
              : selectedInvoice.notes || 'Sr.No.375/360/373/381/367/385';

          return (
            <div
              className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-hidden"
              onClick={(e) => {
                if (e.target === e.currentTarget) setIsViewModalOpen(false);
              }}
            >
              <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-5xl h-[94vh] flex flex-col text-slate-900 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                {/* Actions & Header Bar (Sticky) */}
                <div className="px-5 py-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-bold shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-extrabold text-blue-700">
                          {invoiceNumber}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getPaymentBadge(hasProofOrPaid ? 'Paid' : selectedInvoice.paymentStatus)}`}>
                          {hasProofOrPaid ? 'Paid' : (selectedInvoice.paymentStatus || 'Payment Pending')}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getProductionBadge(prodStatus)}`}>
                          {prodStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Customer: <strong className="text-slate-800">{buyerName}</strong> • Date: {invoiceDateFormatted}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSendToCustomer(selectedInvoice)}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Send to Customer</span>
                    </button>

                    {!hasProofOrPaid && !isSentToProd && (
                      <button
                        type="button"
                        onClick={() => handleOpenUploadProofModal(selectedInvoice)}
                        className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                      >
                        <UploadCloud className="w-3.5 h-3.5" />
                        <span>Upload Proof</span>
                      </button>
                    )}

                    {hasProofOrPaid && !isSentToProd && (
                      <button
                        type="button"
                        onClick={() => handleSendToProduction(selectedInvoice)}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                      >
                        <Factory className="w-3.5 h-3.5" />
                        <span>Send to Production</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenSendInvoiceModal(selectedInvoice, 'whatsapp')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                      title="Send Invoice via WhatsApp"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-white" />
                      <span>WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenSendInvoiceModal(selectedInvoice, 'email')}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                      title="Send Invoice via Email"
                    >
                      <Mail className="w-3.5 h-3.5 text-white" />
                      <span>Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePrint}
                      className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print / PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsViewModalOpen(false)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer ml-1"
                      title="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* View Mode Navigation Tabs (Sticky) */}
                <div className="px-5 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0 print:hidden">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <button
                      type="button"
                      onClick={() => setActiveViewTab('invoice')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        activeViewTab === 'invoice'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Tax Invoice (GST)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveViewTab('proof')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        activeViewTab === 'proof'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Payment Proof ({modalProofFiles.length})</span>
                    </button>
                    {isSentToProd && (
                      <button
                        type="button"
                        onClick={() => setActiveViewTab('production')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                          activeViewTab === 'production'
                            ? 'bg-blue-600 text-white shadow-2xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                        }`}
                      >
                        <Factory className="w-3.5 h-3.5" />
                        <span>Production & Packing</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveViewTab('all')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        activeViewTab === 'all'
                          ? 'bg-blue-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Full View</span>
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-500 font-mono hidden md:block">
                    Grand Total: <strong className="text-slate-900 font-bold">₹{grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
                  </div>
                </div>

                {/* Scrollable View Area */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100/70 space-y-6 print:p-0 print:bg-white print:overflow-visible">
                  {(activeViewTab === 'invoice' || activeViewTab === 'all') && (
                    <div className="space-y-4">
                      {/* PRINTABLE PAPER DOCUMENT */}
                      <div className="bg-white text-black font-sans border-2 border-black max-w-[820px] w-full mx-auto text-[11px] leading-tight shadow-md print:shadow-none print:border-black print:max-w-none print:m-0">
                        {/* TITLE: Tax Invoice */}
                        <div className="text-center font-bold text-sm py-1.5 border-b border-black tracking-wide">
                          Tax Invoice
                        </div>

                        {/* TOP SECTION: 50% / 50% split */}
                        <div className="grid grid-cols-2 border-b border-black divide-x divide-black">
                          {/* LEFT COLUMN: Seller, Consignee, Buyer */}
                          <div className="flex flex-col divide-y divide-black">
                            {/* Seller Company */}
                            <div className="p-2 space-y-0.5">
                              <div className="font-bold text-[12px]">{companyTitle}</div>
                              <div>B-5, 3rd Floor ,Devyani Height,Near Fortune</div>
                              <div>Building Kaspate Wasti Wakad Pune-411057</div>
                              <div>Contact:-9503009988</div>
                              <div>GSTIN/UIN: 27AAXCS4923Q1Z8</div>
                              <div>State Name : Maharashtra, Code : 27</div>
                            </div>

                            {/* Consignee (Ship to) */}
                            <div className="p-2 space-y-0.5">
                              <div className="text-[10px] text-slate-700 font-medium">Consignee (Ship to)</div>
                              <div className="font-bold text-[11px]">{consigneeName}</div>
                              <div>{consigneeAddress}</div>
                              {(consigneeCity || consigneePincode) && (
                                <div>{[consigneeCity, consigneePincode].filter(Boolean).join(' - ')}</div>
                              )}
                              {consigneeState && <div>{consigneeState}</div>}
                              <div className="flex">
                                <span className="w-24">GSTIN/UIN</span>
                                <span>: {consigneeGstin}</span>
                              </div>
                              <div className="flex">
                                <span className="w-24">State Name</span>
                                <span>
                                  : {consigneeState || consigneeStateCode !== 'NA' ? `${consigneeState || 'NA'}, Code : ${consigneeStateCode}` : 'NA'}
                                </span>
                              </div>
                            </div>

                            {/* Buyer (Bill to) */}
                            <div className="p-2 space-y-0.5">
                              <div className="text-[10px] text-slate-700 font-medium">Buyer (Bill to)</div>
                              <div className="font-bold text-[11px]">{buyerName}</div>
                              <div>{buyerAddress}</div>
                              {(buyerCity || buyerPincode) && (
                                <div>{[buyerCity, buyerPincode].filter(Boolean).join(' - ')}</div>
                              )}
                              {buyerState && <div>{buyerState}</div>}
                              <div className="flex">
                                <span className="w-24">GSTIN/UIN</span>
                                <span>: {buyerGstin}</span>
                              </div>
                              <div className="flex">
                                <span className="w-24">State Name</span>
                                <span>
                                  : {buyerState || buyerStateCode !== 'NA' ? `${buyerState || 'NA'}, Code : ${buyerStateCode}` : 'NA'}
                                </span>
                              </div>
                              <div className="flex">
                                <span className="w-24">Place of Supply</span>
                                <span>: {placeOfSupply || 'NA'}</span>
                              </div>
                            </div>
                          </div>

                          {/* RIGHT COLUMN: 7-Row Grid */}
                          <div className="flex flex-col divide-y divide-black text-[11px]">
                            {/* Row 1 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[38px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Invoice No.</div>
                                <div className="font-bold">{invoiceNumber}</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Dated</div>
                                <div className="font-bold">{invoiceDateFormatted}</div>
                              </div>
                            </div>

                            {/* Row 2 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[34px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Delivery Note</div>
                                <div>{(selectedInvoice as any).deliveryNote || ''}</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Mode/Terms of Payment</div>
                                <div className="font-bold">{paymentTerms}</div>
                              </div>
                            </div>

                            {/* Row 3 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[34px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Reference No. & Date.</div>
                                <div>{(selectedInvoice as any).referenceNo || ''}</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Other References</div>
                                <div>{quotationNumber || (selectedInvoice as any).otherReferences || ''}</div>
                              </div>
                            </div>

                            {/* Row 4 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[34px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Buyer’s Order No.</div>
                                <div className="font-bold">{buyersOrderNo}</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Dated</div>
                                <div>{invoiceDateFormatted}</div>
                              </div>
                            </div>

                            {/* Row 5 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[34px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Dispatch Doc No.</div>
                                <div>{(selectedInvoice as any).dispatchDocNo || linkedOrder?.trackingNumber || ''}</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Delivery Note Date</div>
                                <div>{(selectedInvoice as any).deliveryNoteDate || ''}</div>
                              </div>
                            </div>

                            {/* Row 6 */}
                            <div className="grid grid-cols-2 divide-x divide-black min-h-[34px]">
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Dispatched through</div>
                                <div className="font-bold">Courier</div>
                              </div>
                              <div className="p-1.5">
                                <div className="text-[10px] text-slate-700">Destination</div>
                                <div className="font-bold">{destination}</div>
                              </div>
                            </div>

                            {/* Row 7 */}
                            <div className="p-1.5 min-h-[44px]">
                              <div className="text-[10px] text-slate-700">Terms of Delivery</div>
                              <div>{(selectedInvoice as any).termsOfDelivery || 'Ex Works : Sunyash Multi Trading'}</div>
                            </div>
                          </div>
                        </div>

                        {/* ITEMS TABLE */}
                        <div className="border-b border-black">
                          <table className="w-full border-collapse text-[11px]">
                            <thead>
                              <tr className="border-b border-black text-center font-bold">
                                <th className="p-1.5 w-10 border-r border-black">Sl<br/>No.</th>
                                <th className="p-1.5 w-24 border-r border-black text-left">Marks & Nos./<br/>Container No.</th>
                                <th className="p-1.5 border-r border-black text-center">Description of<br/>Goods and Services</th>
                                <th className="p-1.5 w-20 border-r border-black">HSN/SAC</th>
                                <th className="p-1.5 w-16 border-r border-black text-right">Quantity</th>
                                <th className="p-1.5 w-20 border-r border-black text-right">Rate</th>
                                <th className="p-1.5 w-12 border-r border-black text-center">per</th>
                                <th className="p-1.5 w-24 text-right pr-2">Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {/* Products */}
                              {invoiceItems.map((item, idx) => (
                                <tr key={idx} className="align-top">
                                  <td className="p-1.5 text-center border-r border-black">{idx + 1}</td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black font-bold">
                                    {item.productName}
                                  </td>
                                  <td className="p-1.5 text-center border-r border-black font-mono">
                                    {item.hsn || '85369090'}
                                  </td>
                                  <td className="p-1.5 text-right border-r border-black font-bold">
                                    {item.quantity} PCS
                                  </td>
                                  <td className="p-1.5 text-right border-r border-black">
                                    {item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  <td className="p-1.5 text-center border-r border-black">
                                    PCS
                                  </td>
                                  <td className="p-1.5 text-right font-bold pr-2">
                                    {item.subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              ))}

                              {/* Freight Charges Row */}
                              {freightAmount > 0 && (
                                <tr className="align-top">
                                  <td className="p-1.5 text-center border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black text-right font-bold italic pr-6">
                                    Freight Charges
                                  </td>
                                  <td className="p-1.5 text-center border-r border-black font-mono">996812</td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 text-right font-bold pr-2">
                                    {freightAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              )}

                              {/* Taxes Rows */}
                              {isInterstate ? (
                                <tr className="align-top">
                                  <td className="p-1.5 text-center border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black text-right font-bold italic pr-6">
                                    OUTPUT IGST@18%
                                  </td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 border-r border-black"></td>
                                  <td className="p-1.5 text-right font-bold pr-2">
                                    {totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              ) : (
                                <>
                                  <tr className="align-top">
                                    <td className="p-1.5 text-center border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black text-right font-bold italic pr-6">
                                      OUTPUT CGST@9%
                                    </td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 text-right font-bold pr-2">
                                      {totalCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </td>
                                  </tr>
                                  <tr className="align-top">
                                    <td className="p-1.5 text-center border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black text-right font-bold italic pr-6">
                                      OUTPUT SGST@9%
                                    </td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 border-r border-black"></td>
                                    <td className="p-1.5 text-right font-bold pr-2">
                                      {totalSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </td>
                                  </tr>
                                </>
                              )}

                              {/* Rounding Off */}
                              <tr className="align-top">
                                <td className="p-1.5 text-center border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black text-right font-bold italic pr-6">
                                  Rounding Off
                                </td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 text-right font-bold pr-2">
                                  {roundingOff.toFixed(2)}
                                </td>
                              </tr>

                              {/* Table spacer row for authentic presentation */}
                              <tr className="h-10">
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td className="border-r border-black"></td>
                                <td></td>
                              </tr>

                              {/* Total Row */}
                              <tr className="border-t border-black font-bold">
                                <td className="p-1.5 text-center border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black text-right pr-6">Total</td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 text-right border-r border-black">{totalQty} PCS</td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 border-r border-black"></td>
                                <td className="p-1.5 text-right font-bold text-sm pr-2">
                                  ₹ {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        {/* Amount Chargeable (in words) */}
                        <div className="p-2 border-b border-black flex justify-between items-center text-[11px]">
                          <div>
                            <div className="text-[10px] text-slate-700 font-medium">Amount Chargeable (in words)</div>
                            <div className="font-bold text-[12px]">{numberToIndianWords(grandTotal)}</div>
                          </div>
                          <div className="font-bold text-[11px]">E. & O.E</div>
                        </div>

                        {/* TAX BREAKDOWN & SCAN TO PAY */}
                        <div className="grid grid-cols-12 border-b border-black">
                          {/* Scan to pay (3 cols) */}
                          <div className="col-span-3 p-2 border-r border-black flex flex-col items-center justify-center text-center">
                            <div className="text-[10px] text-slate-700 font-medium mb-1">Scan to pay</div>
                            <img
                              src="/sunyash-upi-qr.png"
                              alt="Scan to pay UPI"
                              className="w-24 h-24 object-contain border border-slate-300 p-0.5 bg-white shadow-2xs"
                            />
                          </div>

                          {/* HSN/SAC Tax Table (9 cols) */}
                          <div className="col-span-9">
                            <table className="w-full border-collapse text-[10px]">
                              <thead>
                                <tr className="border-b border-black text-center font-bold">
                                  <th className="p-1 border-r border-black" rowSpan={2}>HSN/SAC</th>
                                  <th className="p-1 border-r border-black" rowSpan={2}>Taxable<br/>Value</th>
                                  {isInterstate ? (
                                    <th className="p-1 border-r border-black" colSpan={2}>IGST</th>
                                  ) : (
                                    <>
                                      <th className="p-1 border-r border-black" colSpan={2}>Central Tax</th>
                                      <th className="p-1 border-r border-black" colSpan={2}>State Tax</th>
                                    </>
                                  )}
                                  <th className="p-1" rowSpan={2}>Total<br/>Tax Amount</th>
                                </tr>
                                <tr className="border-b border-black text-center font-bold">
                                  {isInterstate ? (
                                    <>
                                      <th className="p-0.5 border-r border-black w-12">Rate</th>
                                      <th className="p-0.5 border-r border-black text-right pr-1">Amount</th>
                                    </>
                                  ) : (
                                    <>
                                      <th className="p-0.5 border-r border-black w-10">Rate</th>
                                      <th className="p-0.5 border-r border-black text-right pr-1">Amount</th>
                                      <th className="p-0.5 border-r border-black w-10">Rate</th>
                                      <th className="p-0.5 border-r border-black text-right pr-1">Amount</th>
                                    </>
                                  )}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-black/30">
                                {/* Goods Row */}
                                <tr>
                                  <td className="p-1 text-center border-r border-black font-mono">85369090</td>
                                  <td className="p-1 text-right border-r border-black font-mono">
                                    {goodsTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  {isInterstate ? (
                                    <>
                                      <td className="p-1 text-center border-r border-black">18%</td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {goodsIgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="p-1 text-center border-r border-black">9%</td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {goodsCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                      <td className="p-1 text-center border-r border-black">9%</td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {goodsSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </>
                                  )}
                                  <td className="p-1 text-right font-mono pr-1">
                                    {goodsTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>

                                {/* Freight Row */}
                                {freightAmount > 0 && (
                                  <tr>
                                    <td className="p-1 text-center border-r border-black font-mono">996812</td>
                                    <td className="p-1 text-right border-r border-black font-mono">
                                      {freightAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </td>
                                    {isInterstate ? (
                                      <>
                                        <td className="p-1 text-center border-r border-black">18%</td>
                                        <td className="p-1 text-right border-r border-black font-mono">
                                          {freightIgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                      </>
                                    ) : (
                                      <>
                                        <td className="p-1 text-center border-r border-black">9%</td>
                                        <td className="p-1 text-right border-r border-black font-mono">
                                          {freightCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td className="p-1 text-center border-r border-black">9%</td>
                                        <td className="p-1 text-right border-r border-black font-mono">
                                          {freightSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                      </>
                                    )}
                                    <td className="p-1 text-right font-mono pr-1">
                                      {freightTotalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </td>
                                  </tr>
                                )}

                                {/* Total Row */}
                                <tr className="border-t border-black font-bold">
                                  <td className="p-1 text-center border-r border-black">Total</td>
                                  <td className="p-1 text-right border-r border-black font-mono">
                                    {totalTaxable.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                  {isInterstate ? (
                                    <>
                                      <td className="p-1 border-r border-black"></td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </>
                                  ) : (
                                    <>
                                      <td className="p-1 border-r border-black"></td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {totalCgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                      <td className="p-1 border-r border-black"></td>
                                      <td className="p-1 text-right border-r border-black font-mono">
                                        {totalSgst.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                      </td>
                                    </>
                                  )}
                                  <td className="p-1 text-right font-mono pr-1">
                                    {totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Tax Amount (in words) */}
                        <div className="p-2 border-b border-black text-[11px]">
                          <span>Tax Amount (in words) : </span>
                          <span className="font-bold">{numberToIndianWords(totalTax)}</span>
                        </div>

                        {/* Remarks and Signatory */}
                        <div className="grid grid-cols-2 divide-x divide-black min-h-[95px]">
                          {/* Left: Remarks */}
                          <div className="p-2 space-y-1">
                            <div className="text-[10px] text-slate-700 font-medium">Remarks:</div>
                            <div className="font-mono text-[11px] font-medium">
                              {remarksStr}
                            </div>
                          </div>

                          {/* Right: for SUNYASH MULTI TRADING PVT LTD */}
                          <div className="p-2 flex flex-col justify-between text-right">
                            <div className="font-bold text-[11px]">for SUNYASH MULTI TRADING PVT LTD 26-27</div>
                            <div className="font-bold text-[11px] pt-8">Authorised Signatory</div>
                          </div>
                        </div>
                      </div>

                      {/* Computer Generated Footer (Centered below box) */}
                      <div className="text-center text-[10px] italic text-slate-600 font-medium print:text-black">
                        This is a Computer Generated Invoice
                      </div>
                    </div>
                  )}

                  {/* PAYMENT PROOF & VERIFICATION DETAILS SECTION (Screen Only) */}
                  {(activeViewTab === 'proof' || activeViewTab === 'all') && (
                    <div className="max-w-[820px] w-full mx-auto bg-slate-50/90 border border-slate-200 rounded-2xl p-5 space-y-4 print:hidden">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-blue-600" />
                          <h4 className="font-bold text-xs text-slate-900">
                            Customer Payment Proof & Verification Workflow
                          </h4>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentBadge(hasProofOrPaid ? 'Paid' : selectedInvoice.paymentStatus)}`}>
                            {hasProofOrPaid ? 'Paid' : (selectedInvoice.paymentStatus || 'Payment Pending')}
                          </span>
                          {!hasProofOrPaid && !isSentToProd ? (
                            <button
                              onClick={() => handleOpenUploadProofModal(selectedInvoice)}
                              className="px-3 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>Upload Payment Proof</span>
                            </button>
                          ) : (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{isSentToProd && !hasProofOrPaid ? 'View Only (Sent to Production)' : 'Proof Attached & Paid (View Only)'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Rejection Alert if rejected */}
                      {selectedInvoice.paymentStatus === 'Payment Rejected' && (
                        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-start gap-2.5 font-medium">
                          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block">Payment Proof Rejected by Admin/Authorized User</span>
                            <span>Reason: {selectedInvoice.paymentRejectionReason || 'Proof document does not match payment records.'}</span>
                            <span className="block mt-1 text-[11px] text-rose-700">Please contact customer, obtain valid payment receipt/screenshot, and click &quot;Upload / Replace Proof&quot; above.</span>
                          </div>
                        </div>
                      )}

                      {/* Verification Notes */}
                      {selectedInvoice.paymentVerificationNotes && (
                        <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900 font-medium">
                          <span className="font-bold">Verification Notes: </span>
                          <span>{selectedInvoice.paymentVerificationNotes}</span>
                        </div>
                      )}

                      {/* Uploader Meta */}
                      {(selectedInvoice.paymentProofUploadedBy || selectedInvoice.paymentProofUploadedDate) && (
                        <div className="text-[11px] text-slate-500 flex items-center gap-4 flex-wrap">
                          {selectedInvoice.paymentProofUploadedBy && (
                            <span>Uploaded By: <strong className="text-slate-800">{selectedInvoice.paymentProofUploadedBy}</strong></span>
                          )}
                          {selectedInvoice.paymentProofUploadedDate && (
                            <span>Uploaded Date: <strong className="text-slate-800">{new Date(selectedInvoice.paymentProofUploadedDate).toLocaleString()}</strong></span>
                          )}
                        </div>
                      )}

                      {/* Gallery of Uploaded Proofs */}
                      <div>
                        <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                          <span>Attached Payment Proof Documents ({modalProofFiles.length})</span>
                        </div>

                        {modalProofFiles.length > 0 ? (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {modalProofFiles.map((item, idx) => {
                              const parsed = parseProofFile(item);
                              const isPdf = parsed.type === 'application/pdf' || parsed.url.includes('application/pdf') || parsed.name.toLowerCase().endsWith('.pdf');

                              return (
                                <div
                                  key={idx}
                                  className="group relative rounded-xl border border-slate-200 bg-white p-2.5 flex flex-col justify-between hover:shadow-md transition"
                                >
                                  {isPdf ? (
                                    <div className="h-28 flex flex-col items-center justify-center bg-rose-50/50 rounded-lg border border-rose-100 p-2 text-center">
                                      <FileText className="w-8 h-8 text-rose-600 mb-1" />
                                      <span className="text-[10px] font-bold text-slate-800 truncate max-w-full" title={parsed.name}>
                                        {parsed.name}
                                      </span>
                                      <span className="text-[9px] text-rose-600 font-semibold uppercase">PDF Document</span>
                                    </div>
                                  ) : (
                                    <div
                                      onClick={() => setPreviewImageUrl(parsed.url)}
                                      className="h-28 rounded-lg overflow-hidden bg-slate-100 relative cursor-pointer"
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img src={parsed.url} alt={parsed.name} className="w-full h-full object-cover group-hover:scale-105 transition" />
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[10px] font-bold">
                                        View Image
                                      </div>
                                    </div>
                                  )}

                                  <div className="mt-2 flex items-center justify-between gap-1 pt-1 border-t border-slate-100">
                                    <span className="text-[10px] font-medium text-slate-600 truncate max-w-[100px]" title={parsed.name}>
                                      {parsed.name}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      {isPdf ? (
                                        <a
                                          href={parsed.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700"
                                          title="Open PDF in new tab"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" />
                                        </a>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setPreviewImageUrl(parsed.url)}
                                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                          title="View Proof"
                                        >
                                          <Eye className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <a
                                        href={parsed.url}
                                        download={parsed.name || `Payment_Proof_${idx + 1}`}
                                        className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700"
                                        title="Download Proof"
                                      >
                                        <Download className="w-3.5 h-3.5" />
                                      </a>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="bg-white p-4 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                            {isSentToProd
                              ? 'No payment proof attached. This invoice has already been sent to production (view only).'
                              : 'No payment proof uploaded yet. Click "Upload Payment Proof" to attach payment screenshot, bank receipt, UPI slip, or cheque document.'}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* SECTION 14: SALES PERSON PRODUCTION & PACKING TRACKING UPDATES (Screen Only) */}
                  {isSentToProd && (activeViewTab === 'production' || activeViewTab === 'all') && (
                    <div className="max-w-[820px] w-full mx-auto bg-gradient-to-br from-slate-50 to-blue-50/40 p-5 rounded-2xl border border-blue-200 space-y-4 print:hidden">
                      <div className="flex items-center justify-between border-b border-blue-100 pb-2">
                        <div className="flex items-center gap-2">
                          <Factory className="w-4 h-4 text-blue-600" />
                          <h4 className="font-bold text-xs text-slate-900">
                            Live Production & Packing Tracking (Real-Time Updates)
                          </h4>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getProductionBadge(prodStatus)}`}>
                          {prodStatus}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-500">Production Stage</div>
                          <div className="font-bold text-slate-900 mt-0.5">{prodStatus}</div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-500">Packing Status</div>
                          <div className="font-bold text-purple-700 mt-0.5">{linkedOrder?.packingStatus || 'Pending'}</div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-500">Serial & Batch</div>
                          <div className="font-mono font-bold text-blue-700 mt-0.5">
                            {sNum || bNum ? `${sNum || 'N/A'} / ${bNum || 'N/A'}` : 'To be assigned in Packing'}
                          </div>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <div className="text-[10px] uppercase font-bold text-slate-500">Warranty Coverage</div>
                          <div className="font-bold text-emerald-700 mt-0.5 flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{wPeriod}</span>
                          </div>
                        </div>
                      </div>

                      {/* Production & Packing Notes */}
                      {(prodNotes || packNotes) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          {prodNotes && (
                            <div className="bg-white p-3 rounded-xl border border-slate-200">
                              <span className="text-[10px] font-bold text-slate-500 uppercase block">Production Notes:</span>
                              <p className="text-slate-800 mt-0.5 font-medium">{prodNotes}</p>
                            </div>
                          )}
                          {packNotes && (
                            <div className="bg-white p-3 rounded-xl border border-slate-200">
                              <span className="text-[10px] font-bold text-purple-700 uppercase block">Packing Notes:</span>
                              <p className="text-slate-800 mt-0.5 font-medium">{packNotes}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Uploaded Product & Packing Images */}
                      <div>
                        <div className="text-[11px] font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                          <span>Uploaded Product & Packing Proof Images ({imagesToShow.length})</span>
                        </div>
                        {imagesToShow.length > 0 ? (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {imagesToShow.map((img, i) => (
                              <div
                                key={i}
                                onClick={() => setPreviewImageUrl(img)}
                                className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video cursor-pointer hover:shadow-md transition"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={img} alt={`Proof ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-[11px] font-bold">
                                  View Full Image
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="bg-white p-4 rounded-xl border border-dashed border-slate-300 text-center text-slate-500 text-xs">
                            No product or packing proof images uploaded yet. Production team will upload photos upon packing.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* UPLOAD PAYMENT PROOF MODAL */}
        {isUploadProofModalOpen && proofTargetInvoice && (
          <div
            className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsUploadProofModalOpen(false);
            }}
          >
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-6">
              <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/70 to-slate-50">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                    <UploadCloud className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">Upload Customer Payment Proof</h3>
                    <p className="text-[10px] text-slate-500">{proofTargetInvoice.invoiceNumber} • {proofTargetInvoice.customerName}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsUploadProofModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitProofUpload} className="p-4 space-y-3 text-xs">
                {/* Invoice summary banner */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 font-medium block">Invoice Total</span>
                    <span className="font-mono font-black text-slate-900 text-xs">₹{proofTargetInvoice.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="w-36">
                    <label className="block text-[10px] text-slate-600 font-bold mb-0.5">Paid Amount (₹) *</label>
                    <input
                      type="number"
                      step="any"
                      min={1}
                      value={proofAmount}
                      onChange={(e) => setProofAmount(Number(e.target.value))}
                      className="w-full bg-white border border-blue-300 rounded-lg px-2.5 py-1 text-xs text-slate-900 font-mono font-bold focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Proof Document Type *</label>
                    <select
                      value={proofType}
                      onChange={(e) => setProofType(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                    >
                      <option value="Payment Screenshot">Payment Screenshot</option>
                      <option value="UPI Payment Screenshot">UPI Screenshot</option>
                      <option value="Payment Receipt">Payment Receipt</option>
                      <option value="Bank Transfer Proof">Bank Transfer Proof</option>
                      <option value="Cheque/Payment Document">Cheque Copy</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Payment Method *</label>
                    <select
                      value={proofMode}
                      onChange={(e) => setProofMode(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                    >
                      <option value="UPI">UPI Payment</option>
                      <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash">Cash Receipt</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Payment Date *</label>
                    <input
                      type="date"
                      value={proofDate}
                      onChange={(e) => setProofDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* FILE UPLOAD ZONE */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    Payment Proof File * <span className="font-normal text-slate-400">(JPG, PNG, PDF)</span>
                  </label>
                  <div className="relative border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/20 rounded-xl p-3 text-center transition cursor-pointer">
                    <input
                      type="file"
                      multiple
                      accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                      onChange={handleProofFilesSelect}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <div className="flex items-center justify-center gap-2">
                      <FileUp className="w-5 h-5 text-blue-600 shrink-0" />
                      <span className="font-bold text-slate-700 text-xs">Choose or drag proof screenshot / PDF</span>
                    </div>
                  </div>

                  {/* PREVIEW OF SELECTED FILES */}
                  {proofFiles.length > 0 && (
                    <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto">
                      {proofFiles.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center gap-1.5 truncate">
                            {file.type === 'application/pdf' ? (
                              <FileText className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                            ) : (
                              <ImageIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            )}
                            <span className="truncate text-slate-800 font-medium text-[11px]" title={file.name}>
                              {file.name}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveProofFile(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="Remarks or bank notes..."
                    value={proofNotes}
                    onChange={(e) => setProofNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="p-2 rounded-lg bg-blue-50/60 border border-blue-200 text-[10px] text-blue-900 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Uploading proof sets status to &quot;Payment Proof Uploaded&quot; for verification.</span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsUploadProofModalOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload Proof</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SEND INVOICE MODAL (WhatsApp & Email with PDF instructions) */}
        {isSendModalOpen && sendTargetInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white ${sendChannel === 'whatsapp' ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                    {sendChannel === 'whatsapp' ? <MessageSquare className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Send Tax Invoice {sendTargetInvoice.invoiceNumber}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Recipient: <strong>{sendRecipientName || sendTargetInvoice.customerName}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSendModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                {/* Method selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Select Sending Method</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSendChannel('whatsapp')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                        sendChannel === 'whatsapp'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs ring-2 ring-emerald-200'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-600" />
                      <span>WhatsApp (Attach PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendChannel('email')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                        sendChannel === 'email'
                          ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-xs ring-2 ring-blue-200'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-blue-600" />
                      <span>Email (Attach PDF)</span>
                    </button>
                  </div>
                </div>

                {/* Mode Indicator Banner */}
                {sendChannel === 'email' ? (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                        <span>Direct Server Email Dispatch</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-600 text-white font-semibold">Automatic PDF</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        The official Tax Invoice PDF will be automatically generated and attached to the email sent directly to the client. No manual download or attachment is required!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-xs">
                        WhatsApp Message & PDF
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        Opens WhatsApp with complete tax invoice breakdown & bank account details. If needed, you can save a local PDF copy below:
                      </p>
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => handleQuickDownloadPdf(sendTargetInvoice)}
                          className="px-3.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/50 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Save PDF Copy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recipient Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {sendChannel === 'whatsapp' ? 'WhatsApp Phone (10 digits)' : 'Phone Number'}
                    </label>
                    <input
                      type="text"
                      value={sendPhone}
                      onChange={(e) => setSendPhone(e.target.value)}
                      placeholder="e.g. 9840122334"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Recipient Email Address
                    </label>
                    <input
                      type="email"
                      value={sendEmail}
                      onChange={(e) => setSendEmail(e.target.value)}
                      placeholder="e.g. client@example.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Message text */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Step 2: Accompanying Message with Bank Details (Editable)
                    </label>
                  </div>
                  <textarea
                    rows={6}
                    value={sendMessageText}
                    onChange={(e) => setSendMessageText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-[11px] font-mono leading-relaxed text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="pt-3 flex items-center justify-between border-t border-slate-200">
                  <span className="text-[11px] text-slate-500">
                    {sendChannel === 'whatsapp'
                      ? 'Opens WhatsApp with payment details prefilled'
                      : 'Sends email directly with official Tax Invoice PDF attached'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSendingEmail}
                      onClick={() => setIsSendModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSendingEmail}
                      onClick={handleExecuteSendInvoice}
                      className={`px-5 py-2 rounded-xl text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5 transition disabled:opacity-60 ${
                        sendChannel === 'whatsapp'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {isSendingEmail ? (
                        <>
                          <Clock className="w-3.5 h-3.5 animate-spin" />
                          <span>Sending PDF Email...</span>
                        </>
                      ) : sendChannel === 'whatsapp' ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send WhatsApp</span>
                        </>
                      ) : (
                        <>
                          <Mail className="w-3.5 h-3.5" />
                          <span>Send Email with PDF</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FULL IMAGE PREVIEW MODAL */}

        {/* SEND INVOICE MODAL (WhatsApp & Email with PDF instructions) */}
        {isSendModalOpen && sendTargetInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white ${sendChannel === 'whatsapp' ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                    {sendChannel === 'whatsapp' ? <MessageSquare className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Send Tax Invoice {sendTargetInvoice.invoiceNumber}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Recipient: <strong>{sendRecipientName || sendTargetInvoice.customerName}</strong>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSendModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                {/* Method selector */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Select Sending Method</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSendChannel('whatsapp')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                        sendChannel === 'whatsapp'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs ring-2 ring-emerald-200'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-600" />
                      <span>WhatsApp (Attach PDF)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendChannel('email')}
                      className={`p-3 rounded-xl border flex items-center justify-center gap-2 font-bold cursor-pointer transition ${
                        sendChannel === 'email'
                          ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-xs ring-2 ring-blue-200'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Mail className="w-4 h-4 text-blue-600" />
                      <span>Email (Attach PDF)</span>
                    </button>
                  </div>
                </div>

                {/* Mode Indicator Banner */}
                {sendChannel === 'email' ? (
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                        <span>Direct Server Email Dispatch</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-600 text-white font-semibold">Automatic PDF</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        The official Tax Invoice PDF will be automatically generated and attached to the email sent directly to the client. No manual download or attachment is required!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-xs">
                        WhatsApp Message & PDF
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        Opens WhatsApp with complete tax invoice breakdown & bank account details. If needed, you can save a local PDF copy below:
                      </p>
                      <div className="mt-2">
                        <button
                          type="button"
                          onClick={() => handleQuickDownloadPdf(sendTargetInvoice)}
                          className="px-3.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/50 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Save PDF Copy</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recipient Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {sendChannel === 'whatsapp' ? 'WhatsApp Phone (10 digits)' : 'Phone Number'}
                    </label>
                    <input
                      type="text"
                      value={sendPhone}
                      onChange={(e) => setSendPhone(e.target.value)}
                      placeholder="e.g. 9840122334"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Recipient Email Address
                    </label>
                    <input
                      type="email"
                      value={sendEmail}
                      onChange={(e) => setSendEmail(e.target.value)}
                      placeholder="e.g. client@example.com"
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Message text */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Step 2: Accompanying Message with Bank Details (Editable)
                    </label>
                  </div>
                  <textarea
                    rows={6}
                    value={sendMessageText}
                    onChange={(e) => setSendMessageText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-[11px] font-mono leading-relaxed text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                  />
                </div>

                {/* Actions */}
                <div className="pt-3 flex items-center justify-between border-t border-slate-200">
                  <span className="text-[11px] text-slate-500">
                    {sendChannel === 'whatsapp'
                      ? 'Opens WhatsApp with payment details prefilled'
                      : 'Sends email directly with official Tax Invoice PDF attached'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSendingEmail}
                      onClick={() => setIsSendModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSendingEmail}
                      onClick={handleExecuteSendInvoice}
                      className={`px-5 py-2 rounded-xl text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5 transition disabled:opacity-60 ${
                        sendChannel === 'whatsapp'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-blue-600 hover:bg-blue-700'
                      }`}
                    >
                      {isSendingEmail ? (
                        <>
                          <Clock className="w-3.5 h-3.5 animate-spin" />
                          <span>Sending PDF Email...</span>
                        </>
                      ) : sendChannel === 'whatsapp' ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send WhatsApp</span>
                        </>
                      ) : (
                        <>
                          <Mail className="w-3.5 h-3.5" />
                          <span>Send Email with PDF</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* FULL IMAGE PREVIEW MODAL */}
        {previewImageUrl && (
          <div
            className="fixed inset-0 z-60 bg-black/85 flex items-center justify-center p-4"
            onClick={() => setPreviewImageUrl(null)}
          >
            <div className="relative max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewImageUrl} alt="Full Preview" className="max-w-full max-h-[85vh] object-contain" />
              <button
                onClick={() => setPreviewImageUrl(null)}
                className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
