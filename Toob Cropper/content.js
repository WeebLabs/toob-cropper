(function() {
    const styleId = "crop-4-3-style";
  
    function applyCrop(enabled) {
      let existing = document.getElementById(styleId);
      if (enabled) {
        if (!existing) {
          let style = document.createElement("style");
          style.id = styleId;
          
          // Check if we're on YouTube
          const isYouTube = window.location.hostname.includes('youtube.com');
          
          if (isYouTube) {
            // YouTube-specific approach - only add basic styles
            style.textContent = `
              .html5-video-player .video-stream {
                transform-origin: center center !important;
              }
              .html5-video-player {
                overflow: hidden !important;
              }
            `;
            document.head.appendChild(style);
            
            // Set up fullscreen event listeners
            setupYouTubeFullscreenListeners();
            
            // Check if already in fullscreen when extension is enabled
            if (isFullscreen()) {
              setTimeout(applyYouTubeCrop, 100);
            }
          } else {
            // Default CSS for other sites like Plex
            style.textContent = `
              video {
                object-fit: cover !important;
                aspect-ratio: 4 / 3 !important;
              }
              video:not([style*="display: none"]) {
                width: 100% !important;
                height: 100% !important;
              }
            `;
            document.head.appendChild(style);
          }
        }
      } else {
        if (existing) existing.remove();
        // Remove YouTube transforms
        if (window.location.hostname.includes('youtube.com')) {
          removeYouTubeCrop();
        }
      }
    }
    
    function isFullscreen() {
      return !!(document.fullscreenElement || 
                document.webkitFullscreenElement || 
                document.mozFullScreenElement || 
                document.msFullscreenElement);
    }
    
    function setupYouTubeFullscreenListeners() {
      // Listen for fullscreen changes
      const handleFullscreenChange = () => {
        if (!document.getElementById(styleId)) return;
        
        if (isFullscreen()) {
          // Entered fullscreen - apply cropping
          setTimeout(applyYouTubeCrop, 150);
        } else {
          // Exited fullscreen - remove cropping
          removeYouTubeCrop();
        }
      };
      
      // Add event listeners for all fullscreen events
      document.addEventListener('fullscreenchange', handleFullscreenChange);
      document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.addEventListener('mozfullscreenchange', handleFullscreenChange);
      document.addEventListener('MSFullscreenChange', handleFullscreenChange);
      
      // Also listen for video load events in case user goes fullscreen on a new video
      document.addEventListener('loadedmetadata', (e) => {
        if (e.target.tagName === 'VIDEO' && isFullscreen() && document.getElementById(styleId)) {
          setTimeout(applyYouTubeCrop, 100);
        }
      }, true);
    }
    
    function applyYouTubeCrop() {
      if (!isFullscreen()) return; // Only crop in fullscreen
      
      const video = document.querySelector('.html5-video-player .video-stream');
      if (!video) return;
      
      // Wait for video to load
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        setTimeout(applyYouTubeCrop, 100);
        return;
      }
      
      const videoAspectRatio = video.videoWidth / video.videoHeight;
      const targetAspectRatio = 4 / 3;
      
      // Calculate the required scale
      let requiredScale;
      if (videoAspectRatio > targetAspectRatio) {
        // Video is wider than 4:3, scale UP to fill height and crop sides
        requiredScale = videoAspectRatio / targetAspectRatio;
      } else {
        // Video is taller than 4:3, scale UP to fill width and crop top/bottom
        requiredScale = targetAspectRatio / videoAspectRatio;
      }
      
      video.style.transform = `scale(${requiredScale})`;
      video.style.transformOrigin = 'center center';
    }
    
    function removeYouTubeCrop() {
      const video = document.querySelector('.html5-video-player .video-stream');
      if (video) {
        video.style.transform = '';
        video.style.transformOrigin = '';
      }
    }
  
    try {
      let domain = window.location.hostname;
      chrome.storage.local.get(domain, (res) => {
        let enabled = res[domain] ?? false;
        applyCrop(enabled);
      });
    } catch (e) {
      // ignore invalid URLs like chrome://
    }
  })();