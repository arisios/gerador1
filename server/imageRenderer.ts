import sharp from "sharp";

interface TextStyle {
  color?: string;
  position?: "top" | "center" | "bottom";
  fontSize?: number;
  background?: "dark" | "darker" | "light" | "none";
}

const DEFAULT_STYLE: TextStyle = {
  color: "#ffffff",
  position: "center",
  fontSize: 56,
  background: "dark",
};

// TikTok format: 9:16 aspect ratio
const TIKTOK_WIDTH = 1080;
const TIKTOK_HEIGHT = 1920;

// Escape XML special characters
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Wrap text to fit within width
function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (testLine.length <= maxCharsPerLine) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

// Get background opacity based on style
function getBackgroundOpacity(bg: string): number {
  switch (bg) {
    case "dark":
      return 0.6;
    case "darker":
      return 0.8;
    case "light":
      return 0.3;
    default:
      return 0;
  }
}

// Calculate Y position for text
function getYPosition(
  position: string,
  height: number,
  textHeight: number
): number {
  switch (position) {
    case "top":
      return Math.round(height * 0.08);
    case "bottom":
      return Math.round(height * 0.85 - textHeight);
    default: // center
      return Math.round((height - textHeight) / 2);
  }
}

// Main function to render image with text in TikTok format (9:16)
export async function renderImageWithText(
  imageUrl: string,
  text: string,
  style: TextStyle = {}
): Promise<Buffer> {
  const finalStyle = { ...DEFAULT_STYLE, ...style };
  const fontSize = finalStyle.fontSize || 56;
  const textColor = finalStyle.color || "#ffffff";
  const bgOpacity = getBackgroundOpacity(finalStyle.background || "dark");

  // Fetch the image
  console.log("[ImageRenderer] Fetching image from:", imageUrl);
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
  }

  const imageBuffer = Buffer.from(await response.arrayBuffer());
  console.log("[ImageRenderer] Image fetched, size:", imageBuffer.length);

  // Get image metadata
  const metadata = await sharp(imageBuffer).metadata();
  const origWidth = metadata.width || 1080;
  const origHeight = metadata.height || 1080;
  console.log("[ImageRenderer] Original size:", origWidth, "x", origHeight);

  // Calculate text layout
  const lineHeight = fontSize * 1.4;
  const maxCharsPerLine = Math.floor(TIKTOK_WIDTH / (fontSize * 0.55));
  const lines = wrapText(text, maxCharsPerLine);
  const totalTextHeight = lines.length * lineHeight;
  const padding = 30;
  const y = getYPosition(finalStyle.position || "center", TIKTOK_HEIGHT, totalTextHeight + padding * 2);

  // Create text elements
  const textElements = lines.map((line, i) => {
    const lineY = y + padding + i * lineHeight + fontSize * 0.8;
    return `<text x="50%" y="${lineY}" text-anchor="middle" font-family="Noto Sans, Arial, sans-serif" font-size="${fontSize}" font-weight="bold" fill="${textColor}">${escapeXml(line)}</text>`;
  }).join("\n    ");

  // Create background rectangle if needed
  let bgRect = "";
  if (bgOpacity > 0) {
    const bgY = y;
    const bgHeight = totalTextHeight + padding * 2;
    bgRect = `<rect x="0" y="${bgY}" width="${TIKTOK_WIDTH}" height="${bgHeight}" fill="#000000" fill-opacity="${bgOpacity}"/>`;
  }

  // Create SVG overlay
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${TIKTOK_WIDTH}" height="${TIKTOK_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  ${bgRect}
  ${textElements}
</svg>`;

  console.log("[ImageRenderer] SVG created, lines:", lines);

  // Calculate crop/resize to fit 9:16 aspect ratio
  const targetAspect = TIKTOK_WIDTH / TIKTOK_HEIGHT; // 0.5625
  const origAspect = origWidth / origHeight;

  let resizedImage: sharp.Sharp;

  if (origAspect > targetAspect) {
    // Image is wider than 9:16 - crop sides
    const newWidth = Math.round(origHeight * targetAspect);
    const left = Math.round((origWidth - newWidth) / 2);
    resizedImage = sharp(imageBuffer)
      .extract({ left, top: 0, width: newWidth, height: origHeight })
      .resize(TIKTOK_WIDTH, TIKTOK_HEIGHT, { fit: "fill" });
  } else if (origAspect < targetAspect) {
    // Image is taller than 9:16 - crop top/bottom
    const newHeight = Math.round(origWidth / targetAspect);
    const top = Math.round((origHeight - newHeight) / 2);
    resizedImage = sharp(imageBuffer)
      .extract({ left: 0, top, width: origWidth, height: newHeight })
      .resize(TIKTOK_WIDTH, TIKTOK_HEIGHT, { fit: "fill" });
  } else {
    // Already correct aspect ratio
    resizedImage = sharp(imageBuffer).resize(TIKTOK_WIDTH, TIKTOK_HEIGHT, {
      fit: "fill",
    });
  }

  // Composite the image with text overlay
  const result = await resizedImage
    .composite([
      {
        input: Buffer.from(svg, "utf-8"),
        top: 0,
        left: 0,
      },
    ])
    .png()
    .toBuffer();

  console.log("[ImageRenderer] Output size:", result.length, "bytes");
  return result;
}
