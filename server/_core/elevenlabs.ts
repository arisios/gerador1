/**
 * ElevenLabs Text-to-Speech Integration
 * 
 * Provides TTS functionality with word-level timestamps for subtitle synchronization.
 */

// ElevenLabs API key is accessed via process.env.ELEVENLABS_API_KEY

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";

// Default preset voices for Portuguese
export const PRESET_VOICES = [
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Sarah", gender: "female", description: "Voz feminina suave e profissional" },
  { id: "JBFqnCBsd6RMkjVDRZzb", name: "George", gender: "male", description: "Voz masculina grave e confiante" },
  { id: "onwK4e9ZLuTAKqWW03F9", name: "Daniel", gender: "male", description: "Voz masculina jovem e dinâmica" },
  { id: "XB0fDUnXU5powFXDhCwa", name: "Charlotte", gender: "female", description: "Voz feminina energética" },
  { id: "pFZP5JQG7iQjIQuC4Bku", name: "Lily", gender: "female", description: "Voz feminina jovem e amigável" },
];

interface TTSOptions {
  text: string;
  voiceId: string;
  modelId?: string;
  languageCode?: string;
  stability?: number;
  similarityBoost?: number;
}

interface TTSResponse {
  audioBase64: string;
  audioUrl?: string;
  alignment: {
    characters: string[];
    characterStartTimes: number[];
    characterEndTimes: number[];
  };
  words: {
    word: string;
    startTime: number;
    endTime: number;
  }[];
  duration: number;
}

interface VoiceCloneOptions {
  name: string;
  audioFiles: Buffer[];
  description?: string;
}

/**
 * Get API key from environment
 */
function getApiKey(): string {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY not configured");
  }
  return apiKey;
}

/**
 * Convert character-level timestamps to word-level timestamps
 */
function charactersToWords(
  text: string,
  characters: string[],
  startTimes: number[],
  endTimes: number[]
): { word: string; startTime: number; endTime: number }[] {
  const words: { word: string; startTime: number; endTime: number }[] = [];
  let currentWord = "";
  let wordStartTime = 0;
  let wordEndTime = 0;
  
  for (let i = 0; i < characters.length; i++) {
    const char = characters[i];
    const startTime = startTimes[i];
    const endTime = endTimes[i];
    
    if (char === " " || char === "\n" || char === "\t") {
      if (currentWord.length > 0) {
        words.push({
          word: currentWord,
          startTime: wordStartTime,
          endTime: wordEndTime,
        });
        currentWord = "";
      }
    } else {
      if (currentWord.length === 0) {
        wordStartTime = startTime;
      }
      currentWord += char;
      wordEndTime = endTime;
    }
  }
  
  // Add last word if exists
  if (currentWord.length > 0) {
    words.push({
      word: currentWord,
      startTime: wordStartTime,
      endTime: wordEndTime,
    });
  }
  
  return words;
}

/**
 * Generate speech from text with timestamps
 */
export async function generateSpeechWithTimestamps(options: TTSOptions): Promise<TTSResponse> {
  const apiKey = getApiKey();
  
  const response = await fetch(
    `${ELEVENLABS_API_URL}/text-to-speech/${options.voiceId}/with-timestamps`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: options.text,
        model_id: options.modelId || "eleven_multilingual_v2",
        language_code: options.languageCode || "pt",
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarityBoost ?? 0.75,
        },
      }),
    }
  );
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs API error: ${response.status} - ${error}`);
  }
  
  const data = await response.json();
  
  const alignment = data.alignment || data.normalized_alignment;
  const characters = alignment?.characters || [];
  const startTimes = alignment?.character_start_times_seconds || [];
  const endTimes = alignment?.character_end_times_seconds || [];
  
  const words = charactersToWords(options.text, characters, startTimes, endTimes);
  const duration = endTimes.length > 0 ? endTimes[endTimes.length - 1] : 0;
  
  return {
    audioBase64: data.audio_base64,
    alignment: {
      characters,
      characterStartTimes: startTimes,
      characterEndTimes: endTimes,
    },
    words,
    duration,
  };
}

/**
 * Generate speech from text (without timestamps, for faster generation)
 */
export async function generateSpeech(options: TTSOptions): Promise<{ audioBuffer: Buffer; duration: number }> {
  const apiKey = getApiKey();
  
  const response = await fetch(
    `${ELEVENLABS_API_URL}/text-to-speech/${options.voiceId}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: options.text,
        model_id: options.modelId || "eleven_multilingual_v2",
        language_code: options.languageCode || "pt",
        voice_settings: {
          stability: options.stability ?? 0.5,
          similarity_boost: options.similarityBoost ?? 0.75,
        },
      }),
    }
  );
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs API error: ${response.status} - ${error}`);
  }
  
  const audioBuffer = Buffer.from(await response.arrayBuffer());
  
  // Estimate duration based on audio size (rough estimate for MP3 128kbps)
  const estimatedDuration = (audioBuffer.length * 8) / (128 * 1000);
  
  return {
    audioBuffer,
    duration: estimatedDuration,
  };
}

/**
 * Clone a voice from audio samples
 */
export async function cloneVoice(options: VoiceCloneOptions): Promise<{ voiceId: string; name: string }> {
  const apiKey = getApiKey();
  
  const formData = new FormData();
  formData.append("name", options.name);
  formData.append("description", options.description || `Cloned voice: ${options.name}`);
  
  options.audioFiles.forEach((file, index) => {
    const blob = new Blob([new Uint8Array(file)], { type: "audio/mpeg" });
    formData.append("files", blob, `sample_${index}.mp3`);
  });
  
  const response = await fetch(`${ELEVENLABS_API_URL}/voices/add`, {
    method: "POST",
    headers: {
      "xi-api-key": apiKey,
    },
    body: formData,
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs voice clone error: ${response.status} - ${error}`);
  }
  
  const data = await response.json();
  
  return {
    voiceId: data.voice_id,
    name: options.name,
  };
}

/**
 * Delete a cloned voice
 */
export async function deleteVoice(voiceId: string): Promise<void> {
  const apiKey = getApiKey();
  
  const response = await fetch(`${ELEVENLABS_API_URL}/voices/${voiceId}`, {
    method: "DELETE",
    headers: {
      "xi-api-key": apiKey,
    },
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs delete voice error: ${response.status} - ${error}`);
  }
}

/**
 * Get available voices
 */
export async function getVoices(): Promise<{ voiceId: string; name: string; category: string }[]> {
  const apiKey = getApiKey();
  
  const response = await fetch(`${ELEVENLABS_API_URL}/voices`, {
    headers: {
      "xi-api-key": apiKey,
    },
  });
  
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`ElevenLabs get voices error: ${response.status} - ${error}`);
  }
  
  const data = await response.json();
  
  return data.voices.map((voice: any) => ({
    voiceId: voice.voice_id,
    name: voice.name,
    category: voice.category,
  }));
}

/**
 * Check if ElevenLabs is configured
 */
export function isElevenLabsConfigured(): boolean {
  return !!process.env.ELEVENLABS_API_KEY;
}
