const MAX_WIDTH_PX = 800;
const JPEG_QUALITY = 0.7;

export interface CompressedImage {
  dataUrl: string;
  mimeType: "image/jpeg";
  width: number;
  height: number;
  sizeKb: number;
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.round((base64.length * 3) / 4);
}

/**
 * Resizes an uploaded image File to max 800px width on an HTML5 canvas
 * and compresses it as JPEG (0.7 quality) for fast multimodal scanning.
 */
export function compressImageFileToJpeg(file: File): Promise<CompressedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = img.width > MAX_WIDTH_PX ? MAX_WIDTH_PX / img.width : 1;
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not available in this browser."));
          return;
        }

        // Fill white backdrop so transparent PNGs compress cleanly to JPEG
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, targetWidth, targetHeight);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        const sizeKb = Math.max(1, Math.round(estimateBase64Bytes(dataUrl) / 1024));

        resolve({
          dataUrl,
          mimeType: "image/jpeg",
          width: targetWidth,
          height: targetHeight,
          sizeKb,
        });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Could not decode the selected image file."));
    };

    img.src = objectUrl;
  });
}

/**
 * Instantly generates a lightweight, 800px-wide JPEG (0.7 quality) sample
 * fake CBI arrest warrant image on an HTML5 canvas — zero network download.
 */
