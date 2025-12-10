/**
 * Browser-based Text-to-Speech Service
 * 
 * Uses the Web Speech API for offline TTS without requiring external APIs.
 * This is a fallback when ElevenLabs is not configured.
 */

interface TTSOptions {
  voiceId: string;
  text: string;
  rate?: number;
  pitch?: number;
  volume?: number;
}

interface TTSResult {
  audioBlob: Blob;
  duration: number;
}

// Voice mapping for browser TTS
const voiceMapping: Record<string, { lang: string; gender: "male" | "female"; index: number }> = {
  browser_pt_female_1: { lang: "pt-BR", gender: "female", index: 0 },
  browser_pt_male_1: { lang: "pt-BR", gender: "male", index: 0 },
  browser_pt_female_2: { lang: "pt-BR", gender: "female", index: 1 },
};

/**
 * Get available browser voices
 */
export function getBrowserVoices(): SpeechSynthesisVoice[] {
  return window.speechSynthesis.getVoices();
}

/**
 * Find a matching voice based on language and gender
 */
export function findVoice(lang: string, gender: "male" | "female", index: number = 0): SpeechSynthesisVoice | null {
  const voices = getBrowserVoices();
  
  // Filter by language
  const langVoices = voices.filter(v => v.lang.startsWith(lang.split("-")[0]));
  
  // Try to find by gender (heuristic based on name)
  const genderVoices = langVoices.filter(v => {
    const name = v.name.toLowerCase();
    if (gender === "female") {
      return name.includes("female") || name.includes("mulher") || 
             name.includes("maria") || name.includes("ana") || 
             name.includes("lucia") || name.includes("google") && !name.includes("male");
    } else {
      return name.includes("male") || name.includes("homem") || 
             name.includes("carlos") || name.includes("pedro") ||
             name.includes("joao");
    }
  });
  
  if (genderVoices.length > index) {
    return genderVoices[index];
  }
  
  if (langVoices.length > index) {
    return langVoices[index];
  }
  
  return voices[0] || null;
}

/**
 * Speak text using browser TTS (for preview)
 */
export function speakText(text: string, voiceId: string, options?: Partial<TTSOptions>): Promise<void> {
  return new Promise((resolve, reject) => {
    const mapping = voiceMapping[voiceId];
    if (!mapping) {
      reject(new Error("Voice not found"));
      return;
    }
    
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = findVoice(mapping.lang, mapping.gender, mapping.index);
    
    if (voice) {
      utterance.voice = voice;
    }
    
    utterance.lang = mapping.lang;
    utterance.rate = options?.rate || 1.0;
    utterance.pitch = options?.pitch || 1.0;
    utterance.volume = options?.volume || 1.0;
    
    utterance.onend = () => resolve();
    utterance.onerror = (e) => reject(e);
    
    window.speechSynthesis.speak(utterance);
  });
}

/**
 * Stop any ongoing speech
 */
export function stopSpeaking(): void {
  window.speechSynthesis.cancel();
}

/**
 * Check if browser TTS is available
 */
export function isBrowserTTSAvailable(): boolean {
  return "speechSynthesis" in window;
}

/**
 * Estimate duration of text (rough approximation)
 * Average speaking rate is about 150 words per minute
 */
export function estimateDuration(text: string, rate: number = 1.0): number {
  const words = text.split(/\s+/).length;
  const wordsPerSecond = (150 / 60) * rate;
  return words / wordsPerSecond;
}

/**
 * Generate word timestamps (estimation based on word count)
 */
export function generateEstimatedTimestamps(text: string, rate: number = 1.0): Array<{ word: string; startTime: number; endTime: number }> {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  const avgWordDuration = 0.4 / rate; // Average 0.4 seconds per word
  
  let currentTime = 0;
  const timestamps = words.map(word => {
    const wordDuration = avgWordDuration * (1 + (word.length - 5) * 0.05); // Longer words take slightly longer
    const result = {
      word,
      startTime: currentTime,
      endTime: currentTime + wordDuration,
    };
    currentTime += wordDuration + 0.1; // Small pause between words
    return result;
  });
  
  return timestamps;
}

/**
 * Check if a voice ID is a browser voice
 */
export function isBrowserVoice(voiceId: string): boolean {
  return voiceId.startsWith("browser_");
}
