import sharp from "sharp";

interface TextStyle {
  color: string;
  position: "top" | "center" | "bottom";
  fontSize: number;
  background: "dark" | "darker" | "light" | "none";
}

const DEFAULT_STYLE: TextStyle = {
  color: "#ffffff",
  position: "center",
  fontSize: 48,
  background: "dark",
};

// Convert hex color to RGB
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 255, g: 255, b: 255 };
}

// Get background color based on style
function getBackgroundColor(bg: string): string {
  switch (bg) {
    case "dark":
      return "rgba(0,0,0,0.5)";
    case "darker":
      return "rgba(0,0,0,0.8)";
    case "light":
      return "rgba(255,255,255,0.5)";
    default:
      return "transparent";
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
      return Math.round(height * 0.1);
    case "bottom":
      return Math.round(height * 0.9 - textHeight);
    default: // center
      return Math.round((height - textHeight) / 2);
  }
}

// Wrap text to fit within width
function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    if ((currentLine + " " + word).trim().length <= maxCharsPerLine) {
      currentLine = (currentLine + " " + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);

  return lines;
}

// Generate SVG text overlay
function createTextSvg(
  text: string,
  width: number,
  height: number,
  style: TextStyle
): string {
  const fontSize = style.fontSize;
  const lineHeight = fontSize * 1.3;
  const maxCharsPerLine = Math.floor(width / (fontSize * 0.5));
  const lines = wrapText(text, maxCharsPerLine);
  const totalTextHeight = lines.length * lineHeight;

  const y = getYPosition(style.position, height, totalTextHeight);
  const bgColor = getBackgroundColor(style.background);
  const textColor = style.color;

  // Create SVG with text
  const textElements = lines
    .map((line, i) => {
      const lineY = y + i * lineHeight + fontSize;
      return `<text x="50%" y="${lineY}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="bold" fill="${textColor}">${escapeXml(line)}</text>`;
    })
    .join("\n");

  // Background rectangle if needed
  let bgRect = "";
  if (style.background !== "none") {
    const padding = 20;
    const bgY = y - padding;
    const bgHeight = totalTextHeight + padding * 2;
    bgRect = `<rect x="0" y="${bgY}" width="${width}" height="${bgHeight}" fill="${bgColor}"/>`;
  }

  return `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    ${bgRect}
    ${textElements}
  </svg>`;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Main function to render image with text
export async function renderImageWithText(
  imageUrl: string,
  text: string,
  style: Partial<TextStyle> = {}
): Promise<Buffer> {
  const finalStyle = { ...DEFAULT_STYLE, ...style };

  // Fetch the image
  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch image: ${response.status}`);
  }

  const imageBuffer = Buffer.from(await response.arrayBuffer());

  // Get image metadata
  const metadata = await sharp(imageBuffer).metadata();
  const width = metadata.width || 1080;
  const height = metadata.height || 1920;

  // Create SVG overlay
  const svgOverlay = createTextSvg(text, width, height, finalStyle);

  // Composite the image with text overlay
  const result = await sharp(imageBuffer)
    .composite([
      {
        input: Buffer.from(svgOverlay),
        top: 0,
        left: 0,
      },
    ])
    .png()
    .toBuffer();

  return result;
}

// Render multiple slides and return as array of buffers
export async function renderCarouselSlides(
  slides: Array<{ imageUrl: string; text: string }>,
  style: Partial<TextStyle> = {}
): Promise<Buffer[]> {
  const results: Buffer[] = [];

  for (const slide of slides) {
    if (slide.imageUrl) {
      try {
        const buffer = await renderImageWithText(
          slide.imageUrl,
          slide.text,
          style
        );
        results.push(buffer);
      } catch (error) {
        console.error("Error rendering slide:", error);
      }
    }
  }

  return results;
}
