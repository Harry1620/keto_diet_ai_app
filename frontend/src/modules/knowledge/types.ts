export type KnowledgeSourceType =
  | 'website'
  | 'article'
  | 'youtube_video'
  | 'youtube_channel'
  | 'pdf'
  | 'docx'
  | 'recipe_book';

export interface KnowledgeSource {
  id: string;
  source_type: KnowledgeSourceType;
  name: string;
  source_url: string | null;
  original_filename: string | null;
  status: 'queued' | 'processing' | 'ready' | 'partial' | 'failed';
  error_message: string | null;
  extraction_metadata: {
    documents?: number;
    publishedRecipes?: number;
    quarantinedRecipes?: number;
  };
  updated_at: string;
}

export interface KnowledgeNoteSummary {
  id: string;
  source_id: string | null;
  note_type: string | null;
  title: string | null;
  publication_status: 'draft' | 'published' | 'quarantined' | 'archived';
  extraction_confidence: number | null;
  validation_errors: string[];
  updated_at: string;
}

export interface RecipeFailure {
  id: string;
  title: string | null;
  errors: string[];
  candidate: {
    confidence?: number;
    net_carbs?: number;
  };
  created_at: string;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}
