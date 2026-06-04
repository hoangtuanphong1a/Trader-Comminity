import { useEffect, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Eye, EyeOff } from "lucide-react";
import { Video } from "../../types";

interface Props {
  videos: Video[];
  onReorder: (newOrder: { id: number; sortOrder: number }[]) => void;
  onDelete: (videoId: number, title: string) => void;
  onTogglePreview?: (videoId: number, isFreePreview: boolean) => void;
}

function SortableItem({
  video,
  onDelete,
  onTogglePreview,
}: {
  video: Video;
  onDelete: (id: number, title: string) => void;
  onTogglePreview?: (videoId: number, isFreePreview: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: video.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 rounded-2xl border border-gold-400/12 bg-ink-800 p-3 transition-colors hover:border-gold-400/30"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab text-gold-400/70 transition-colors hover:text-gold-300 active:cursor-grabbing"
        aria-label="Kéo để sắp xếp"
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm text-cream">{video.title}</p>
          {video.isFreePreview && (
            <span className="flex-shrink-0 rounded-pill border border-gold-400/25 bg-gold-400/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-gold-300">
              Xem thử
            </span>
          )}
        </div>
        <p className="truncate text-xs text-ash">
          {video.provider && (
            <span className="mr-2 rounded bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] uppercase text-sand">
              {video.provider}
            </span>
          )}
          {video.videoUrl}
        </p>
      </div>
      {onTogglePreview && (
        <button
          type="button"
          onClick={() => onTogglePreview(video.id, !video.isFreePreview)}
          className={`flex-shrink-0 transition-colors ${
            video.isFreePreview
              ? "text-gold-400 hover:text-gold-300"
              : "text-ash hover:text-cream"
          }`}
          title={video.isFreePreview ? "Tắt xem thử" : "Bật xem thử miễn phí"}
        >
          {video.isFreePreview ? (
            <Eye className="h-4 w-4" />
          ) : (
            <EyeOff className="h-4 w-4" />
          )}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDelete(video.id, video.title)}
        className="flex-shrink-0 text-sand transition-colors hover:text-red-400"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

export default function SortableVideoList({
  videos,
  onReorder,
  onDelete,
  onTogglePreview,
}: Props) {
  const [items, setItems] = useState(videos);

  useEffect(() => {
    setItems(videos);
  }, [videos]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((v) => v.id === active.id);
    const newIndex = items.findIndex((v) => v.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const next = arrayMove(items, oldIndex, newIndex);
    setItems(next);
    onReorder(next.map((v, i) => ({ id: v.id, sortOrder: i + 1 })));
  };

  if (items.length === 0) {
    return <p className="py-4 text-center text-sm text-ash">Chưa có bài học</p>;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((v) => v.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {items.map((video) => (
            <SortableItem
              key={video.id}
              video={video}
              onDelete={onDelete}
              onTogglePreview={onTogglePreview}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
