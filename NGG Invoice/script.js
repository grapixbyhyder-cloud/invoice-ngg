/* INITIALIZE */
document.addEventListener("DOMContentLoaded", () => {
  showPinEntry();
});

/* PIN ENTRY */
// PIN can be entered as: ngg#2024 or NGG#2024 (case insensitive for letters)
const CORRECT_PINS = ["ngg#2024", "NGG#2024"];

function showPinEntry() {
  const pinOverlay = document.getElementById("pin-overlay");
  const pinInput = document.getElementById("pinInput");
  const pinSubmit = document.getElementById("pinSubmit");
  const pinError = document.getElementById("pinError");
  const pinButtonText = pinSubmit.querySelector(".button-text");
  const pinSpinner = pinSubmit.querySelector(".spinner");

  // Check if already logged in via login page
  if (sessionStorage.getItem("isLoggedIn") === "true") {
    document.querySelector(".container").style.display = "block";
    if (pinOverlay) pinOverlay.style.display = "none";
    loadInvoiceData();
    renderRemoveButtons();
    return;
  }

  if (pinOverlay) pinOverlay.style.display = "flex";
  if (pinInput) pinInput.focus();

  const togglePinButtonLoading = (isLoading) => {
    if (!pinSubmit || !pinButtonText || !pinSpinner) return;
    if (isLoading) {
      pinSubmit.setAttribute('disabled', 'disabled');
      pinButtonText.style.display = "none";
      pinSpinner.style.display = "inline-block";
    } else {
      pinSubmit.removeAttribute('disabled');
      pinButtonText.style.display = "inline";
      pinSpinner.style.display = "none";
    }
  };

  const handlePinAttempt = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (!pinInput) return;
    
    // Get the entered PIN and clean it up
    let entered = (pinInput.value || '').toString().trim();
    
    if (!entered) {
      if (pinError) pinError.textContent = "Please enter a PIN.";
      return;
    }
    
    togglePinButtonLoading(true);
    
    // Small delay for better UX
    await new Promise(resolve => setTimeout(resolve, 100));

    // Check PIN against all valid PINs
    let isValid = false;
    for (let validPin of CORRECT_PINS) {
      if (entered === validPin) {
        isValid = true;
        break;
      }
    }

    if (isValid) {
      if (document.querySelector(".container")) {
        document.querySelector(".container").style.display = "block";
      }
      if (pinOverlay) pinOverlay.style.display = "none";
      if (pinError) pinError.textContent = "";
      pinInput.value = "";
      loadInvoiceData();
      renderRemoveButtons();
      togglePinButtonLoading(false);
      return;
    }

    // Incorrect PIN
    if (pinError) pinError.textContent = "Invalid PIN. Please try again. (Hint: ngg#2024)";
    if (pinInput) {
      pinInput.classList.add("shake");
      setTimeout(() => pinInput.classList.remove("shake"), 300);
      pinInput.value = "";
      pinInput.focus();
    }
    togglePinButtonLoading(false);
  };

  if (pinSubmit) pinSubmit.addEventListener('click', handlePinAttempt);
  if (pinInput) {
    pinInput.addEventListener('keydown', (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handlePinAttempt(e);
      }
    });
  }

  // Accessibility: allow Escape to clear PIN
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pinInput) {
      pinInput.value = '';
      if (pinError) pinError.textContent = '';
    }
  });
}

/* ADD ROW */
function addRow() {
  const row = document.createElement("tr");
  row.classList.add("item-row");

  row.innerHTML = `
    <td><input type="text" placeholder="Item description"></td>
    <td><input type="number" class="qty" value="1" min="1"></td>
    <td><input type="number" class="price" value="0.00" min="0" step="0.01"></td>
    <td class="total">0.00</td>
  `;

  document.querySelector("#items tbody").appendChild(row);
  updateTotals();
  saveInvoiceData();
  renderRemoveButtons();
}

/* RENDER REMOVE BUTTONS IN TOOLBAR */
function renderRemoveButtons() {
  const container = document.getElementById("removeButtonsContainer");
  container.innerHTML = "";
  const rows = document.querySelectorAll("#items tbody tr");
  
  rows.forEach((row, index) => {
    const btn = document.createElement("button");
    btn.className = "remove-toolbar-btn";
    btn.innerText = `Remove ${index + 1}`;
    btn.onclick = () => {
      row.remove();
      updateTotals();
      saveInvoiceData();
      renderRemoveButtons();
    };
    container.appendChild(btn);
  });
}

