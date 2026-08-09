import { useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { apiClient, toUploadUrl } from '../lib/apiClient';
import VideoPlayer from '../components/VideoPlayer';
import type { VideoSession } from '../types/lesson';

interface ProgressResponse {
  progress: { position_seconds: number } | null;
}

export default function LessonPlayerPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const lessonId = id as string;

  const sessionQuery = useQuery({
    queryKey: ['video-session', lessonId],
    queryFn: async () => {
      const { data } = await apiClient.get<VideoSession>(`/lessons/${lessonId}/video-session`);
      return data;
    },
    retry: false,
  });

  const progressQuery = useQuery({
    queryKey: ['progress', lessonId],
    queryFn: async () => {
      const { data } = await apiClient.get<ProgressResponse>(`/lessons/${lessonId}/progress`);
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
        .put(`/lessons/${lessonId}/progress`, {
          positionSeconds,
          completed,
          videoSessionToken: token,
        })
        .catch(() => {
          // Best-effort — a dropped progress ping isn't worth interrupting playback for.
        });
    },
    [lessonId],
  );

  const session = sessionQuery.data;

  return (
    <div className="px-4 py-10 sm:px-6 lg:px-10 xl:px-16">
      <div className="mx-auto max-w-4xl">
        {session ? (
          <Link
            to={`/courses/${session.courseId}`}
            className="text-sm text-brand-600 hover:underline"
          >
            &larr; Back to course
          </Link>
        ) : (
          <Link to="/dashboard" className="text-sm text-brand-600 hover:underline">
            &larr; Back to dashboard
          </Link>
        )}

        {sessionQuery.isLoading && <p className="mt-6 text-slate-500">Loading video…</p>}

        {sessionQuery.isError && (
          <p className="mt-6 rounded-lg bg-slate-50 p-6 text-center text-slate-500">
            This video isn't available right now — please check back soon.
          </p>
        )}

        {session && (
          <div className="mt-6">
            <h1 className="mb-4 text-xl font-bold text-slate-900">{session.title}</h1>

            <VideoPlayer
              youtubeId={session.youtubeId}
              watermarkLabel={user?.email ?? ''}
              initialSeekSeconds={progressQuery.data?.position_seconds ?? 0}
              onProgress={handleProgress}
            />

            {session.attachmentType === 'pdf' && session.attachmentPdfPath && (
              <a
                href={toUploadUrl(session.attachmentPdfPath)}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Download PDF
              </a>
            )}
            {session.attachmentType === 'link' && session.attachmentLinkUrl && (
              <a
                href={session.attachmentLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Open Link
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
