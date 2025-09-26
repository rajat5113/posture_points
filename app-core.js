// app-core.js - Main Application Logic for Manual Point Marking System

// Simplified global state management
const AppState = {
    cameraActive: false,
    markingMode: false,
    markedPoints: [],
    pointPairs: [],
    analysisResults: null,
    currentPairIndex: 0,
    
    // Point pair definitions
    pointPairDefinitions: [
        { name: 'Shoulders', color: '#FF0000', description: 'Mark left and right shoulder points', completed: false },
        { name: 'Elbows', color: '#00FF00', description: 'Mark left and right elbow points', completed: false },
        { name: 'Hips', color: '#0000FF', description: 'Mark left and right hip points', completed: false },
        { name: 'Knees', color: '#FFFF00', description: 'Mark left and right knee points', completed: false },
        { name: 'Ankles', color: '#FF00FF', description: 'Mark left and right ankle points', completed: false }
    ]
};

// DOM element references
const Elements = {
    // Camera controls
    startCameraBtn: document.getElementById('startCameraBtn'),
    startMarkingBtn: document.getElementById('startMarkingBtn'),
    resetPointsBtn: document.getElementById('resetPointsBtn'),
    analyzeBtn: document.getElementById('analyzeBtn'),
    downloadBtn: document.getElementById('downloadBtn'),
    
    // Display elements
    statusText: document.getElementById('statusText'),
    currentInstruction: document.getElementById('currentInstruction'),
    pointCounter: document.getElementById('pointCounter'),
    pointCount: document.getElementById('pointCount'),
    analysisResults: document.getElementById('analysisResults'),
    resultsContent: document.getElementById('resultsContent')
};

// Application initialization
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing Manual Posture Analysis App...');
    initializeEventListeners();
    initializeModalEventListeners();
    updateUI();
    console.log('App initialized successfully');
});

function initializeEventListeners() {
    // Camera controls
    Elements.startCameraBtn?.addEventListener('click', () => {
        console.log('Start camera button clicked');
        if (typeof CameraHandler !== 'undefined') {
            CameraHandler.startCamera();
        }
    });

    Elements.startMarkingBtn?.addEventListener('click', () => {
        console.log('Start marking button clicked');
        startMarkingMode();
    });

    Elements.resetPointsBtn?.addEventListener('click', () => {
        console.log('Reset points button clicked');
        resetPoints();
    });

    Elements.analyzeBtn?.addEventListener('click', () => {
        console.log('Analyze button clicked');
        analyzePosture();
    });

    Elements.downloadBtn?.addEventListener('click', () => {
        console.log('Download button clicked');
        if (!AppState.analysisResults) {
            alert('Please complete the analysis first!');
            return;
        }
        if (typeof PDFGenerator !== 'undefined') {
            PDFGenerator.showPDFEditModal();
        }
    });
}

function startMarkingMode() {
    AppState.markingMode = true;
    AppState.currentPairIndex = 0;
    AppState.markedPoints = [];
    AppState.pointPairs = [];
    
    // Reset completion status
    AppState.pointPairDefinitions.forEach(pair => pair.completed = false);
    
    Elements.startMarkingBtn.disabled = true;
    Elements.resetPointsBtn.disabled = false;
    
    updateInstruction();
    Elements.pointCounter.classList.remove('hidden');
    
    if (typeof CameraHandler !== 'undefined') {
        CameraHandler.enableMarkingMode();
    }
    
    console.log('Marking mode started');
}

function resetPoints() {
    AppState.markingMode = false;
    AppState.markedPoints = [];
    AppState.pointPairs = [];
    AppState.currentPairIndex = 0;
    AppState.analysisResults = null;
    
    // Reset completion status
    AppState.pointPairDefinitions.forEach(pair => pair.completed = false);
    
    Elements.startMarkingBtn.disabled = false;
    Elements.resetPointsBtn.disabled = true;
    Elements.analyzeBtn.disabled = true;
    Elements.downloadBtn.disabled = true;
    Elements.pointCounter.classList.add('hidden');
    Elements.analysisResults.classList.add('hidden');
    
    if (typeof CameraHandler !== 'undefined') {
        CameraHandler.clearAllPoints();
        CameraHandler.disableMarkingMode();
    }
    
    updateInstruction();
    updateUI();
    
    console.log('Points reset');
}

function addPoint(x, y) {
    if (!AppState.markingMode || AppState.currentPairIndex >= AppState.pointPairDefinitions.length) {
        return false;
    }
    
    const currentPairDef = AppState.pointPairDefinitions[AppState.currentPairIndex];
    const pointsInCurrentPair = AppState.markedPoints.filter(p => p.pairIndex === AppState.currentPairIndex).length;
    
    if (pointsInCurrentPair >= 2) {
        return false; // Pair already complete
    }
    
    const point = {
        x: x,
        y: y,
        pairIndex: AppState.currentPairIndex,
        pairName: currentPairDef.name,
        color: currentPairDef.color,
        pointNumber: pointsInCurrentPair + 1 // 1 for left, 2 for right
    };
    
    AppState.markedPoints.push(point);
    
    // Check if pair is complete
    if (pointsInCurrentPair + 1 === 2) {
        // Pair completed
        const pairPoints = AppState.markedPoints.filter(p => p.pairIndex === AppState.currentPairIndex);
        AppState.pointPairs.push({
            name: currentPairDef.name,
            color: currentPairDef.color,
            leftPoint: pairPoints[0],
            rightPoint: pairPoints[1]
        });
        
        AppState.pointPairDefinitions[AppState.currentPairIndex].completed = true;
        AppState.currentPairIndex++;
        
        console.log(`${currentPairDef.name} pair completed`);
    }
    
    updatePointCount();
    updateInstruction();
    
    // Check if all pairs are complete
    if (AppState.currentPairIndex >= AppState.pointPairDefinitions.length) {
        completeMarking();
    }
    
    return true;
}

