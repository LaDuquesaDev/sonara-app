from typing import List, Dict
from emergentintegrations.llm.chat import LlmChat, UserMessage
import os
import json
import asyncio

class ChordService:
    """Service to generate and adapt chords using LLM"""
    
    def __init__(self):
        self.api_key = os.getenv("EMERGENT_LLM_KEY")
        
    async def generate_chords(
        self,
        song_title: str,
        artist: str,
        instrument: str,
        difficulty: str
    ) -> List[Dict]:
        """Generate chord progression adapted to instrument and difficulty"""
        
        # Create system message for chord generation
        system_message = f"""You are a professional music instructor specializing in {instrument}. 
Your task is to provide chord progressions for songs adapted to {difficulty} level players.
Always return a valid JSON array of chord objects with timestamp, chord, and lyric fields.
For {difficulty} level:
- Beginner: Use simple, basic chords (C, G, Am, F, D, Em, etc.)
- Intermediate: Include barre chords, 7th chords, and some variations
- Advanced: Include complex chords, jazz voicings, and sophisticated progressions

For {instrument}:
- Guitar: Standard tuning chord shapes
- Ukulele: 4-string chord shapes in standard C tuning
- Bass: Root notes and bass patterns

Return ONLY a JSON array, no other text."""
        
        # Create LLM chat instance
        chat = LlmChat(
            api_key=self.api_key,
            session_id=f"chord_gen_{song_title.replace(' ', '_')}",
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        # Create user prompt
        user_prompt = f"""Generate a chord progression for the song "{song_title}" by {artist}.

Instrument: {instrument}
Difficulty: {difficulty}

Provide 15-20 chord changes with estimated timestamps (in seconds) and any relevant lyrics or section markers.
Return as a JSON array with this exact structure:
[
  {{"timestamp": 0, "chord": "C", "lyric": "Intro"}},
  {{"timestamp": 4.5, "chord": "Am", "lyric": "First line of lyrics"}},
  ...
]

Return ONLY the JSON array, nothing else."""
        
        user_message = UserMessage(text=user_prompt)
        
        try:
            # Send message and get response
            response = await chat.send_message(user_message)
            
            # Parse JSON response
            # Clean response if it has markdown code blocks
            clean_response = response.strip()
            if clean_response.startswith("```"):
                # Remove markdown code block markers
                lines = clean_response.split('\n')
                clean_response = '\n'.join(lines[1:-1])
            
            # Remove any "json" prefix
            clean_response = clean_response.replace("```json", "").replace("```", "").strip()
            
            chords = json.loads(clean_response)
            
            # Validate structure
            if not isinstance(chords, list):
                raise ValueError("Response is not a list")
            
            # Ensure all items have required fields
            validated_chords = []
            for item in chords:
                if isinstance(item, dict) and "chord" in item and "timestamp" in item:
                    validated_chords.append({
                        "timestamp": float(item.get("timestamp", 0)),
                        "chord": str(item.get("chord", "")),
                        "lyric": str(item.get("lyric", ""))
                    })
            
            return validated_chords if validated_chords else self._get_fallback_chords(difficulty)
            
        except Exception as e:
            print(f"Error generating chords: {e}")
            # Return fallback chords
            return self._get_fallback_chords(difficulty)
    
    def _get_fallback_chords(self, difficulty: str) -> List[Dict]:
        """Provide fallback chord progression if LLM fails"""
        if difficulty == "beginner":
            return [
                {"timestamp": 0, "chord": "C", "lyric": "Intro"},
                {"timestamp": 4, "chord": "G", "lyric": "Verse 1"},
                {"timestamp": 8, "chord": "Am", "lyric": ""},
                {"timestamp": 12, "chord": "F", "lyric": ""},
                {"timestamp": 16, "chord": "C", "lyric": "Chorus"},
                {"timestamp": 20, "chord": "G", "lyric": ""},
                {"timestamp": 24, "chord": "Am", "lyric": ""},
                {"timestamp": 28, "chord": "F", "lyric": ""},
                {"timestamp": 32, "chord": "C", "lyric": "Verse 2"},
                {"timestamp": 36, "chord": "G", "lyric": ""},
                {"timestamp": 40, "chord": "Am", "lyric": ""},
                {"timestamp": 44, "chord": "F", "lyric": ""},
            ]
        elif difficulty == "intermediate":
            return [
                {"timestamp": 0, "chord": "Cmaj7", "lyric": "Intro"},
                {"timestamp": 4, "chord": "G7", "lyric": "Verse 1"},
                {"timestamp": 8, "chord": "Am7", "lyric": ""},
                {"timestamp": 12, "chord": "Fmaj7", "lyric": ""},
                {"timestamp": 16, "chord": "Dm7", "lyric": "Chorus"},
                {"timestamp": 20, "chord": "G7", "lyric": ""},
                {"timestamp": 24, "chord": "Cmaj7", "lyric": ""},
                {"timestamp": 28, "chord": "Am7", "lyric": ""},
            ]
        else:  # advanced
            return [
                {"timestamp": 0, "chord": "Cmaj9", "lyric": "Intro"},
                {"timestamp": 4, "chord": "G13", "lyric": "Verse 1"},
                {"timestamp": 8, "chord": "Am11", "lyric": ""},
                {"timestamp": 12, "chord": "Fmaj7#11", "lyric": ""},
                {"timestamp": 16, "chord": "Dm9", "lyric": "Chorus"},
                {"timestamp": 20, "chord": "G7sus4", "lyric": ""},
                {"timestamp": 24, "chord": "Cmaj13", "lyric": ""},
            ]