import { useEffect, useRef } from "react";

interface AdSenseAdProps {
  adSlot: string;
  adFormat?: "auto" | "rectangle" | "vertical" | "horizontal";
  adLayout?: string;
  className?: string;
  style?: React.CSSProperties;
  width?: number;
  height?: number;
  "data-testid"?: string;
}

declare global {
  interface Window {
    adsbygoogle: any[];
  }
}

export function AdSenseAd({ 
  adSlot, 
  adFormat = "auto", 
  adLayout,
  className = "",
  style = {},
  width = 728,
  height = 90,
  "data-testid": dataTestId
}: AdSenseAdProps) {
  const adRef = useRef<HTMLElement>(null);
  const publisherId = import.meta.env.VITE_GOOGLE_ADSENSE_PUBLISHER_ID;

  useEffect(() => {
    // Only load ads if publisher ID is configured
    if (!publisherId) {
      console.warn('Google AdSense Publisher ID not configured');
      return;
    }

    const loadAd = () => {
      try {
        // Ensure the element is in the DOM and has dimensions
        if (adRef.current && typeof window !== 'undefined') {
          // Check if ad is already loaded
          const adStatus = adRef.current.getAttribute('data-adsbygoogle-status');
          if (adStatus === 'done') {
            return; // Ad already loaded
          }

          // Ensure parent container has size
          const container = adRef.current.parentElement;
          if (container) {
            container.style.minHeight = `${height}px`;
            container.style.minWidth = `${width}px`;
          }

          // Initialize adsbygoogle array if not exists and push ad
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        }
      } catch (error) {
        console.error('Error loading AdSense ad:', error);
      }
    };

    // Small delay to ensure DOM is ready and container has size
    const timer = setTimeout(loadAd, 100);
    return () => clearTimeout(timer);
  }, [publisherId, width, height]);

  // Don't render if no publisher ID is configured
  if (!publisherId) {
    return (
      <div className={`adsense-placeholder ${className}`} style={{ 
        minHeight: height, 
        minWidth: width,
        backgroundColor: '#f3f4f6',
        border: '1px dashed #d1d5db',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '14px',
        color: '#6b7280',
        ...style 
      }}>
        Ad Space (AdSense not configured)
      </div>
    );
  }

  const adStyle = {
    display: "block",
    minWidth: adFormat === "auto" ? "300px" : `${width}px`,
    minHeight: adFormat === "auto" ? "250px" : `${height}px`,
    width: adFormat === "auto" ? "100%" : `${width}px`,
    height: adFormat === "auto" ? "auto" : `${height}px`,
    ...style
  };

  return (
    <div 
      className={`adsense-container ${className}`} 
      data-testid={dataTestId}
      style={{ 
        minHeight: height,
        minWidth: width,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}
    >
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={adStyle}
        data-ad-client={publisherId}
        data-ad-slot={adSlot}
        data-ad-format={adFormat}
        data-ad-layout={adLayout}
        data-full-width-responsive="true"
      />
    </div>
  );
}