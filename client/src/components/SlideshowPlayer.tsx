import { useState, useEffect, useRef } from "react";

export interface SlideshowImage {
  url: string;
  effect: "zoom_in" | "zoom_out" | "pan_left" | "pan_right" | "fade";
  duration: number;
}

interface SlideshowPlayerProps {
  images: SlideshowImage[];
  autoPlay?: boolean;
  loop?: boolean;
  onComplete?: () => void;
  className?: string;
}

// CSS para os efeitos de transição
const effectStyles: Record<SlideshowImage["effect"], string> = {
  zoom_in: "animate-zoom-in",
  zoom_out: "animate-zoom-out",
  pan_left: "animate-pan-left",
  pan_right: "animate-pan-right",
  fade: "animate-fade-in",
};

export function SlideshowPlayer({
  images,
  autoPlay = true,
  loop = true,
  onComplete,
  className = "",
}: SlideshowPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isPlaying || images.length === 0) return;

    const currentImage = images[currentIndex];
    const duration = (currentImage?.duration || 1.5) * 1000;

    timerRef.current = setTimeout(() => {
      if (currentIndex < images.length - 1) {
        setCurrentIndex(currentIndex + 1);
      } else if (loop) {
        setCurrentIndex(0);
      } else {
        setIsPlaying(false);
        onComplete?.();
      }
    }, duration);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentIndex, isPlaying, images, loop, onComplete]);

  if (images.length === 0) {
    return (
      <div className={`bg-gray-800 flex items-center justify-center ${className}`}>
        <p className="text-gray-400">Nenhuma imagem</p>
      </div>
    );
  }

  const currentImage = images[currentIndex];

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Imagem atual com efeito */}
      <div
        key={`${currentIndex}-${currentImage.url}`}
        className={`absolute inset-0 ${effectStyles[currentImage.effect]}`}
        style={{
          animationDuration: `${currentImage.duration}s`,
        }}
      >
        <img
          src={currentImage.url}
          alt=""
          className="w-full h-full object-cover"
        />
      </div>

      {/* Indicadores de progresso */}
      <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 flex gap-1">
        {images.map((_, index) => (
          <div
            key={index}
            className={`w-2 h-2 rounded-full transition-colors ${
              index === currentIndex ? "bg-white" : "bg-white/40"
            }`}
          />
        ))}
      </div>

      {/* Controles */}
      <div className="absolute top-2 right-2 flex gap-1">
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className="bg-black/50 text-white p-1 rounded text-xs"
        >
          {isPlaying ? "⏸" : "▶"}
        </button>
      </div>
    </div>
  );
}

// CSS animations (adicionar ao index.css)
export const slideshowAnimations = `
@keyframes zoom-in {
  0% {
    transform: scale(1);
  }
  100% {
    transform: scale(1.2);
  }
}

@keyframes zoom-out {
  0% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes pan-left {
  0% {
    transform: translateX(0) scale(1.1);
  }
  100% {
    transform: translateX(-10%) scale(1.1);
  }
}

@keyframes pan-right {
  0% {
    transform: translateX(-10%) scale(1.1);
  }
  100% {
    transform: translateX(0) scale(1.1);
  }
}

@keyframes fade-in {
  0% {
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  80% {
    opacity: 1;
  }
  100% {
    opacity: 0.8;
  }
}

.animate-zoom-in {
  animation: zoom-in linear forwards;
}

.animate-zoom-out {
  animation: zoom-out linear forwards;
}

.animate-pan-left {
  animation: pan-left linear forwards;
}

.animate-pan-right {
  animation: pan-right linear forwards;
}

.animate-fade-in {
  animation: fade-in linear forwards;
}
`;