function completeMarking() {
    AppState.markingMode = false;
    Elements.analyzeBtn.disabled = false;
    Elements.currentInstruction.textContent = "All points marked! Click 'Analyze Posture' to calculate deviations.";
    
    if (typeof CameraHandler !== 'undefined') {
        CameraHandler.disableMarkingMode();
    }
    
    console.log('All point pairs completed');
}

function updatePointCount() {
    if (Elements.pointCount) {
        Elements.pointCount.textContent = AppState.markedPoints.length;
    }
}

function updateInstruction() {
    if (!Elements.currentInstruction) return;
    
    if (!AppState.cameraActive) {
        Elements.currentInstruction.textContent = "Click 'Start Camera' to begin";
    } else if (!AppState.markingMode) {
        Elements.currentInstruction.textContent = "Camera ready. Click 'Start Marking Points' to begin marking anatomical landmarks.";
    } else if (AppState.currentPairIndex < AppState.pointPairDefinitions.length) {
        const currentPair = AppState.pointPairDefinitions[AppState.currentPairIndex];
        const pointsInPair = AppState.markedPoints.filter(p => p.pairIndex === AppState.currentPairIndex).length;
        
        if (pointsInPair === 0) {
            Elements.currentInstruction.textContent = `Mark ${currentPair.name.toLowerCase()} points: Click LEFT ${currentPair.name.toLowerCase().slice(0, -1)} first`;
        } else if (pointsInPair === 1) {
            Elements.currentInstruction.textContent = `Mark ${currentPair.name.toLowerCase()} points: Now click RIGHT ${currentPair.name.toLowerCase().slice(0, -1)}`;
        }
    }
}

function analyzePosture() {
    if (AppState.pointPairs.length !== 5) {
        alert('Please mark all 5 point pairs before analyzing!');
        return;
    }
    
    Elements.statusText.innerHTML = 'Analyzing postural deviations... <div class="loading"></div>';
    Elements.analyzeBtn.disabled = true;
    
    // Perform analysis
    setTimeout(() => {
        if (typeof AnalysisEngine !== 'undefined') {
            AppState.analysisResults = AnalysisEngine.analyzeManualPoints(AppState.pointPairs);
            displayResults();
            Elements.downloadBtn.disabled = false;
            Elements.statusText.innerHTML = 'Analysis complete! Review results and download report.';
        }
    }, 1500);
}

function displayResults() {
    if (!AppState.analysisResults || !Elements.analysisResults) return;
    
    let resultsHTML = '<div class="results-summary">';
    
    // Display deviation measurements
    resultsHTML += '<h4>Horizontal Deviation Measurements</h4>';
    AppState.analysisResults.measurements.forEach(measurement => {
        const severity = measurement.deviation > 10 ? 'severe' : 
                        measurement.deviation > 5 ? 'moderate' : 'normal';
        resultsHTML += `
            <div class="measurement-item ${severity}">
                <strong>${measurement.name}:</strong> ${measurement.deviation.toFixed(1)}° deviation
                <span class="status ${severity}">(${measurement.status})</span>
            </div>
        `;
    });
    
    // Display issues found
    if (AppState.analysisResults.issues.length > 0) {
        resultsHTML += '<h4>Identified Issues</h4><ul>';
        AppState.analysisResults.issues.forEach(issue => {
            resultsHTML += `<li>${issue}</li>`;
        });
        resultsHTML += '</ul>';
    }
    
    // Display recommendations
    if (AppState.analysisResults.recommendations.length > 0) {
        resultsHTML += '<h4>Recommendations</h4><ul>';
        AppState.analysisResults.recommendations.forEach(rec => {
            resultsHTML += `<li>${rec}</li>`;
        });
        resultsHTML += '</ul>';
    }
    
    resultsHTML += '</div>';
    
    Elements.resultsContent.innerHTML = resultsHTML;
    Elements.analysisResults.classList.remove('hidden');
}

function updateUI() {
    // Update button states based on app state
    if (Elements.startCameraBtn) {
        Elements.startCameraBtn.disabled = AppState.cameraActive;
    }
    
    if (Elements.startMarkingBtn) {
        Elements.startMarkingBtn.disabled = !AppState.cameraActive || AppState.markingMode;
    }
}

function setCameraActive(active) {
    AppState.cameraActive = active;
    updateUI();
    updateInstruction();
}

function initializeModalEventListeners() {
    // Modal event listeners will be handled by PDF generator
    console.log('Modal event listeners will be initialized by PDF generator module');
}

// Export functions for use by other modules
window.AppState = AppState;
window.addPoint = addPoint;
window.setCameraActive = setCameraActive;