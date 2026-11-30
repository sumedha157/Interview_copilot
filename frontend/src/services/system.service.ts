import api from './api';

export interface DatabaseInfo {
  database_type: string;
  relative_path: string;
  absolute_path: string;
  exists: boolean;
  file_size_bytes: number;
  file_size_formatted: string;
  last_modified: string | null;
  sqlite_version: string;
  table_counts: Record<string, number>;
}

export interface ConfigStatus {
  ai_provider: string;
  api_key_configured: boolean;
  api_key_masked: string;
  preferred_model: string;
  candidate_models: string[];
  speech_engine: string;
  fallback_heuristics: boolean;
}

export const systemService = {
  async getDatabaseInfo(): Promise<DatabaseInfo> {
    const res = await api.get<DatabaseInfo>('/api/system/database-info');
    return res.data;
  },

  async getConfigStatus(): Promise<ConfigStatus> {
    const res = await api.get<ConfigStatus>('/api/system/config-status');
    return res.data;
  },

  async downloadDatabase(): Promise<Blob> {
    const res = await api.get('/api/system/database-download', {
      responseType: 'blob',
    });
    return res.data;
  },
};
