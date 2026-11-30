"use client";

import { SubmitButton } from "@/components/ui/submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { CategorySelect } from "@/components/ui/category-select";
import { FieldGroup } from "@/components/ui/field-group";
import { formatTagNames } from "@/lib/tags";
import { YOUTUBE_URL_PATTERN } from "@/lib/youtube";
import { BlogPost, Category } from "@/lib/types";

export function BlogMetaForm({
  post,
  categories,
  action,
  submitLabel = "Save",
}: {
  post?: BlogPost;
  categories: Category[];
  action: (formData: FormData) => Promise<void>;
  submitLabel?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <FieldGroup title="Basic info">
            <label className="flex flex-col gap-1 text-sm">
              Title
              <input
                name="title"
                defaultValue={post?.title}
                required
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Excerpt
              <textarea
                name="excerpt"
                defaultValue={post?.excerpt ?? ""}
                placeholder="A one- or two-sentence summary shown on cards and as the subtitle on the article page"
                rows={2}
                maxLength={500}
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Content
              <RichTextEditor name="content" defaultValue={post?.content} />
            </label>
          </FieldGroup>
        </div>

        <div className="flex flex-col gap-4">
          <FieldGroup title="Organization">
            <label className="flex flex-col gap-1 text-sm">
              Category
              <CategorySelect categories={categories} defaultValue={post?.category?.id} />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Tags
              <input
                name="tags"
                placeholder="comma, separated, tags"
                defaultValue={post ? formatTagNames(post.tags) : ""}
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Cover image URL
              <input
                id="blog-thumbnail-url"
                name="thumbnail_url"
                defaultValue={post?.thumbnail_url ?? ""}
                placeholder="https://..."
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
              <FileUploadField targetInputId="blog-thumbnail-url" kind="THUMBNAIL" />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Related YouTube video
              <input
                name="youtube_url"
                type="text"
                inputMode="url"
                defaultValue={post?.youtube_url ?? ""}
                placeholder="youtube.com/watch?v=… or youtu.be/…"
                pattern={YOUTUBE_URL_PATTERN}
                title="A YouTube video link: youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…"
                className="rounded-md border border-border bg-surface px-3 py-2"
              />
              <span className="text-xs text-muted">
                Optional. Shown after the article with a light player that loads only when the reader presses play.
              </span>
            </label>
          </FieldGroup>
        </div>
      </div>

      <SubmitButton className="self-start rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
