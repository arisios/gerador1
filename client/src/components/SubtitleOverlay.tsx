import { useState, useEffect, useMemo } from "react";

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

interface SubtitleOverlayProps {
  subtitles: WordTimestamp[];
  currentTime: number;
  style?: "tiktok" | "youtube" | "minimal";
  wordsPerLine?: number;
  fontSize?: "sm" | "md" | "lg" | "xl";
  position?: "top" | "center" | "bottom";
  highlightColor?: string;
  textColor?: string;
  backgroundColor?: string;
}

export default function SubtitleOverlay({
  subtitles,
  currentTime,
  style = "tiktok",
  wordsPerLine = 3,
  fontSize = "lg",
  position = "bottom",
  highlightColor = "#ff2d55",
  textColor = "#ffffff",
  backgroundColor = "rgba(0, 0, 0, 0.6)",
}: SubtitleOverlayProps) {
  
  // Group words into lines
  const lines = useMemo(() => {
    const result: WordTimestamp[][] = [];
    for (let i = 0; i < subtitles.length; i += wordsPerLine) {
      result.push(subtitles.slice(i, i + wordsPerLine));
    }
    return result;
  }, [subtitles, wordsPerLine]);
  
  // Find current line based on time
  const currentLineIndex = useMemo(() => {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const lineStart = line[0]?.startTime || 0;
      const lineEnd = line[line.length - 1]?.endTime || 0;
      if (currentTime >= lineStart && currentTime <= lineEnd) {
        return i;
      }
    }
    // If past all lines, show last line
    if (lines.length > 0 && currentTime > (lines[lines.length - 1]?.[lines[lines.length - 1].length - 1]?.endTime || 0)) {
      return lines.length - 1;
    }
    return -1;
  }, [lines, currentTime]);
  
  const currentLine = currentLineIndex >= 0 ? lines[currentLineIndex] : null;
  
  // Find current word in line
  const currentWordIndex = useMemo(() => {
    if (!currentLine) return -1;
    return currentLine.findIndex(
      w => currentTime >= w.startTime && currentTime <= w.endTime
    );
  }, [currentLine, currentTime]);
  
  // Font size classes
  const fontSizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl",
  };
  
  // Position classes
  const positionClasses = {
    top: "top-8",
    center: "top-1/2 -translate-y-1/2",
    bottom: "bottom-16",
  };
  
  if (!currentLine || currentLine.length === 0) {
    return null;
  }
  
  // TikTok style - word by word highlight with pop animation
  if (style === "tiktok") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-4 py-2 rounded-lg ${fontSizeClasses[fontSize]} font-bold`}
          style={{ backgroundColor }}
        >
          {currentLine.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            const isPast = idx < currentWordIndex;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className={`inline-block mx-1 transition-all duration-100 ${
                  isActive ? "scale-110" : "scale-100"
                }`}
                style={{
                  color: isActive ? highlightColor : isPast ? textColor : "rgba(255,255,255,0.6)",
                  textShadow: isActive ? `0 0 10px ${highlightColor}` : "none",
                }}
              >
                {word.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }
  
  // YouTube style - full line with highlighted word
  if (style === "youtube") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-6 py-3 rounded-md ${fontSizeClasses[fontSize]}`}
          style={{ backgroundColor }}
        >
          {currentLine.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className="inline-block mx-1"
                style={{
                  color: isActive ? highlightColor : textColor,
                  fontWeight: isActive ? 700 : 400,
                }}
              >
                {word.word}
              </span>
            );
          })}
        </div>
      </div>
    );
  }
  
  // Minimal style - just the current word
  return (
    <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
      <span
        className={`inline-block px-4 py-2 rounded-lg ${fontSizeClasses[fontSize]} font-bold animate-pulse`}
        style={{ 
          backgroundColor,
          color: highlightColor,
          textShadow: `0 0 20px ${highlightColor}`,
        }}
      >
        {currentLine[currentWordIndex]?.word || ""}
      </span>
    </div>
  );
}

