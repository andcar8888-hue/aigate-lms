export interface PromptCollectionItem {
  id: string;
  title: string;
  content: string;
  category: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
