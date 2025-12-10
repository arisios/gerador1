import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import SubtitleOverlay from "./SubtitleOverlay";

interface SlideData {
  type: string;
  videoUrl: string | null;
  duration: number;
  text: string | null;
}

interface WordTimestamp {
  word: string;
  startTime: number;
  endTime: number;
}

interface ReelPreviewProps {
  slides: SlideData[];
  audioUrl: string | null;
  subtitles: WordTimestamp[];
  subtitleStyle?: "tiktok" | "youtube" | "minimal";
  onComplete?: () => void;
}

export default function ReelPreview({
  slides,
  audioUrl,
  subtitles,
  subtitleStyle = "tiktok",
  onComplete,
}: ReelPreviewProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const animationRef = useRef<number | null>(null);
  
  // Calculate total duration and slide timings
  const slideTimes = slides.reduce<{ start: number; end: number }[]>((acc, slide, i) => {
    const start = i === 0 ? 0 : acc[i - 1].end;
    const end = start + slide.duration;
    acc.push({ start, end });
    return acc;
  }, []);
  
  const totalDuration = slideTimes.length > 0 ? slideTimes[slideTimes.length - 1].end : 0;
  
  // Find current slide based on time
  const findCurrentSlide = useCallback((time: number) => {
    for (let i = 0; i < slideTimes.length; i++) {
      if (time >= slideTimes[i].start && time < slideTimes[i].end) {
        return i;
      }
    }
    return slideTimes.length - 1;
  }, [slideTimes]);
  
  // Animation loop for time tracking
  const animate = useCallback(() => {
    const audio = audioRef.current;
    if (audio && isPlaying) {
      setCurrentTime(audio.currentTime);
      setCurrentSlideIndex(findCurrentSlide(audio.currentTime));
      animationRef.current = requestAnimationFrame(animate);
    }
  }, [isPlaying, findCurrentSlide]);
  
  // Start/stop animation loop
  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, animate]);
  
  // Sync video with audio
  useEffect(() => {
    const video = videoRef.current;
    if (video && slides[currentSlideIndex]?.videoUrl) {
      const slideStart = slideTimes[currentSlideIndex]?.start || 0;
      const videoTime = currentTime - slideStart;
      
      // Only seek if difference is significant
      if (Math.abs(video.currentTime - videoTime) > 0.1) {
        video.currentTime = Math.max(0, videoTime);
      }
      
      if (isPlaying && video.paused) {
        video.play().catch(() => {});
      } else if (!isPlaying && !video.paused) {
        video.pause();
      }
    }
  }, [currentSlideIndex, currentTime, isPlaying, slides, slideTimes]);
  
  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      setCurrentSlideIndex(0);
      onComplete?.();
    };
    
    audio.addEventListener("ended", handleEnded);
    return () => audio.removeEventListener("ended", handleEnded);
  }, [onComplete]);
  
  // Play/pause
  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  };
  
  // Reset
  const reset = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = 0;
      audio.pause();
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setCurrentSlideIndex(0);
  };
  
  // Toggle mute
  const toggleMute = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  };
  
  const currentSlide = slides[currentSlideIndex];
  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;
  
  return (
    <div className="flex flex-col h-full">
      {/* Hidden audio element */}
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} preload="auto" />
      )}
      
      {/* Video container */}
      <div className="relative flex-1 bg-black rounded-lg overflow-hidden">
        {currentSlide?.videoUrl ? (
          <video
            ref={videoRef}
            key={currentSlide.videoUrl}
            src={currentSlide.videoUrl}
            className="w-full h-full object-cover"
            muted
            playsInline
            loop
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <p className="text-purple-200 text-center px-4">
              Vídeo não disponível
            </p>
          </div>
        )}
        
        {/* Slide indicator */}
        <div className="absolute top-4 left-0 right-0 flex justify-center gap-1 px-4">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i === currentSlideIndex
                  ? "bg-white"
                  : i < currentSlideIndex
                  ? "bg-white/60"
                  : "bg-white/30"
              }`}
            />
          ))}
        </div>
        
        {/* Subtitle overlay */}
        {subtitles.length > 0 && (
          <SubtitleOverlay
            subtitles={subtitles}
            currentTime={currentTime}
            style={subtitleStyle}
            wordsPerLine={3}
            fontSize="lg"
            position="bottom"
            highlightColor="#ff2d55"
          />
        )}
        
        {/* Play button overlay when paused */}
        {!isPlaying && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity hover:bg-black/40"
          >
            <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
              <Play className="h-8 w-8 text-white ml-1" />
            </div>
          </button>
        )}
      </div>
      
      {/* Controls */}
      <div className="mt-4 space-y-3">
        {/* Progress bar */}
        <div className="space-y-1">
          <Progress value={progress} className="h-1" />
          <div className="flex justify-between text-xs text-purple-300">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(totalDuration)}</span>
          </div>
        </div>
        
        {/* Control buttons */}
        <div className="flex items-center justify-center gap-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={reset}
            className="text-white hover:bg-white/10"
          >
            <RotateCcw className="h-5 w-5" />
          </Button>
          
          <Button
            size="icon"
            onClick={togglePlay}
            className="w-12 h-12 rounded-full bg-pink-500 hover:bg-pink-400 text-white"
          >
            {isPlaying ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6 ml-0.5" />
            )}
          </Button>
          
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleMute}
            className="text-white hover:bg-white/10"
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}
