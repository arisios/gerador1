import { useMemo } from "react";

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

interface SubtitleOverlayProps {
  subtitles: WordTimestamp[];
  currentTime: number;
  style?: "tiktok" | "youtube" | "minimal" | "karaoke" | "bounce" | "glow" | "typewriter";
  wordsPerLine?: number;
  fontSize?: "sm" | "md" | "lg" | "xl" | "2xl";
  position?: "top" | "center" | "bottom";
  highlightColor?: string;
  textColor?: string;
  backgroundColor?: string;
  fontFamily?: string;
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
  fontFamily = "inherit",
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
  
  // Calculate progress within current word (0-1)
  const wordProgress = useMemo(() => {
    if (!currentLine || currentWordIndex < 0) return 0;
    const word = currentLine[currentWordIndex];
    const duration = word.endTime - word.startTime;
    if (duration <= 0) return 1;
    return Math.min(1, (currentTime - word.startTime) / duration);
  }, [currentLine, currentWordIndex, currentTime]);
  
  // Font size classes
  const fontSizeClasses = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl",
    "2xl": "text-4xl",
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
  
  const baseStyle = {
    fontFamily,
  };
  
  // TikTok style - word by word highlight with pop animation
  if (style === "tiktok") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-4 py-2 rounded-lg ${fontSizeClasses[fontSize]} font-bold`}
          style={{ ...baseStyle, backgroundColor }}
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
          style={{ ...baseStyle, backgroundColor }}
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
  
  // Karaoke style - fill animation like karaoke machines
  if (style === "karaoke") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-6 py-3 rounded-lg ${fontSizeClasses[fontSize]} font-bold`}
          style={{ ...baseStyle, backgroundColor }}
        >
          {currentLine.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            const isPast = idx < currentWordIndex;
            const progress = isActive ? wordProgress : isPast ? 1 : 0;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className="inline-block mx-1 relative"
                style={{ color: "rgba(255,255,255,0.3)" }}
              >
                {/* Background text */}
                <span>{word.word}</span>
                {/* Filled text overlay */}
                <span
                  className="absolute left-0 top-0 overflow-hidden whitespace-nowrap"
                  style={{
                    color: highlightColor,
                    width: `${progress * 100}%`,
                  }}
                >
                  {word.word}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    );
  }
  
  // Bounce style - words bounce when active
  if (style === "bounce") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-4 py-2 rounded-lg ${fontSizeClasses[fontSize]} font-bold`}
          style={{ ...baseStyle, backgroundColor }}
        >
          {currentLine.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            const isPast = idx < currentWordIndex;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className={`inline-block mx-1 transition-transform duration-150 ${
                  isActive ? "animate-bounce" : ""
                }`}
                style={{
                  color: isActive ? highlightColor : isPast ? textColor : "rgba(255,255,255,0.5)",
                  animationDuration: isActive ? "0.3s" : "0s",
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
  
  // Glow style - neon glow effect
  if (style === "glow") {
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-6 py-3 ${fontSizeClasses[fontSize]} font-black uppercase tracking-wider`}
          style={{ ...baseStyle }}
        >
          {currentLine.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            const isPast = idx < currentWordIndex;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className={`inline-block mx-1 transition-all duration-200`}
                style={{
                  color: isActive || isPast ? highlightColor : textColor,
                  textShadow: isActive 
                    ? `0 0 10px ${highlightColor}, 0 0 20px ${highlightColor}, 0 0 30px ${highlightColor}, 0 0 40px ${highlightColor}`
                    : isPast 
                      ? `0 0 5px ${highlightColor}`
                      : "0 2px 4px rgba(0,0,0,0.5)",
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
  
  // Typewriter style - words appear one by one
  if (style === "typewriter") {
    const visibleWords = currentLine.slice(0, currentWordIndex + 1);
    
    return (
      <div className={`absolute left-0 right-0 ${positionClasses[position]} px-4 text-center z-20`}>
        <div 
          className={`inline-block px-6 py-3 rounded-lg ${fontSizeClasses[fontSize]} font-mono`}
          style={{ ...baseStyle, backgroundColor }}
        >
          {visibleWords.map((word, idx) => {
            const isActive = idx === currentWordIndex;
            
            return (
              <span
                key={`${word.word}-${idx}`}
                className="inline-block mx-1"
                style={{
                  color: isActive ? highlightColor : textColor,
                }}
              >
                {word.word}
                {isActive && <span className="animate-pulse">|</span>}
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
          ...baseStyle,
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

// Available subtitle styles for UI selection
export const SUBTITLE_STYLES = [
  { id: "tiktok", name: "TikTok", description: "Destaque palavra por palavra com animação pop" },
  { id: "youtube", name: "YouTube", description: "Linha completa com palavra destacada" },
  { id: "karaoke", name: "Karaokê", description: "Preenchimento progressivo estilo karaokê" },
  { id: "bounce", name: "Bounce", description: "Palavras pulam quando ativas" },
  { id: "glow", name: "Neon", description: "Efeito de brilho neon" },
  { id: "typewriter", name: "Máquina de Escrever", description: "Palavras aparecem uma por uma" },
  { id: "minimal", name: "Minimalista", description: "Apenas a palavra atual" },
] as const;

// Available fonts for subtitles
export const SUBTITLE_FONTS = [
  { id: "inherit", name: "Padrão", family: "inherit" },
  { id: "inter", name: "Inter", family: "'Inter', sans-serif" },
  { id: "roboto", name: "Roboto", family: "'Roboto', sans-serif" },
  { id: "montserrat", name: "Montserrat", family: "'Montserrat', sans-serif" },
  { id: "poppins", name: "Poppins", family: "'Poppins', sans-serif" },
  { id: "oswald", name: "Oswald", family: "'Oswald', sans-serif" },
  { id: "bebas", name: "Bebas Neue", family: "'Bebas Neue', sans-serif" },
  { id: "mono", name: "Monospace", family: "'Fira Code', 'Courier New', monospace" },
] as const;

// Color presets for subtitles
export const SUBTITLE_COLORS = [
  { id: "pink", name: "Rosa TikTok", highlight: "#ff2d55", text: "#ffffff" },
  { id: "yellow", name: "Amarelo", highlight: "#ffcc00", text: "#ffffff" },
  { id: "green", name: "Verde", highlight: "#00ff88", text: "#ffffff" },
  { id: "blue", name: "Azul", highlight: "#00aaff", text: "#ffffff" },
  { id: "purple", name: "Roxo", highlight: "#aa55ff", text: "#ffffff" },
  { id: "orange", name: "Laranja", highlight: "#ff8800", text: "#ffffff" },
  { id: "red", name: "Vermelho", highlight: "#ff3333", text: "#ffffff" },
  { id: "white", name: "Branco", highlight: "#ffffff", text: "#000000" },
] as const;
