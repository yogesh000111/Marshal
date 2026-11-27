import { useState, useRef, useEffect } from 'react';
import { Star, X } from 'lucide-react';
import handImage from '../assets/hands-success.png';

interface SubmissionScreenProps {
  onClose?: () => void | Promise<void>;
}

export default function SubmissionScreen({ onClose }: SubmissionScreenProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [isClosed, setIsClosed] = useState(false);
  const closeFallbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (closeFallbackTimerRef.current !== null) {
        window.clearTimeout(closeFallbackTimerRef.current);
      }
    };
  }, []);

  const handleClose = async () => {
    if (onClose) {
      await onClose();
    } else if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore exitFullscreen errors
      }
    }

    // Attempt to close the tab/window directly when permitted by the browser
    try {
      window.open('', '_self');
      window.close();
    } catch {
      // Ignore window.close errors
    }

    // Fallback when browsers block closing a tab that was not script-opened
    if (!window.closed) {
      closeFallbackTimerRef.current = window.setTimeout(() => {
        if (!window.closed) {
          setIsClosed(true);
        }
      }, 150);
    }
  };

  if (isClosed) {
    return (
      <div className="min-h-screen bg-[#0B2B5B] flex items-center justify-center p-4 font-sans">
        <div className="w-full max-w-[460px] bg-[#E4E8EC] rounded-sm px-8 py-10 text-center shadow-lg">
          <h1 className="text-[#1A314A] text-[20px] font-bold mb-3">
            Session Closed
          </h1>
          <p className="text-[#485B6C] text-[14.5px] leading-[1.5]">
            Your assessment session has ended. You may now close this browser tab.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B2B5B] flex items-center justify-center p-4 font-sans relative">
      <button
        type="button"
        onClick={handleClose}
        title="Close"
        aria-label="Close"
        className="fixed top-4 right-4 z-50 w-9 h-9 bg-[#D93025] hover:bg-[#B91C1C] text-white rounded-sm flex items-center justify-center shadow-md transition-colors cursor-pointer"
      >
        <X size={20} strokeWidth={2.25} />
      </button>
      <div className="w-full max-w-[680px] flex flex-col gap-[2px]">
        {/* Main Top Card */}
        <div className="bg-[#E4E8EC] rounded-t-sm flex flex-col items-center text-center overflow-hidden">
          
          {/* Illustration Area */}
          <div className="w-full flex justify-center mb-6">
            <img src={handImage} alt="Test completed successfully" className="w-full h-auto max-h-[190px] object-cover" />
          </div>

          <div className="px-8 pb-10 flex flex-col items-center">
            <h2 className="text-[#1A314A] text-[18px] font-bold mb-3 px-6 leading-[1.4] max-w-[580px]">
              You are requested to show your exam submission screen to the invigilator before leaving the exam hall.
            </h2>
            
            <p className="text-[#485B6C] text-[15.5px] font-medium mb-4 px-2 leading-[1.5] max-w-[600px]">
              This is to ensure that your exam has been successfully submitted and recorded in the system. Please wait for the invigilator's confirmation before exiting.
            </p>
            
            <h2 className="text-[#1A314A] text-[16px] font-bold mb-10 px-6 leading-[1.4] max-w-[580px]">
              Do not leave the exam hall without showing your submission screen and receiving confirmation from the invigilator.
            </h2>
            
            <p className="text-[#728292] text-[13.5px] tracking-[0.01em]">
              Your responses have been submitted
            </p>
          </div>
        </div>

        {/* Bottom Feedback Card */}
        <div className="bg-[#E4E8EC] rounded-b-sm px-10 py-8 flex flex-col items-center">
          <p className="text-[#5B6D7F] text-[14.5px] mb-4">
            How was your test taking experience?
          </p>
          
          <div className="flex gap-[6px] mb-6">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                className="focus:outline-none transition-transform hover:scale-[1.08] active:scale-95"
              >
                <Star 
                  className={`w-[26px] h-[26px] ${
                    (hoverRating || rating) >= star 
                      ? "fill-[#102A43] text-[#102A43]" 
                      : "text-[#728292] fill-transparent"
                  } stroke-[1.5] transition-colors duration-200`} 
                />
              </button>
            ))}
          </div>

          <p className="text-[#5B6D7F] text-[13.5px] mb-3">
            Anything else you would like to tell us?
          </p>

          <textarea
            className="w-full max-w-[480px] h-[86px] bg-transparent border border-[#A6B4C2] rounded-[4px] p-3 text-[14px] text-[#1A314A] placeholder:text-[#9AA8B6] resize-none focus:outline-none focus:border-[#728292] focus:ring-1 focus:ring-[#728292] transition-all duration-200"
            placeholder="Please write your feedback here..."
          />
        </div>
      </div>
    </div>
  );
}
