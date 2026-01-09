const canvas = document.getElementById('heatCanvas');
const ctx = canvas.getContext('2d');
const materialSelect = document.getElementById('material');
const insulationInput = document.getElementById('insulation');
const insulationValueDisplay = document.getElementById('insulationValue');
const resetBtn = document.getElementById('resetBtn');

let simulationId = null;
let heatMap = [];
const width = canvas.width;
const height = canvas.height;
const sourceTemp = 255; // Hot
const sinkTemp = 0;   // Cold

// Configuration
let conductivity = parseFloat(materialSelect.value);
let insulationThickness = parseInt(insulationInput.value) * 10; // Scale up for visuals

function init() {
    heatMap = new Float32Array(width).fill(sinkTemp);
    // Initial heat source at the left edge
    for (let i = 0; i < 5; i++) heatMap[i] = sourceTemp;

    draw();
    startSimulation();
}

function updatePhysics() {
    const newHeatMap = new Float32Array(heatMap);

    // Simple 1D heat diffusion simulation
    // dH/dt = alpha * d^2H/dx^2
    // We vary alpha based on "material" in the main area vs "insulation" area

    // Define zones
    // 0 to (width - insulationThickness) is the Material
    // (width - insulationThickness) to width is the Insulation (very low conductivity usually, but here we model it as resistance)

    const boundaryX = width - insulationThickness;

    for (let x = 1; x < width - 1; x++) {
        let alpha = conductivity; // Diffusivity

        // If we are in the insulation zone, reduce conductivity significantly
        if (x >= boundaryX) {
            alpha = conductivity * 0.1;
        }

        // Standard Finite Difference Method for 1D heat equation
        // T_new[x] = T[x] + alpha * (T[x-1] - 2*T[x] + T[x+1])
        // We need to keep stability, so we clamp the update or use a small time step concept.
        // Here we just use the factor directly as a simplified smoothing factor.

        let diffusion = (heatMap[x - 1] + heatMap[x + 1]) / 2 - heatMap[x];
        newHeatMap[x] = heatMap[x] + alpha * diffusion;
    }

    // Boundary conditions
    newHeatMap[0] = sourceTemp; // Constant heat source at left
    newHeatMap[width - 1] = newHeatMap[width - 1] * 0.95; // Convective cooling at right edge (loss to air)

    heatMap = newHeatMap;
}

function getColor(temp) {
    // Map 0-255 to Blue-Red gradient
    // 0 -> Blue (0, 0, 255)
    // 128 -> Green (0, 255, 0) ? Or just simple interpolation check.
    // Let's do a classic Heat Map gradient: Blue -> Green -> Yellow -> Red

    const t = temp / 255;

    if (t < 0.25) { // Blue to Cyan
        return `rgb(0, ${Math.floor(t * 4 * 255)}, 255)`;
    } else if (t < 0.5) { // Cyan to Green
        return `rgb(0, 255, ${Math.floor((0.5 - t) * 4 * 255)})`;
    } else if (t < 0.75) { // Green to Yellow
        return `rgb(${Math.floor((t - 0.5) * 4 * 255)}, 255, 0)`;
    } else { // Yellow to Red
        return `rgb(255, ${Math.floor((1 - t) * 4 * 255)}, 0)`;
    }
}

function draw() {
    ctx.clearRect(0, 0, width, height);

    // Draw the Gradient Bar (1D representation stretched vertically)
    // We can simulate heat "flowing"

    const barHeight = height - 40;

    // Draw slices
    for (let x = 0; x < width; x++) {
        ctx.fillStyle = getColor(heatMap[x]);
        ctx.fillRect(x, 0, 1, barHeight);
    }

    // Draw Material / Insulation Markers
    const boundaryX = width - insulationThickness;

    // Material Label
    ctx.fillStyle = 'white';
    ctx.font = '14px sans-serif';
    ctx.fillText("Material", 10, barHeight + 25);

    // Insulation Label
    if (insulationThickness > 30) {
        ctx.fillText("Insulation", boundaryX + 5, barHeight + 25);
    }

    // Indicator Line
    ctx.strokeStyle = 'white';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(boundaryX, 0);
    ctx.lineTo(boundaryX, barHeight);
    ctx.stroke();

    // Legend or Flow arrows could go here
}

