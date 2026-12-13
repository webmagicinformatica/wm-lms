import { VIDEO_FRAME_CLASS } from "@/components/lesson-viewer/video-embed";
import { VideoPlayer } from "@/components/lesson-viewer/video-player/video-player";

// TEMPORARY test harness (not committed).
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  return (
    <main className="flex flex-1 flex-col bg-background">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-6">
        <VideoPlayer
          src={sp.webm ? "/__vp/test.webm" : "/__vp/test.mp4"}
          captionsUrl={sp.nocc ? null : "/__vp/captions.vtt"}
          chaptersUrl={sp.nochap ? null : sp.badchap ? "/__vp/missing.vtt" : "/__vp/chapters.vtt"}
          lessonId="harness-lesson"
          title="Create an Azure storage account"
          courseTitle="Azure Foundation"
          watermark={sp.nowm ? null : "learner@example.com"}
          className={VIDEO_FRAME_CLASS}
        />
        <h1 className="text-2xl font-bold text-foreground">Create an Azure storage account</h1>
        <p className="text-[13px] text-muted">Video · 0:40</p>
      </div>
    </main>
  );
}
