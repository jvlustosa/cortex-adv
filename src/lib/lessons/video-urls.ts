type VideoLesson = {
  youtubeId?: string | null;
  tella?: string | null;
  drive?: string | null;
};

export type VideoLabel = "Google Drive" | "Tella" | "YouTube";

export type LessonVideoThumb = {
  src: string;
  label: VideoLabel;
  videoUrl: string;
};

function trimOrNull(value?: string | null): string | null {
  const trimmed = value?.trim();
  return trimmed || null;
}

/** Aceita ID ou link de compartilhamento do Google Drive. */
export function normalizeDriveId(raw?: string | null): string | null {
  const value = trimOrNull(raw);
  if (!value) return null;

  if (!/^https?:\/\//i.test(value)) {
    return /^[\w-]{10,}$/.test(value) ? value : null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!/(^|\.)google\.com$/i.test(url.hostname)) return null;

  const fromPath = url.pathname.match(/\/file\/(?:u\/\d+\/)?d\/([\w-]{10,})/);
  if (fromPath) return fromPath[1];

  const fromQuery = url.searchParams.get("id");
  return fromQuery && /^[\w-]{10,}$/.test(fromQuery) ? fromQuery : null;
}

/** Aceita slug ou URL completa do Tella. */
export function normalizeTellaSlug(raw?: string | null): string | null {
  const value = trimOrNull(raw);
  if (!value) return null;

  const fromUrl = value.match(/tella\.tv\/video\/([^/?#]+)/i);
  if (fromUrl) return fromUrl[1];

  if (/^https?:\/\//i.test(value)) {
    try {
      const parts = new URL(value).pathname.split("/").filter(Boolean);
      const videoIdx = parts.indexOf("video");
      if (videoIdx >= 0 && parts[videoIdx + 1]) return parts[videoIdx + 1];
    } catch {
      return null;
    }
    return null;
  }

  return value;
}

/** Aceita ID ou URL do YouTube. */
export function normalizeYoutubeId(raw?: string | null): string | null {
  const value = trimOrNull(raw);
  if (!value) return null;

  const short = value.match(/youtu\.be\/([^/?#&]+)/i);
  if (short) return short[1];

  const watch = value.match(/[?&]v=([^&]+)/i);
  if (watch) return watch[1];

  const embed = value.match(/youtube\.com\/embed\/([^/?#&]+)/i);
  if (embed) return embed[1];

  if (/^https?:\/\//i.test(value)) return null;

  return value;
}

export type VideoSource = {
  kind: "drive" | "tella" | "youtube";
  label: VideoLabel;
  embedUrl: string;
  watchUrl: string;
  thumbnailUrl: string;
};

/**
 * Fontes tocáveis da aula, em ordem de preferência (Drive, Tella, YouTube).
 *
 * Iframe cross-origin não emite `error`: quando o embed é bloqueado ou o vídeo
 * some, o `load` ainda dispara. Não dá pra detectar a falha, por isso o player
 * expõe todas as fontes e deixa o aluno trocar na mão.
 */
export function lessonVideoSources(lesson: VideoLesson): VideoSource[] {
  const drive = normalizeDriveId(lesson.drive);
  const tella = normalizeTellaSlug(lesson.tella);
  const youtubeId = normalizeYoutubeId(lesson.youtubeId);
  const sources: VideoSource[] = [];

  if (drive) {
    const id = encodeURIComponent(drive);
    sources.push({
      kind: "drive",
      label: "Google Drive",
      embedUrl: `https://drive.google.com/file/d/${id}/preview`,
      watchUrl: `https://drive.google.com/file/d/${id}/view`,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${id}&sz=w640`,
    });
  }
  if (tella) {
    sources.push({
      kind: "tella",
      label: "Tella",
      embedUrl: `https://www.tella.tv/video/${tella}/embed?b=0&title=0&a=0`,
      watchUrl: `https://www.tella.tv/video/${tella}`,
      thumbnailUrl: `https://cdn.tella.tv/thumbnails/${encodeURIComponent(tella)}/640x360.jpg`,
    });
  }
  if (youtubeId) {
    sources.push({
      kind: "youtube",
      label: "YouTube",
      embedUrl: `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0`,
      watchUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/mqdefault.jpg`,
    });
  }

  return sources;
}

/** URL pública da fonte principal do vídeo. */
export function lessonVideo(
  lesson: VideoLesson,
): { url: string; label: VideoLabel } | null {
  const primary = lessonVideoSources(lesson)[0];
  return primary ? { url: primary.watchUrl, label: primary.label } : null;
}

/** Thumbnail 16:9 da fonte principal, para preview no admin. */
export function lessonVideoThumbnail(
  lesson: VideoLesson,
): LessonVideoThumb | null {
  const primary = lessonVideoSources(lesson)[0];
  if (!primary) return null;
  return {
    src: primary.thumbnailUrl,
    label: primary.label,
    videoUrl: primary.watchUrl,
  };
}

/** URL de embed da fonte principal. */
export function lessonEmbedUrl(lesson: VideoLesson): string | null {
  return lessonVideoSources(lesson)[0]?.embedUrl ?? null;
}
