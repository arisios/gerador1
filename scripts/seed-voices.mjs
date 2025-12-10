/**
 * Seed script for preset voices
 * 
 * This script populates the presetVoices table with demo voices
 * that can be used without ElevenLabs API key (using browser TTS)
 * and ElevenLabs voices for when API is configured.
 */

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const presetVoices = [
  // Browser TTS voices (work without API)
  {
    name: "Ana (Navegador)",
    voiceId: "browser_pt_female_1",
    provider: "browser",
    gender: "female",
    language: "pt-BR",
    description: "Voz feminina natural usando síntese do navegador. Funciona offline.",
    sampleAudioUrl: null,
    isActive: 1,
  },
  {
    name: "Carlos (Navegador)",
    voiceId: "browser_pt_male_1",
    provider: "browser",
    gender: "male",
    language: "pt-BR",
    description: "Voz masculina natural usando síntese do navegador. Funciona offline.",
    sampleAudioUrl: null,
    isActive: 1,
  },
  {
    name: "Maria (Navegador)",
    voiceId: "browser_pt_female_2",
    provider: "browser",
    gender: "female",
    language: "pt-BR",
    description: "Voz feminina alternativa usando síntese do navegador.",
    sampleAudioUrl: null,
    isActive: 1,
  },
  
  // ElevenLabs voices (require API key)
  {
    name: "Rachel (ElevenLabs)",
    voiceId: "21m00Tcm4TlvDq8ikWAM",
    provider: "elevenlabs",
    gender: "female",
    language: "en-US",
    description: "Voz feminina americana, clara e profissional. Ideal para tutoriais.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/21m00Tcm4TlvDq8ikWAM/df6788f9-5c96-470d-8571-d8e0b6e67a9e.mp3",
    isActive: 1,
  },
  {
    name: "Adam (ElevenLabs)",
    voiceId: "pNInz6obpgDQGcFmaJgB",
    provider: "elevenlabs",
    gender: "male",
    language: "en-US",
    description: "Voz masculina americana, grave e confiante. Ótima para storytelling.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/pNInz6obpgDQGcFmaJgB/e7b72a51-3f67-4e9f-9f0b-7e7f4d9b5e1a.mp3",
    isActive: 1,
  },
  {
    name: "Bella (ElevenLabs)",
    voiceId: "EXAVITQu4vr4xnSDxMaL",
    provider: "elevenlabs",
    gender: "female",
    language: "en-US",
    description: "Voz feminina jovem e energética. Perfeita para conteúdo dinâmico.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/EXAVITQu4vr4xnSDxMaL/a4d4d9e3-5c96-470d-8571-d8e0b6e67a9e.mp3",
    isActive: 1,
  },
  {
    name: "Antoni (ElevenLabs)",
    voiceId: "ErXwobaYiN019PkySvjV",
    provider: "elevenlabs",
    gender: "male",
    language: "en-US",
    description: "Voz masculina suave e amigável. Ideal para explicações.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/ErXwobaYiN019PkySvjV/b4d4d9e3-5c96-470d-8571-d8e0b6e67a9e.mp3",
    isActive: 1,
  },
  {
    name: "Elli (ElevenLabs)",
    voiceId: "MF3mGyEYCl7XYWbV9V6O",
    provider: "elevenlabs",
    gender: "female",
    language: "en-US",
    description: "Voz feminina madura e expressiva. Boa para narrativas emocionais.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/MF3mGyEYCl7XYWbV9V6O/c4d4d9e3-5c96-470d-8571-d8e0b6e67a9e.mp3",
    isActive: 1,
  },
  {
    name: "Josh (ElevenLabs)",
    voiceId: "TxGEqnHWrfWFTfGW9XjX",
    provider: "elevenlabs",
    gender: "male",
    language: "en-US",
    description: "Voz masculina jovem e casual. Perfeita para conteúdo descontraído.",
    sampleAudioUrl: "https://storage.googleapis.com/eleven-public-prod/premade/voices/TxGEqnHWrfWFTfGW9XjX/d4d4d9e3-5c96-470d-8571-d8e0b6e67a9e.mp3",
    isActive: 1,
  },
];

async function seedVoices() {
  const connection = await mysql.createConnection(process.env.DATABASE_URL);
  
  console.log("Seeding preset voices...");
  
  for (const voice of presetVoices) {
    try {
      // Check if voice already exists
      const [existing] = await connection.execute(
        "SELECT id FROM presetVoices WHERE voiceId = ?",
        [voice.voiceId]
      );
      
      if (existing.length > 0) {
        console.log(`Voice "${voice.name}" already exists, skipping...`);
        continue;
      }
      
      // Insert new voice
      await connection.execute(
        `INSERT INTO presetVoices (name, voiceId, provider, gender, language, description, sampleAudioUrl, isActive)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          voice.name,
          voice.voiceId,
          voice.provider,
          voice.gender,
          voice.language,
          voice.description,
          voice.sampleAudioUrl,
          voice.isActive,
        ]
      );
      
      console.log(`Added voice: ${voice.name}`);
    } catch (error) {
      console.error(`Error adding voice ${voice.name}:`, error.message);
    }
  }
  
  await connection.end();
  console.log("Done seeding voices!");
}

seedVoices().catch(console.error);
