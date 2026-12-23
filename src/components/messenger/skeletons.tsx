import { memo } from "react";

const LIST_WIDTHS = [
  { name: "w-28", preview: "w-44" },
  { name: "w-36", preview: "w-52" },
  { name: "w-24", preview: "w-40" },
  { name: "w-32", preview: "w-48" },
  { name: "w-28", preview: "w-36" },
  { name: "w-36", preview: "w-44" },
];

export const ChatListSkeleton = memo(function ChatListSkeleton() {
  return (
    <div
      className="px-4 py-2 space-y-2"
      role="status"
      aria-label="Loading conversations"
    >
      {LIST_WIDTHS.map((row, idx) => (
        <div
          key={idx}
          className="flex items-center gap-3 py-2.5 px-2 rounded-[12px]"
        >
          <div className="w-11 h-11 rounded-full skeleton-shimmer shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-4">
              <div className={`h-3.5 rounded-full skeleton-shimmer ${row.name}`} />
              <div className="h-2.5 w-9 rounded-full skeleton-shimmer shrink-0" />
            </div>
            <div className={`h-3 rounded-full skeleton-shimmer ${row.preview}`} />
          </div>
        </div>
      ))}
    </div>
  );
});

const THREAD_BUBBLES = [
  { own: false, width: "w-52", height: "h-11" },
  { own: false, width: "w-64", height: "h-16" },
  { own: true, width: "w-48", height: "h-11" },
  { own: false, width: "w-44", height: "h-10" },
  { own: true, width: "w-60", height: "h-14" },
  { own: true, width: "w-36", height: "h-10" },
];

export const ChatThreadSkeleton = memo(function ChatThreadSkeleton() {
  return (
    <div
      className="px-4 sm:px-6 py-6 space-y-3"
      role="status"
      aria-label="Loading messages"
    >
      <div className="flex justify-center mb-4">
        <div className="h-5 w-16 rounded-full skeleton-shimmer" />
      </div>
      {THREAD_BUBBLES.map((item, idx) => (
        <div
          key={idx}
          className={`flex items-end gap-2 ${
            item.own ? "justify-end" : "justify-start"
          }`}
        >
          {!item.own ? (
            <div className="w-7 h-7 rounded-full skeleton-shimmer shrink-0" />
          ) : null}
          <div
            className={`${item.width} ${item.height} rounded-[20px] skeleton-shimmer`}
          />
        </div>
      ))}
    </div>
  );
});