/* CALCULATION */
function updateTotals() {
  let subtotal = 0;

  document.querySelectorAll("#items tbody tr").forEach(row => {
    const qty = +row.querySelector(".qty").value || 0;
    const price = +row.querySelector(".price").value || 0;

    const total = qty * price;
    row.querySelector(".total").innerText = total.toFixed(2);

    subtotal += total;
  });

  document.getElementById("subtotal").innerText = subtotal.toFixed(2);

  const tax = +document.getElementById("tax").value || 0;
  const discount = +document.getElementById("discount").value || 0;

  let final = subtotal + (subtotal * tax / 100);
  final -= (final * discount / 100);

  document.getElementById("finalTotal").innerText = final.toFixed(2);
}

/* STORAGE LOGIC */
function saveInvoiceData() {
  const items = [];
  document.querySelectorAll(".item-row").forEach(row => {
    items.push({
      desc: row.querySelector("input[type='text']").value,
      qty: row.querySelector(".qty").value,
      price: row.querySelector(".price").value
    });
  });

  const data = {
    invoiceNo: document.getElementById("invoiceNo").value,
    invoiceDate: document.getElementById("invoiceDate").value,
    dueDate: document.getElementById("dueDate").value,
    fromName: document.getElementById("fromName").value,
    fromAddress: document.getElementById("fromAddress").value,
    billTo: document.getElementById("billTo").value,
    billAddress: document.getElementById("billAddress").value,
    tax: document.getElementById("tax").value,
    discount: document.getElementById("discount").value,
    items: items
  };

  localStorage.setItem("ngg_invoice_data", JSON.stringify(data));
}

