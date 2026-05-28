import { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import LessonThumbnailCard from "./LessonThumbnailCard";

interface LessonCarouselProps {
  title: string;
  lessons: any[];
  progress?: Record<string, { status: string; watched_seconds: number }>;
  onSelectLesson: (lesson: any) => void;
}

export default function LessonCarousel({ title, lessons, progress, onSelectLesson }: LessonCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    el?.addEventListener("scroll", checkScroll);
    window.addEventListener("resize", checkScroll);
    return () => {
      el?.removeEventListener("scroll", checkScroll);
      window.removeEventListener("resize", checkScroll);
    };
  }, [lessons]);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = el.clientWidth * 0.75;
    el.scrollBy({ left: dir === "left" ? -amount : amount, behavior: "smooth" });
  };

  if (!lessons.length) return null;

  const getProgress = (lessonId: string) => {
    const p = progress?.[lessonId];
    if (!p) return undefined;
    return p.status === "completed" ? 100 : undefined;
  };

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-foreground px-1">{title}</h2>
      <div className="relative group/carousel">
        {/* Left arrow */}
        {canScrollLeft && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 h-full w-10 rounded-none bg-black/40 hover:bg-black/60 text-white opacity-0 group-hover/carousel:opacity-100 transition-opacity"
            onClick={() => scroll("left")}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
        )}

        {/* Scrollable row */}
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth px-1 py-1"
          style={{ scrollSnapType: "x mandatory" }}
        >
          {lessons.map((lesson) => (
            <div key={lesson.id} style={{ scrollSnapAlign: "start" }}>
              <LessonThumbnailCard
                lesson={lesson}
                progress={getProgress(lesson.id)}
                onClick={() => onSelectLesson(lesson)}
              />
            </div>
          ))}
        </div>

        {/* Right arrow */}
        {canScrollRight && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 h-full w-10 rounded-none bg-black/40 hover:bg-black/60 text-white opacity-0 group-hover/carousel:opacity-100 transition-opacity"
            onClick={() => scroll("right")}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        )}
      </div>
    </div>
  );
}
