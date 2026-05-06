export const speechService = {
  speak: (text: string, onEnd?: () => void) => {
    if (!('speechSynthesis' in window)) {
      console.error('Speech synthesis not supported');
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Try to find a Gujarati voice
    const voices = window.speechSynthesis.getVoices();
    // 'gu-IN' is the code for Gujarati (India)
    const gujaratiVoice = voices.find(voice => voice.lang === 'gu-IN' || voice.lang.startsWith('gu'));
    
    if (gujaratiVoice) {
      utterance.voice = gujaratiVoice;
    }
    
    utterance.lang = 'gu-IN';
    utterance.rate = 0.9; // Slightly slower for clarity
    utterance.pitch = 1.0;

    if (onEnd) {
      utterance.onend = onEnd;
    }

    window.speechSynthesis.speak(utterance);
  },

  stop: () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },

  getSpeechRecognition: () => {
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return null;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    // We want the browser to detect the language or default to English/System
    recognition.lang = 'en-US'; 
    return recognition;
  }
};
