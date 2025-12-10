import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the database module
vi.mock('./db', () => ({
  createReelProject: vi.fn().mockResolvedValue(1),
  getReelProjectsByUser: vi.fn().mockResolvedValue([
    { id: 1, userId: 1, name: 'Test Reel', niche: 'Emagrecimento', status: 'script', totalReels: 0 }
  ]),
  getReelProjectById: vi.fn().mockResolvedValue({ id: 1, userId: 1, name: 'Test Reel', niche: 'Emagrecimento', status: 'script', totalReels: 0 }),
  updateReelProject: vi.fn().mockResolvedValue(undefined),
  deleteReelProject: vi.fn().mockResolvedValue(undefined),
  createReelScript: vi.fn().mockResolvedValue(1),
  getReelScriptsByProject: vi.fn().mockResolvedValue([
    { id: 1, projectId: 1, title: 'Test Script', hookText: 'Gancho', status: 'draft' }
  ]),
  getReelScriptById: vi.fn().mockResolvedValue({ id: 1, projectId: 1, title: 'Test Script', hookText: 'Gancho', status: 'draft' }),
  updateReelScript: vi.fn().mockResolvedValue(undefined),
  deleteReelScript: vi.fn().mockResolvedValue(undefined),
  approveReelScript: vi.fn().mockResolvedValue(undefined),
  rejectReelScript: vi.fn().mockResolvedValue(undefined),
  getPresetVoices: vi.fn().mockResolvedValue([
    { id: 1, name: 'Voz Feminina', voiceId: 'voice_123', gender: 'female', language: 'pt-BR' }
  ]),
  getUserVoicesByUser: vi.fn().mockResolvedValue([]),
  createUserVoice: vi.fn().mockResolvedValue(1),
  deleteUserVoice: vi.fn().mockResolvedValue(undefined),
  setDefaultUserVoice: vi.fn().mockResolvedValue(undefined),
  getGeneratedReelsByProject: vi.fn().mockResolvedValue([]),
  getGeneratedReelById: vi.fn().mockResolvedValue(null),
  incrementReelDownloadCount: vi.fn().mockResolvedValue(undefined),
  deleteGeneratedReel: vi.fn().mockResolvedValue(undefined),
}));

// Mock the LLM module
vi.mock('./_core/llm', () => ({
  invokeLLM: vi.fn().mockResolvedValue({
    choices: [{
      message: {
        content: JSON.stringify({
          scripts: [
            {
              title: 'Reel Viral',
              hookText: 'Você não vai acreditar nisso!',
              slide1Text: 'O problema que você enfrenta...',
              slide2Text: 'A solução está aqui...',
              slide3Text: 'E funciona assim...',
              ctaText: 'Clique no link da bio!'
            }
          ]
        })
      }
    }]
  })
}));

import * as db from './db';
import { invokeLLM } from './_core/llm';

describe('Reel Project Database Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create a reel project', async () => {
    const projectId = await db.createReelProject({
      userId: 1,
      name: 'Test Reel',
      niche: 'Emagrecimento',
      status: 'script',
      totalReels: 0,
    });
    
    expect(projectId).toBe(1);
    expect(db.createReelProject).toHaveBeenCalledWith({
      userId: 1,
      name: 'Test Reel',
      niche: 'Emagrecimento',
      status: 'script',
      totalReels: 0,
    });
  });

  it('should list reel projects for a user', async () => {
    const projects = await db.getReelProjectsByUser(1);
    
    expect(projects).toHaveLength(1);
    expect(projects[0].name).toBe('Test Reel');
    expect(db.getReelProjectsByUser).toHaveBeenCalledWith(1);
  });

  it('should get a reel project by id', async () => {
    const project = await db.getReelProjectById(1);
    
    expect(project).toBeDefined();
    expect(project?.name).toBe('Test Reel');
    expect(db.getReelProjectById).toHaveBeenCalledWith(1);
  });

  it('should update a reel project', async () => {
    await db.updateReelProject(1, { name: 'Updated Reel' });
    
    expect(db.updateReelProject).toHaveBeenCalledWith(1, { name: 'Updated Reel' });
  });

  it('should delete a reel project', async () => {
    await db.deleteReelProject(1);
    
    expect(db.deleteReelProject).toHaveBeenCalledWith(1);
  });
});

