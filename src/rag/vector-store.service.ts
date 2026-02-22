import { ChromaClient, Collection } from 'chromadb';
import { logger } from '../utils/logger';

export class VectorStore {
  private client: ChromaClient;
  private collection: Collection | null = null;
  private readonly collectionName = 'medical_memory';

  constructor() {
    const host = process.env.CHROMA_HOST || 'localhost';
    const port = process.env.CHROMA_PORT || '8000';
    
    this.client = new ChromaClient({
      path: `http://${host}:${port}`,
    });
  }

  /**
   * Initialize the vector store collection
   */
  async initialize(): Promise<void> {
    try {
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
        metadata: { 
          description: 'Medical AI assistant memory storage',
          'hnsw:space': 'cosine'
        },
      });
      logger.info('Vector store initialized');
    } catch (error) {
      logger.error('Failed to initialize vector store:', error);
      throw error;
    }
  }

  /**
   * Add embeddings to the vector store
   */
  async addEmbeddings(params: {
    ids: string[];
    embeddings: number[][];
    documents: string[];
    metadatas?: Record<string, any>[];
  }): Promise<void> {
    if (!this.collection) {
      throw new Error('Vector store not initialized');
    }

    try {
      await this.collection.add({
        ids: params.ids,
        embeddings: params.embeddings,
        documents: params.documents,
        metadatas: params.metadatas,
      });
      logger.info(`Added ${params.ids.length} embeddings to vector store`);
    } catch (error) {
      logger.error('Failed to add embeddings:', error);
      throw error;
    }
  }

  /**
   * Query similar embeddings
   */
  async querySimilar(params: {
    queryEmbedding: number[];
    nResults?: number;
    where?: Record<string, any>;
  }): Promise<{
    ids: string[][];
    distances: number[][];
    documents: string[][];
    metadatas: Record<string, any>[][];
  }> {
    if (!this.collection) {
      throw new Error('Vector store not initialized');
    }

    try {
      const results = await this.collection.query({
        queryEmbeddings: [params.queryEmbedding],
        nResults: params.nResults || 5,
        where: params.where,
      });

      return {
        ids: results.ids,
        distances: results.distances || [],
        documents: results.documents || [],
        metadatas: results.metadatas || [],
      };
    } catch (error) {
      logger.error('Failed to query vector store:', error);
      throw error;
    }
  }

  /**
   * Delete embeddings by IDs
   */
  async deleteEmbeddings(ids: string[]): Promise<void> {
    if (!this.collection) {
      throw new Error('Vector store not initialized');
    }

    try {
      await this.collection.delete({ ids });
      logger.info(`Deleted ${ids.length} embeddings from vector store`);
    } catch (error) {
      logger.error('Failed to delete embeddings:', error);
      throw error;
    }
  }
}