function loop() {
    updatePhysics();
    draw();
    simulationId = requestAnimationFrame(loop);
}

function startSimulation() {
    if (simulationId) cancelAnimationFrame(simulationId);
    loop();
}

// Event Listeners
materialSelect.addEventListener('change', (e) => {
    conductivity = parseFloat(e.target.value);
    // Pulse effect or reset? Let's just continue with new physics
});

insulationInput.addEventListener('input', (e) => {
    insulationValueDisplay.textContent = e.target.value;
    insulationThickness = parseInt(e.target.value) * 10;
});

resetBtn.addEventListener('click', () => {
    heatMap.fill(sinkTemp);
    startSimulation();
});

// Custom Material Logic
const addCustomBtn = document.getElementById('addCustomBtn');
const customMatName = document.getElementById('customMatName');
const customMatCond = document.getElementById('customMatCond');

addCustomBtn.addEventListener('click', () => {
    const name = customMatName.value.trim();
    const cond = parseFloat(customMatCond.value);

    if (name && !isNaN(cond) && cond >= 0.01 && cond <= 0.5) {
        // Create new option
        const newOption = document.createElement('option');
        newOption.value = cond;
        newOption.textContent = `${name} (Custom)`;

        // Add to select and select it
        materialSelect.appendChild(newOption);
        materialSelect.value = cond;

        // Trigger conductivity change
        conductivity = cond;

        // Clear inputs
        customMatName.value = '';
        customMatCond.value = '';

        alert(`Added ${name} with conductivity ${cond}`);
    } else {
        alert('Please enter a valid name and conductivity (between 0.01 and 0.5).');
    }
});

// Background Color Logic
const bgColorPicker = document.getElementById('bgColor');
bgColorPicker.addEventListener('input', (e) => {
    document.documentElement.style.setProperty('--bg-color', e.target.value);
});

// --- CONFIGURATION ---
// Local: "http://127.0.0.1:5000"
// Remote: Replace with your ngrok link (e.g. "https://xyz.ngrok-free.app")
const API_URL = "https://delayed-hearings-admissions-unlimited.trycloudflare.com";
// ---------------------

async function saveSimulation() {
    // Capture current state
    const data = {
        timestamp: new Date().toISOString(),
        material: materialSelect.options[materialSelect.selectedIndex].text,
        conductivity: conductivity,
        insulationThickness: insulationThickness,
        // Calculate average temp as a summary metric
        averageTemp: heatMap.reduce((a, b) => a + b, 0) / heatMap.length
    };

    try {
        const response = await fetch(`${API_URL}/save`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });
        const result = await response.json();
        alert(result.message);
    } catch (error) {
        console.error('Error saving simulation:', error);
        alert('Failed to save simulation to backend.');
    }
}

async function viewHistory() {
    try {
        const response = await fetch(`${API_URL}/data`);
        const history = await response.json();

        console.log("Simulation History:", history);

        // Simple display for now
        let msg = "Simulation History:\n\n";
        history.forEach((entry, index) => {
            msg += `${index + 1}. ${entry.timestamp}\n   Material: ${entry.material}\n   Avg Temp: ${entry.averageTemp.toFixed(2)}\n\n`;
        });

        alert(history.length > 0 ? msg : "No history found.");
    } catch (error) {
        console.error('Error loading history:', error);
        alert('Failed to load history from backend.');
    }
}

document.getElementById('saveBtn').addEventListener('click', saveSimulation);
document.getElementById('historyBtn').addEventListener('click', viewHistory);

// Start
init();
