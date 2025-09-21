// Global variables
let recognizer;
let isListening = false;
const MODEL_URL = 'https://teachablemachine.withgoogle.com/models/t3KITpcrL/';

// Sound class configuration (update these to match your model's classes)
const soundClasses = {
    'ambulance': { name: 'Ambulance Siren', color: '#ea4335', icon: 'fa-ambulance' },
    'police': { name: 'Police Siren', color: '#4285f4', icon: 'fa-car' },
    'fire_truck': { name: 'Fire Truck', color: '#fbbc05', icon: 'fa-fire' },
    'doorbell': { name: 'Doorbell', color: '#34a853', icon: 'fa-bell' },
    'dog_bark': { name: 'Dog Barking', color: '#ff9800', icon: 'fa-dog' },
    'baby_cry': { name: 'Baby Crying', color: '#ff5722', icon: 'fa-baby' },
    'background_noise': { name: 'Background Noise', color: '#9e9e9e', icon: 'fa-volume-mute' }
};

// DOM elements
const loadModelBtn = document.getElementById('loadModelBtn');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const statusEl = document.getElementById('status');
const detectionResultEl = document.getElementById('detectionResult');
const labelContainerEl = document.getElementById('labelContainer');
const alertBoxEl = document.getElementById('alertBox');
const alertMessageEl = document.getElementById('alertMessage');
const alertTitleEl = document.getElementById('alertTitle');
const closeAlertBtn = document.getElementById('closeAlert');
const soundVisualizerEl = document.getElementById('soundVisualizer');

// Initialize the model
async function initModel() {
    try {
        statusEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading model...';
        loadModelBtn.disabled = true;
        
        const checkpointURL = MODEL_URL + 'model.json';
        const metadataURL = MODEL_URL + 'metadata.json';

        recognizer = speechCommands.create(
            'BROWSER_FFT',
            undefined,
            checkpointURL,
            metadataURL
        );

        await recognizer.ensureModelLoaded();
        
        // Create prediction display elements
        const classLabels = recognizer.wordLabels();
        labelContainerEl.innerHTML = '';
        classLabels.forEach(label => {
            const div = document.createElement('div');
            div.className = 'prediction-item';
            div.id = `prediction-${label}`;
            div.innerHTML = `<i class="fas ${soundClasses[label]?.icon || 'fa-volume-up'}"></i> ${label}: 0.00`;
            labelContainerEl.appendChild(div);
        });
        
        statusEl.innerHTML = '<i class="fas fa-check-circle"></i> Model loaded. Ready to listen';
        startBtn.disabled = false;
        
    } catch (error) {
        console.error('Error loading model:', error);
        statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> Failed to load model';
        loadModelBtn.disabled = false;
    }
}

// Start listening for sounds
async function startListening() {
    if (!recognizer) {
        statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> Model not loaded';
        return;
    }
    
    try {
        isListening = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        statusEl.innerHTML = '<i class="fas fa-microphone"></i> Listening...';
        detectionResultEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Listening for sounds...';
        
        // Set up audio visualization
        setupVisualizer();
        // ... (keep all previous code until the recognizer.listen callback)

recognizer.listen(result => {
    const scores = result.scores;
    const classLabels = recognizer.wordLabels();
    
    // Update prediction displays
    classLabels.forEach((label, index) => {
        const predictionEl = document.getElementById(`prediction-${label}`);
        if (predictionEl) {
            predictionEl.innerHTML = `<i class="fas ${soundClasses[label]?.icon || 'fa-volume-up'}"></i> ${label}: ${scores[index].toFixed(2)}`;
            predictionEl.style.backgroundColor = `rgba(${hexToRgb(soundClasses[label]?.color || '#4285f4')}, ${scores[index] * 0.7})`;
        }
    });
    
    // Get the highest prediction
    const maxPrediction = Math.max(...scores);
    const maxIndex = scores.indexOf(maxPrediction);
    const detectedClass = classLabels[maxIndex];
    
    // Only show if confidence is high enough and not background noise
    if (maxPrediction > 0.8 && detectedClass !== 'background_noise') {
        const soundInfo = soundClasses[detectedClass] || { 
            name: detectedClass, 
            color: '#666', 
            icon: 'fa-volume-up' 
        };
        
        // Stop listening immediately
        stopListening();
        
        // Show detection result
        detectionResultEl.innerHTML = `
            <i class="fas ${soundInfo.icon}" style="color: ${soundInfo.color}; font-size: 2rem;"></i><br>
            <strong>${soundInfo.name}</strong> detected<br>
            Confidence: ${Math.round(maxPrediction * 100)}%
        `;
        
        // Show alert popup
        showAlert(soundInfo.name, soundInfo.color, soundInfo.icon);
        
        // Return false to stop further callbacks (if supported)
        return false;
    }
    
    // Update visualizer
    updateVisualizer(scores);
    
}, {
    includeSpectrogram: false,
    probabilityThreshold: 0.75,
    invokeCallbackOnNoiseAndUnknown: true,
    overlapFactor: 0.5
});

// ... (keep the rest of the code the same)
       
        
    } catch (error) {
        console.error('Error starting recognition:', error);
        statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error starting recognition';
        isListening = false;
        startBtn.disabled = false;
        stopBtn.disabled = true;
    }
}

// Stop listening
function stopListening() {
    if (recognizer && isListening) {
        recognizer.stopListening();
        isListening = false;
        startBtn.disabled = false;
        stopBtn.disabled = true;
        statusEl.innerHTML = '<i class="fas fa-check-circle"></i> Ready to listen';
        detectionResultEl.innerHTML = '<i class="fas fa-volume-mute"></i> No sound detected';
    }
}

// Show alert
function showAlert(soundName, color, icon) {
    alertTitleEl.innerHTML = `<i class="fas ${icon}" style="color: ${color};"></i> ${soundName} Detected!`;
    alertMessageEl.textContent = `${soundName} sound detected nearby.`;
    alertBoxEl.style.display = 'flex';
    alertBoxEl.classList.add('visible');
    
    // Flash the tab title
    flashTitle(`${soundName} Detected`);
}

// Flash document title
function flashTitle(message) {
    const originalTitle = document.title;
    let isFlashOn = false;
    let flashCount = 0;
    
    const flashInterval = setInterval(() => {
        document.title = isFlashOn ? originalTitle : `⚠️ ${message} ⚠️`;
        isFlashOn = !isFlashOn;
        flashCount++;
        
        if (flashCount >= 10) {
            clearInterval(flashInterval);
            document.title = originalTitle;
        }
    }, 500);
}

// Audio visualization
function setupVisualizer() {
    soundVisualizerEl.innerHTML = '';
    for (let i = 0; i < 20; i++) {
        const bar = document.createElement('div');
        bar.className = 'sound-bar';
        soundVisualizerEl.appendChild(bar);
    }
}

function updateVisualizer(scores) {
    const bars = soundVisualizerEl.querySelectorAll('.sound-bar');
    bars.forEach((bar, index) => {
        const scoreIndex = Math.floor(index * (scores.length / bars.length));
        const score = scores[scoreIndex] || 0;
        bar.style.height = `${score * 100}%`;
        bar.style.backgroundColor = `hsl(${score * 120}, 100%, 50%)`;
    });
}

// Helper function to convert hex to rgb
function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `${r}, ${g}, ${b}`;
}

// Event listeners
loadModelBtn.addEventListener('click', initModel);
startBtn.addEventListener('click', startListening);
stopBtn.addEventListener('click', stopListening);
closeAlertBtn.addEventListener('click', () => {
    alertBoxEl.classList.remove('visible');
});