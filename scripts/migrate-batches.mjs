/**
 * Script de migração para associar imagens e carrosséis antigos a batchIds
 * 
 * Este script:
 * 1. Encontra todos os projetos com carrosséis sem batchId
 * 2. Cria um batchId único para cada projeto (baseado na data do primeiro carrossel)
 * 3. Atualiza todos os carrosséis e imagens do projeto com o novo batchId
 * 4. Atualiza o currentBatchId do projeto
 */

import mysql from 'mysql2/promise';
import { randomUUID } from 'crypto';

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error('DATABASE_URL não definido');
  process.exit(1);
}

// Parse DATABASE_URL
const url = new URL(DATABASE_URL);
const config = {
  host: url.hostname,
  port: parseInt(url.port) || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.slice(1),
  ssl: {
    rejectUnauthorized: false
  }
};

async function migrate() {
  const connection = await mysql.createConnection(config);
  
  try {
    console.log('🔄 Iniciando migração de batches...\n');

    // 1. Encontrar projetos com carrosséis sem batchId
    const [projectsWithoutBatch] = await connection.execute(`
      SELECT DISTINCT projectId 
      FROM carousels 
      WHERE batchId IS NULL
    `);

    console.log(`📦 Encontrados ${projectsWithoutBatch.length} projetos com carrosséis sem batchId\n`);

    for (const row of projectsWithoutBatch) {
      const projectId = row.projectId;
      const batchId = randomUUID();
      
      console.log(`\n📁 Projeto ${projectId}:`);
      
      // Contar carrosséis sem batchId
      const [carouselCount] = await connection.execute(`
        SELECT COUNT(*) as count FROM carousels WHERE projectId = ? AND batchId IS NULL
      `, [projectId]);
      
      // Contar imagens sem batchId
      const [imageCount] = await connection.execute(`
        SELECT COUNT(*) as count FROM images WHERE projectId = ? AND batchId IS NULL
      `, [projectId]);
      
      console.log(`   - ${carouselCount[0].count} carrosséis sem batchId`);
      console.log(`   - ${imageCount[0].count} imagens sem batchId`);
      console.log(`   - Novo batchId: ${batchId}`);
      
      // Atualizar carrosséis
      await connection.execute(`
        UPDATE carousels SET batchId = ? WHERE projectId = ? AND batchId IS NULL
      `, [batchId, projectId]);
      console.log(`   ✅ Carrosséis atualizados`);
      
      // Atualizar imagens
      await connection.execute(`
        UPDATE images SET batchId = ? WHERE projectId = ? AND batchId IS NULL
      `, [batchId, projectId]);
      console.log(`   ✅ Imagens atualizadas`);
      
      // Atualizar currentBatchId do projeto se não estiver definido
      const [project] = await connection.execute(`
        SELECT currentBatchId FROM projects WHERE id = ?
      `, [projectId]);
      
      if (project[0] && !project[0].currentBatchId) {
        await connection.execute(`
          UPDATE projects SET currentBatchId = ? WHERE id = ?
        `, [batchId, projectId]);
        console.log(`   ✅ currentBatchId do projeto atualizado`);
      }
    }

    console.log('\n\n✅ Migração concluída com sucesso!');
    
    // Verificar resultado
    const [remaining] = await connection.execute(`
      SELECT COUNT(*) as count FROM carousels WHERE batchId IS NULL
    `);
    const [remainingImages] = await connection.execute(`
      SELECT COUNT(*) as count FROM images WHERE batchId IS NULL
    `);
    
    console.log(`\n📊 Resultado final:`);
    console.log(`   - Carrosséis sem batchId: ${remaining[0].count}`);
    console.log(`   - Imagens sem batchId: ${remainingImages[0].count}`);
    
  } catch (error) {
    console.error('❌ Erro na migração:', error);
    throw error;
  } finally {
    await connection.end();
  }
}

migrate().catch(console.error);
