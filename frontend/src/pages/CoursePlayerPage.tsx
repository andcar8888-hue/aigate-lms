import { useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../lib/apiClient';
import VideoPlayer from '../components/VideoPlayer';

interface VideoSessionResponse {
  youtubeId: string;
  token: string;
  expiresIn: number;
}

interface ProgressResponse {
  progress: { position_seconds: number } | null;
}

export default function CoursePlayerPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const courseId = id as string;

  const sessionQuery = useQuery({
    queryKey: ['video-session', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get<VideoSessionResponse>(
        `/courses/${courseId}/video-session`,
      );
      return data;
    },
    retry: false,
  });

  const progressQuery = useQuery({
    queryKey: ['progress', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get<ProgressResponse>(`/courses/${courseId}/progress`);
      return data.progress;
    },
    enabled: sessionQuery.isSuccess,
    retry: false,
  });

  // Video-session tokens are short-lived (10 min) and the player can run far
  // longer, so keep the latest one in a ref rather than closing over a stale
  // value from the initial render.
  const tokenRef = useRef<string | null>(null);
  if (sessionQuery.data) tokenRef.current = sessionQuery.data.token;

  const handleProgress = useCallback(
    (positionSeconds: number, duration: number) => {
      const token = tokenRef.current;
      if (!token || !duration) return;
      const completed = positionSeconds >= duration * 0.9;
      apiClient
        .put(`/courses/${courseId}/progress`, {
          positionSeconds,
          completed,
          videoSessionToken: token,
        })
        .catch(() => {
          // Best-effort — a dropped progress ping isn't worth interrupting playback for.
        });
    },
    [courseId],
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link to="/dashboard" className="text-sm text-brand-600 hover:underline">
        &larr; Back to dashboard
      </Link>

      {sessionQuery.isLoading && <p className="mt-6 text-slate-500">Loading video…</p>}

      {sessionQuery.isError && (
        <p className="mt-6 rounded-lg bg-slate-50 p-6 text-center text-slate-500">
          This video isn't available right now — please check back soon.
        </p>
      )}

      {sessionQuery.data && (
        <div className="mt-6">
          <VideoPlayer
            youtubeId={sessionQuery.data.youtubeId}
            watermarkLabel={user?.email ?? ''}
            initialSeekSeconds={progressQuery.data?.position_seconds ?? 0}
            onProgress={handleProgress}
          />
        </div>
      )}
    </div>
  );
}