// Utility function to generate SRT format from word timestamps
export function generateSRT(subtitles: WordTimestamp[], wordsPerLine: number = 3): string {
  const lines: string[] = [];
  let counter = 1;
  
  for (let i = 0; i < subtitles.length; i += wordsPerLine) {
    const chunk = subtitles.slice(i, i + wordsPerLine);
    if (chunk.length === 0) continue;
    
    const startTime = chunk[0].startTime;
    const endTime = chunk[chunk.length - 1].endTime;
    const text = chunk.map(w => w.word).join(" ");
    
    lines.push(String(counter));
    lines.push(`${formatSRTTime(startTime)} --> ${formatSRTTime(endTime)}`);
    lines.push(text);
    lines.push("");
    
    counter++;
  }
  
  return lines.join("\n");
}

function formatSRTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

// Utility function to generate VTT format from word timestamps
export function generateVTT(subtitles: WordTimestamp[], wordsPerLine: number = 3): string {
  const lines: string[] = ["WEBVTT", ""];
  
  for (let i = 0; i < subtitles.length; i += wordsPerLine) {
    const chunk = subtitles.slice(i, i + wordsPerLine);
    if (chunk.length === 0) continue;
    
    const startTime = chunk[0].startTime;
    const endTime = chunk[chunk.length - 1].endTime;
    const text = chunk.map(w => w.word).join(" ");
    
    lines.push(`${formatVTTTime(startTime)} --> ${formatVTTTime(endTime)}`);
    lines.push(text);
    lines.push("");
  }
  
  return lines.join("\n");
}

function formatVTTTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

// Utility function to generate ASS format (for FFmpeg) from word timestamps
export function generateASS(
  subtitles: WordTimestamp[], 
  wordsPerLine: number = 3,
  options: {
    fontName?: string;
    fontSize?: number;
    primaryColor?: string;
    highlightColor?: string;
    outlineColor?: string;
    videoWidth?: number;
    videoHeight?: number;
  } = {}
): string {
  const {
    fontName = "Arial",
    fontSize = 48,
    primaryColor = "&H00FFFFFF",
    highlightColor = "&H005555FF",
    outlineColor = "&H00000000",
    videoWidth = 1080,
    videoHeight = 1920,
  } = options;
  
  const header = `[Script Info]
Title: Generated Subtitles
ScriptType: v4.00+
PlayResX: ${videoWidth}
PlayResY: ${videoHeight}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${fontName},${fontSize},${primaryColor},${highlightColor},${outlineColor},&H80000000,1,0,0,0,100,100,0,0,1,3,2,2,20,20,50,1
Style: Highlight,${fontName},${fontSize},${highlightColor},${primaryColor},${outlineColor},&H80000000,1,0,0,0,110,110,0,0,1,3,2,2,20,20,50,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events: string[] = [];
  
  for (let i = 0; i < subtitles.length; i += wordsPerLine) {
    const chunk = subtitles.slice(i, i + wordsPerLine);
    if (chunk.length === 0) continue;
    
    const startTime = chunk[0].startTime;
    const endTime = chunk[chunk.length - 1].endTime;
    
    // Create text with karaoke effect
    let text = "";
    let lastEnd = startTime;
    
    for (const word of chunk) {
      const duration = Math.round((word.endTime - word.startTime) * 100);
      const delay = Math.round((word.startTime - lastEnd) * 100);
      
      if (delay > 0) {
        text += `{\\k${delay}}`;
      }
      text += `{\\kf${duration}}${word.word} `;
      lastEnd = word.endTime;
    }
    
    events.push(`Dialogue: 0,${formatASSTime(startTime)},${formatASSTime(endTime)},Default,,0,0,0,,${text.trim()}`);
  }
  
  return header + events.join("\n");
}

function formatASSTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}
