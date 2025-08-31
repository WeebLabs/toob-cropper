function updateToggle(state) {
    const toggle = document.getElementById("toggle");
    const status = document.getElementById("status");
    const footer = document.querySelector(".footer");
    
    if (state === true) {
      toggle.classList.add("active");
      status.classList.remove("inactive");
      status.classList.add("active");
      status.textContent = "Cropping Enabled";
      footer.classList.add("visible");
    } else {
      toggle.classList.remove("active");
      status.classList.remove("active");
      status.classList.add("inactive");
      status.textContent = "Cropping Disabled";
      footer.classList.remove("visible");
    }
  }
  
  async function getDomain() {
    let [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    try {
      return new URL(tab.url).hostname;
    } catch {
      return null;
    }
  }
  
  async function setCrop(enabled) {
    const domain = await getDomain();
    if (!domain) return;
  
    chrome.storage.local.set({[domain]: enabled});
  
    const [tab] = await chrome.tabs.query({active: true, currentWindow: true});
    chrome.scripting.executeScript({
      target: {tabId: tab.id},
      func: (enabled) => {
        const styleId = "crop-4-3-style";
        let existing = document.getElementById(styleId);
        
        function isFullscreen() {
          return !!(document.fullscreenElement || 
                    document.webkitFullscreenElement || 
                    document.mozFullScreenElement || 
                    document.msFullscreenElement);
        }
        
        function setupYouTubeFullscreenListeners() {
          const handleFullscreenChange = () => {
            if (!document.getElementById(styleId)) return;
            
            if (isFullscreen()) {
              setTimeout(applyYouTubeCrop, 150);
            } else {
              removeYouTubeCrop();
            }
          };
          
          document.addEventListener('fullscreenchange', handleFullscreenChange);
          document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
          document.addEventListener('mozfullscreenchange', handleFullscreenChange);
          document.addEventListener('MSFullscreenChange', handleFullscreenChange);
          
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
          
          if (video.videoWidth === 0 || video.videoHeight === 0) {
            setTimeout(applyYouTubeCrop, 100);
            return;
          }
          
          const videoAspectRatio = video.videoWidth / video.videoHeight;
          const targetAspectRatio = 4 / 3;
          
          let requiredScale;
          if (videoAspectRatio > targetAspectRatio) {
            requiredScale = videoAspectRatio / targetAspectRatio;
          } else {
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
        
        if (enabled) {
          if (!existing) {
            const style = document.createElement("style");
            style.id = styleId;
            
            const isYouTube = window.location.hostname.includes('youtube.com');
            
            if (isYouTube) {
              style.textContent = `
                .html5-video-player .video-stream {
                  transform-origin: center center !important;
                }
                .html5-video-player {
                  overflow: hidden !important;
                }
              `;
              document.head.appendChild(style);
              
              setupYouTubeFullscreenListeners();
              
              // Check if already in fullscreen when extension is enabled
              if (isFullscreen()) {
                setTimeout(applyYouTubeCrop, 100);
              }
            } else {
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
          if (window.location.hostname.includes('youtube.com')) {
            removeYouTubeCrop();
          }
        }
      },
      args: [enabled]
    });
  
    updateToggle(enabled);
  }
  
  // Toggle functionality
  document.getElementById("toggle").addEventListener("click", async () => {
    const domain = await getDomain();
    if (!domain) return;
    
    chrome.storage.local.get(domain, (res) => {
      const currentState = res[domain] ?? false;
      setCrop(!currentState);
    });
  });
  
  // Initialize popup state
  (async () => {
    const domain = await getDomain();
    if (!domain) return;
    chrome.storage.local.get(domain, (res) => updateToggle(res[domain] ?? false));
  })();