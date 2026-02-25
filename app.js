// PhotoBooth v3 - Main Application
// Enhanced with error handling, filters, and AI transformations

class PhotoBooth {
    constructor() {
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.ctx = this.canvas.getContext('2d');
        this.stream = null;
        this.currentFilter = 'none';
        this.photos = this.loadPhotosFromStorage();
        this.facingMode = 'user';
        this.currentPhotoIndex = null;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderGallery();
        this.checkCameraPermissions();
    }

    setupEventListeners() {
        // Camera controls
        document.getElementById('startCamera').addEventListener('click', () => this.startCamera());
        document.getElementById('stopCamera').addEventListener('click', () => this.stopCamera());
        document.getElementById('switchCamera').addEventListener('click', () => this.switchCamera());
        document.getElementById('captureBtn').addEventListener('click', () => this.capturePhoto());

        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filter = e.currentTarget.dataset.filter;
                this.applyFilter(filter);
                
                // Update active state
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // AI Transform
        document.getElementById('transformBtn').addEventListener('click', () => this.transformWithAI());
        document.getElementById('aiPrompt').addEventListener('input', (e) => {
            const btn = document.getElementById('transformBtn');
            btn.disabled = !e.target.value.trim() || this.photos.length === 0;
        });

        // Gallery controls
        document.getElementById('clearGallery').addEventListener('click', () => this.clearGallery());

        // Modal controls
        const modal = document.getElementById('imageModal');
        const closeModal = document.querySelector('.modal-close');
        
        closeModal.addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });

        document.getElementById('downloadImage').addEventListener('click', () => this.downloadCurrentImage());
        document.getElementById('deleteImage').addEventListener('click', () => this.deleteCurrentImage());

        // Error close button
        document.getElementById('closeError').addEventListener('click', () => {
            document.getElementById('errorDisplay').classList.add('hidden');
        });

        // Footer links
        document.getElementById('aboutLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showInfo('About', 'AI Photo Booth v3 - Enhanced camera app with filters and AI transformations.');
        });

        document.getElementById('helpLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showInfo('Help', 'Click "Start Camera" to begin. Capture photos, apply filters, and use AI to transform your images!');
        });

        document.getElementById('privacyLink').addEventListener('click', (e) => {
            e.preventDefault();
            this.showInfo('Privacy', 'All photos are stored locally in your browser. No data is sent to external servers except for AI transformations.');
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.stream) {
                e.preventDefault();
                this.capturePhoto();
            }
            if (e.code === 'Escape') {
                this.closeModal();
            }
        });
    }

    async checkCameraPermissions() {
        try {
            const result = await navigator.permissions.query({ name: 'camera' });
            if (result.state === 'denied') {
                this.showError('Camera access denied. Please enable camera permissions in your browser settings.');
            }
        } catch (error) {
            console.log('Permissions API not supported:', error);
        }
    }

    async startCamera() {
        try {
            // Check if getUserMedia is supported
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                throw new Error('Camera API not supported in this browser');
            }

            const constraints = {
                video: {
                    facingMode: this.facingMode,
                    width: { ideal: 1920 },
                    height: { ideal: 1080 }
                },
                audio: false
            };

            this.stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = this.stream;

            // Wait for video to load
            await new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    this.video.play();
                    resolve();
                };
            });

            this.updateCameraButtons(true);
            this.showSuccess('Camera started successfully!');

        } catch (error) {
            console.error('Camera error:', error);
            
            let errorMessage = 'Failed to start camera: ';
            if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
                errorMessage += 'Permission denied. Please allow camera access.';
            } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                errorMessage += 'No camera found on this device.';
            } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
                errorMessage += 'Camera is already in use by another application.';
            } else if (error.name === 'OverconstrainedError') {
                errorMessage += 'Camera does not support the requested settings.';
            } else {
                errorMessage += error.message;
            }
            
            this.showError(errorMessage);
        }
    }

    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.video.srcObject = null;
            this.stream = null;
            this.updateCameraButtons(false);
            this.showSuccess('Camera stopped');
        }
    }

    async switchCamera() {
        try {
            this.facingMode = this.facingMode === 'user' ? 'environment' : 'user';
            this.stopCamera();
            await this.startCamera();
        } catch (error) {
            console.error('Switch camera error:', error);
            this.showError('Failed to switch camera');
        }
    }

    async capturePhoto() {
        const countdownTime = parseInt(document.getElementById('countdown-select').value);
        const flashEnabled = document.getElementById('flashEnabled').checked;

        try {
            // Show countdown if enabled
            if (countdownTime > 0) {
                await this.showCountdown(countdownTime);
            }

            // Set canvas size to match video
            this.canvas.width = this.video.videoWidth;
            this.canvas.height = this.video.videoHeight;

            // Flash effect
            if (flashEnabled) {
                this.video.classList.add('flash-effect');
                setTimeout(() => this.video.classList.remove('flash-effect'), 300);
            }

            // Capture frame
            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);

            // Apply current filter
            if (this.currentFilter !== 'none') {
                this.applyCanvasFilter(this.currentFilter);
            }

            // Convert to data URL and save
            const photoData = this.canvas.toDataURL('image/jpeg', 0.9);
            this.savePhoto(photoData);

            this.showSuccess('Photo captured!');

        } catch (error) {
            console.error('Capture error:', error);
            this.showError('Failed to capture photo: ' + error.message);
        }
    }

    async showCountdown(seconds) {
        const overlay = document.getElementById('cameraOverlay');
        const countdownEl = document.getElementById('countdown');
        
        overlay.classList.remove('hidden');

        for (let i = seconds; i > 0; i--) {
            countdownEl.textContent = i;
            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        overlay.classList.add('hidden');
    }

    applyFilter(filter) {
        this.currentFilter = filter;
        
        // Apply CSS filter to video preview
        const filters = {
            'none': 'none',
            'grayscale': 'grayscale(100%)',
            'sepia': 'sepia(100%)',
            'invert': 'invert(100%)',
            'blur': 'blur(3px)',
            'brightness': 'brightness(150%)',
            'contrast': 'contrast(150%)',
            'saturate': 'saturate(200%)'
        };

        this.video.style.filter = filters[filter] || 'none';
    }

    applyCanvasFilter(filter) {
        const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
        const data = imageData.data;

        switch(filter) {
            case 'grayscale':
                for (let i = 0; i < data.length; i += 4) {
                    const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
                    data[i] = data[i + 1] = data[i + 2] = avg;
                }
                break;

            case 'sepia':
                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i], g = data[i + 1], b = data[i + 2];
                    data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
                    data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
                    data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
                }
                break;

            case 'invert':
                for (let i = 0; i < data.length; i += 4) {
                    data[i] = 255 - data[i];
                    data[i + 1] = 255 - data[i + 1];
                    data[i + 2] = 255 - data[i + 2];
                }
                break;

            case 'brightness':
                for (let i = 0; i < data.length; i += 4) {
                    data[i] = Math.min(255, data[i] * 1.5);
                    data[i + 1] = Math.min(255, data[i + 1] * 1.5);
                    data[i + 2] = Math.min(255, data[i + 2] * 1.5);
                }
                break;

            case 'contrast':
                const factor = 1.5;
                const intercept = 128 * (1 - factor);
                for (let i = 0; i < data.length; i += 4) {
                    data[i] = Math.min(255, Math.max(0, data[i] * factor + intercept));
                    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] * factor + intercept));
                    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] * factor + intercept));
                }
                break;

            case 'saturate':
                for (let i = 0; i < data.length; i += 4) {
                    const gray = 0.2989 * data[i] + 0.5870 * data[i + 1] + 0.1140 * data[i + 2];
                    data[i] = Math.min(255, gray + 2 * (data[i] - gray));
                    data[i + 1] = Math.min(255, gray + 2 * (data[i + 1] - gray));
                    data[i + 2] = Math.min(255, gray + 2 * (data[i + 2] - gray));
                }
                break;
        }

        this.ctx.putImageData(imageData, 0, 0);
    }

    async transformWithAI() {
        const prompt = document.getElementById('aiPrompt').value.trim();
        
        if (!prompt) {
            this.showError('Please enter a transformation prompt');
            return;
        }

        if (this.photos.length === 0) {
            this.showError('Please capture a photo first');
            return;
        }

        const transformBtn = document.getElementById('transformBtn');
        const btnText = document.getElementById('transformBtnText');
        const originalText = btnText.textContent;
        
        try {
            // Show loading state
            transformBtn.disabled = true;
            btnText.innerHTML = '<span class="loading"></span> Processing...';
            
            this.showAIStatus('Sending to AI for transformation...');

            const lastPhoto = this.photos[this.photos.length - 1];

            const response = await fetch('/api/transform', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    image: lastPhoto,
                    prompt: prompt
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'AI transformation failed');
            }

            const data = await response.json();
            
            this.showSuccess('Image transformed successfully!');
            this.hideAIStatus();
            
            // Show the AI response
            alert('AI Response: ' + data.description);

        } catch (error) {
            console.error('AI transform error:', error);
            this.showError('AI transformation failed: ' + error.message);
            this.hideAIStatus();
        } finally {
            transformBtn.disabled = false;
            btnText.textContent = originalText;
        }
    }

    savePhoto(photoData) {
        const photo = {
            id: Date.now(),
            data: photoData,
            timestamp: new Date().toISOString(),
            filter: this.currentFilter
        };

        this.photos.push(photo);
        this.savePhotosToStorage();
        this.renderGallery();

        // Enable transform button if there are photos
        document.getElementById('transformBtn').disabled = !document.getElementById('aiPrompt').value.trim();
    }

    renderGallery() {
        const gallery = document.getElementById('gallery');
        
        if (this.photos.length === 0) {
            gallery.innerHTML = `
                <div class="empty-gallery">
                    <span class="empty-icon">📷</span>
                    <p>No photos yet. Start capturing!</p>
                </div>
            `;
            return;
        }

        gallery.innerHTML = this.photos.map((photo, index) => `
            <div class="gallery-item" data-index="${index}">
                <img src="${photo.data}" alt="Photo ${index + 1}">
                <div class="gallery-item-overlay">
                    <div class="gallery-item-actions">
                        <button class="gallery-item-btn btn-primary" onclick="photoBooth.viewPhoto(${index})">👁️ View</button>
                        <button class="gallery-item-btn btn-danger" onclick="photoBooth.deletePhoto(${index})">🗑️</button>
                    </div>
                </div>
            </div>
        `).reverse().join('');
    }

    viewPhoto(index) {
        this.currentPhotoIndex = index;
        const photo = this.photos[index];
        
        document.getElementById('modalImage').src = photo.data;
        document.getElementById('imageModal').classList.remove('hidden');
    }

    closeModal() {
        document.getElementById('imageModal').classList.add('hidden');
        this.currentPhotoIndex = null;
    }

    deletePhoto(index) {
        if (confirm('Are you sure you want to delete this photo?')) {
            this.photos.splice(index, 1);
            this.savePhotosToStorage();
            this.renderGallery();
            this.showSuccess('Photo deleted');
            
            if (this.currentPhotoIndex === index) {
                this.closeModal();
            }
        }
    }

    deleteCurrentImage() {
        if (this.currentPhotoIndex !== null) {
            this.deletePhoto(this.currentPhotoIndex);
        }
    }

    downloadCurrentImage() {
        if (this.currentPhotoIndex !== null) {
            const photo = this.photos[this.currentPhotoIndex];
            this.downloadPhoto(photo.data);
        }
    }

    downloadPhoto(photoData) {
        const link = document.createElement('a');
        link.href = photoData;
        link.download = `photobooth_${Date.now()}.jpg`;
        link.click();
        this.showSuccess('Photo downloaded!');
    }

    clearGallery() {
        if (this.photos.length === 0) {
            this.showError('Gallery is already empty');
            return;
        }

        if (confirm(`Are you sure you want to delete all ${this.photos.length} photos?`)) {
            this.photos = [];
            this.savePhotosToStorage();
            this.renderGallery();
            this.closeModal();
            this.showSuccess('Gallery cleared');
        }
    }

    loadPhotosFromStorage() {
        try {
            const stored = localStorage.getItem('photobooth_photos');
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Failed to load photos:', error);
            return [];
        }
    }

    savePhotosToStorage() {
        try {
            localStorage.setItem('photobooth_photos', JSON.stringify(this.photos));
        } catch (error) {
            console.error('Failed to save photos:', error);
            if (error.name === 'QuotaExceededError') {
                this.showError('Storage quota exceeded. Please delete some photos.');
            }
        }
    }

    updateCameraButtons(isActive) {
        document.getElementById('startCamera').disabled = isActive;
        document.getElementById('stopCamera').disabled = !isActive;
        document.getElementById('captureBtn').disabled = !isActive;
        document.getElementById('switchCamera').disabled = !isActive;
    }

    showError(message) {
        const errorDisplay = document.getElementById('errorDisplay');
        const errorMessage = document.getElementById('errorMessage');
        
        errorMessage.textContent = message;
        errorDisplay.classList.remove('hidden');

        // Auto-hide after 5 seconds
        setTimeout(() => {
            errorDisplay.classList.add('hidden');
        }, 5000);
    }

    showSuccess(message) {
        const successDisplay = document.getElementById('successDisplay');
        const successMessage = document.getElementById('successMessage');
        
        successMessage.textContent = message;
        successDisplay.classList.remove('hidden');

        setTimeout(() => {
            successDisplay.classList.add('hidden');
        }, 3000);
    }

    showAIStatus(message) {
        const status = document.getElementById('aiStatus');
        status.textContent = message;
        status.classList.remove('hidden');
    }

    hideAIStatus() {
        const status = document.getElementById('aiStatus');
        status.classList.add('hidden');
    }

    showInfo(title, message) {
        alert(`${title}\n\n${message}`);
    }
}

// Initialize the app when DOM is ready
let photoBooth;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        photoBooth = new PhotoBooth();
    });
} else {
    photoBooth = new PhotoBooth();
}

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
    if (document.hidden && photoBooth && photoBooth.stream) {
        console.log('Page hidden - keeping camera active');
    }
});

// Handle beforeunload
window.addEventListener('beforeunload', (e) => {
    if (photoBooth && photoBooth.stream) {
        photoBooth.stopCamera();
    }
});
