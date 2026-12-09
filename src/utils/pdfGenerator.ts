import jsPDF from 'jspdf';
import { toCanvas } from 'html-to-image';

export interface PDFExportOptions {
  elementId: string;
  fileName: string;
  onProgress?: (progressText: string) => void;
}

interface BlockBounds {
  top: number;
  bottom: number;
}

export const generateAndDownloadPDF = async ({
  elementId,
  fileName,
  onProgress,
}: PDFExportOptions): Promise<{ blob: Blob; url: string }> => {
  const sourceElement = document.getElementById(elementId);
  if (!sourceElement) {
    throw new Error(`Report element with ID "${elementId}" not found`);
  }

  onProgress?.('Preparing A4 desktop layout...');

  const renderWidth = 1040;
  const pixelRatio = 2;

  // Mount an offscreen desktop-width clone inside the viewport stack (behind main content)
  // so mobile viewports never clip tables or narrow-wrap executive grids.
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.top = '0';
  host.style.left = '0';
  host.style.width = `${renderWidth}px`;
  host.style.zIndex = '-9999';
  host.style.pointerEvents = 'none';
  host.style.backgroundColor = '#ffffff';
  host.style.overflow = 'visible';

  const clone = sourceElement.cloneNode(true) as HTMLElement;
  clone.removeAttribute('id');
  clone.classList.remove('hidden');
  clone.style.display = 'block';
  clone.style.visibility = 'visible';
  clone.style.position = 'static';
  clone.style.width = `${renderWidth}px`;
  clone.style.maxWidth = `${renderWidth}px`;
  clone.style.margin = '0';
  clone.style.padding = '36px 40px';
  clone.style.boxShadow = 'none';
  clone.style.border = 'none';
  clone.style.borderRadius = '0';
  clone.style.backgroundColor = '#ffffff';
  clone.style.fontFamily = "'Noto Sans', 'DejaVu Sans', Arial, Helvetica, sans-serif";
  clone.style.overflowWrap = 'break-word';
  clone.style.wordBreak = 'normal';

  // Strip UI-only controls and remove horizontal overflow clipping on tables
  clone.querySelectorAll('.no-print').forEach((el) => el.remove());
  clone.querySelectorAll('.overflow-x-auto').forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.overflow = 'visible';
    htmlEl.style.width = '100%';
  });
  clone.querySelectorAll('.font-mono').forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.fontFamily = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";
  });
  clone.querySelectorAll('table, td, th').forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.overflowWrap = 'break-word';
    htmlEl.style.wordBreak = 'normal';
  });
  clone.querySelectorAll('.truncate').forEach((el) => {
    const htmlEl = el as HTMLElement;
    htmlEl.style.whiteSpace = 'normal';
    htmlEl.style.overflow = 'visible';
    htmlEl.style.textOverflow = 'clip';
    htmlEl.style.maxWidth = 'none';
  });

  host.appendChild(clone);
  document.body.appendChild(host);

  let canvas: HTMLCanvasElement;
  const avoidBlocks: BlockBounds[] = [];
  let effectivePixelRatio = pixelRatio;

  try {
    // Allow browser layout to settle at 1040px width
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

    if (clone.scrollHeight > 10000) {
      effectivePixelRatio = 1.25;
    } else if (clone.scrollHeight > 7000) {
      effectivePixelRatio = 1.5;
    }

    const cloneRect = clone.getBoundingClientRect();
    clone.querySelectorAll('.avoid-break').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0) {
        avoidBlocks.push({
          top: (rect.top - cloneRect.top) * effectivePixelRatio,
          bottom: (rect.bottom - cloneRect.top) * effectivePixelRatio,
        });
      }
    });

    // Also inspect table rows so individual rows aren't split mid-line
    clone.querySelectorAll('tbody tr').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.height > 0) {
        avoidBlocks.push({
          top: (rect.top - cloneRect.top) * effectivePixelRatio,
          bottom: (rect.bottom - cloneRect.top) * effectivePixelRatio,
        });
      }
    });

    onProgress?.('Rendering vector layers & tables...');

    canvas = await toCanvas(clone, {
      pixelRatio: effectivePixelRatio,
      backgroundColor: '#ffffff',
      cacheBust: true,
      skipFonts: true,
      width: renderWidth,
      height: clone.scrollHeight,
    });
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }

  onProgress?.('Assembling A4 executive pages...');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const marginMm = 10;
  const contentWidthMm = pageWidthMm - marginMm * 2; // 190mm
  const maxPageContentHeightMm = pageHeightMm - marginMm * 2; // 277mm

  const mmPerPx = contentWidthMm / canvas.width;
  const maxPageHeightPx = Math.floor(maxPageContentHeightMm / mmPerPx);

  let currentY = 0;
  let pageIndex = 0;

  while (currentY < canvas.height - 2) {
    let targetEndY = Math.min(currentY + maxPageHeightPx, canvas.height);

    // Snap page breaks cleanly above any block that would be sliced across the bottom edge
    if (targetEndY < canvas.height) {
      const minAcceptableBreak = currentY + maxPageHeightPx * 0.3;
      let earliestStraddlingTop = targetEndY;

      for (const block of avoidBlocks) {
        if (block.top < targetEndY && block.bottom > targetEndY) {
          if (block.top > minAcceptableBreak && block.top < earliestStraddlingTop) {
            earliestStraddlingTop = block.top;
          }
        }
      }

      if (earliestStraddlingTop < targetEndY) {
        targetEndY = Math.max(currentY + 100, Math.floor(earliestStraddlingTop) - 6);
      }
    }

    const sliceHeightPx = Math.max(1, targetEndY - currentY);
    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = canvas.width;
    sliceCanvas.height = sliceHeightPx;

    const ctx = sliceCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context for PDF pagination');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
    ctx.drawImage(
      canvas,
      0,
      currentY,
      canvas.width,
      sliceHeightPx,
      0,
      0,
      canvas.width,
      sliceHeightPx
    );

    const sliceData = sliceCanvas.toDataURL('image/png');
    const sliceHeightMm = sliceHeightPx * mmPerPx;

    if (pageIndex > 0) {
      pdf.addPage();
    }

    pdf.addImage(
      sliceData,
      'PNG',
      marginMm,
      marginMm,
      contentWidthMm,
      sliceHeightMm,
      undefined,
      'FAST'
    );

    currentY = targetEndY;
    pageIndex += 1;
  }

  onProgress?.('Saving PDF to your device...');

  const safeFileName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  pdf.save(safeFileName);

  const blob = pdf.output('blob');
  const url = URL.createObjectURL(blob);

  return { blob, url };
};
