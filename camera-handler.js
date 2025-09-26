// camera-handler.js - Manual Point Marking System (No MediaPipe)

const CameraHandler = {
    // Camera and canvas variables
    videoElement: document.getElementById('videoElement'),
    canvasElement: document.getElementById('canvasElement'),
    canvasCtx: null,
    camera: null,
    stream: null,
    
    // Point marking system
    isMarkingEnabled: false,
    animationId: null,

    init() {
        this.canvasCtx = this.canvasElement.getContext('2d');
        this.setupCanvasEvents();
        console.log('Manual camera handler initialized');
    },

    setupCanvasEvents() {
        // Handle mouse clicks for point marking
        this.canvasElement.addEventListener('click', (e) => {
            if (this.isMarkingEnabled) {
                this.handleCanvasClick(e);
            }
        });

        // Update cursor style
        this.canvasElement.addEventListener('mousemove', (e) => {
            if (this.isMarkingEnabled) {
                this.canvasElement.style.cursor = 'crosshair';
            } else {
                this.canvasElement.style.cursor = 'default';
            }
        });

        // Show coordinates on hover during marking
        this.canvasElement.addEventListener('mousemove', (e) => {
            if (this.isMarkingEnabled) {
                this.showCoordinatePreview(e);
            }
        });
    },

    async startCamera() {
        console.log('Starting camera...');
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280, max: 1920 },
                    height: { ideal: 720, max: 1080 },
                    facingMode: 'user'
                }
            });
            
            this.videoElement.srcObject = this.stream;
            this.videoElement.onloadedmetadata = () => {
                this.videoElement.play();
                this.startVideoLoop();
                if (typeof setCameraActive !== 'undefined') {
                    setCameraActive(true);
                }
                console.log('Camera started successfully');
            };
            
        } catch (error) {
            console.error('Error accessing camera:', error);
            alert('Error: Unable to access camera. Please ensure camera permissions are granted.');
        }
    },

    startVideoLoop() {
        // Set canvas size to match video
        this.canvasElement.width = this.videoElement.videoWidth;
        this.canvasElement.height = this.videoElement.videoHeight;
        
        this.drawVideoFrame();
    },

    drawVideoFrame() {
        if (!this.videoElement.videoWidth) {
            this.animationId = requestAnimationFrame(() => this.drawVideoFrame());
            return;
        }

        // Clear canvas
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
        
        // Draw video frame (mirrored for user comfort)
        this.canvasCtx.save();
        this.canvasCtx.scale(-1, 1);
        this.canvasCtx.drawImage(this.videoElement, -this.canvasElement.width, 0, this.canvasElement.width, this.canvasElement.height);
        this.canvasCtx.restore();

        // Draw marked points
        this.drawMarkedPoints();
        
        // Draw horizontal reference lines
        this.drawHorizontalReferences();

        // Continue video loop
        this.animationId = requestAnimationFrame(() => this.drawVideoFrame());
    },

    handleCanvasClick(event) {
        const rect = this.canvasElement.getBoundingClientRect();
        const scaleX = this.canvasElement.width / rect.width;
        const scaleY = this.canvasElement.height / rect.height;
        
        // Get click coordinates relative to canvas
        const x = (event.clientX - rect.left) * scaleX;
        const y = (event.clientY - rect.top) * scaleY;
        
        // Mirror x coordinate to match video display
        const mirroredX = this.canvasElement.width - x;
        
        console.log(`Point clicked at: (${mirroredX.toFixed(1)}, ${y.toFixed(1)})`);
        
        // Add point through app core
        if (typeof addPoint !== 'undefined') {
            const success = addPoint(mirroredX, y);
            if (success) {
                // Visual feedback for successful point marking
                this.showClickFeedback(mirroredX, y);
            }
        }
    },

    showClickFeedback(x, y) {
        // Draw a temporary animation at click point
        const startTime = performance.now();
        const duration = 500; // 500ms animation
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    },

    showCoordinatePreview(event) {
        // This could show coordinates in a tooltip or overlay
        const rect = this.canvasElement.getBoundingClientRect();
        const scaleX = this.canvasElement.width / rect.width;
        const scaleY = this.canvasElement.height / rect.height;
        
        const x = (event.clientX - rect.left) * scaleX;
        const y = (event.clientY - rect.top) * scaleY;
        const mirroredX = this.canvasElement.width - x;
        
        // Update title attribute with coordinates
        this.canvasElement.title = `Click to mark point at (${mirroredX.toFixed(0)}, ${y.toFixed(0)})`;
    },

    drawMarkedPoints() {
        if (!window.AppState || !window.AppState.markedPoints) return;
        
        window.AppState.markedPoints.forEach((point, index) => {
            // Draw point circle
            this.canvasCtx.beginPath();
            this.canvasCtx.arc(point.x, point.y, 8, 0, 2 * Math.PI);
            this.canvasCtx.fillStyle = point.color;
            this.canvasCtx.fill();
            this.canvasCtx.strokeStyle = '#000000';
            this.canvasCtx.lineWidth = 2;
            this.canvasCtx.stroke();
            
            // Draw point number
            this.canvasCtx.fillStyle = '#FFFFFF';
            this.canvasCtx.font = 'bold 12px Arial';
            this.canvasCtx.textAlign = 'center';
            this.canvasCtx.fillText(point.pointNumber.toString(), point.x, point.y + 4);
            
            // Draw point label
            this.canvasCtx.fillStyle = point.color;
            this.canvasCtx.font = 'bold 14px Arial';
            this.canvasCtx.fillText(
                `${point.pairName} ${point.pointNumber === 1 ? 'L' : 'R'}`, 
                point.x, 
                point.y - 15
            );
        });
        
        // Draw lines between point pairs
        this.drawPointPairLines();
    },

    drawPointPairLines() {
        if (!window.AppState || !window.AppState.pointPairs) return;
        
        window.AppState.pointPairs.forEach(pair => {
            // Draw line between paired points
            this.canvasCtx.beginPath();
            this.canvasCtx.moveTo(pair.leftPoint.x, pair.leftPoint.y);
            this.canvasCtx.lineTo(pair.rightPoint.x, pair.rightPoint.y);
            this.canvasCtx.strokeStyle = pair.color;
            this.canvasCtx.lineWidth = 3;
            this.canvasCtx.stroke();
            
            // Draw midpoint
            const midX = (pair.leftPoint.x + pair.rightPoint.x) / 2;
            const midY = (pair.leftPoint.y + pair.rightPoint.y) / 2;
            
            this.canvasCtx.beginPath();
            this.canvasCtx.arc(midX, midY, 4, 0, 2 * Math.PI);
            this.canvasCtx.fillStyle = pair.color;
            this.canvasCtx.fill();
            this.canvasCtx.strokeStyle = '#FFFFFF';
            this.canvasCtx.lineWidth = 1;
            this.canvasCtx.stroke();
        });
    },

    drawHorizontalReferences() {
        if (!window.AppState || !window.AppState.pointPairs || window.AppState.pointPairs.length === 0) return;
        
        // Draw horizontal reference lines for each point pair
        window.AppState.pointPairs.forEach(pair => {
            const midY = (pair.leftPoint.y + pair.rightPoint.y) / 2;
            
            // Draw dashed horizontal reference line
            this.canvasCtx.setLineDash([10, 5]);
            this.canvasCtx.beginPath();
            this.canvasCtx.moveTo(0, midY);
            this.canvasCtx.lineTo(this.canvasElement.width, midY);
            this.canvasCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            this.canvasCtx.lineWidth = 1;
            this.canvasCtx.stroke();
            this.canvasCtx.setLineDash([]); // Reset dash pattern
            
            // Show deviation angle
            const angle = this.calculateDeviationAngle(pair.leftPoint, pair.rightPoint);
            if (Math.abs(angle) > 0.5) { // Only show if deviation is significant
                this.canvasCtx.fillStyle = 'rgba(255, 255, 0, 0.8)';
                this.canvasCtx.font = 'bold 12px Arial';
                this.canvasCtx.fillText(
                    `${angle.toFixed(1)}°`, 
                    (pair.leftPoint.x + pair.rightPoint.x) / 2 + 20, 
                    midY - 10
                );
            }
        });
    },

    calculateDeviationAngle(leftPoint, rightPoint) {
        const deltaY = rightPoint.y - leftPoint.y;
        const deltaX = rightPoint.x - leftPoint.x;
        
        // Calculate angle from horizontal (in degrees)
        const angleRad = Math.atan2(deltaY, deltaX);
        const angleDeg = angleRad * (180 / Math.PI);
        
        return angleDeg;
    },

    enableMarkingMode() {
        this.isMarkingEnabled = true;
        console.log('Point marking mode enabled');
    },

    disableMarkingMode() {
        this.isMarkingEnabled = false;
        console.log('Point marking mode disabled');
    },

    clearAllPoints() {
        // Points are managed by AppState, so we just need to trigger redraw
        console.log('All points cleared');
    },

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        if (this.videoElement) {
            this.videoElement.srcObject = null;
        }
        
        if (typeof setCameraActive !== 'undefined') {
            setCameraActive(false);
        }
        
        console.log('Camera stopped');
    },

    captureImage() {
        // Create a temporary canvas for capture without mirroring
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = this.canvasElement.width;
        tempCanvas.height = this.canvasElement.height;
        const tempCtx = tempCanvas.getContext('2d');

        // Draw the current video frame normally (not mirrored)
        tempCtx.drawImage(this.videoElement, 0, 0, tempCanvas.width, tempCanvas.height);
        
        // Draw points on the captured image
        if (window.AppState && window.AppState.markedPoints) {
            window.AppState.markedPoints.forEach(point => {
                // Un-mirror the x coordinate for the captured image
                const unmirroredX = tempCanvas.width - point.x;
                
                // Draw point circle
                tempCtx.beginPath();
                tempCtx.arc(unmirroredX, point.y, 8, 0, 2 * Math.PI);
                tempCtx.fillStyle = point.color;
                tempCtx.fill();
                tempCtx.strokeStyle = '#000000';
                tempCtx.lineWidth = 2;
                tempCtx.stroke();
                
                // Draw point label
                tempCtx.fillStyle = point.color;
                tempCtx.font = 'bold 14px Arial';
                tempCtx.textAlign = 'center';
                tempCtx.fillText(
                    `${point.pairName} ${point.pointNumber === 1 ? 'L' : 'R'}`, 
                    unmirroredX, 
                    point.y - 15
                );
            });
        }

        return tempCanvas.toDataURL('image/png');
    }
};

// Initialize camera handler when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    CameraHandler.init();
});