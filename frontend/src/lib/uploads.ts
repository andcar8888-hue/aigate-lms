import { apiClient } from './apiClient';

async function upload(endpoint: string, file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  // No explicit Content-Type — axios/the browser set the multipart boundary
  // automatically for FormData, and a manual header would omit it.
  const { data } = await apiClient.post<{ url: string }>(endpoint, formData);
  return data.url;
}

export function uploadLessonImage(file: File): Promise<string> {
  return upload('/uploads/image', file);
}

export function uploadLessonPdf(file: File): Promise<string> {
  return upload('/uploads/pdf', file);
}
