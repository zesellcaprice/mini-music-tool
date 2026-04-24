const rows = 30;
let cols = 64;
const stepsPerBeat = 4;

const grid = document.getElementById("grid");
const bpmInput = document.getElementById("bpm");
const instrumentSelect = document.getElementById("instrument");

const slider = document.getElementById("startSlider");
const startValue = document.getElementById("startValue");

const sidebar = document.getElementById("sidebar");
const toggleBtn = document.getElementById("toggleLayers");

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// 🎛️ CAPAS
let layers = [];
let currentLayer = 0;

function createLayer(name, instrument) {
    return {
        name,
        instrument,
        pattern: Array.from({ length: rows }, () => Array(cols).fill(false))
    };
}

layers.push(createLayer("Capa 1", "piano"));

let startStep = 0;

// 🔥 FIX: guardar instrumento en capa
instrumentSelect.onchange = () => {
    layers[currentLayer].instrument = instrumentSelect.value;
    updateLayerUI();
};

// 🎹 sonido
function playNote(freq, type = "piano", duration = 0.4) {
    const now = audioCtx.currentTime;

    if (type === "noise") {
        const bufferSize = audioCtx.sampleRate * duration;
        const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const src = audioCtx.createBufferSource();
        const gain = audioCtx.createGain();

        src.buffer = buffer;
        src.connect(gain);
        gain.connect(audioCtx.destination);

        gain.gain.setValueAtTime(1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        src.start();
        return;
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = (type === "piano") ? "triangle" : type;
    osc.frequency.setValueAtTime(freq, now);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.start();
    osc.stop(now + duration);
}

function getFrequency(row) {
    return 261.63 * Math.pow(2, (rows - row) / 12);
}

// 🧱 GRID
function rebuildGrid() {
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = `repeat(${cols}, 25px)`;

    layers = layers.map((l, i) => createLayer(`Capa ${i+1}`, l.instrument));

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = document.createElement("div");
            cell.classList.add("cell");
            cell.dataset.row = r;
            cell.dataset.col = c;

            cell.onclick = () => {
                layers[currentLayer].pattern[r][c] = !layers[currentLayer].pattern[r][c];
                updateGridVisual();
                playNote(getFrequency(r), layers[currentLayer].instrument);
            };

            grid.appendChild(cell);
        }
    }

    slider.max = cols - 1;
    updateGridVisual();
    updateLayerUI();
}

rebuildGrid();

// 👻 visual
function updateGridVisual() {
    document.querySelectorAll(".cell").forEach(cell => {
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);

        cell.classList.remove("active","ghost");

        if (layers[currentLayer].pattern[r][c]) {
            cell.classList.add("active");
        } else {
            for (let l=0;l<layers.length;l++){
                if(l!==currentLayer && layers[l].pattern[r][c]){
                    cell.classList.add("ghost");
                }
            }
        }
    });
}

// 📋 capas UI
function updateLayerUI() {
    const list = document.getElementById("layerList");
    list.innerHTML = "";

    layers.forEach((layer, index) => {
        const div = document.createElement("div");
        div.className = "layer-item";
        if(index===currentLayer) div.classList.add("active");

        div.textContent = `${layer.name} (${layer.instrument})`;

        div.onclick = () => {
            currentLayer = index;
            instrumentSelect.value = layer.instrument;
            updateLayerUI();
            updateGridVisual();
        };

        list.appendChild(div);
    });
}

// ▶ PLAY
let currentStep = 0;
let interval;

function getStepTime() {
    return (60 / bpmInput.value) / stepsPerBeat * 1000;
}

// 🔥 FIX PRINCIPAL
function playStep(step) {
    for(let l=0;l<layers.length;l++){
        for(let r=0;r<rows;r++){
            if(layers[l].pattern[r][step]){
                playNote(getFrequency(r), layers[l].instrument);
            }
        }
    }
}

function highlight(step){
    document.querySelectorAll(".cell").forEach(cell=>{
        cell.classList.remove("playhead");
        if(parseInt(cell.dataset.col)===step){
            cell.classList.add("playhead");
        }
    });
}

// slider
slider.oninput = ()=>{
    startStep = parseInt(slider.value);
    startValue.textContent = startStep;
    currentStep = startStep;
    highlight(currentStep);
};

// botones
document.getElementById("playBtn").onclick = ()=>{
    audioCtx.resume();
    currentStep = startStep;

    interval = setInterval(()=>{
        playStep(currentStep);
        highlight(currentStep);
        currentStep = (currentStep+1)%cols;
    }, getStepTime());
};

document.getElementById("stopBtn").onclick = ()=> clearInterval(interval);

// nueva capa
document.getElementById("newLayer").onclick = ()=>{
    const name = `Capa ${layers.length+1}`;
    const inst = instrumentSelect.value;

    layers.push(createLayer(name, inst));
    currentLayer = layers.length-1;

    updateLayerUI();
    updateGridVisual();
};

// clear
document.getElementById("clearBtn").onclick = ()=>{
    layers = [createLayer("Capa 1", instrumentSelect.value)];
    currentLayer = 0;
    updateLayerUI();
    updateGridVisual();
};

// steps
document.getElementById("applySteps").onclick = ()=>{
    cols = parseInt(document.getElementById("stepsInput").value);
    rebuildGrid();
};

// sidebar
toggleBtn.onclick = ()=>{
    sidebar.classList.toggle("open");
    document.body.classList.toggle("sidebar-open");
};