// Core State
let isFinnishToEnglish = false;
let isRecording = false;
let recognition = null;
let silenceTimer = null;

// DOM Elements
const recordBtn = document.getElementById('record-btn');
const toggleBtn = document.getElementById('toggle-btn');
const labelFrom = document.getElementById('label-from');
const labelTo = document.getElementById('label-to');
const statusText = document.getElementById('status');
const originalTextEl = document.getElementById('original-text');
const translatedTextEl = document.getElementById('translated-text');

// Initialize Web Speech API
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
        isRecording = true;
        recordBtn.classList.add('active');
        statusText.textContent = "Listening...";
        statusText.className = "status-indicator status-listening";
    };

    recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
                finalTranscript += event.results[i][0].transcript;
            } else {
                interimTranscript += event.results[i][0].transcript;
            }
        }

        const currentText = finalTranscript || interimTranscript;
        if (currentText) {
            originalTextEl.textContent = currentText;

            // Debounced translation for lower latency/api usage
            clearTimeout(silenceTimer);
            silenceTimer = setTimeout(() => {
                if (finalTranscript) translateText(finalTranscript);
            }, 800);
        }
    };

    recognition.onerror = (event) => {
        console.error('Speech Recognition Error:', event.error);
        stopRecording();
    };

    recognition.onend = () => {
        if (isRecording) recognition.start(); // Keep listening if we didn't manually stop
    };
} else {
    statusText.textContent = "Speech recognition not supported in this browser.";
    recordBtn.disabled = true;
}

// Toggle Language Direction
toggleBtn.addEventListener('click', () => {
    isFinnishToEnglish = !isFinnishToEnglish;
    if (isFinnishToEnglish) {
        labelFrom.textContent = "Finnish";
        labelTo.textContent = "English";
    } else {
        labelFrom.textContent = "English";
        labelTo.textContent = "Finnish";
    }
    // Update recognition language
    if (recognition) {
        recognition.lang = isFinnishToEnglish ? 'fi-FI' : 'en-US';
    }
    // Visual feedback
    toggleBtn.style.transform = isFinnishToEnglish ? 'rotate(180deg)' : 'rotate(0deg)';
});

// Recording Controls
recordBtn.addEventListener('click', () => {
    if (isRecording) {
        stopRecording();
    } else {
        startRecording();
    }
});

function startRecording() {
    recognition.lang = isFinnishToEnglish ? 'fi-FI' : 'en-US';
    recognition.start();
}

function stopRecording() {
    isRecording = false;
    recognition.stop();
    recordBtn.classList.remove('active');
    statusText.textContent = "Ready to translate";
    statusText.className = "status-indicator status-idle";
}

// Translation Logic
async function translateText(text) {
    statusText.textContent = "Translating...";
    statusText.className = "status-indicator status-translating";

    const fromLang = isFinnishToEnglish ? 'fi' : 'en';
    const toLang = isFinnishToEnglish ? 'en' : 'fi';

    try {
        const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${fromLang}|${toLang}`);
        const data = await response.json();

        if (data.responseData) {
            translatedTextEl.textContent = data.responseData.translatedText;
            statusText.textContent = "Listening...";
            statusText.className = "status-indicator status-listening";
        }
    } catch (error) {
        console.error('Translation Error:', error);
        statusText.textContent = "Translation failed. Check connection.";
        statusText.className = "status-indicator status-idle";
    }
}