function loadInvoiceData() {
  const saved = localStorage.getItem("ngg_invoice_data");
  if (!saved) return;
  const data = JSON.parse(saved);

  document.getElementById("invoiceNo").value = data.invoiceNo || "";
  document.getElementById("invoiceDate").value = data.invoiceDate || "";
  document.getElementById("dueDate").value = data.dueDate || "";
  document.getElementById("fromName").value = data.fromName || "";
  document.getElementById("fromAddress").value = data.fromAddress || "";
  document.getElementById("billTo").value = data.billTo || "";
  document.getElementById("billAddress").value = data.billAddress || "";
  document.getElementById("tax").value = data.tax || 0;
  document.getElementById("discount").value = data.discount || 0;

  if (data.items && data.items.length > 0) {
    const tbody = document.querySelector("#items tbody");
    tbody.innerHTML = "";
    data.items.forEach(item => {
      const row = document.createElement("tr");
      row.classList.add("item-row");
      const descEscaped = (item.desc || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const qtyEscaped = parseFloat(item.qty || 0);
      const priceEscaped = parseFloat(item.price || 0);
      row.innerHTML = `
        <td><input type="text" placeholder="Item description" value="${descEscaped}"></td>
        <td><input type="number" class="qty" value="${qtyEscaped}" min="1"></td>
        <td><input type="number" class="price" value="${priceEscaped}" min="0" step="0.01"></td>
        <td class="total">0.00</td>
      `;
      tbody.appendChild(row);
    });
  }

  updateTotals();
  renderRemoveButtons();
  document.querySelectorAll('textarea').forEach(tx => {
    tx.style.height = 'auto';
    tx.style.height = tx.scrollHeight + 'px';
  });
}

document.addEventListener("input", (e) => {
  if (e.target.classList.contains("error-field")) {
    e.target.classList.remove("error-field");
  }

  if (e.target.tagName.toLowerCase() === 'textarea') {
    e.target.style.height = 'auto';
    e.target.style.height = e.target.scrollHeight + 'px';
  }

  updateTotals();
  saveInvoiceData();
});

/* ORIENTATION LOCK */
async function lockOrientation() {
  try {
    const element = document.documentElement;
    if (element.requestFullscreen) await element.requestFullscreen();
    else if (element.webkitRequestFullscreen) await element.webkitRequestFullscreen();

    if (screen.orientation && screen.orientation.lock) {
      await screen.orientation.lock('landscape');
    } else {
      throw new Error("Orientation lock not supported");
    }
  } catch (err) {
    alert("Your browser or device doesn't support automatic rotation lock. Please rotate your device manually.");
  }
}

/* EXIT FULLSCREEN */
async function exitFullscreen() {
  if (document.exitFullscreen) await document.exitFullscreen();
  else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();

  if (screen.orientation && screen.orientation.unlock) {
    screen.orientation.unlock();
  }
}

function handleFullscreenChange() {
  const exitBtn = document.getElementById("exitFullscreenBtn");
  const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (exitBtn) exitBtn.style.display = isFullscreen ? "inline-block" : "none";
}

document.addEventListener("fullscreenchange", handleFullscreenChange);
document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

/* ============================================
   PDF GENERATION - Professional Native jsPDF
   ============================================ */
async function generatePDF() {
  // Validation
  const requiredIds = ["invoiceNo", "invoiceDate", "fromName", "billTo"];
  let isValid = true;

  requiredIds.forEach(id => {
    const el = document.getElementById(id);
    if (el && !el.value.trim()) {
      el.classList.add("error-field");
      isValid = false;
    }
  });

  if (!isValid) {
    alert("Please fill in all required fields (highlighted in red) before downloading.");
    return;
  }

  if (!window.jspdf) {
    alert("PDF library is not loaded. Please refresh the page and try again.");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Page setup
  const pageWidth = 210;  // A4 width in mm
  const pageHeight = 297; // A4 height in mm
  const margin = 15;
  const contentWidth = pageWidth - (margin * 2);

  // Color palette
  const COLORS = {
    primary: [59, 130, 246],      // Professional blue
    primaryDark: [37, 99, 235],   // Darker blue
    text: [31, 41, 55],           // Dark gray text
    textLight: [107, 114, 128],   // Light gray text
    border: [229, 231, 235],      // Light border
    tableHeader: [59, 130, 246],  // Table header blue
    tableAlt: [249, 250, 251],    // Alternating row color
    totalBg: [239, 246, 255],     // Light blue for total
  };

  let cursorY = margin;

  // ==========================================
  // HEADER SECTION
  // ==========================================
  
  // Attempt to load logo (client-side) and draw it; fallback to colored rectangle
  let logoDataUrl = null;
  try {
    const resp = await fetch('logo.png');
    if (resp && resp.ok) {
      const blob = await resp.blob();
      logoDataUrl = await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    }
  } catch (e) {
    logoDataUrl = null;
  }

  if (logoDataUrl) {
    // Draw actual logo on the left (larger, better proportioned)
    const logoW = 60; const logoH = 20;
    try { doc.addImage(logoDataUrl, 'PNG', margin, cursorY - 2, logoW, logoH); } catch(e) { /* ignore image failures */ }
  } else {
    doc.setFillColor(...COLORS.primary);
    doc.rect(margin, cursorY, 60, 20, 'F');
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('NGG INVOICE', margin + 8, cursorY + 12);
  }

  // Invoice title on the right
  doc.setFontSize(26);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text('INVOICE', pageWidth - margin, cursorY + 6, { align: 'right' });

  cursorY += 20;

  // Invoice details (right-aligned)
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.text);

  const invoiceNo = document.getElementById('invoiceNo').value || '';
  const invoiceDate = document.getElementById('invoiceDate').value || '';
  const dueDate = document.getElementById('dueDate').value || '';

  const detailsX = pageWidth - margin;
  doc.text(`Invoice #: ${invoiceNo}`, detailsX, cursorY, { align: 'right' });
  cursorY += 5;
  doc.text(`Date: ${invoiceDate}`, detailsX, cursorY, { align: 'right' });
  cursorY += 5;
  doc.text(`Due Date: ${dueDate}`, detailsX, cursorY, { align: 'right' });

  cursorY += 12;

  // Separator line
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.5);
  doc.line(margin, cursorY, pageWidth - margin, cursorY);

  cursorY += 10;

  // ==========================================
  // FROM / BILL TO SECTION
  // ==========================================
  
  const fromName = document.getElementById('fromName').value || '';
  const fromAddress = document.getElementById('fromAddress').value || '';
  const billTo = document.getElementById('billTo').value || '';
  const billAddress = document.getElementById('billAddress').value || '';

  const leftX = margin;
  const rightX = pageWidth / 2 + 5;
  const colWidth = (pageWidth / 2) - margin - 15;

  // Store starting Y for both sections (they should align at top)
  const sectionStartY = cursorY;

  // FROM section
  let fromCursorY = sectionStartY;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text('From:', leftX, fromCursorY);
  fromCursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.text);
  doc.setFontSize(9);

  if (fromName) {
    doc.setFont('helvetica', 'bold');
    doc.text(fromName, leftX, fromCursorY);
    fromCursorY += 5;
    doc.setFont('helvetica', 'normal');
  }

  if (fromAddress) {
    const fromLines = doc.splitTextToSize(fromAddress, colWidth);
    doc.text(fromLines, leftX, fromCursorY);
    fromCursorY += fromLines.length * 5;
  }

  // BILL TO section - starts at same Y as FROM section
  let billCursorY = sectionStartY;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text('Bill To:', rightX, billCursorY);
  billCursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...COLORS.text);
  doc.setFontSize(9);

  if (billTo) {
    doc.setFont('helvetica', 'bold');
    doc.text(billTo, rightX, billCursorY);
    billCursorY += 5;
    doc.setFont('helvetica', 'normal');
  }

  if (billAddress) {
    const billLines = doc.splitTextToSize(billAddress, colWidth);
    doc.text(billLines, rightX, billCursorY);
    billCursorY += billLines.length * 5;
  }

  // Move cursor to the bottom of the taller column + spacing
  cursorY = Math.max(fromCursorY, billCursorY) + 10;

  // ==========================================
  // ITEMS TABLE
  // ==========================================
  
  // Table dimensions - Fixed column widths
  const tableStartY = cursorY;
  const descW = contentWidth * 0.50;
  const qtyW = contentWidth * 0.15;
  const rateW = contentWidth * 0.17;
  const amountW = contentWidth * 0.18;
  const tableX = margin;

  // Collect items data
  const items = [];
  document.querySelectorAll('#items tbody tr').forEach(row => {
    const desc = row.querySelector('input[type="text"]').value || 'Item';
    const qty = parseFloat(row.querySelector('.qty').value) || 0;
    const price = parseFloat(row.querySelector('.price').value) || 0;
    const total = qty * price;
    items.push({ desc, qty, price, total });
  });

  // Table header
  const headerHeight = 8;
  doc.setFillColor(...COLORS.tableHeader);
  doc.rect(tableX, tableStartY, contentWidth, headerHeight, 'F');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);

  let hx = tableX + 2;
  doc.text('Description', hx, tableStartY + 5.5);
  hx += descW;
  doc.text('Qty', hx, tableStartY + 5.5);
  hx += qtyW;
  doc.text('Rate', hx, tableStartY + 5.5);
  hx += rateW;
  doc.text('Amount', hx + 2, tableStartY + 5.5, { align: 'right' });

  // Table rows
  let rowY = tableStartY + headerHeight;
  const rowHeight = 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.text);

  items.forEach((item, idx) => {
    // Alternating row background
    if (idx % 2 === 1) {
      doc.setFillColor(...COLORS.tableAlt);
      doc.rect(tableX, rowY, contentWidth, rowHeight, 'F');
    }

    let cx = tableX + 2;
    
    // Description with wrap
    const descLines = doc.splitTextToSize(item.desc, descW - 4);
    doc.text(descLines, cx, rowY + 4);
    
    // Quantity
    cx += descW;
    doc.text(String(item.qty), cx, rowY + 4);
    
    // Rate
    cx += qtyW;
    doc.text(item.price.toFixed(2), cx, rowY + 4);
    
    // Amount (right aligned)
    cx += rateW;
    doc.text(item.total.toFixed(2), cx + amountW - 3, rowY + 4, { align: 'right' });

    rowY += rowHeight;
  });

  // Table border
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.rect(tableX, tableStartY, contentWidth, rowY - tableStartY, 'S');

  // Bottom line of table
  doc.setDrawColor(...COLORS.textLight);
  doc.setLineWidth(0.5);
  doc.line(tableX, rowY, tableX + contentWidth, rowY);

  cursorY = rowY + 8;

  // ==========================================
  // TOTALS SECTION
  // ==========================================
  
  const subtotal = parseFloat(document.getElementById('subtotal').innerText) || 0;
  const taxRate = parseFloat(document.getElementById('tax').value) || 0;
  const discountRate = parseFloat(document.getElementById('discount').value) || 0;

  // Fixed calculation logic
  let taxAmount = (subtotal * taxRate) / 100;
  let total = subtotal + taxAmount;
  let discountAmount = (total * discountRate) / 100;
  const grandTotal = total - discountAmount;

  const totalsX = pageWidth - margin - 65;
  const totalsW = 65;

  doc.setFontSize(9);
  doc.setTextColor(...COLORS.text);
  doc.setFont('helvetica', 'normal');

  // Subtotal
  doc.text('Subtotal:', totalsX, cursorY);
  doc.text(subtotal.toFixed(2), totalsX + totalsW - 2, cursorY, { align: 'right' });
  cursorY += 6;

  // Tax
  if (taxRate > 0) {
    doc.text(`Tax (${taxRate}%):`, totalsX, cursorY);
    doc.text(taxAmount.toFixed(2), totalsX + totalsW - 2, cursorY, { align: 'right' });
    cursorY += 6;
  }

  // Discount
  if (discountRate > 0) {
    doc.text(`Discount (${discountRate}%):`, totalsX, cursorY);
    doc.text('-' + discountAmount.toFixed(2), totalsX + totalsW - 2, cursorY, { align: 'right' });
    cursorY += 6;
  }

  // Grand Total with background
  cursorY += 2;
  doc.setFillColor(...COLORS.totalBg);
  doc.rect(totalsX - 2, cursorY - 1, totalsW + 4, 8, 'F');

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.primaryDark);
  doc.text('Total:', totalsX, cursorY + 5);
  doc.text(grandTotal.toFixed(2), totalsX + totalsW - 2, cursorY + 5, { align: 'right' });

  cursorY += 15;

  // ==========================================
  // BANK DETAILS SECTION
  // ==========================================
  
  // Check if bank details fit on current page
  const bankSectionHeight = 30;
  if (cursorY + bankSectionHeight > pageHeight - 15) {
    doc.addPage();
    cursorY = margin;
  }

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...COLORS.primary);
  doc.text('Payment Information', margin, cursorY);
  cursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.text);

  const bankInfo = [
    { label: 'Account Holder', value: 'Nima Goos Goos Private Limited' },
    { label: 'Account Number', value: '50200090050710' },
    { label: 'IFSC Code', value: 'HDFC0002369' },
    { label: 'Branch', value: 'Leh' },
    { label: 'Account Type', value: 'Current Account' }
  ];

  // Draw bank details box (clean label/value alignment)
  const bankBoxX = margin;
  const bankBoxY = cursorY - 2;
  const bankBoxW = contentWidth;
  const bankBoxPadding = 8;
  const bankBoxH = Math.max((bankInfo.length * 7) + bankBoxPadding * 2, 40);

  doc.setFillColor(250, 252, 255);
  doc.rect(bankBoxX, bankBoxY, bankBoxW, bankBoxH, 'F');
  doc.setDrawColor(...COLORS.border);
  doc.rect(bankBoxX, bankBoxY, bankBoxW, bankBoxH, 'S');

  const labelX = bankBoxX + bankBoxPadding;
  const labelWidth = 50; // mm
  const valueX = labelX + labelWidth;
  const maxValueWidth = contentWidth - labelWidth - bankBoxPadding * 2;

  doc.setFontSize(9);
  const startY = bankBoxY + bankBoxPadding + 4; // first line baseline
  bankInfo.forEach((info, idx) => {
    const by = startY + idx * 7;
    doc.setFont('helvetica', 'bold');
    doc.text(info.label + ':', labelX, by);
    doc.setFont('helvetica', 'normal');
    const valLines = doc.splitTextToSize(info.value, maxValueWidth);
    doc.text(valLines, valueX, by);
  });

  cursorY = bankBoxY + bankBoxH + 8;

  // ==========================================
  // FOOTER
  // ==========================================
  
  const footerY = pageHeight - 12;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(...COLORS.textLight);
  doc.text('Thank you for your business!', pageWidth / 2, footerY, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('This is a computer-generated invoice.', pageWidth / 2, footerY + 4, { align: 'center' });

  // Save PDF
  const fileName = invoiceNo ? `Invoice_${invoiceNo}.pdf` : 'Invoice.pdf';
  doc.save(fileName);
}