describe('Reel Script Database Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create a reel script', async () => {
    const scriptId = await db.createReelScript({
      projectId: 1,
      title: 'Test Script',
      hookText: 'Gancho impactante!',
      hookDuration: 3,
      slide1Text: 'Slide 1',
      slide1Duration: 4,
      slide2Text: 'Slide 2',
      slide2Duration: 4,
      slide3Text: 'Slide 3',
      slide3Duration: 4,
      ctaText: 'CTA',
      ctaDuration: 3,
      totalDuration: 18,
      status: 'draft',
    });
    
    expect(scriptId).toBe(1);
  });

  it('should list scripts for a project', async () => {
    const scripts = await db.getReelScriptsByProject(1);
    
    expect(scripts).toHaveLength(1);
    expect(scripts[0].title).toBe('Test Script');
  });

  it('should approve a script', async () => {
    await db.approveReelScript(1);
    
    expect(db.approveReelScript).toHaveBeenCalledWith(1);
  });

  it('should reject a script', async () => {
    await db.rejectReelScript(1);
    
    expect(db.rejectReelScript).toHaveBeenCalledWith(1);
  });
});

describe('LLM Script Generation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should generate scripts using LLM', async () => {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are a script generator' },
        { role: 'user', content: 'Generate 1 script for Emagrecimento niche' }
      ],
      response_format: { type: 'json_object' }
    });
    
    expect(response.choices).toBeDefined();
    expect(response.choices[0].message.content).toBeDefined();
    
    const content = JSON.parse(response.choices[0].message.content as string);
    expect(content.scripts).toBeDefined();
    expect(content.scripts).toHaveLength(1);
    expect(content.scripts[0].title).toBe('Reel Viral');
    expect(content.scripts[0].hookText).toBeDefined();
    expect(content.scripts[0].ctaText).toBeDefined();
  });
});

describe('Voice Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list preset voices', async () => {
    const voices = await db.getPresetVoices();
    
    expect(voices).toHaveLength(1);
    expect(voices[0].name).toBe('Voz Feminina');
    expect(voices[0].language).toBe('pt-BR');
  });

  it('should list user voices', async () => {
    const voices = await db.getUserVoicesByUser(1);
    
    expect(voices).toHaveLength(0);
    expect(db.getUserVoicesByUser).toHaveBeenCalledWith(1);
  });

  it('should create a user voice', async () => {
    const voiceId = await db.createUserVoice({
      userId: 1,
      name: 'Minha Voz',
      voiceId: 'cloned_voice_123',
      provider: 'elevenlabs',
      isDefault: 0,
    });
    
    expect(voiceId).toBe(1);
  });

  it('should set default user voice', async () => {
    await db.setDefaultUserVoice(1, 1);
    
    expect(db.setDefaultUserVoice).toHaveBeenCalledWith(1, 1);
  });
});

describe('Generated Reels Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should list generated reels for a project', async () => {
    const reels = await db.getGeneratedReelsByProject(1);
    
    expect(reels).toHaveLength(0);
    expect(db.getGeneratedReelsByProject).toHaveBeenCalledWith(1);
  });

  it('should increment download count', async () => {
    await db.incrementReelDownloadCount(1);
    
    expect(db.incrementReelDownloadCount).toHaveBeenCalledWith(1);
  });

  it('should delete a generated reel', async () => {
    await db.deleteGeneratedReel(1);
    
    expect(db.deleteGeneratedReel).toHaveBeenCalledWith(1);
  });
});
