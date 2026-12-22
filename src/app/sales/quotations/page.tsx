'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { DashboardLayout } from '@/components/DashboardLayout';
import { SALES_NAV } from '@/lib/nav';
import { useERP } from '@/context/ERPContext';
import { Quotation, QuotationItem, QuotationStatus } from '@/types/erp';
import { numberToIndianWords } from '@/lib/numberToWords';
import {
  FileCheck,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  X,
  Trash2,
  Eye,
  Send,
  Boxes,
  FileText,
  Printer,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Clock,
  Layers,
  Building2,
  User,
  Calendar,
  AlertCircle,
  Truck,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  QrCode,
  ExternalLink,
  Receipt,
  PhoneCall,
  MessageSquare,
  Check,
  HandCoins,
  CreditCard,
  Mail,
  Share2,
  Download,
  Paperclip,
  Upload,
  Edit2,
} from 'lucide-react';

function QuotationsPageContent() {
  const {
    quotations,
    customers,
    leads,
    products,
    rawMaterials,
    createQuotation,
    updateQuotation,
    updateQuotationStatus,
    createInvoiceFromQuotation,
    createFollowUpFull,
    generateEntityCode,
    activeRole,
    currentUser,
    scopedSalesperson,
    refreshProductsFromDB,
    refreshRawMaterialsFromDB,
    refreshQuotationsFromDB,
    fetchNextQuotationsBatch,
    quotationsPagination,
  } = useERP();

  const [isLoadingInitial, setIsLoadingInitial] = useState(false);
  const [isSearchingServer, setIsSearchingServer] = useState(false);

  // Fetch initial batch of 20 quotations + fast stats from database on load
  useEffect(() => {
    refreshProductsFromDB();
    refreshRawMaterialsFromDB();
    setIsLoadingInitial(true);
    refreshQuotationsFromDB(1, 20).finally(() => {
      setIsLoadingInitial(false);
    });
  }, []);

  const leadsRequestingQuote = useMemo(() => {
    return (leads || []).filter(
      (l) => l.status === 'Send Quotation' || l.status === 'Quotation Sent'
    );
  }, [leads]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusTab, setStatusTab] = useState<'ALL' | QuotationStatus>('ALL');
  const [paymentModeFilter, setPaymentModeFilter] = useState<'ALL' | 'COD' | 'Prepaid'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Global full-database search with debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSearchingServer(true);
      refreshQuotationsFromDB(1, 20, searchQuery.trim()).finally(() => {
        setIsSearchingServer(false);
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const searchParams = useSearchParams();
  const urlQuoteNumber = searchParams ? searchParams.get('quoteNumber') : null;

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);

  // Auto-open quotation view modal if navigated from customer profile or direct URL
  useEffect(() => {
    if (urlQuoteNumber && quotations && quotations.length > 0) {
      const target = quotations.find(
        (q) =>
          q.quotationNumber?.toLowerCase().trim() === urlQuoteNumber.toLowerCase().trim() ||
          q.id === urlQuoteNumber
      );
      if (target) {
        setSelectedQuotation(target);
        setIsViewModalOpen(true);
        setSearchQuery(target.quotationNumber);
      }
    }
  }, [urlQuoteNumber, quotations]);

  // Searchable Customer Selector State
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isCustomerSelectorOpen, setIsCustomerSelectorOpen] = useState(false);

  // Send Quotation Modal State (Email & WhatsApp)
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [sendTargetQuote, setSendTargetQuote] = useState<Quotation | null>(null);
  const [sendChannel, setSendChannel] = useState<'whatsapp' | 'email'>('email');
  const [sendRecipientName, setSendRecipientName] = useState('');
  const [sendPhone, setSendPhone] = useState('');
  const [sendEmail, setSendEmail] = useState('');
  const [sendMessageText, setSendMessageText] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [isPreparingWhatsApp, setIsPreparingWhatsApp] = useState(false);
  const [hostedQuotationPdfUrl, setHostedQuotationPdfUrl] = useState<string | null>(null);
  const [sendAttachments, setSendAttachments] = useState<Array<{ name: string; url?: string; content?: string; size?: number }>>([]);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  const buildQuotationMessage = (quote: Quotation, custObj?: any, cloudPdfUrl?: string) => {
    const contactName = custObj?.contactPerson || custObj?.name || quote.customerName || 'Valued Client';
    const itemsList = (quote.items || [])
      .map((it, idx) => `${idx + 1}. ${it.productName} (Qty: ${it.quantity} @ ₹${Number(it.rate || it.unitPrice || 0).toLocaleString('en-IN')})`)
      .join('\n');

    let msg = `Dear ${contactName},\n\nGreetings from SUNYASH MULTI TRADING PVT LTD!\n\nPlease find the quotation details as requested:\n\n📄 Quotation Ref: ${quote.quotationNumber}\n📅 Date: ${quote.quotationDate}\n⏳ Valid Until: ${quote.validUntil}\n\n📦 Items Quoted:\n${itemsList}\n\n💰 Subtotal: ₹${Number(quote.subtotal || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n🚚 Freight: ₹${Number(quote.freightCharges || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n🏛️ GST (18%): ₹${Number(quote.taxAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n💵 Grand Total: ₹${Number(quote.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}\n\n🛡️ Warranty: ${quote.warrantyPeriod || '1 Year'}\n💳 Payment Mode: ${quote.paymentMode || 'Prepaid'} (100% Advance)`;

    if (cloudPdfUrl) {
      msg += `\n\n📄 View / Download Official PDF (ImageKit):\n${cloudPdfUrl}`;
    }

    msg += `\n\nPrepared by: ${quote.salesperson || 'Sales Team'}\nSUNYASH MULTI TRADING PVT LTD\nContact: 9503009988\n\nPlease reply to confirm your order or let us know if any modifications are needed.`;

    return msg;
  };

  const handleOpenSendModal = async (quote: Quotation, preferredChannel: 'whatsapp' | 'email' = 'whatsapp') => {
    const cust = customers.find((c) => c.id === quote.customerId || c.name === quote.customerName || c.companyName === quote.customerName);
    const phone = cust?.mobile || cust?.phone || '';
    const email = cust?.email || '';
    const name = cust?.contactPerson || cust?.name || quote.customerName;

    setSendTargetQuote(quote);
    setSendChannel(preferredChannel);
    setSendRecipientName(name);
    setSendPhone(phone);
    setSendEmail(email);
    setSendAttachments([]);
    setHostedQuotationPdfUrl(null);
    setSendMessageText(buildQuotationMessage(quote, cust));
    setIsSendModalOpen(true);

    // Auto-generate & host the Quotation PDF to ImageKit in background so WhatsApp gets direct PDF link
    try {
      fetch('/api/quotations/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: quote, customer: cust }),
      })
        .then((r) => r.json())
        .then((res) => {
          if (res?.success && res.pdfUrl) {
            setHostedQuotationPdfUrl(res.pdfUrl);
            setSendMessageText((prev) => {
              if (prev.includes(res.pdfUrl)) return prev;
              return buildQuotationMessage(quote, cust, res.pdfUrl);
            });
          }
        })
        .catch(console.warn);
    } catch {}
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showNotification('error', 'Attachment must be under 10MB.');
      return;
    }

    setIsUploadingAttachment(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/quotations/upload-attachment', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (data.success) {
        setSendAttachments((prev) => [
          ...prev,
          {
            name: data.fileName,
            url: data.url,
            content: data.base64,
            size: data.fileSize,
          },
        ]);
        showNotification('success', `✓ Attached ${data.fileName}`);
      } else {
        showNotification('error', data.message || 'Failed to upload attachment.');
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Error uploading file.');
    } finally {
      setIsUploadingAttachment(false);
      e.target.value = '';
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setSendAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleExecuteSend = async () => {
    if (!sendTargetQuote) return;

    if (sendChannel === 'whatsapp') {
      setIsPreparingWhatsApp(true);
      try {
        let pdfUrl = hostedQuotationPdfUrl;
        const custObj = customers.find(
          (c) =>
            c.id === sendTargetQuote.customerId ||
            c.name === sendTargetQuote.customerName ||
            c.companyName === sendTargetQuote.customerName
        );

        // If not already uploaded to ImageKit, generate and upload now
        if (!pdfUrl) {
          try {
            const res = await fetch('/api/quotations/upload-pdf', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ data: sendTargetQuote, customer: custObj }),
            });
            const data = await res.json();
            if (data?.success && data.pdfUrl) {
              pdfUrl = data.pdfUrl;
              setHostedQuotationPdfUrl(pdfUrl);
            }
          } catch (e) {
            console.warn('PDF upload failed, using text fallback:', e);
          }
        }

        let cleanPhone = sendPhone.replace(/[^0-9]/g, '');
        if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;

        let fullMessage = sendMessageText;
        if (pdfUrl && !fullMessage.includes(pdfUrl)) {
          fullMessage += `\n\n📄 View / Download Official PDF (ImageKit):\n${pdfUrl}`;
        }
        
        if (sendAttachments.length > 0) {
          fullMessage += '\n\n📎 Extra Customer Attachments:\n' + sendAttachments.map((a) => `• ${a.name}: ${a.url || '(Document)'}`).join('\n');
        }

        const encodedMsg = encodeURIComponent(fullMessage);
        const waUrl = cleanPhone
          ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedMsg}`
          : `https://api.whatsapp.com/send?text=${encodedMsg}`;

        window.open(waUrl, '_blank');
        showNotification('success', `Opening WhatsApp with Quotation PDF link for ${sendTargetQuote.quotationNumber}...`);

        if (sendTargetQuote.status === 'Draft') {
          updateQuotationStatus(sendTargetQuote.id, 'Sent to Customer');
        }
        setIsSendModalOpen(false);
      } finally {
        setIsPreparingWhatsApp(false);
      }
    } else {
      // Direct Email with PDF dispatch using server API
      if (!sendEmail || !sendEmail.includes('@')) {
        showNotification('error', 'Please enter a valid recipient email address.');
        return;
      }

      setIsSendingEmail(true);
      try {
        const custObj = customers.find(
          (c) =>
            c.id === sendTargetQuote.customerId ||
            c.name === sendTargetQuote.customerName ||
            c.companyName === sendTargetQuote.customerName
        );

        // 20 second timeout controller so it never hangs indefinitely
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 20000);

        const res = await fetch('/api/quotations/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            type: 'quotation',
            data: sendTargetQuote,
            customer: custObj,
            recipientEmail: sendEmail,
            recipientName: sendRecipientName,
            customMessage: sendMessageText,
            extraAttachments: sendAttachments.map((a) => ({
              name: a.name,
              content: a.content || '',
              url: a.url,
            })),
          }),
        });

        clearTimeout(timeoutId);
        const result = await res.json();
        if (result.success) {
          showNotification('success', `✓ Direct PDF Email sent to ${sendEmail}!`);
          if (sendTargetQuote.status === 'Draft') {
            updateQuotationStatus(sendTargetQuote.id, 'Sent to Customer');
          }
          setIsSendModalOpen(false);
        } else {
          showNotification('error', result.message || 'Failed to send email with PDF.');
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          showNotification('error', 'Request timed out after 20 seconds. Please check server connection.');
        } else {
          showNotification('error', err.message || 'Network error sending email.');
        }
      } finally {
        setIsSendingEmail(false);
      }
    }
  };

  const handleQuickDownloadPdf = async (quote: Quotation) => {
    try {
      showNotification('success', `Generating PDF for ${quote.quotationNumber}...`);
      const custObj = customers.find(
        (c) =>
          c.id === quote.customerId ||
          c.name === quote.customerName ||
          c.companyName === quote.customerName
      );
      const res = await fetch('/api/quotations/upload-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: quote, customer: custObj }),
      });
      const data = await res.json();
      if (data?.success && data.pdfUrl) {
        window.open(data.pdfUrl, '_blank');
      } else {
        showNotification('error', data?.message || 'Failed to generate quotation PDF.');
      }
    } catch (err: any) {
      showNotification('error', err?.message || 'Failed to generate quotation PDF.');
    }
  };

  // Quick Follow-up Modal State
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpTargetQuote, setFollowUpTargetQuote] = useState<Quotation | null>(null);
  const [fuDate, setFuDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [fuTime, setFuTime] = useState('11:00 AM');
  const [fuType, setFuType] = useState<'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Other'>('Call');
  const [fuNotes, setFuNotes] = useState('');
  const [fuNextDate, setFuNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [fuSalesperson, setFuSalesperson] = useState('Rajesh Kumar');

  // Form State
  const [formQuotationNumber, setFormQuotationNumber] = useState('');
  const [formCustomerId, setFormCustomerId] = useState('');
  const [formQuotationDate, setFormQuotationDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formValidUntil, setFormValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [formWarrantyPeriod, setFormWarrantyPeriod] = useState('1 Year');
  const [editingQuotationId, setEditingQuotationId] = useState<string | null>(null);
  const [formFreightCharges, setFormFreightCharges] = useState<number>('' as any);
  const [isEditingQuoteCustomer, setIsEditingQuoteCustomer] = useState(false);
  const [quoteCustomerOverride, setQuoteCustomerOverride] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    gstNumber: '',
    address: '',
  });
  const [formAdjustment, setFormAdjustment] = useState(0);
  const [formDeliveryTerms, setFormDeliveryTerms] = useState(
    '10-15 Working Days After Receiving Purchase Order & Full Payment.'
  );
  const [formWarrantyTerms, setFormWarrantyTerms] = useState(
    '6 Month Free Replacement Warranty only applicable for Data Cables and 1 Year Warranty Applicable for GPS Telematics Devices.'
  );
  const [formSignatory, setFormSignatory] = useState('Ms. Mayuri Shinde');
  // Separate Billing & Shipping Address / City / State / Pincode
  const [formBillingAddress, setFormBillingAddress] = useState('');
  const [formBillingCity, setFormBillingCity] = useState('');
  const [formBillingState, setFormBillingState] = useState('');
  const [formBillingPincode, setFormBillingPincode] = useState('');
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [formShippingAddress, setFormShippingAddress] = useState('');
  const [formShippingCity, setFormShippingCity] = useState('');
  const [formShippingState, setFormShippingState] = useState('');
  const [formShippingPincode, setFormShippingPincode] = useState('');
  const [formTerms, setFormTerms] = useState(
    'Price Valid with MOQ and all parts as 1 PO\nPayment : 100 % Advance\nTax, Shipping : Extra if applicable\nQuote Validity : 7 Days or till quoted stock available\nEx Works : Sunyash Multi Trading\nTerms : Sunyash Multi Trading Pvt Ltd - India\nStock Subjected to Prior Sale, we may not be able to support if quoted stock lost'
  );
  const [formNotes, setFormNotes] = useState('Price Valid with MOQ and all parts as 1 PO');
  const [formPaymentMode, setFormPaymentMode] = useState<'COD' | 'Prepaid'>('Prepaid');

  const formatIndianDate = (dateStr?: string) => {
    if (!dateStr) return '';
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) return dateStr;
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        const day = String(d.getDate()).padStart(2, '0');
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
      }
    } catch {}
    return dateStr;
  };

  // Line Items in Form
  const [formItems, setFormItems] = useState<
    {
      itemType: 'PRODUCT' | 'RAW_MATERIAL';
      productId: string;
      productName: string;
      sku: string;
      unit: string;
      quantity: number;
      rate: number;
      discount: number;
      gstPercent: number;
      totalAmount: number;
      warrantyPeriod: string;
    }[]
  >([]);

  // Selected Item to Add
  const [selectedItemType, setSelectedItemType] = useState<'PRODUCT' | 'RAW_MATERIAL'>('PRODUCT');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [itemSearchQuery, setItemSearchQuery] = useState('');
  const [isItemDropdownOpen, setIsItemDropdownOpen] = useState(false);
  const [inputQuantity, setInputQuantity] = useState<string>('');
  const [inputRate, setInputRate] = useState(0);
  const [inputDiscount, setInputDiscount] = useState(0);
  const [inputGstPercent, setInputGstPercent] = useState(18);
  const [inputWarrantyPeriod, setInputWarrantyPeriod] = useState('1 Year');

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // Open Create Modal
  const handleOpenEditModal = (q: Quotation) => {
    setEditingQuotationId(q.id);
    setFormQuotationNumber(q.quotationNumber);
    setFormCustomerId(q.customerId);
    setFormQuotationDate(q.quotationDate);
    setFormValidUntil(q.validUntil);
    setFormWarrantyPeriod(q.warrantyPeriod || '6 Months');
    setFormFreightCharges((q.freightCharges ?? '') as any);
    setFormAdjustment(q.adjustment || 0);
    setFormPaymentMode((q.paymentMode as 'COD' | 'Prepaid') || 'Prepaid');
    setFormItems(
      (q.items || []).map((i) => ({
        itemType: i.itemType || 'PRODUCT',
        productId: i.productId,
        productName: i.productName,
        sku: i.sku || '',
        unit: i.unit || 'PCS',
        quantity: i.quantity,
        rate: i.rate,
        discount: i.discount || 0,
        gstPercent: i.gstPercent || 18,
        totalAmount: i.totalAmount,
        warrantyPeriod: i.warrantyPeriod || '6 Months',
      }))
    );
    setFormNotes(q.notes || '');
    setFormTerms(q.termsAndConditions || '');
    setFormBillingAddress(q.billingAddress || '');
    setFormBillingCity(q.billingCity || '');
    setFormBillingState(q.billingState || '');
    setFormBillingPincode(q.billingPincode || '');
    const sAddr = q.shippingAddress || '';
    const sCity = q.shippingCity || '';
    const sState = q.shippingState || '';
    const sPin = q.shippingPincode || '';
    const hasDiffShipping =
      Boolean(sAddr || sCity || sState || sPin) &&
      (sAddr !== (q.billingAddress || '') ||
        sCity !== (q.billingCity || '') ||
        sState !== (q.billingState || '') ||
        sPin !== (q.billingPincode || ''));
    setSameAsBilling(!hasDiffShipping);
    setFormShippingAddress(sAddr);
    setFormShippingCity(sCity);
    setFormShippingState(sState);
    setFormShippingPincode(sPin);
    setIsCreateModalOpen(true);
  };

  const handleOpenCreateModal = () => {
    setEditingQuotationId(null);
    refreshProductsFromDB();
    refreshRawMaterialsFromDB();
    refreshQuotationsFromDB();
    const nextCode = generateEntityCode('QUOTATION');
    setFormQuotationNumber(nextCode);
    setFormCustomerId(customers[0]?.id || '');
    setFormBillingAddress('');
    setFormBillingCity('');
    setFormBillingState('');
    setFormBillingPincode('');
    setSameAsBilling(true);
    setFormShippingAddress('');
    setFormShippingCity('');
    setFormShippingState('');
    setFormShippingPincode('');
    setFormQuotationDate(new Date().toISOString().split('T')[0]);
    const validD = new Date();
    validD.setDate(validD.getDate() + 7);
    setFormValidUntil(validD.toISOString().split('T')[0]);
    setFormWarrantyPeriod('6 Months');
    setFormFreightCharges('' as any);
    setFormAdjustment(0);
    setFormDeliveryTerms('10-15 Working Days After Receiving Purchase Order & Full Payment.');
    setFormWarrantyTerms('6 Month Free Replacement Warranty only applicable for Data Cables and 1 Year Warranty Applicable for GPS Telematics Devices.');
    setFormSignatory('Ms. Mayuri Shinde');
    setFormNotes('Price Valid with MOQ and all parts as 1 PO');
    setFormTerms(
      'Price Valid with MOQ and all parts as 1 PO\nPayment : 100 % Advance\nTax, Shipping : Extra if applicable\nQuote Validity : 7 Days or till quoted stock available\nEx Works : Sunyash Multi Trading\nTerms : Sunyash Multi Trading Pvt Ltd - India\nStock Subjected to Prior Sale, we may not be able to support if quoted stock lost'
    );
    setFormPaymentMode('Prepaid');
    setFormItems([]);
    setSelectedItemType('PRODUCT');
    setSelectedItemId('');
    setItemSearchQuery('');
    setIsItemDropdownOpen(false);
    setInputQuantity('');
    setInputRate(0);
    setInputDiscount(0);
    setInputGstPercent(18);
    setInputWarrantyPeriod('6 Months');
    setIsCreateModalOpen(true);
  };

  // When selectedItemId changes in Add Item row
  const handleItemSelect = (id: string, type: 'PRODUCT' | 'RAW_MATERIAL') => {
    setSelectedItemId(id);
    if (!id) {
      setItemSearchQuery('');
      setInputRate(0);
      return;
    }
    if (type === 'PRODUCT') {
      const p = products.find((prod) => prod.id === id || prod.sku === id);
      if (p) {
        setItemSearchQuery(p.name ? (p.sku ? `[${p.sku}] ${p.name}` : p.name) : (p.sku || ''));
        setInputRate(p.sellingPrice || 0);
        setInputGstPercent((p.gstPercent && Number(p.gstPercent) > 0) ? Number(p.gstPercent) : 18);
      }
    } else {
      const rm = rawMaterials.find((m) => m.id === id || m.sku === id);
      if (rm) {
        setItemSearchQuery(rm.name ? (rm.sku ? `[${rm.sku}] ${rm.name}` : rm.name) : (rm.sku || ''));
        setInputRate(rm.unitCost || 0);
        setInputGstPercent(18);
      }
    }
    setIsItemDropdownOpen(false);
  };

  // Filtered Items for Typeahead / Search in Quotation Form
  const filteredAvailableItems = useMemo(() => {
    const q = itemSearchQuery.toLowerCase().trim();
    if (selectedItemType === 'PRODUCT') {
      if (!q) return products.slice(0, 50);
      return products.filter((p) => {
        const nameMatch = (p.name || '').toLowerCase().includes(q);
        const skuMatch = (p.sku || '').toLowerCase().includes(q);
        const codeMatch = (p.productCode || '').toLowerCase().includes(q);
        const brandMatch = (p.brand || '').toLowerCase().includes(q);
        return nameMatch || skuMatch || codeMatch || brandMatch;
      }).slice(0, 50);
    } else {
      if (!q) return rawMaterials.slice(0, 50);
      return rawMaterials.filter((rm) => {
        const nameMatch = (rm.name || '').toLowerCase().includes(q);
        const skuMatch = (rm.sku || '').toLowerCase().includes(q);
        const codeMatch = (rm.materialCode || '').toLowerCase().includes(q);
        return nameMatch || skuMatch || codeMatch;
      }).slice(0, 50);
    }
  }, [selectedItemType, itemSearchQuery, products, rawMaterials]);

  // Add Item to Form Items list
  const handleAddItemToForm = () => {
    if (!selectedItemId) {
      alert('Please select a Product or Raw Material.');
      return;
    }
    const qtyNum = inputQuantity === '' ? 0 : Number(inputQuantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      alert('Quantity must be greater than 0.');
      return;
    }

    let name = '';
    let sku = '';
    let unit = 'PCS';

    if (selectedItemType === 'PRODUCT') {
      const p = products.find((prod) => prod.id === selectedItemId || prod.sku === selectedItemId);
      if (!p) return;
      name = p.name;
      sku = p.sku;
      unit = 'PCS';
    } else {
      const rm = rawMaterials.find((m) => m.id === selectedItemId || m.sku === selectedItemId);
      if (!rm) return;
      name = rm.name;
      sku = rm.sku;
      unit = rm.unit || 'PCS';
    }

    const baseAmount = inputRate * qtyNum;
    const discountVal = (baseAmount * inputDiscount) / 100;
    const taxable = baseAmount - discountVal;
    const gstVal = (taxable * inputGstPercent) / 100;
    const totalAmount = Math.round((taxable + gstVal) * 100) / 100;

    setFormItems((prev) => [
      ...prev,
      {
        itemType: selectedItemType,
        productId: selectedItemId,
        productName: name,
        sku,
        unit,
        quantity: qtyNum,
        rate: inputRate,
        discount: inputDiscount,
        gstPercent: inputGstPercent,
        totalAmount,
        warrantyPeriod: inputWarrantyPeriod || formWarrantyPeriod || '1 Year',
      },
    ]);

    setSelectedItemId('');
    setItemSearchQuery('');
    setIsItemDropdownOpen(false);
    setInputQuantity('');
    setInputRate(0);
    setInputDiscount(0);
    setInputGstPercent(18);
    setInputWarrantyPeriod(formWarrantyPeriod || '6 Months');
  };

  const handleRemoveFormItem = (index: number) => {
    setFormItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Calculate form totals matching Sunyash Multi Trading PDF format
  const formCalculations = useMemo(() => {
    let itemsBaseTotal = 0;
    let totalDiscount = 0;

    formItems.forEach((item) => {
      const base = item.rate * item.quantity;
      const disc = (base * (item.discount || 0)) / 100;
      itemsBaseTotal += base;
      totalDiscount += disc;
    });

    // Also include currently typed item before clicking "+"
    if (selectedItemId && (Number(inputQuantity) || 0) > 0 && (Number(inputRate) || 0) > 0) {
      const base = (Number(inputRate) || 0) * (Number(inputQuantity) || 0);
      const disc = (base * (Number(inputDiscount) || 0)) / 100;
      itemsBaseTotal += base;
      totalDiscount += disc;
    }

    const freight = Number(formFreightCharges) || 0;
    const adjustment = Number(formAdjustment) || 0;

    const taxableProductAmount = Math.max(0, itemsBaseTotal - totalDiscount);
    const taxAmount = Math.round(taxableProductAmount * 0.18 * 100) / 100;
    const subtotal = Math.round((itemsBaseTotal + freight) * 100) / 100;
    const grandTotal = Math.round((taxableProductAmount + taxAmount + freight + adjustment) * 100) / 100;

    return {
      subtotal,
      rawItemsSubtotal: Math.round(itemsBaseTotal * 100) / 100,
      discountAmount: Math.round(totalDiscount * 100) / 100,
      taxAmount,
      freightCharges: freight,
      adjustment,
      totalAmount: grandTotal,
    };
  }, [formItems, formFreightCharges, formAdjustment, selectedItemId, inputQuantity, inputRate, inputDiscount]);

  // Save Quotation
  const handleSaveQuotation = async (initialStatus: QuotationStatus) => {
    if (!formCustomerId) {
      alert('Please select a Customer.');
      return;
    }
    if (formItems.length === 0) {
      alert('Please add at least one Product or Raw Material item to the quotation.');
      return;
    }

    const customer = customers.find((c) => c.id === formCustomerId);
    const customerName = customer ? customer.companyName || customer.name : 'Unknown Customer';
    const customerNumber = customer?.customerNumber || customer?.customerCode || 'CUS-101';

    const quotationData: Omit<Quotation, 'id'> = {
      quotationNumber: formQuotationNumber || generateEntityCode('QUOTATION'),
      customerId: formCustomerId,
      customerName,
      customerNumber,
      quotationDate: formQuotationDate,
      validUntil: formValidUntil,
      status: initialStatus,
      items: formItems.map((item, idx) => ({
        id: `qti_${Date.now()}_${idx}`,
        ...item,
      })),
      subtotal: formCalculations.subtotal,
      discountAmount: formCalculations.discountAmount,
      taxAmount: formCalculations.taxAmount,
      totalAmount: formCalculations.totalAmount,
      freightCharges: formCalculations.freightCharges,
      adjustment: formCalculations.adjustment,
      warrantyPeriod: formWarrantyPeriod || '1 Year',
      paymentMode: formPaymentMode,
      termsAndConditions: formTerms,
      notes: formNotes,
      contactPerson: quoteCustomerOverride.contactPerson || customer?.contactPerson || customerName,
      billingAddress: formBillingAddress.trim(),
      billingCity: formBillingCity.trim(),
      billingState: formBillingState.trim(),
      billingPincode: formBillingPincode.trim(),
      shippingAddress: (sameAsBilling ? formBillingAddress : formShippingAddress).trim(),
      shippingCity: (sameAsBilling ? formBillingCity : formShippingCity).trim(),
      shippingState: (sameAsBilling ? formBillingState : formShippingState).trim(),
      shippingPincode: (sameAsBilling ? formBillingPincode : formShippingPincode).trim(),
      customerGst: quoteCustomerOverride.gstNumber || customer?.gstin || customer?.gstNumber || '',
      customerPhone: quoteCustomerOverride.phone || customer?.mobile || customer?.phone || '',
      deliveryTerms: formDeliveryTerms,
      warrantyTerms: formWarrantyTerms,
      signatory: formSignatory,
      salesperson: scopedSalesperson || (activeRole === 'ADMIN' ? 'Administrator' : 'Rajesh Kumar'),
    };

    const res = await createQuotation(quotationData);
    if (res.success) {
      showNotification(
        'success',
        `Quotation ${quotationData.quotationNumber} saved as "${initialStatus}".${
          formPaymentMode === 'COD' ? ' Added to COD Orders view.' : ''
        }`
      );
      setIsCreateModalOpen(false);
      refreshQuotationsFromDB();
    } else {
      showNotification('error', res.message || 'Failed to save quotation.');
    }
  };

  // Searchable Customer Combobox Helpers
  const matchingCustomers = useMemo(() => {
    const q = customerSearchQuery.toLowerCase().trim();
    if (!q) return customers.slice(0, 8);
    return customers.filter((c) => {
      const cNum = (c.customerNumber || c.customerCode || '').toLowerCase();
      const cName = (c.name || '').toLowerCase();
      const comp = (c.companyName || '').toLowerCase();
      const mob = (c.mobile || '').toLowerCase();
      const person = (c.contactPerson || '').toLowerCase();
      const city = (c.city || '').toLowerCase();
      return (
        cNum.includes(q) ||
        cName.includes(q) ||
        comp.includes(q) ||
        mob.includes(q) ||
        person.includes(q) ||
        city.includes(q)
      );
    });
  }, [customers, customerSearchQuery]);

  const selectedCustomerObj = useMemo(() => {
    return customers.find((c) => c.id === formCustomerId);
  }, [customers, formCustomerId]);

  // Generate Invoice Handler (Strict rule: ONLY when Customer Approved)
  const handleGenerateInvoice = (quotation: Quotation) => {
    const isApproved =
      quotation.status === 'Customer Approved' ||
      quotation.status === 'Approved' ||
      quotation.status === 'Confirmed';

    if (!isApproved) {
      showNotification(
        'error',
        `Quotation status is "${quotation.status}". Invoice can ONLY be generated after "Customer Approved".`
      );
      return;
    }

    const res = createInvoiceFromQuotation(quotation.id);
    if (res.success) {
      showNotification(
        'success',
        `✓ ${res.message || 'Invoice generated successfully from Customer Approved quotation!'} View invoice in Invoices module to process payment.`
      );
      if (selectedQuotation && selectedQuotation.id === quotation.id) {
        setSelectedQuotation((prev) =>
          prev ? { ...prev, status: 'Invoice Generated' as QuotationStatus } : null
        );
      }
    } else {
      showNotification('error', res.message || 'Failed to generate invoice.');
    }
  };

  // Follow-up Handlers
  const handleOpenFollowUpModal = (quotation: Quotation) => {
    setFollowUpTargetQuote(quotation);
    setFuDate(new Date().toISOString().split('T')[0]);
    setFuTime('10:30 AM');
    setFuType('Call');
    setFuNotes(`Follow up with ${quotation.customerName} regarding quotation ${quotation.quotationNumber} approval`);
    const nextD = new Date();
    nextD.setDate(nextD.getDate() + 3);
    setFuNextDate(nextD.toISOString().split('T')[0]);
    setFuSalesperson(quotation.salesperson || (activeRole === 'ADMIN' ? 'Admin' : 'Sales Person'));
    setIsFollowUpModalOpen(true);
  };

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpTargetQuote) return;

    const cust = customers.find((c) => c.id === followUpTargetQuote.customerId);
    const customerNumber =
      followUpTargetQuote.customerNumber || cust?.customerNumber || cust?.customerCode || 'CUS-101';

    const res = createFollowUpFull({
      type: 'Customer',
      leadOrCustomerId: followUpTargetQuote.customerId,
      leadOrCustomerName: followUpTargetQuote.customerName || cust?.name || 'Customer',
      customerName: followUpTargetQuote.customerName,
      customerNumber,
      companyName: cust?.companyName || followUpTargetQuote.customerName,
      contactPerson: cust?.contactPerson || '',
      mobile: cust?.mobile || '',
      email: cust?.email || '',
      quotationId: followUpTargetQuote.id,
      quotationNumber: followUpTargetQuote.quotationNumber,
      followUpType: fuType,
      purpose: `Quotation Follow-up: ${followUpTargetQuote.quotationNumber}`,
      followUpDate: fuDate,
      followUpTime: fuTime,
      nextFollowUpDate: fuNextDate,
      status: 'Pending',
      notes: fuNotes,
      assignedUser: fuSalesperson,
      salesperson: fuSalesperson,
    });

    if (res.success) {
      if (
        followUpTargetQuote.status === 'Sent to Customer' ||
        followUpTargetQuote.status === 'Sent to Client' ||
        followUpTargetQuote.status === 'Draft'
      ) {
        updateQuotationStatus(followUpTargetQuote.id, 'Follow-up Required');
      }
      showNotification('success', `✓ Follow-up scheduled for Quotation ${followUpTargetQuote.quotationNumber}.`);
      setIsFollowUpModalOpen(false);
    }
  };

  // Filtered Quotations
  const filteredQuotations = useMemo(() => {
    return quotations.filter((q) => {
      // Individual Salesperson Scoping
      if (scopedSalesperson) {
        const sp = (q.salesperson || '').toLowerCase().trim();
        const myName = scopedSalesperson.toLowerCase().trim();
        if (sp !== myName) {
          return false;
        }
      }

      // Tab filter
      if (statusTab !== 'ALL') {
        if (statusTab === 'Rejected') {
          if (q.status !== 'Rejected' && q.status !== 'Expired') return false;
        } else if (statusTab === 'Approved') {
          if (q.status !== 'Approved' && q.status !== 'Confirmed') return false;
        } else if (q.status !== statusTab) {
          return false;
        }
      }

      // Payment Mode filter
      if (paymentModeFilter !== 'ALL' && (q.paymentMode || 'Prepaid') !== paymentModeFilter) {
        return false;
      }

      // Date Range Filter (From - To)
      const parseDateForFilter = (dateStr?: string) => {
        if (!dateStr) return '';
        const clean = dateStr.trim().split('T')[0];
        if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(clean)) {
          const [d, m, y] = clean.split('/');
          return `${y}-${m}-${d}`;
        }
        const parsed = new Date(clean);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString().split('T')[0];
        }
        return clean;
      };

      const qDate = parseDateForFilter(q.quotationDate);
      if (startDate && qDate && qDate < startDate) {
        return false;
      }
      if (endDate && qDate && qDate > endDate) {
        return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchNum = q.quotationNumber.toLowerCase().includes(query);
        const matchCust = q.customerName.toLowerCase().includes(query);
        const matchSO = (q.orderNumber || '').toLowerCase().includes(query);
        const matchItem = q.items.some((i) => i.productName.toLowerCase().includes(query) || i.sku.toLowerCase().includes(query));
        return matchNum || matchCust || matchSO || matchItem;
      }

      return true;
    });
  }, [quotations, statusTab, paymentModeFilter, startDate, endDate, searchQuery]);

  // Statistics KPI counts (prefer server-aggregated DB stats for speed across entire dataset)
  const stats = useMemo(() => {
    if (quotationsPagination?.stats && quotationsPagination.stats.total > 0 && !scopedSalesperson) {
      return quotationsPagination.stats;
    }

    const list = scopedSalesperson
      ? quotations.filter((q) => (q.salesperson || '').toLowerCase().trim() === scopedSalesperson.toLowerCase().trim())
      : quotations;

    const total = quotationsPagination?.total || list.length;
    const drafts = list.filter((q) => q.status === 'Draft' || q.status === 'Sent to Customer' || q.status === 'Sent to Client').length;
    const approved = list.filter((q) => q.status === 'Customer Approved' || q.status === 'Approved' || q.status === 'Confirmed').length;
    const invoiceGenerated = list.filter((q) => q.status === 'Invoice Generated' || q.status === 'Payment Pending' || q.status === 'Payment Completed').length;
    const inProduction = list.filter(
      (q) =>
        q.status === 'Sent to Production' ||
        q.status === 'Sent to Product' ||
        q.status === 'In Production' ||
        q.status === 'Production Completed' ||
        q.status === 'Packing' ||
        q.status === 'Packed' ||
        q.status === 'Ready for Dispatch'
    ).length;
    const dispatched = list.filter((q) => q.status === 'Dispatched' || q.status === 'Completed').length;

    return { total, drafts, approved, invoiceGenerated, inProduction, dispatched };
  }, [quotations, scopedSalesperson, quotationsPagination]);

  // Status Badge Helper
  const renderStatusBadge = (status: QuotationStatus) => {
    switch (status) {
      case 'Draft':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap inline-block">Draft</span>;
      case 'Sent to Customer':
      case 'Sent to Client':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap inline-block">Sent to Client</span>;
      case 'Follow-up Required':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap inline-block">Follow-up</span>;
      case 'Customer Approved':
      case 'Approved':
      case 'Confirmed':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 animate-pulse inline-flex items-center justify-center gap-0.5 whitespace-nowrap">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
            <span>Approved</span>
          </span>
        );
      case 'Invoice Generated':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap inline-block">Invoice Gen</span>;
      case 'Payment Pending':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap inline-block">Payment Due</span>;
      case 'Payment Completed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap inline-block">Paid</span>;
      case 'Sent to Production':
      case 'Sent to Product':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap inline-block">Sent to Prod</span>;
      case 'In Production':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 whitespace-nowrap inline-block">In Prod</span>;
      case 'Production Completed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200 whitespace-nowrap inline-block">Prod Done</span>;
      case 'Packing':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap inline-block">Packing</span>;
      case 'Packed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap inline-block">Packed</span>;
      case 'Ready for Dispatch':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-600 text-white border border-blue-700 whitespace-nowrap inline-block">Ready Dispatch</span>;
      case 'Dispatched':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap inline-block">Dispatched</span>;
      case 'Completed':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-900 text-white whitespace-nowrap inline-block">Completed</span>;
      case 'Customer Rejected':
      case 'Rejected':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap inline-block">Rejected</span>;
      case 'Expired':
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap inline-block">Expired</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 whitespace-nowrap inline-block">{status}</span>;
    }
  };

  return (
    <DashboardLayout
      roleTitle="Sales Management"
      roleBadge="Sales"
      navItems={SALES_NAV}
    >
      <div className="space-y-6">
        {/* Notification Toast */}
        {notification && (
          <div
            className={`p-4 rounded-xl border flex items-center justify-between shadow-md transition-all ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2.5 text-xs font-bold">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              onClick={() => setNotification(null)}
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FileCheck className="w-6 h-6 text-blue-600" /> Quotation Management
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sales Workflow: Customer Creation → Quotation → Follow-up → Customer Approval → Invoice → Payment → Send to Production.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create New Quotation</span>
            </button>
          </div>
        </div>

        {/* Individual Salesperson Scope Notification */}
        {scopedSalesperson && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-blue-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shrink-0" />
              <span>
                <strong>Personal Quotations:</strong> Displaying quotes prepared by or assigned to <strong>{scopedSalesperson}</strong> ({filteredQuotations.length} records).
              </span>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-200 text-blue-800">
              Personal Scope
            </span>
          </div>
        )}

        {/* Leads in Send Quotation Stage Notification */}
        {leadsRequestingQuote.length > 0 && (
          <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                {leadsRequestingQuote.length}
              </div>
              <div>
                <h3 className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Leads Ready for Quotations ({leadsRequestingQuote.length})
                </h3>
                <p className="text-[11px] text-blue-700 mt-0.5">
                  Leads with status set to &apos;Send Quotation&apos; have automatically been converted to Customer CRM profiles and draft Quotations generated below for immediate review.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/sales/leads"
                className="px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 text-xs font-bold transition flex items-center gap-1 shadow-2xs"
              >
                <span>View Leads</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

        {/* Workflow Pipeline Guide Banner */}
        {/* <div className="bg-gradient-to-r from-blue-50 via-slate-50 to-emerald-50 border border-blue-200 rounded-2xl p-4 shadow-2xs">
          <div className="text-[11px] font-bold text-blue-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-600" /> Strict CRM & Sales to Production Workflow Pipeline
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-center text-xs">
            <div className="bg-white/80 p-2 rounded-xl border border-slate-200">
              <div className="text-slate-400 text-[10px] font-bold">STEP 1</div>
              <div className="font-bold text-slate-800 mt-0.5">Select Customer</div>
              <div className="text-[10px] text-slate-500">Searchable Selector</div>
            </div>
            <div className="bg-white/80 p-2 rounded-xl border border-slate-200">
              <div className="text-blue-500 text-[10px] font-bold">STEP 2</div>
              <div className="font-bold text-blue-700 mt-0.5">Send Quote</div>
              <div className="text-[10px] text-slate-500">Follow-up on Date</div>
            </div>
            <div className="bg-white/80 p-2 rounded-xl border border-emerald-300 bg-emerald-50/50">
              <div className="text-emerald-600 text-[10px] font-bold">STEP 3</div>
              <div className="font-bold text-emerald-800 mt-0.5">Customer Approved</div>
              <div className="text-[10px] text-emerald-700 font-semibold">Enables Invoice</div>
            </div>
            <div className="bg-white/80 p-2 rounded-xl border border-purple-200 bg-purple-50/40">
              <div className="text-purple-600 text-[10px] font-bold">STEP 4</div>
              <div className="font-bold text-purple-800 mt-0.5">Generate Invoice</div>
              <div className="text-[10px] text-slate-500">Collect Payment</div>
            </div>
            <div className="bg-white/80 p-2 rounded-xl border border-blue-200">
              <div className="text-blue-600 text-[10px] font-bold">STEP 5</div>
              <div className="font-bold text-blue-800 mt-0.5">Send Invoice to Prod</div>
              <div className="text-[10px] text-emerald-700 font-semibold">After 100% Payment</div>
            </div>
            <div className="bg-white/80 p-2 rounded-xl border border-emerald-200">
              <div className="text-emerald-600 text-[10px] font-bold">STEP 6</div>
              <div className="font-bold text-emerald-800 mt-0.5">Pack & Dispatch</div>
              <div className="text-[10px] text-slate-500">Stock Decrements</div>
            </div>
          </div>
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Quotations</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{stats.total}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Draft / Sent / Follow-up</div>
            <div className="text-xl font-bold text-blue-600 mt-1">{stats.drafts}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Customer Approved</div>
            <div className="text-xl font-bold text-emerald-700 mt-1 flex items-center gap-1.5">
              <span>{stats.approved}</span>
              {stats.approved > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-full bg-emerald-200 text-emerald-900 animate-pulse">
                  Invoice Ready
                </span>
              )}
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-purple-200 bg-purple-50/30 shadow-2xs">
            <div className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">Invoice / Payment</div>
            <div className="text-xl font-bold text-purple-700 mt-1">{stats.invoiceGenerated}</div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">In Production / Pack / Done</div>
            <div className="text-xl font-bold text-blue-600 mt-1">{stats.inProduction + stats.dispatched}</div>
          </div>
        </div>

        {/* Individual Salesperson Scope Notification */}
        {scopedSalesperson && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 flex items-center justify-between text-xs text-blue-900 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse shrink-0" />
              <span>
                <strong>Personal Quotations:</strong> Displaying quotes prepared by or assigned to <strong>{scopedSalesperson}</strong> ({filteredQuotations.length} records).
              </span>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-200 text-blue-800">
              Personal Scope
            </span>
          </div>
        )}

        {/* Filter Tabs & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Status Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
              {(
                [
                  'ALL',
                  'Draft',
                  'Sent to Client',
                  'Confirmed',
                  'Sent to Product',
                  'Packed',
                  'Ready for Dispatch',
                  'Dispatched',
                ] as const
              ).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusTab(tab)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    statusTab === tab
                      ? tab === 'Confirmed'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL'
                    ? 'All'
                    : tab === 'Confirmed'
                    ? 'Confirmed'
                    : tab}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search all Quotations, Customer, Product..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition"
              />
              {isSearchingServer ? (
                <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin absolute right-3 top-2.5" />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Secondary Filter Row: Date Range & Clear */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Date Filter (From - To) */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <span className="text-slate-500 font-medium">From:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="bg-transparent text-slate-800 font-medium focus:outline-none cursor-pointer"
                  title="From Quotation Date"
                />
                <span className="text-slate-400 font-medium mx-1">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="bg-transparent text-slate-800 font-medium focus:outline-none cursor-pointer"
                  title="To Quotation Date"
                />
              </div>

              {/* Payment Mode Filter */}
              <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                {(['ALL', 'COD', 'Prepaid'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentModeFilter(mode)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1 ${
                      paymentModeFilter === mode
                        ? mode === 'COD'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode === 'COD' && <HandCoins className="w-3 h-3" />}
                    {mode === 'Prepaid' && <CreditCard className="w-3 h-3" />}
                    <span>{mode === 'ALL' ? 'All Payment' : mode}</span>
                  </button>
                ))}
              </div>

              {/* Clear Filters */}
              {(startDate || endDate || statusTab !== 'ALL' || paymentModeFilter !== 'ALL' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setStatusTab('ALL');
                    setPaymentModeFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer text-xs"
                  title="Reset all filters"
                >
                  <X className="w-3.5 h-3.5" /> Clear Filters
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-500 font-medium ml-auto flex items-center gap-2">
              <span>
                Displaying <strong className="text-slate-800">{filteredQuotations.length}</strong> of{' '}
                <strong className="text-slate-800">{quotationsPagination?.total || quotations.length}</strong> quotations
              </span>
              {quotationsPagination?.total > quotations.length && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                  Batch: {quotations.length} Loaded
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Individual Salesperson Scope Notification */}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="w-full overflow-hidden">
            <table className="w-full text-left border-collapse text-xs table-fixed">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-2 w-[10%]">Quotation #</th>
                  <th className="py-2.5 px-1 w-[8%] text-center">Payment</th>
                  <th className="py-2.5 px-2 w-[14%]">Customer</th>
                  <th className="py-2.5 px-1.5 w-[9%]">Date / Valid</th>
                  <th className="py-2.5 px-1 w-[9%] text-center">Warranty</th>
                  <th className="py-2.5 px-2 w-[14%]">Items Summary</th>
                  <th className="py-2.5 px-2 text-right w-[9%]">Total (₹)</th>
                  <th className="py-2.5 px-1 text-center w-[9%]">Status</th>
                  <th className="py-2.5 px-1 text-center w-[9%]">Workflow</th>
                  <th className="py-2.5 px-1 text-center w-[9%]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {isLoadingInitial && quotations.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        <span className="text-xs font-semibold text-slate-600">Loading quotations batch...</span>
                      </div>
                    </td>
                  </tr>
                ) : filteredQuotations.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-400">
                      No quotations found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredQuotations.map((q) => {
                    const isApproved = q.status === 'Approved' || q.status === 'Confirmed';
                    const isSentToProduction =
                      q.status === 'Sent to Production' ||
                      q.status === 'Sent to Product' ||
                      q.status === 'In Production' ||
                      q.status === 'Production Completed' ||
                      q.status === 'Packing' ||
                      q.status === 'Packed' ||
                      q.status === 'Ready for Dispatch' ||
                      q.status === 'Dispatched';

                    return (
                      <tr key={q.id} className="hover:bg-slate-50/60 transition">
                        {/* Quotation Number */}
                        <td className="py-2.5 px-2.5 font-bold text-slate-900 align-middle">
                          <div className="flex items-center gap-1">
                            <span
                              className="text-blue-700 font-extrabold tracking-tight break-all block text-[11px] leading-tight"
                              title={q.quotationNumber}
                            >
                              {q.quotationNumber}
                            </span>
                          </div>
                          {q.orderNumber && (
                            <div className="text-[10px] text-slate-500 font-medium mt-0.5 flex items-center gap-0.5 leading-none">
                              <span>SO:</span>
                              <Link
                                href="/sales/orders"
                                className="text-blue-600 hover:underline font-bold truncate"
                              >
                                {q.orderNumber}
                              </Link>
                            </div>
                          )}
                        </td>

                        {/* Payment Mode (COD / Prepaid) */}
                        <td className="py-2.5 px-1 text-center align-middle">
                          <div className="flex flex-col items-center justify-center gap-0.5">
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold whitespace-nowrap ${
                                q.paymentMode === 'COD'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                  : 'bg-blue-50 text-blue-700 border border-blue-200'
                              }`}
                            >
                              {q.paymentMode === 'COD' ? (
                                <>
                                  <HandCoins className="w-3 h-3 text-amber-600 shrink-0" />
                                  <span>COD</span>
                                </>
                              ) : (
                                <>
                                  <CreditCard className="w-3 h-3 text-blue-500 shrink-0" />
                                  <span>Prepaid</span>
                                </>
                              )}
                            </span>
                            {q.paymentMode === 'COD' && (
                              <Link
                                href={`/sales/cod?search=${encodeURIComponent(q.quotationNumber)}`}
                                className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-1 py-0.2 rounded border border-amber-200 transition whitespace-nowrap"
                                title="View this quotation in COD Orders module"
                              >
                                <span>COD Order</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </Link>
                            )}
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="py-2.5 px-2.5 font-semibold text-slate-800 align-middle">
                          <div className="truncate text-xs font-semibold text-slate-800" title={q.customerName}>
                            {q.customerName}
                          </div>
                          <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                            {q.salesperson && (
                              <span className="text-[10px] text-slate-400 font-medium truncate">By: {q.salesperson}</span>
                            )}
                            {(q.notes?.includes('Lead') || customers.some((c) => c.id === q.customerId && c.convertedFromLeadId)) && (
                              <span className="inline-block px-1 py-0.2 rounded text-[9px] font-sans font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                                From Lead
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Date / Validity */}
                        <td className="py-2.5 px-1.5 text-slate-600 align-middle">
                          <div className="font-semibold text-slate-800 text-[11px] whitespace-nowrap">{q.quotationDate}</div>
                          <div className="text-[10px] text-slate-400 whitespace-nowrap">Valid: {q.validUntil}</div>
                        </td>

                        {/* Warranty Period */}
                        <td className="py-2.5 px-1 text-center align-middle">
                          <div className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded whitespace-nowrap">
                            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span>{q.warrantyPeriod || '1 Year'}</span>
                          </div>
                        </td>

                        {/* Items Summary */}
                        <td className="py-2.5 px-2.5 align-middle">
                          <div
                            className="text-slate-700 font-medium truncate text-xs"
                            title={q.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                          >
                            {q.items.map((i) => `${i.productName} (x${i.quantity})`).join(', ')}
                          </div>
                          <div className="text-[10px] text-slate-400 font-semibold mt-0.5">
                            {q.items.length} {q.items.length === 1 ? 'item' : 'items'}
                          </div>
                        </td>

                        {/* Total Amount */}
                        <td className="py-2.5 px-2 text-right font-black text-slate-900 whitespace-nowrap align-middle">
                          <div className="text-xs">₹{q.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
                          <div className="text-[10px] text-slate-400 font-normal">
                            {q.discountAmount > 0 && (
                              <span className="text-emerald-600 mr-1.5">
                                Disc: -₹{q.discountAmount.toLocaleString('en-IN')}
                              </span>
                            )}
                            Tax: ₹{q.taxAmount.toLocaleString('en-IN')}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-1 text-center align-middle">
                          <div className="flex justify-center max-w-full">
                            {renderStatusBadge(q.status)}
                          </div>
                        </td>

                        {/* Workflow Action */}
                        <td className="py-2.5 px-1 text-center align-middle">
                          {q.status === 'Customer Approved' || q.status === 'Approved' || q.status === 'Confirmed' ? (
                            <button
                              type="button"
                              onClick={() => handleGenerateInvoice(q)}
                              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-2xs inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                              title="Customer Approved! Generate Invoice"
                            >
                              <FileText className="w-3 h-3 shrink-0" />
                              <span>Invoice</span>
                            </button>
                          ) : q.status === 'Draft' ? (
                            <button
                              type="button"
                              onClick={() => handleOpenSendModal(q, 'whatsapp')}
                              className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-[10px] border border-emerald-300 transition cursor-pointer whitespace-nowrap flex items-center gap-1 mx-auto"
                              title="Send Quotation via WhatsApp / Email"
                            >
                              <Send className="w-2.5 h-2.5" />
                              <span>Send</span>
                            </button>
                          ) : q.status === 'Sent to Customer' || q.status === 'Sent to Client' || q.status === 'Follow-up Required' ? (
                            <div className="flex items-center justify-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => {
                                  updateQuotationStatus(q.id, 'Customer Approved');
                                  showNotification('success', `✓ Quotation ${q.quotationNumber} is marked Customer Approved.`);
                                }}
                                className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 transition cursor-pointer"
                                title="Approve Quotation"
                              >
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenFollowUpModal(q)}
                                className="p-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-300 transition cursor-pointer"
                                title="Schedule Follow-up"
                              >
                                <Calendar className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => updateQuotationStatus(q.id, 'Customer Rejected')}
                                className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 transition cursor-pointer"
                                title="Reject Quotation"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ) : q.status === 'Invoice Generated' || q.status === 'Payment Pending' ? (
                            <Link
                              href="/sales/invoices"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-1.5 py-0.5 rounded border border-purple-200 transition whitespace-nowrap"
                              title="Invoice generated. Awaiting payment."
                            >
                              <FileText className="w-3 h-3 shrink-0" />
                              <span>Invoice Gen</span>
                            </Link>
                          ) : q.status === 'Payment Completed' ? (
                            <Link
                              href="/sales/invoices"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-1.5 py-0.5 rounded border border-emerald-300 transition whitespace-nowrap"
                              title="Full payment received. Ready for Production."
                            >
                              <CheckCircle2 className="w-3 h-3 shrink-0" />
                              <span>Paid</span>
                            </Link>
                          ) : q.status === 'Customer Rejected' || q.status === 'Rejected' ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 whitespace-nowrap">
                              Rejected
                            </span>
                          ) : q.status === 'Expired' ? (
                            <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 whitespace-nowrap">
                              Expired
                            </span>
                          ) : isSentToProduction ? (
                            <Link
                              href="/product/orders"
                              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-1.5 py-0.5 rounded border border-blue-200 transition whitespace-nowrap"
                              title="In Production"
                            >
                              <PackageCheck className="w-3 h-3 shrink-0" />
                              <span>Prod</span>
                            </Link>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">-</span>
                          )}
                        </td>

                        {/* Action buttons */}
                        <td className="py-2.5 px-1 text-center align-middle">
                          <div className="flex items-center justify-center gap-1">
                            {/* Send via WhatsApp / Email Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenSendModal(q, 'whatsapp')}
                              className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition cursor-pointer"
                              title="Send Quotation via WhatsApp or Email"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                            </button>

                            {/* Quick Download / Print PDF */}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(q)}
                              className="p-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer"
                              title="Edit Quotation"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleQuickDownloadPdf(q)}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                              title="Save / Download Quotation PDF"
                            >
                              <Download className="w-3.5 h-3.5 text-slate-600" />
                            </button>

                            {/* View / Print modal */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedQuotation(q);
                                setIsViewModalOpen(true);
                              }}
                              className="p-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition cursor-pointer"
                              title="View & Print Quotation Format"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Follow-up button */}
                            <button
                              type="button"
                              onClick={() => handleOpenFollowUpModal(q)}
                              className="p-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition cursor-pointer"
                              title="Add / Schedule Follow-up"
                            >
                              <Calendar className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Batch Loading Controls / Progressive Pagination */}
          {quotationsPagination?.hasMore && (
            <div className="p-4 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div className="text-slate-600 font-medium">
                Loaded <strong>{quotations.length}</strong> of <strong>{quotationsPagination.total}</strong> total quotations.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={quotationsPagination.isLoadingMore}
                  onClick={() => fetchNextQuotationsBatch(searchQuery.trim())}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {quotationsPagination.isLoadingMore ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Fetching Next 20...</span>
                    </>
                  ) : (
                    <>
                      <span>Load Next 20 Quotations</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* CREATE QUOTATION MODAL */}
        {/* ======================================================== */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200">
                    <FileCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Create New Quotation</h3>
                    <p className="text-xs text-slate-500">
                      Configure customer details, warranty period, product items, and tax rates.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-slate-400 hover:text-slate-700 p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form Content */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1 text-xs">
                {/* 1. Header Metadata Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Quotation Number</label>
                    <input
                      type="text"
                      value={formQuotationNumber}
                      onChange={(e) => setFormQuotationNumber(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-blue-700 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Quotation Date</label>
                    <input
                      type="date"
                      value={formQuotationDate}
                      onChange={(e) => setFormQuotationDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Valid Until</label>
                    <input
                      type="date"
                      value={formValidUntil}
                      onChange={(e) => setFormValidUntil(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between">
                      <span>Payment Type:</span>
                      <span className={`text-[10px] font-extrabold ${formPaymentMode === 'COD' ? 'text-amber-600' : 'text-blue-600'}`}>
                        {formPaymentMode === 'COD' ? 'Cash on Delivery' : 'Prepaid Order'}
                      </span>
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-white border border-slate-200 rounded-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setFormPaymentMode('COD');
                          setFormTerms((prev) =>
                            prev.replace(/Payment terms: .*/i, 'Payment terms: Cash on Delivery (COD) upon product receipt.')
                          );
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                          formPaymentMode === 'COD'
                            ? 'bg-amber-500 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <HandCoins className="w-3.5 h-3.5" />
                        <span>COD</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFormPaymentMode('Prepaid');
                          setFormTerms((prev) =>
                            prev.replace(/Payment terms: .*/i, 'Payment terms: Net 30 days from invoice date.')
                          );
                        }}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                          formPaymentMode === 'Prepaid'
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Prepaid</span>
                      </button>
                    </div>
                    {formPaymentMode === 'COD' && (
                      <div className="mt-1.5 text-[10px] text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200 flex items-center gap-1 font-semibold">
                        <HandCoins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>COD selected: This quotation will automatically display in the <strong>COD Orders</strong> module.</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 1B. Searchable Customer Selector & Auto-fetched Profile */}
                <div className="bg-blue-50/40 p-4 rounded-xl border border-blue-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      <span>Search & Select Customer</span>
                      <span className="text-[10px] text-blue-600 font-normal ml-1">
                        (Search by: Customer Number, Customer Name, Company Name, Mobile Number)
                      </span>
                    </label>
                    {selectedCustomerObj && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full border border-emerald-300 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Customer Auto-Fetched: {selectedCustomerObj.customerNumber || selectedCustomerObj.customerCode || 'CUS-101'}
                      </span>
                    )}
                  </div>

                  {/* Search Input Box */}
                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search: CUS-101, ABC Industries, or 9876543210..."
                          value={customerSearchQuery}
                          onFocus={() => setIsCustomerSelectorOpen(true)}
                          onChange={(e) => {
                            setCustomerSearchQuery(e.target.value);
                            setIsCustomerSelectorOpen(true);
                          }}
                          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-blue-200 rounded-xl focus:outline-none focus:border-blue-600 shadow-xs font-medium"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCustomerSelectorOpen((prev) => !prev)}
                        className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors"
                      >
                        {isCustomerSelectorOpen ? 'Close List' : 'Browse Customers'}
                      </button>
                    </div>

                    {/* Search Results Dropdown List (only shown when searching) */}
                    {isCustomerSelectorOpen && customerSearchQuery.trim().length > 0 && (
                      <div className="absolute z-30 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-2xl divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                        {matchingCustomers.length === 0 ? (
                          <div className="p-4 text-center text-slate-500 text-xs">
                            No customers found matching &quot;{customerSearchQuery}&quot;. Please verify the Customer Number, Company, Name, or Mobile.
                          </div>
                        ) : (
                          matchingCustomers.map((c) => {
                            const isSelected = c.id === formCustomerId;
                            const cCode = c.customerNumber || c.customerCode || 'CUS-101';
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setFormCustomerId(c.id);
                                  setIsCustomerSelectorOpen(false);
                                  setCustomerSearchQuery(`${c.companyName || c.name} (${cCode})`);
                                  setFormBillingAddress(c.address || '');
                                  setFormBillingCity(c.city || '');
                                  setFormBillingState(c.state || '');
                                  setFormBillingPincode(c.pincode || '');
                                  if (sameAsBilling) {
                                    setFormShippingAddress(c.address || '');
                                    setFormShippingCity(c.city || '');
                                    setFormShippingState(c.state || '');
                                    setFormShippingPincode(c.pincode || '');
                                  }
                                }}
                                className={`w-full text-left p-3 hover:bg-blue-50/80 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                                  isSelected ? 'bg-blue-50/90 border-l-4 border-blue-600' : ''
                                }`}
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-slate-900 text-xs">
                                      {c.companyName || c.name}
                                    </span>
                                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                      {cCode}
                                    </span>
                                    {(c.gstin || c.gstNumber) && (
                                      <span className="text-[10px] text-slate-500 font-mono">
                                        GSTIN: {c.gstin || c.gstNumber}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5">
                                    <span>Contact: <strong className="text-slate-800">{c.contactPerson || c.name}</strong></span>
                                    <span>Mobile: <strong className="text-slate-800">{c.mobile || 'N/A'}</strong></span>
                                    {c.city && <span>City: <strong className="text-slate-800">{c.city}</strong></span>}
                                  </div>
                                </div>
                                {isSelected ? (
                                  <span className="text-xs font-bold text-blue-600 shrink-0 bg-blue-100/60 px-2 py-1 rounded">Selected ✓</span>
                                ) : (
                                  <span className="text-[11px] font-semibold text-slate-400 group-hover:text-blue-600">Select →</span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>

                  {/* Auto-fetched Customer Information Card (No manual re-entry) */}
                  {selectedCustomerObj ? (
                    <div className="bg-white p-3.5 rounded-xl border border-blue-100 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 text-slate-700">
                      <div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Customer Number</div>
                        <div className="font-mono font-bold text-xs text-blue-700 mt-0.5">
                          {selectedCustomerObj.customerNumber || selectedCustomerObj.customerCode || 'CUS-101'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Company / Name</div>
                        <div className="font-bold text-xs text-slate-900 mt-0.5">
                          {selectedCustomerObj.companyName || selectedCustomerObj.name}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Contact & Mobile</div>
                        <div className="text-xs font-semibold text-slate-800 mt-0.5">
                          {selectedCustomerObj.contactPerson || selectedCustomerObj.name} • {selectedCustomerObj.mobile || 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">GSTIN / Tax ID</div>
                        <div className="font-mono text-xs text-slate-800 mt-0.5">
                          {selectedCustomerObj.gstin || selectedCustomerObj.gstNumber || 'Unregistered'}
                        </div>
                      </div>
                      <div className="sm:col-span-3">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Billing Address</div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {selectedCustomerObj.address || 'N/A'}{selectedCustomerObj.city ? `, ${selectedCustomerObj.city}` : ''}{selectedCustomerObj.state ? `, ${selectedCustomerObj.state}` : ''} {selectedCustomerObj.pincode ? `- ${selectedCustomerObj.pincode}` : ''}
                        </div>
                      </div>
                      <div className="sm:col-span-1 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isEditingQuoteCustomer) {
                              const c = customers.find((x) => x.id === formCustomerId);
                              setQuoteCustomerOverride({
                                companyName: c?.companyName || c?.name || '',
                                contactPerson: c?.contactPerson || c?.name || '',
                                phone: c?.phone || '',
                                gstNumber: c?.gstNumber || '',
                                address: c?.address || '',
                              });
                            }
                            setIsEditingQuoteCustomer(!isEditingQuoteCustomer);
                          }}
                          className="text-[10px] font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-full border border-blue-200 cursor-pointer"
                        >
                          {isEditingQuoteCustomer ? 'Done' : 'Edit'}
                        </button>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          ✓ Auto-Populated
                        </span>
                      </div>
                      {isEditingQuoteCustomer && (
                        <div className="sm:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 mt-1">
                          <input
                            type="text"
                            value={quoteCustomerOverride.companyName}
                            onChange={(e) => setQuoteCustomerOverride({ ...quoteCustomerOverride, companyName: e.target.value })}
                            placeholder="Company / Name"
                            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={quoteCustomerOverride.contactPerson}
                            onChange={(e) => setQuoteCustomerOverride({ ...quoteCustomerOverride, contactPerson: e.target.value })}
                            placeholder="Contact Person"
                            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={quoteCustomerOverride.phone}
                            onChange={(e) => setQuoteCustomerOverride({ ...quoteCustomerOverride, phone: e.target.value })}
                            placeholder="Mobile"
                            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={quoteCustomerOverride.gstNumber}
                            onChange={(e) => setQuoteCustomerOverride({ ...quoteCustomerOverride, gstNumber: e.target.value })}
                            placeholder="GSTIN (or N/A)"
                            className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                          <input
                            type="text"
                            value={quoteCustomerOverride.address}
                            onChange={(e) => setQuoteCustomerOverride({ ...quoteCustomerOverride, address: e.target.value })}
                            placeholder="Billing Address"
                            className="sm:col-span-2 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg"
                          />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Please search and select an existing customer from the dropdown above.</span>
                    </div>
                  )}
                  {/* Separate Billing & Shipping Address / City / State / Pincode */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 mt-3">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                        Billing &amp; Shipping Address
                      </span>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={sameAsBilling}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setSameAsBilling(checked);
                            if (checked) {
                              setFormShippingAddress(formBillingAddress);
                              setFormShippingCity(formBillingCity);
                              setFormShippingState(formBillingState);
                              setFormShippingPincode(formBillingPincode);
                            }
                          }}
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>Shipping address same as Billing</span>
                      </label>
                    </div>

                    {/* Billing Address */}
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="sm:col-span-4">
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5 uppercase">
                          Billing Address
                        </label>
                        <input
                          type="text"
                          value={formBillingAddress}
                          onChange={(e) => setFormBillingAddress(e.target.value)}
                          placeholder="Street, area, landmark..."
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5 uppercase">
                          Billing City
                        </label>
                        <input
                          type="text"
                          value={formBillingCity}
                          onChange={(e) => setFormBillingCity(e.target.value)}
                          placeholder="e.g. Pune"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5 uppercase">
                          Billing State
                        </label>
                        <input
                          type="text"
                          value={formBillingState}
                          onChange={(e) => setFormBillingState(e.target.value)}
                          placeholder="e.g. Maharashtra"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5 uppercase">
                          Billing Pincode
                        </label>
                        <input
                          type="text"
                          value={formBillingPincode}
                          onChange={(e) => setFormBillingPincode(e.target.value)}
                          placeholder="e.g. 411057"
                          className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    {/* Shipping Address (shown only when unchecked) */}
                    {!sameAsBilling && (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-3 border-t border-dashed border-slate-200">
                        <div className="sm:col-span-4">
                          <label className="block text-[10px] font-bold text-blue-700 mb-0.5 uppercase">
                            Shipping Address (Different from Billing)
                          </label>
                          <input
                            type="text"
                            value={formShippingAddress}
                            onChange={(e) => setFormShippingAddress(e.target.value)}
                            placeholder="Shipping street, area, landmark..."
                            className="w-full px-3 py-1.5 text-xs bg-blue-50/30 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold text-blue-700 mb-0.5 uppercase">
                            Shipping City
                          </label>
                          <input
                            type="text"
                            value={formShippingCity}
                            onChange={(e) => setFormShippingCity(e.target.value)}
                            placeholder="e.g. Jaipur"
                            className="w-full px-3 py-1.5 text-xs bg-blue-50/30 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-blue-700 mb-0.5 uppercase">
                            Shipping State
                          </label>
                          <input
                            type="text"
                            value={formShippingState}
                            onChange={(e) => setFormShippingState(e.target.value)}
                            placeholder="e.g. Rajasthan"
                            className="w-full px-3 py-1.5 text-xs bg-blue-50/30 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-blue-700 mb-0.5 uppercase">
                            Shipping Pincode
                          </label>
                          <input
                            type="text"
                            value={formShippingPincode}
                            onChange={(e) => setFormShippingPincode(e.target.value)}
                            placeholder="e.g. 302001"
                            className="w-full px-3 py-1.5 text-xs bg-blue-50/30 border border-blue-200 rounded-lg focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Warranty & Freight Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-emerald-50/40 p-4 rounded-xl border border-emerald-200">
                  <div>
                    <label className="block text-[11px] font-bold text-emerald-900 mb-1 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Product Warranty Period Option:</span>
                    </label>
                    <select
                      value={formWarrantyPeriod}
                      onChange={(e) => {
                        setFormWarrantyPeriod(e.target.value);
                        setInputWarrantyPeriod(e.target.value);
                        // Also update warranty in terms
                        setFormTerms(
                          (prev) =>
                            prev.replace(
                              /Standard .* Warranty/i,
                              `Standard ${e.target.value} Warranty`
                            )
                        );
                      }}
                      className="w-full bg-white border border-emerald-300 rounded-xl px-3 py-2 text-xs text-emerald-900 font-bold focus:outline-none focus:border-emerald-600"
                    >
                      <option value="1 Year">1 Year Standard Warranty</option>
                      <option value="6 Months">6 Months Warranty</option>
                      <option value="2 Years">2 Years Extended Warranty</option>
                      <option value="3 Years">3 Years Commercial Warranty</option>
                      <option value="3 Months">3 Months Warranty</option>
                      <option value="No Warranty">No Warranty (As is)</option>
                    </select>
                    <p className="text-[10px] text-emerald-700 mt-1">
                      * Warranty is printed on the quotation description and terms (serial number required).
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Shipping / Freight Charges (₹) - Included in Sub Total:
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formFreightCharges || ''}
                      onWheel={(e) => e.currentTarget.blur()}
                      onChange={(e) => setFormFreightCharges(e.target.value === '' ? ('' as any) : parseFloat(e.target.value) || 0)}
                      placeholder="e.g. 330"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-semibold focus:outline-none focus:border-blue-600"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      * In Sunyash quotation format, shipping charges are included in Sub Total and subject to 18% GST.
                    </p>
                  </div>
                </div>

                {/* 3. Add Line Item Section */}
                <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Boxes className="w-4 h-4 text-blue-600" /> Add Product or Raw Material Item
                    </span>
                    {/* Item type toggle */}
                    <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedItemType('PRODUCT');
                          setSelectedItemId('');
                          setInputRate(0);
                          refreshProductsFromDB();
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                          selectedItemType === 'PRODUCT'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Finished Product
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedItemType('RAW_MATERIAL');
                          setSelectedItemId('');
                          setInputRate(0);
                          refreshRawMaterialsFromDB();
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                          selectedItemType === 'RAW_MATERIAL'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Raw Material
                      </button>
                    </div>
                  </div>

                  {/* Add Row Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    {/* Search & Select Item with Product Name / SMPL SKU */}
                    <div className="sm:col-span-4 relative">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center justify-between">
                        <span>Search & Select {selectedItemType === 'PRODUCT' ? 'Product' : 'Material'}</span>
                        <span className="text-[10px] text-blue-600 font-normal">By Name or SMPL / SKU</span>
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={itemSearchQuery}
                          onChange={(e) => {
                            setItemSearchQuery(e.target.value);
                            setSelectedItemId('');
                            setIsItemDropdownOpen(true);
                          }}
                          onFocus={() => {
                            setIsItemDropdownOpen(true);
                            if (selectedItemType === 'PRODUCT') {
                              refreshProductsFromDB();
                            } else {
                              refreshRawMaterialsFromDB();
                            }
                          }}
                          placeholder={
                            selectedItemType === 'PRODUCT'
                              ? 'Search product name, SMPL code, or SKU...'
                              : 'Search raw material name or code...'
                          }
                          className="w-full bg-white border border-slate-300 rounded-md pl-2.5 pr-7 py-1.5 text-xs text-slate-900 font-medium focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs truncate"
                        />
                        {itemSearchQuery ? (
                          <button
                            type="button"
                            onClick={() => {
                              setItemSearchQuery('');
                              setSelectedItemId('');
                              setIsItemDropdownOpen(true);
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                          >
                            ×
                          </button>
                        ) : (
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-[10px]">
                            ▼
                          </span>
                        )}
                      </div>

                      {/* Dropdown Results Menu */}
                      {isItemDropdownOpen && itemSearchQuery.trim().length > 0 && (
                        <div
                          className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-xl divide-y divide-slate-100"
                          onMouseDown={(e) => e.preventDefault()}
                        >
                          {filteredAvailableItems.length === 0 ? (
                            <div className="p-3 text-xs text-slate-400 text-center">
                              No matching {selectedItemType === 'PRODUCT' ? 'products' : 'materials'} found.
                            </div>
                          ) : (
                            filteredAvailableItems.map((item: any) => {
                              const isSelected = selectedItemId === item.id;
                              const code = item.productCode || item.materialCode || item.sku || '';
                              const rate = selectedItemType === 'PRODUCT' ? item.sellingPrice : item.unitCost;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleItemSelect(item.id, selectedItemType)}
                                  className={`w-full px-3 py-2 text-left flex items-center justify-between text-xs transition ${
                                    isSelected
                                      ? 'bg-blue-50 text-blue-900 font-semibold'
                                      : 'hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <div className="min-w-0 pr-2">
                                    <div className="flex items-center gap-1.5">
                                      {code && (
                                        <span className="font-mono text-[11px] font-bold text-blue-600 px-1 py-0.2 rounded bg-blue-50 border border-blue-200 shrink-0">
                                          {code}
                                        </span>
                                      )}
                                      <span className="truncate font-medium">{item.name}</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                      Stock: {item.currentStock || 0} {item.unit || 'PCS'}
                                    </div>
                                  </div>
                                  <span className="font-bold text-slate-900 font-mono shrink-0">
                                    ₹{Number(rate || 0).toLocaleString('en-IN')}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quantity */}
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">Qty</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={inputQuantity}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || /^\d*\.?\d*$/.test(val)) {
                            setInputQuantity(val);
                          }
                        }}
                        className="w-full bg-white border border-slate-300 rounded-md py-1.5 px-1.5 text-xs text-center text-slate-900 font-bold font-mono focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs"
                      />
                    </div>

                    {/* Rate */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 text-right">Rate (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={inputRate === 0 ? '' : inputRate}
                        onChange={(e) => setInputRate(parseFloat(e.target.value || '0'))}
                        onFocus={(e) => e.target.select()}
                        placeholder="0.00"
                        className="w-full bg-white border border-slate-300 rounded-md py-1.5 px-2 text-xs text-right text-slate-900 font-bold font-mono focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>

                    {/* Discount % */}
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">Disc %</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={inputDiscount === 0 ? '' : inputDiscount}
                        onChange={(e) => setInputDiscount(parseFloat(e.target.value || '0'))}
                        onFocus={(e) => e.target.select()}
                        placeholder="0"
                        className="w-full bg-white border border-slate-300 rounded-md py-1.5 px-1 text-xs text-center text-slate-900 font-semibold font-mono focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>

                    {/* GST % */}
                    <div className="sm:col-span-1">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">GST %</label>
                      <select
                        value={inputGstPercent}
                        onChange={(e) => setInputGstPercent(parseFloat(e.target.value || '18'))}
                        className="w-full bg-white border border-slate-300 rounded-md py-1.5 px-1 text-xs text-center text-slate-900 font-bold font-mono focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs"
                      >
                        <option value="0">0%</option>
                        <option value="5">5%</option>
                        <option value="12">12%</option>
                        <option value="18">18%</option>
                        <option value="28">28%</option>
                      </select>
                    </div>

                    {/* Warranty Period for this item */}
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Warranty</label>
                      <input
                        type="text"
                        value={inputWarrantyPeriod}
                        onChange={(e) => setInputWarrantyPeriod(e.target.value)}
                        placeholder="e.g. 1 Year"
                        className="w-full bg-white border border-slate-300 rounded-md py-1.5 px-2 text-xs text-slate-900 focus:border-blue-600 focus:ring-1 focus:ring-blue-100 shadow-2xs"
                      />
                    </div>

                    {/* Add Item Button */}
                    <div className="sm:col-span-1">
                      <button
                        type="button"
                        onClick={handleAddItemToForm}
                        className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-xs font-bold flex items-center justify-center transition shadow-2xs cursor-pointer"
                        title="Add item to quotation"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {(() => {
                  if (!selectedItemId) return null;
                  const selItem: any =
                    selectedItemType === 'PRODUCT'
                      ? products.find((p) => p.id === selectedItemId)
                      : rawMaterials.find((rm) => rm.id === selectedItemId);
                  const avail = Number(selItem?.currentStock ?? 0);
                  if ((Number(inputQuantity) || 0) > avail) {
                    return (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                        <span>
                          Stock is not available! Available: {avail} {selItem?.unit || 'PCS'}, Requested: {inputQuantity}
                        </span>
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* Items Added Table */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Quotation Line Items ({formItems.length})
                  </div>
                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                    <table className="w-full text-left text-xs table-fixed">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                        <tr>
                          <th className="py-2.5 px-3 w-[36%]">Item Description</th>
                          <th className="py-2.5 px-2 text-center w-[13%]">Warranty</th>
                          <th className="py-2.5 px-2 text-center w-[9%]">Qty</th>
                          <th className="py-2.5 px-3 text-right w-[14%]">Rate (₹)</th>
                          <th className="py-2.5 px-2 text-center w-[8%]">Disc %</th>
                          <th className="py-2.5 px-2 text-center w-[8%]">GST %</th>
                          <th className="py-2.5 px-3 text-right w-[12%]">Total (₹)</th>
                          <th className="py-2.5 px-1 text-center w-[5%]"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {formItems.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-slate-400">
                              No items added yet. Choose a Product or Raw Material above and click &quot;+&quot;.
                            </td>
                          </tr>
                        ) : (
                          formItems.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/70 transition">
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-slate-900 truncate" title={item.productName}>
                                  {item.productName}
                                </div>
                                <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                  {item.sku} ({item.itemType})
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <span className="inline-block text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  {item.warrantyPeriod || formWarrantyPeriod || '1 Year'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-center font-bold font-mono text-slate-800">
                                {item.quantity} {item.unit}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                                ₹{item.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono text-slate-600">
                                {item.discount > 0 ? `${item.discount}%` : '-'}
                              </td>
                              <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-700">{item.gstPercent}%</td>
                              <td className="py-2.5 px-3 text-right font-mono font-black text-slate-900">
                                ₹{item.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-2.5 px-1 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFormItem(idx)}
                                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition"
                                  title="Remove item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Calculation Summary Card */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="text-xs text-slate-500">
                    <div>* All taxes calculated automatically based on entered GST rates.</div>
                    <div>* Freight charges of ₹{formCalculations.freightCharges} added with 18% IGST.</div>
                    <div>* Confirmed quotations unlock immediate handoff to Product Team.</div>
                  </div>
                  <div className="w-full sm:w-64 space-y-1.5 text-xs text-right">
                    <div className="flex justify-between text-slate-600">
                      <span>Qty Amt:</span>
                      <span className="font-semibold">
                        ₹{formCalculations.rawItemsSubtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>+ GST:</span>
                      <span className="font-semibold">
                        +₹{formCalculations.taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-700">
                      <span>- Discount:</span>
                      <span className="font-semibold">
                        -₹{formCalculations.discountAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>+ Freight:</span>
                      <span className="font-semibold">
                        +₹{formCalculations.freightCharges.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-black text-slate-900 border-t border-slate-200 pt-1">
                      <span>Total Amount:</span>
                      <span className="text-blue-700">₹{formCalculations.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>

                {/* Terms & Conditions & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Terms & Conditions</label>
                    <textarea
                      rows={3}
                      value={formTerms}
                      onChange={(e) => setFormTerms(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-blue-600 font-sans"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Remarks / Serial Number Notes</label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Sr.No.105 (Replacement is given only when serial number is present on the cable)..."
                      value={formNotes}
                      onChange={(e) => setFormNotes(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div className="p-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveQuotation('Draft')}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveQuotation('Confirmed')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow-sm cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save as Confirmed</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* VIEW & PRINT QUOTATION / TAX INVOICE FORMAT MODAL */}
        {/* MATCHES THE SUNYASH MULTI TRADING PVT LTD FORMAT (IMAGE) */}
        {/* ======================================================== */}
        {isViewModalOpen && selectedQuotation && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static print:inset-auto print:overflow-visible">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[94vh] flex flex-col my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200 print:border-none print:shadow-none print:max-w-none print:w-full print:max-h-none print:m-0 print:overflow-visible print:rounded-none">
              {/* Modal Top Control Bar */}
              <div className="p-3.5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-slate-100/90 print:hidden">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-slate-900 text-xs">
                    Quotation Document: {selectedQuotation.quotationNumber}
                  </span>
                  {renderStatusBadge(selectedQuotation.status)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectedQuotation && handleQuickDownloadPdf(selectedQuotation)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Document</span>
                  </button>
                  <button
                    onClick={() => setIsViewModalOpen(false)}
                    className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Exact Paper Document Formatted Container (Matches User's Sunyash Quotation PDF) */}
              <div id="quotation-print-area" className="p-4 md:p-8 overflow-y-auto flex-1 font-sans text-slate-900 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
                {(() => {
                  const cust = customers.find((c) => c.id === selectedQuotation.customerId);
                  const accountName = selectedQuotation.customerName || cust?.name || 'N/A';
                  const contactName = selectedQuotation.contactPerson || cust?.contactPerson || 'N/A';
                  const billAddress = selectedQuotation.billingAddress || '';
                  const billCity = selectedQuotation.billingCity || '';
                  const billState = selectedQuotation.billingState || '';
                  const billPincode = selectedQuotation.billingPincode || '';
                  const shipAddress = selectedQuotation.shippingAddress || billAddress;
                  const shipCity = selectedQuotation.shippingCity || billCity;
                  const shipState = selectedQuotation.shippingState || billState;
                  const shipPincode = selectedQuotation.shippingPincode || billPincode;
                  const gstNo = selectedQuotation.customerGst || cust?.gstNumber || 'N/A';
                  const phoneNo = selectedQuotation.customerPhone || cust?.mobile || cust?.phone || 'N/A';

                  const itemsTotal = (selectedQuotation.items || []).reduce((sum, it) => sum + (it.rate * it.quantity), 0);
                  const freight = Number(selectedQuotation.freightCharges ?? (selectedQuotation.subtotal > itemsTotal ? selectedQuotation.subtotal - itemsTotal : 0));
                  const subTotal = itemsTotal + freight;
                  const discountVal = Number(selectedQuotation.discount || 0);
                  const taxVal = Number(selectedQuotation.taxAmount || 0);
                  const adjVal = Number(selectedQuotation.adjustment || 0);
                  const grandTotalVal = Number(selectedQuotation.totalAmount || (subTotal - discountVal + taxVal + adjVal));

                  const fmtPrice = (val: number) =>
                    `Rs. ${val.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

                  return (
                    <div className="max-w-[820px] mx-auto bg-white shadow-lg print:shadow-none print:max-w-none text-[#111] font-sans">
                      {/* PAGE 1 */}
                      <div className="p-8 md:p-10 min-h-[1050px] flex flex-col justify-between print:min-h-0 print:p-8">
                        <div>
                          {/* Header: Company Logo & Details (Left) + Big Serif "Quote" & Meta (Right) */}
                          <div className="flex justify-between items-start pb-4">
                            {/* Company Branding */}
                            <div className="flex items-start gap-4">
                              <img
                                src="/sunyash-logo.png"
                                alt="Sunyash Logo"
                                className="w-16 h-16 object-contain shrink-0 mt-0.5"
                              />
                              <div className="text-[12px] leading-tight text-slate-800 space-y-0.5">
                                <div className="font-bold text-[14px] text-black">Sunyash Multi Trading Pvt Ltd</div>
                                <div>Devyani Heights, B-5, Kaspate Wasti Rd</div>
                                <div>Pune</div>
                                <div>Maharashtra</div>
                                <div>India 411057</div>
                                <div className="font-semibold text-black">GSTIN: 27AAXCS4923Q1Z8</div>
                                <div>Phone: 9503009988 &nbsp; Email: sales@mapout24.com</div>
                              </div>
                            </div>

                            {/* Quote Title & Details */}
                            <div className="text-right">
                              <h1 className="text-4xl font-serif font-normal text-black tracking-tight">Quote</h1>
                              <div className="text-[12px] text-slate-800 mt-2 space-y-0.5">
                                <div>
                                  Valid Until: {formatIndianDate(selectedQuotation.validUntil) || '21/10/2026'}
                                </div>
                                <div className="font-medium">
                                  Quote Number : {selectedQuotation.quotationNumber}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* BILL TO & SHIP TO Columns */}
                          <div className="grid grid-cols-2 gap-8 pt-4 pb-3 text-[12px] leading-snug">
                            {/* BILL TO */}
                            <div>
                              <div className="font-bold text-[13px] text-black uppercase mb-1">BILL TO:</div>
                              <div className="font-bold text-[13px] text-black mb-0.5">{accountName}</div>
                              {billAddress && <div className="text-slate-800">{billAddress}</div>}
                              {billCity && <div className="text-slate-800">{billCity}</div>}
                              {(billState || billPincode) && (
                                <div className="text-slate-800">
                                  {[billState, billPincode].filter(Boolean).join(' - ')}
                                </div>
                              )}
                              <div className="text-slate-800">India</div>
                              <div className="font-semibold text-black mt-1">GST No - {gstNo}</div>
                            </div>

                            {/* SHIP TO */}
                            <div>
                              <div className="font-bold text-[13px] text-black uppercase mb-1">SHIP TO:</div>
                              <div className="font-bold text-[13px] text-black mb-0.5">{accountName}</div>
                              {shipAddress && <div className="text-slate-800">{shipAddress}</div>}
                              {shipCity && <div className="text-slate-800">{shipCity}</div>}
                              {(shipState || shipPincode) && (
                                <div className="text-slate-800">
                                  {[shipState, shipPincode].filter(Boolean).join(' - ')}
                                </div>
                              )}
                              <div className="text-slate-800">India</div>
                              <div className="font-semibold text-black mt-1">Mo No - {phoneNo}</div>
                            </div>
                          </div>

                          {/* Account & Quote Stage Bar */}
                          <div className="bg-slate-50 border-y border-slate-200 py-1.5 px-3 my-3 text-[12px] flex justify-between items-start">
                            <div className="space-y-0.5">
                              <div>
                                <span className="text-slate-700">Account Name:</span>
                                <span className="font-bold text-black ml-1">{accountName}</span>
                              </div>
                              <div>
                                <span className="text-slate-700">Contact Name:</span>
                                <span className="font-bold text-black ml-1">{contactName}</span>
                              </div>
                            </div>
                            <div>
                              <span className="text-slate-700">Quote Stage:</span>
                              <span className="font-bold text-black ml-1">
                                {selectedQuotation.status || 'Draft'}
                              </span>
                            </div>
                          </div>

                          {/* Products Table */}
                          <div className="mt-4">
                            <table className="w-full text-left border-collapse text-[12px]">
                              <thead>
                                <tr className="border-t-2 border-b-2 border-slate-300 font-bold text-black">
                                  <th className="py-2 pr-2 w-12">S.No.</th>
                                  <th className="py-2 px-2">Product Details</th>
                                  <th className="py-2 px-2 w-20">Quantity</th>
                                  <th className="py-2 px-2 w-28 text-right">List Price</th>
                                  <th className="py-2 pl-2 w-32 text-right">Total</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {(selectedQuotation.items || []).map((it, idx) => (
                                  <tr key={idx} className="align-top">
                                    <td className="py-2.5 pr-2 font-medium text-slate-800">{idx + 1}</td>
                                    <td className="py-2.5 px-2">
                                      <div className="font-medium text-black">{it.productName}</div>
                                      {it.sku && it.sku !== it.productName && (
                                        <div className="text-[11px] text-slate-500 font-mono">{it.sku}</div>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-2 font-medium text-slate-900">{it.quantity}</td>
                                    <td className="py-2.5 px-2 text-right font-medium text-slate-900">
                                      {fmtPrice(it.rate)}
                                    </td>
                                    <td className="py-2.5 pl-2 text-right font-medium text-slate-900">
                                      {fmtPrice(it.rate * it.quantity)}
                                    </td>
                                  </tr>
                                ))}

                                {/* Shipping Charges line item if present */}
                                {freight > 0 && (
                                  <tr className="align-top">
                                    <td className="py-2.5 pr-2 font-medium text-slate-800">
                                      {(selectedQuotation.items || []).length + 1}
                                    </td>
                                    <td className="py-2.5 px-2 font-medium text-black">Shipping Charges</td>
                                    <td className="py-2.5 px-2 font-medium text-slate-900">1</td>
                                    <td className="py-2.5 px-2 text-right font-medium text-slate-900">
                                      {fmtPrice(freight)}
                                    </td>
                                    <td className="py-2.5 pl-2 text-right font-medium text-slate-900">
                                      {fmtPrice(freight)}
                                    </td>
                                  </tr>
                                )}
                              </tbody>
                            </table>

                            {/* Dotted line below table */}
                            <div className="border-b border-dotted border-slate-300 mt-1 mb-2"></div>

                            {/* Financial Summary */}
                            <div className="flex justify-end pt-1 pb-4">
                              <div className="w-72 text-[12px] space-y-1">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-black">Sub Total</span>
                                  <span className="font-bold text-black">{fmtPrice(subTotal)}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-700">
                                  <span>Discount</span>
                                  <span>
                                    {fmtPrice(
                                      Number(selectedQuotation.discountAmount) ||
                                        (selectedQuotation.items || []).reduce(
                                          (s, it) => s + ((it.rate * it.quantity * (it.discount || 0)) / 100),
                                          0
                                        )
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between items-center text-slate-700">
                                  <span>Tax</span>
                                  <span>{fmtPrice(taxVal)}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-700">
                                  <span>Adjustment</span>
                                  <span>{fmtPrice(adjVal)}</span>
                                </div>
                                <div className="flex justify-between items-center font-bold text-[13px] text-black pt-1.5 border-t border-slate-300">
                                  <span>Grand Total</span>
                                  <span>{fmtPrice(grandTotalVal)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Terms, QR & Bank Details */}
                        <div className="pt-4 space-y-4">
                          {/* Terms and Conditions */}
                          <div className="border-t border-slate-300 pt-3">
                            <h2 className="font-bold text-[13px] text-black mb-2">Terms and Conditions</h2>
                            <div className="text-[12px] leading-relaxed text-slate-800 space-y-1">
                              <div>
                                <span className="font-bold">Delivery: </span>
                                <span>
                                  {selectedQuotation.deliveryTerms ||
                                    '10-15 Working Days After Receiving Purchase Order & Full Payment.'}
                                </span>
                              </div>
                              <div>
                                <span className="font-bold">Product Warranty : </span>
                                <span>
                                  {selectedQuotation.warrantyTerms ||
                                    '6 Month Free Replacement Warranty only applicable for Data Cables and 1 Year Warranty Applicable for GPS Telematics Devices.'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Scan To Pay UPI */}
                          <div>
                            <div className="text-[12px] text-slate-700 mb-1.5 font-medium">Scan To Pay UPI</div>
                            <div className="flex items-start gap-4">
                              <div>
                                <img
                                  src="/sunyash-upi-qr.png"
                                  alt="Scan to pay UPI"
                                  className="w-28 h-28 object-contain border border-slate-200 p-1 bg-white shadow-xs"
                                />
                                <div className="text-[10px] text-slate-600 font-mono mt-1">
                                  UPI ID: mnshinde2011-6@okhdfcbank
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Bank Details */}
                          <div className="text-[12px] leading-snug space-y-0.5">
                            <div className="font-bold text-[13px] text-black mb-1">Bank Details :</div>
                            <div>
                              <span className="font-bold text-black">Bank Name: </span>
                              <span className="text-slate-800">HDFC Bank Ltd</span>
                            </div>
                            <div>
                              <span className="font-bold text-black">Account Name : </span>
                              <span className="text-slate-800">Sunyash Multi Trading Pvt Ltd</span>
                            </div>
                            <div>
                              <span className="font-bold text-black">Account Number : </span>
                              <span className="text-slate-800">50200023896104</span>
                            </div>
                            <div>
                              <span className="font-bold text-black">IFSC Code : </span>
                              <span className="text-slate-800">HDFC0004887</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* PAGE BREAK INDICATOR (Screen Preview) */}
                      <div className="my-6 border-t-2 border-dashed border-slate-300 relative print:hidden">
                        <span className="absolute left-1/2 -top-3 -translate-x-1/2 bg-slate-200 text-slate-700 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
                          Page 2
                        </span>
                      </div>

                      {/* PAGE 2 */}
                      <div className="p-8 md:p-10 min-h-[700px] flex flex-col justify-between print:break-before-page print:min-h-0 print:p-8">
                        <div>
                          {/* Bank Address */}
                          <div className="font-bold text-[13px] text-black mb-4">
                            Bank Address:- WAKAD PUNE MAHARASHTRA
                          </div>

                          {/* 7-Row Boxed Terms Table */}
                          <div className="border-2 border-black divide-y-2 divide-black text-[12px] font-bold text-black">
                            <div className="p-2 px-3">
                              Price Valid with MOQ and all parts as 1 PO
                            </div>
                            <div className="p-2 px-3 flex">
                              <span className="w-36 shrink-0">Payment</span>
                              <span>: 100 % Advance</span>
                            </div>
                            <div className="p-2 px-3 flex">
                              <span className="w-36 shrink-0">Tax, Shipping</span>
                              <span>: Extra if applicable</span>
                            </div>
                            <div className="p-2 px-3 flex">
                              <span className="w-36 shrink-0">Quote Validity</span>
                              <span>: 7 Days or till quoted stock available</span>
                            </div>
                            <div className="p-2 px-3 flex">
                              <span className="w-36 shrink-0">Ex Works</span>
                              <span>: Sunyash Multi Trading</span>
                            </div>
                            <div className="p-2 px-3 flex">
                              <span className="w-36 shrink-0">Terms</span>
                              <span>: Sunyash Multi Trading Pvt Ltd - India</span>
                            </div>
                            <div className="p-2 px-3">
                              Stock Subjected to Prior Sale, we may not be able to support if quoted stock lost
                            </div>
                          </div>

                          {/* Authorized Signatory */}
                          <div className="font-mono text-[13px] text-black space-y-4 pt-8">
                            <div>Authorized Signatory:</div>
                            <div className="pt-2 font-sans font-medium text-[13px]">
                              {selectedQuotation.signatory || 'Ms. Mayuri Shinde'}
                            </div>
                          </div>
                        </div>

                        {/* Computer Generated Disclaimer */}
                        <div className="text-center text-[10px] font-medium text-slate-400 pt-8 italic print:hidden">
                          Sunyash Multi Trading Pvt Ltd &bull; Computer Generated Quotation
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Modal Footer Workflow Actions */}
              <div className="p-4 border-t border-slate-200 flex flex-wrap items-center justify-between bg-slate-50 shrink-0 print:hidden">
                <div className="text-xs">
                  {selectedQuotation.status === 'Customer Approved' || selectedQuotation.status === 'Approved' || selectedQuotation.status === 'Confirmed' ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Customer Approved! Click &quot;Generate Invoice&quot; to create invoice for payment.</span>
                    </span>
                  ) : selectedQuotation.status === 'Invoice Generated' ? (
                    <span className="text-purple-700 font-bold flex items-center gap-1.5">
                      <Receipt className="w-4 h-4 text-purple-600" />
                      <span>Invoice Generated! Customer payment pending before production.</span>
                    </span>
                  ) : (
                    <span className="text-slate-500 font-medium">
                      Current Status: <strong className="text-slate-900">{selectedQuotation.status}</strong>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* GENERATE INVOICE: Appears ONLY when Customer Approved */}
                  {(selectedQuotation.status === 'Customer Approved' || selectedQuotation.status === 'Approved' || selectedQuotation.status === 'Confirmed') && (
                    <button
                      onClick={() => {
                        handleGenerateInvoice(selectedQuotation);
                      }}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer animate-pulse"
                      title="Generate official Invoice from this approved quotation"
                    >
                      <Receipt className="w-4 h-4" />
                      <span>Generate Invoice</span>
                    </button>
                  )}

                  {selectedQuotation.status === 'Invoice Generated' && (
                    <Link
                      href="/sales/invoices"
                      className="px-3.5 py-2 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-800 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>View Invoices & Payments →</span>
                    </Link>
                  )}

                  {/* Customer Decision Actions after Follow-up */}
                  {(selectedQuotation.status === 'Sent to Customer' ||
                    selectedQuotation.status === 'Sent to Client' ||
                    selectedQuotation.status === 'Follow-up Required') && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          updateQuotationStatus(selectedQuotation.id, 'Customer Approved');
                          setSelectedQuotation((prev) => (prev ? { ...prev, status: 'Customer Approved' as QuotationStatus } : null));
                          showNotification('success', `Quotation ${selectedQuotation.quotationNumber} is marked as Customer Approved! You can now generate the Invoice.`);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Customer Approved</span>
                      </button>

                      <button
                        onClick={() => {
                          handleOpenFollowUpModal(selectedQuotation);
                        }}
                        className="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Schedule Follow-up</span>
                      </button>

                      <button
                        onClick={() => {
                          updateQuotationStatus(selectedQuotation.id, 'Customer Rejected');
                          setSelectedQuotation((prev) => (prev ? { ...prev, status: 'Customer Rejected' as QuotationStatus } : null));
                          showNotification('error', `Quotation ${selectedQuotation.quotationNumber} marked as Customer Rejected.`);
                        }}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                      >
                        Customer Rejected
                      </button>
                    </div>
                  )}

                  {/* Send via WhatsApp / Email Button */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenSendModal(selectedQuotation, 'whatsapp')}
                      className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition"
                      title="Send Quotation via WhatsApp"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-white" />
                      <span>Send WhatsApp</span>
                    </button>

                    <button
                      onClick={() => handleOpenSendModal(selectedQuotation, 'email')}
                      className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 cursor-pointer transition"
                      title="Send Quotation via Email"
                    >
                      <Mail className="w-3.5 h-3.5 text-white" />
                      <span>Send Email</span>
                    </button>
                  </div>

                  {selectedQuotation.status === 'Draft' && (
                    <button
                      onClick={() => {
                        updateQuotationStatus(selectedQuotation.id, 'Sent to Customer');
                        setSelectedQuotation((prev) => (prev ? { ...prev, status: 'Sent to Customer' as QuotationStatus } : null));
                        showNotification('success', `Quotation ${selectedQuotation.quotationNumber} marked as Sent to Customer.`);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-sm flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send to Customer</span>
                    </button>
                  )}

                  <button
                    onClick={() => setIsViewModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* QUICK FOLLOW-UP MODAL */}
        {isFollowUpModalOpen && followUpTargetQuote && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    <PhoneCall className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Quotation Follow-Up</h3>
                    <p className="text-[11px] text-slate-500">Record customer interaction & schedule next follow-up</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsFollowUpModalOpen(false)}
                  className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveFollowUp} className="p-6 space-y-4 text-xs">
                {/* Linked Quote & Customer card */}
                <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-3 grid grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Customer</span>
                    <span className="font-bold text-slate-900 text-xs">{followUpTargetQuote.customerName}</span>
                    <span className="text-[10px] font-mono text-blue-700 block">{followUpTargetQuote.customerNumber || 'CUS-101'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-500 block">Quotation No.</span>
                    <span className="font-mono font-bold text-blue-700 text-xs">{followUpTargetQuote.quotationNumber}</span>
                    <span className="text-[10px] text-slate-500 block">Amount: ₹{followUpTargetQuote.totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Follow-up Date</label>
                    <input
                      type="date"
                      value={fuDate}
                      onChange={(e) => setFuDate(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Follow-up Time</label>
                    <input
                      type="text"
                      placeholder="e.g. 11:00 AM"
                      value={fuTime}
                      onChange={(e) => setFuTime(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Follow-up Type</label>
                    <select
                      value={fuType}
                      onChange={(e) => setFuType(e.target.value as any)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    >
                      <option value="Call">Call</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Email">Email</option>
                      <option value="Meeting">Meeting</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Salesperson</label>
                    <input
                      type="text"
                      value={fuSalesperson}
                      onChange={(e) => setFuSalesperson(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Follow-up Notes / Customer Response</label>
                  <textarea
                    rows={3}
                    placeholder="Describe discussion, client objections, terms negotiated, next steps..."
                    value={fuNotes}
                    onChange={(e) => setFuNotes(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-blue-600 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Next Follow-up Date</label>
                  <input
                    type="date"
                    value={fuNextDate}
                    onChange={(e) => setFuNextDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsFollowUpModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Follow-up</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* SEND QUOTATION MODAL (WhatsApp & Email) */}
        {isSendModalOpen && sendTargetQuote && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full my-auto max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-white ${sendChannel === 'whatsapp' ? 'bg-emerald-600' : 'bg-blue-600'}`}>
                    {sendChannel === 'whatsapp' ? <MessageSquare className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Send Quotation {sendTargetQuote.quotationNumber}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Recipient: <strong>{sendRecipientName || sendTargetQuote.customerName}</strong>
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

              <div className="p-6 space-y-4 text-xs overflow-y-auto max-h-[calc(92vh-130px)]">
                {/* Select Channel */}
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
                      <span>WhatsApp Message</span>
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
                      <span>Direct Email</span>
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
                        The exact official Quotation PDF will be automatically generated and attached to the email sent to the recipient. No manual download or attachment is required!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-2">
                        <span>WhatsApp Message + Official PDF</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-700 text-white font-semibold">ImageKit Cloud Link</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        Generates the exact official Quotation PDF and hosts it on ImageKit. The customer receives full quotation specs with a direct link to view/download the official PDF document.
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickDownloadPdf(sendTargetQuote)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100/50 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Save Local PDF</span>
                        </button>
                        {hostedQuotationPdfUrl && (
                          <a
                            href={hostedQuotationPdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Preview Cloud PDF</span>
                          </a>
                        )}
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

                {/* Fetched Quotation Summary Box */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Total Amount Quoted</div>
                    <div className="text-base font-extrabold text-slate-900 mt-0.5">
                      ₹{sendTargetQuote.totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Quotation Status</div>
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      {sendTargetQuote.status}
                    </span>
                  </div>
                </div>

                {/* Message Preview & Edit */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      Auto-generated Quotation Message (Editable)
                    </label>
                    <span className="text-[10px] text-slate-400">Fetched automatically</span>
                  </div>
                  <textarea
                    rows={7}
                    value={sendMessageText}
                    onChange={(e) => setSendMessageText(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-[11px] font-mono leading-relaxed text-slate-800 focus:bg-white focus:border-blue-600 focus:outline-none resize-none"
                  />
                </div>

                {/* Additional Attachments Section */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                      <span>Additional Customer Attachments</span>
                      <span className="text-[10px] font-normal text-slate-500">
                        (Catalogues, spec sheets, photos, drawings)
                      </span>
                    </div>

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg cursor-pointer transition">
                      <Upload className="w-3.5 h-3.5 text-blue-600" />
                      <span>{isUploadingAttachment ? 'Uploading...' : '+ Attach File'}</span>
                      <input
                        type="file"
                        onChange={handleFileUpload}
                        disabled={isUploadingAttachment}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {sendAttachments.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic">
                      The official Quotation PDF is automatically attached. You can optionally attach extra files here (catalogues, brochures, or specs) to send along with the quotation.
                    </p>
                  ) : (
                    <div className="space-y-1.5 pt-1">
                      {sendAttachments.map((att, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs shadow-2xs"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-800 truncate" title={att.name}>
                              {att.name}
                            </span>
                            {att.size && (
                              <span className="text-[10px] text-slate-400">
                                ({Math.round(att.size / 1024)} KB)
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {att.url && (
                              <a
                                href={att.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-blue-600 hover:underline flex items-center gap-0.5"
                              >
                                View <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(idx)}
                              className="text-slate-400 hover:text-rose-600 p-0.5 rounded cursor-pointer"
                              title="Remove attachment"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Modal Actions */}
                <div className="pt-3 flex items-center justify-between border-t border-slate-200">
                  <div className="text-[11px] text-slate-500">
                    {sendChannel === 'whatsapp' ? (
                      <span>Opens WhatsApp with prefilled quotation breakdown</span>
                    ) : (
                      <span>Sends email directly with Quotation PDF attached</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isSendingEmail || isPreparingWhatsApp}
                      onClick={() => setIsSendModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isSendingEmail || isPreparingWhatsApp}
                      onClick={handleExecuteSend}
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
                      ) : isPreparingWhatsApp ? (
                        <>
                          <Clock className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating & Uploading PDF...</span>
                        </>
                      ) : sendChannel === 'whatsapp' ? (
                        <>
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Send via WhatsApp with PDF</span>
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
      </div>
    </DashboardLayout>
  );
}

export default function QuotationsPage() {
  return (
    <Suspense
      fallback={
        <DashboardLayout roleTitle="Sales Management" roleBadge="Sales Rep" navItems={SALES_NAV}>
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <Clock className="w-5 h-5 animate-spin text-blue-600" />
              <span>Loading Quotations...</span>
            </div>
          </div>
        </DashboardLayout>
      }
    >
      <QuotationsPageContent />
    </Suspense>
  );
}
