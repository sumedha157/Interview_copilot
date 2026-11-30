"""
Voice service for speech-to-text transcription.
Uses browser's Web Speech API (frontend) and optional server-side processing.
"""
import os
import tempfile
from typing import Optional


def transcribe_audio(audio_file_path: str) -> Optional[str]:
    """
    Transcribe audio file to text using SpeechRecognition library.
    Falls back gracefully if unavailable.
    """
    try:
        import speech_recognition as sr
        recognizer = sr.Recognizer()
        with sr.AudioFile(audio_file_path) as source:
            audio_data = recognizer.record(source)
        # Use Google's free speech recognition (requires internet)
        text = recognizer.recognize_google(audio_data)
        return text
    except ImportError:
        return None
    except Exception as e:
        print(f"Transcription error: {e}")
        return None
