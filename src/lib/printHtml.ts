import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

export const PRINT_FONT = "https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@400;600;700&display=swap";

export function printableDocument(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${PRINT_FONT}">
<style>
  @page { size: A4 portrait; margin: 8mm; }
  body { font-family: 'Anek Bangla', sans-serif; color: #1e3a8a; margin: 0; }
  h1 { font-size: 16px; margin: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 10px; }
  th, td { border: 1px solid #cbd5e1; padding: 3px 4px; vertical-align: top; }
  th { background: #1e3a8a; color: white; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .sig { display: flex; justify-content: space-between; margin-top: 28px; }
  .sig div { width: 40%; border-top: 1px solid #1e3a8a; text-align: center; padding-top: 4px; font-size: 11px; }
  .right { text-align: right; }
  .note { color: #64748b; font-size: 9px; }
</style></head><body><h1>${title}</h1>${body}</body></html>`;
}

export async function downloadHtmlPdf(filename: string, html: string, options?: { fit?: 'multi' | 'single' }): Promise<void> {
  const single = options?.fit === 'single';
  const iframe = document.createElement('iframe');
  iframe.style.cssText = `position:fixed;left:-12000px;top:0;width:794px;${single ? 'height:1123px;' : ''}border:0;`;
  document.body.appendChild(iframe);
  try {
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      iframe.srcdoc = html;
    });
    const doc = iframe.contentDocument;
    if (!doc) throw new Error('PDF তৈরি হয়নি');
    await doc.fonts?.ready;
    const canvas = await html2canvas(doc.body, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageWidth = 210;
    const pageHeight = 297;
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    const image = canvas.toDataURL('image/jpeg', 0.92);
    if (single) {
      if (imageHeight <= pageHeight) {
        pdf.addImage(image, 'JPEG', 0, 0, pageWidth, imageHeight);
      } else {
        const width = pageWidth * (pageHeight / imageHeight);
        pdf.addImage(image, 'JPEG', (pageWidth - width) / 2, 0, width, pageHeight);
      }
      pdf.save(filename);
      return;
    }
    let heightLeft = imageHeight;
    let position = 0;
    pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
    heightLeft -= pageHeight;
    while (heightLeft > 0) {
      position = heightLeft - imageHeight;
      pdf.addPage();
      pdf.addImage(image, 'JPEG', 0, position, pageWidth, imageHeight);
      heightLeft -= pageHeight;
    }
    pdf.save(filename);
  } finally {
    iframe.remove();
  }
}

export function downloadTextFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
