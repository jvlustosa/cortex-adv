import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lessonEmbedUrl,
  lessonVideo,
  lessonVideoSources,
  normalizeDriveId,
} from "@/lib/lessons/video-urls";

test("sem vídeo: nenhuma fonte", () => {
  assert.deepEqual(lessonVideoSources({}), []);
  assert.deepEqual(lessonVideoSources({ tella: "  ", youtubeId: "" }), []);
});

test("só Tella: uma fonte, sem alternativa", () => {
  const s = lessonVideoSources({ tella: "01-abc" });
  assert.equal(s.length, 1);
  assert.equal(s[0].kind, "tella");
  assert.equal(s[0].embedUrl, "https://www.tella.tv/video/01-abc/embed?b=0&title=0&a=0");
  assert.equal(s[0].watchUrl, "https://www.tella.tv/video/01-abc");
});

test("só YouTube: uma fonte", () => {
  const s = lessonVideoSources({ youtubeId: "dQw4w9WgXcQ" });
  assert.equal(s.length, 1);
  assert.equal(s[0].kind, "youtube");
  assert.equal(s[0].embedUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
  assert.equal(s[0].watchUrl, "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
});

// Regressão: o player descartava o youtubeId quando havia Tella, então uma aula
// com backup configurado ficava sem saída se o Tella falhasse.
test("Tella + YouTube: Tella primeiro, YouTube fica como fallback", () => {
  const s = lessonVideoSources({ tella: "01-abc", youtubeId: "dQw4w9WgXcQ" });
  assert.equal(s.length, 2);
  assert.deepEqual(
    s.map((x) => x.kind),
    ["tella", "youtube"],
  );
});

test("aceita URL colada, não só slug/ID", () => {
  const s = lessonVideoSources({
    tella: "https://www.tella.tv/video/01-abc?t=10",
    youtubeId: "https://youtu.be/dQw4w9WgXcQ",
  });
  assert.equal(s[0].embedUrl, "https://www.tella.tv/video/01-abc/embed?b=0&title=0&a=0");
  assert.equal(s[1].embedUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
});

test("primária continua sendo o Tella (admin e thumb não mudam)", () => {
  const lesson = { tella: "01-abc", youtubeId: "dQw4w9WgXcQ" };
  assert.equal(lessonVideo(lesson)?.label, "Tella");
  assert.equal(lessonEmbedUrl(lesson), lessonVideoSources(lesson)[0].embedUrl);
});

test("Drive: aceita link de compartilhamento, open?id= e ID puro", () => {
  const id = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";
  for (const raw of [
    `https://drive.google.com/file/d/${id}/view?usp=sharing`,
    `https://drive.google.com/file/u/0/d/${id}/view`,
    `https://drive.google.com/open?id=${id}`,
    id,
  ]) {
    assert.equal(normalizeDriveId(raw), id, raw);
  }
  assert.equal(normalizeDriveId("https://example.com/file/d/" + id), null);
  assert.equal(normalizeDriveId("https://drive.google.com/drive/folders"), null);
});

test("Drive tem prioridade e o Tella vira fallback", () => {
  const s = lessonVideoSources({
    drive: "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view",
    tella: "01-abc",
  });
  assert.deepEqual(
    s.map((x) => x.kind),
    ["drive", "tella"],
  );
  assert.equal(s[0].embedUrl, "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/preview");
  assert.equal(s[0].watchUrl, "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOp/view");
});