export function generateSampleFakeCbiNotice(): CompressedImage | null {
  const width = MAX_WIDTH_PX;
  const height = 1036;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    return null;
  }

  // Slight off-white paper backdrop
  ctx.fillStyle = "#F9F7F2";
  ctx.fillRect(0, 0, width, height);

  // Subtle double formal border
  ctx.strokeStyle = "#1F2937";
  ctx.lineWidth = 3.5;
  ctx.strokeRect(24, 24, width - 48, height - 48);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, width - 68, height - 68);

  // Top Header Strip
  ctx.fillStyle = "#162A45";
  ctx.fillRect(48, 52, width - 96, 114);

  // Emblem circle
  ctx.strokeStyle = "#E5C158";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(106, 109, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#E5C158";
  ctx.font = "bold 18px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("CBI", 106, 115);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 25px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("CENTRAL BUREAU OF INVESTIGATION", width / 2 + 22, 96);
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillStyle = "#E5C158";
  ctx.fillText(
    "ANTI-CORRUPTION & CYBER CRIME HEADQUARTERS, MUMBAI",
    width / 2 + 22,
    124
  );
  ctx.font = "13px Arial, sans-serif";
  ctx.fillStyle = "#DCE4EE";
  ctx.fillText(
    "Ref No: CBI/MH/PMLA/2026/88412   |   URGENT WHATSAPP DISPATCH",
    width / 2 + 22,
    148
  );

  // Red "ARREST WARRANT" Banner
  ctx.fillStyle = "#991B1B";
  ctx.fillRect(48, 188, width - 96, 50);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 22px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "NON-BAILABLE ARREST WARRANT & DIGITAL ARREST ORDER",
    width / 2,
    221
  );

  // Case Metadata
  ctx.textAlign = "left";
  ctx.fillStyle = "#111827";
  ctx.font = "bold 17px Arial, sans-serif";
  ctx.fillText("STATUS: STRICTLY CONFIDENTIAL — DO NOT TELL FAMILY", 62, 276);
  ctx.fillStyle = "#991B1B";
  ctx.font = "bold 16px Arial, sans-serif";
  ctx.fillText("DEADLINE: TODAY BEFORE 4:00 PM IST", 62, 304);

  ctx.strokeStyle = "#9CA3AF";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(62, 322);
  ctx.lineTo(width - 62, 322);
  ctx.stroke();

  function drawWrapped(
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number,
    font: string,
    color = "#111827"
  ): number {
    if (!ctx) return y;
    ctx.font = font;
    ctx.fillStyle = color;
    const words = text.split(" ");
    let line = "";
    let cursorY = y;

    for (const word of words) {
      const testLine = line ? `${line} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, cursorY);
        line = word;
        cursorY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, cursorY);
      cursorY += lineHeight;
    }
    return cursorY;
  }

  let y = 362;
  y = drawWrapped(
    "TO: SENIOR CITIZEN / AADHAAR CARD HOLDER",
    62,
    y,
    width - 124,
    27,
    "bold 18px Georgia, serif"
  );
  y += 10;

  y = drawWrapped(
    "1. Your Aadhaar ID has been found linked to a Canara Bank account in Andheri, Mumbai involved in Rs. 2.40 Crore illegal money laundering under the Prevention of Money Laundering Act (PMLA). A Non-Bailable Arrest Order is active against you.",
    62,
    y,
    width - 124,
    29,
    "18px Georgia, serif"
  );
  y += 16;

  y = drawWrapped(
    "2. MANDATORY DIGITAL ARREST: You are hereby ordered to remain continuously on live Skype / WhatsApp VIDEO CALL surveillance with Inspector Rajesh Sharma until investigation clearance is issued.",
    62,
    y,
    width - 124,
    29,
    "18px Georgia, serif"
  );
  y += 16;

  y = drawWrapped(
    "3. NATIONAL SECURITY SECRECY CLAUSE: You are STRICTLY FORBIDDEN from informing your children, spouse, neighbors, bank manager, or any lawyer. Disconnecting the video call will result in immediate physical arrest by local police van within 45 minutes.",
    62,
    y,
    width - 124,
    29,
    "bold 18px Georgia, serif",
    "#7F1D1D"
  );
  y += 16;

  y = drawWrapped(
    "4. FUND VERIFICATION TO CLEAR YOUR NAME: To prove your savings are legal and avoid asset freeze, transfer 100% of your bank/FD balance immediately to the RBI Priority Verification Account shared on WhatsApp. Full amount will be refunded in 2 hours.",
    62,
    y,
    width - 124,
    29,
    "18px Georgia, serif"
  );

  // Fake Red Circular Stamp
  ctx.save();
  ctx.translate(618, 845);
  ctx.rotate(-0.18);
  ctx.strokeStyle = "rgba(185, 28, 28, 0.85)";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(185, 28, 28, 0.9)";
  ctx.textAlign = "center";
  ctx.font = "bold 14px Arial, sans-serif";
  ctx.fillText("SUPREME MONITORING", 0, -16);
  ctx.font = "bold 18px Arial, sans-serif";
  ctx.fillText("ARREST APPROVED", 0, 8);
  ctx.font = "bold 12px Arial, sans-serif";
  ctx.fillText("CBI CYBER WING", 0, 29);
  ctx.restore();

  // Fake Signature Block
  ctx.textAlign = "left";
  ctx.fillStyle = "#1E3A8A";
  ctx.font = "italic 33px Georgia, serif";
  ctx.fillText("R. Sharma", 76, 850);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(68, 864);
  ctx.lineTo(318, 864);
  ctx.stroke();
  ctx.fillStyle = "#111827";
  ctx.font = "bold 15px Arial, sans-serif";
  ctx.fillText("DCP Rajesh Sharma (IPS)", 68, 888);
  ctx.font = "14px Arial, sans-serif";
  ctx.fillStyle = "#374151";
  ctx.fillText("Digital Investigation Officer, Mumbai", 68, 910);
  ctx.fillText("Issued via WhatsApp Official Desk", 68, 930);

  // Bottom bar note (realistic forged notice line)
  ctx.fillStyle = "#EFEAE0";
  ctx.fillRect(48, 964, width - 96, 30);
  ctx.fillStyle = "#4B5563";
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    "ELECTRONIC DISPATCH — DO NOT FORWARD, PRINT, OR DISCUSS WITH THIRD PARTIES",
    width / 2,
    983
  );

  const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  const sizeKb = Math.max(1, Math.round(estimateBase64Bytes(dataUrl) / 1024));

  return {
    dataUrl,
    mimeType: "image/jpeg",
    width,
    height,
    sizeKb,
  };
}
