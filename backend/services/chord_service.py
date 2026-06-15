from typing import List, Dict
import os
import json
import asyncio
import openai

class ChordService:
    """Service to generate and adapt chords using LLM"""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if self.api_key:
            openai.api_key = self.api_key
        
    async def generate_chords(
        self,
        song_title: str,
        artist: str,
        instrument: str,
        difficulty: str
    ) -> List[Dict]:
        """Generate chord progression adapted to instrument and difficulty"""
        
        # Define string count and tuning for each instrument
        instrument_info = {
            "guitar": {"strings": 6, "tuning": "E-A-D-G-B-e", "description": "6-string guitar in standard tuning"},
            "ukulele": {"strings": 4, "tuning": "G-C-E-A", "description": "4-string ukulele in standard C tuning"},
            "bass": {"strings": 4, "tuning": "E-A-D-G", "description": "4-string bass in standard tuning"}
        }
        
        inst_info = instrument_info.get(instrument, instrument_info["guitar"])
        
        # Create system message for chord generation with fingering
        system_message = f"""You are a professional music instructor specializing in {instrument}. 
Your task is to provide chord progressions with FINGER POSITIONS for songs adapted to {difficulty} level players.

IMPORTANT: You MUST include fingering positions for each chord as an array of integers.

For {instrument} ({inst_info['description']}):
- Number of strings: {inst_info['strings']}
- Tuning: {inst_info['tuning']}
- Fingering array format: [{inst_info['strings']} numbers] representing fret positions from lowest to highest string
- Use: -1 for muted strings, 0 for open strings, 1-20 for fret numbers

For {difficulty} level:
- Beginner: Use simple, basic chords in first 3 frets mostly
- Intermediate: Include barre chords, 7th chords in positions up to 7th fret  
- Advanced: Include complex chords, jazz voicings, extended positions

Example format for guitar C major chord:
{{"timestamp": 0, "chord": "C", "lyric": "Intro", "fingering": [-1, 3, 2, 0, 1, 0]}}
This means: mute low E, 3rd fret on A, 2nd fret on D, open G, 1st fret on B, open high e

Return ONLY a JSON array, no other text."""
        
        user_prompt = f"""Generate a chord progression with FINGERING POSITIONS for \"{song_title}\" by {artist}.

Instrument: {instrument} ({inst_info['strings']} strings, tuning: {inst_info['tuning']})
Difficulty: {difficulty}

Provide 15-20 chord changes with:
1. Timestamps (in seconds)
2. Chord names
3. Lyrics or section markers
4. FINGERING array with {inst_info['strings']} integers (fret positions from lowest to highest string)

Return as JSON array with this EXACT structure:
[
  {{"timestamp": 0, "chord": "C", "lyric": "Intro", "fingering": [-1, 3, 2, 0, 1, 0]}},
  {{"timestamp": 4.5, "chord": "Am", "lyric": "Verse", "fingering": [-1, 0, 2, 2, 1, 0]}},
  ...
]

CRITICAL: Every chord MUST have a "fingering" array with exactly {inst_info['strings']} numbers.
Return ONLY the JSON array, nothing else."""

        if not self.api_key:
            return self._get_fallback_chords(difficulty, instrument)

        try:
            response = await asyncio.to_thread(
                openai.ChatCompletion.create,
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": system_message},
                    {"role": "user", "content": user_prompt},
                ],
                temperature=0.7,
                max_tokens=900,
                n=1,
            )

            raw_response = ""
            if response and response.choices:
                first_choice = response.choices[0]
                message = getattr(first_choice, "message", None) or first_choice.get("message", {})
                if isinstance(message, dict):
                    raw_response = message.get("content", "")
                else:
                    raw_response = getattr(message, "content", "") or ""

            clean_response = raw_response.strip()
            if clean_response.startswith("```"):
                lines = clean_response.split("\n")
                clean_response = "\n".join(lines[1:-1])

            clean_response = clean_response.replace("```json", "").replace("```", "").strip()
            
            chords = json.loads(clean_response)
            
            # Validate structure
            if not isinstance(chords, list):
                raise ValueError("Response is not a list")
            
            # Ensure all items have required fields including fingering
            validated_chords = []
            for item in chords:
                if isinstance(item, dict) and "chord" in item and "timestamp" in item:
                    # Get fingering or use default
                    fingering = item.get("fingering", [])
                    if not fingering or len(fingering) != inst_info['strings']:
                        # Use fallback fingering based on instrument
                        fingering = self._get_default_fingering(item.get("chord", ""), instrument)
                    
                    validated_chords.append({
                        "timestamp": float(item.get("timestamp", 0)),
                        "chord": str(item.get("chord", "")),
                        "lyric": str(item.get("lyric", "")),
                        "fingering": fingering
                    })
            
            return validated_chords if validated_chords else self._get_fallback_chords(difficulty, instrument)
            
        except Exception as e:
            print(f"Error generating chords: {e}")
            return self._get_fallback_chords(difficulty, instrument)

    def _get_default_fingering(self, chord_name: str, instrument: str) -> List[int]:
        """Get default fingering for common chords"""
        # Common chord fingerings
        guitar_chords = {
            "C": [-1, 3, 2, 0, 1, 0], "G": [3, 2, 0, 0, 0, 3], "D": [-1, -1, 0, 2, 3, 2],
            "A": [-1, 0, 2, 2, 2, 0], "E": [0, 2, 2, 1, 0, 0], "Am": [-1, 0, 2, 2, 1, 0],
            "Em": [0, 2, 2, 0, 0, 0], "Dm": [-1, -1, 0, 2, 3, 1], "F": [1, 3, 3, 2, 1, 1],
            "Cmaj7": [-1, 3, 2, 0, 0, 0], "G7": [3, 2, 0, 0, 0, 1], "Am7": [-1, 0, 2, 0, 1, 0],
            "Fmaj7": [1, 3, 2, 2, 1, 0], "Dm7": [-1, -1, 0, 2, 1, 1], "Cmaj9": [-1, 3, 2, 4, 3, 0],
            "G13": [3, 2, 0, 0, 0, 1], "Am11": [-1, 0, 0, 0, 1, 0], "Cmaj13": [-1, 3, 2, 4, 5, 0]
        }
        
        ukulele_chords = {
            "C": [0, 0, 0, 3], "G": [0, 2, 3, 2], "D": [2, 2, 2, 0],
            "A": [2, 1, 0, 0], "E": [1, 4, 0, 2], "Am": [2, 0, 0, 0],
            "Em": [0, 4, 3, 2], "Dm": [2, 2, 1, 0], "F": [2, 0, 1, 0],
            "Cmaj7": [0, 0, 0, 2], "G7": [0, 2, 1, 2], "Am7": [0, 0, 0, 0],
            "Fmaj7": [2, 4, 1, 3], "Dm7": [2, 2, 1, 3]
        }
        
        bass_chords = {
            "C": [-1, 3, -1, -1], "G": [3, -1, -1, -1], "D": [-1, -1, 0, -1],
            "A": [-1, 0, -1, -1], "E": [0, -1, -1, -1], "Am": [-1, 0, -1, -1],
            "Em": [0, -1, -1, -1], "Dm": [-1, -1, 0, -1], "F": [1, -1, -1, -1]
        }
        
        if instrument == "guitar":
            return guitar_chords.get(chord_name, [0, 0, 0, 0, 0, 0])
        elif instrument == "ukulele":
            return ukulele_chords.get(chord_name, [0, 0, 0, 0])
        elif instrument == "bass":
            return bass_chords.get(chord_name, [0, -1, -1, -1])
        else:
            return [0, 0, 0, 0, 0, 0]
    
    def _get_fallback_chords(self, difficulty: str, instrument: str) -> List[Dict]:
        """Provide fallback chord progression if LLM fails"""
        if instrument == "guitar":
            if difficulty == "beginner":
                return [
                    {"timestamp": 0, "chord": "C", "lyric": "Intro", "fingering": [-1, 3, 2, 0, 1, 0]},
                    {"timestamp": 4, "chord": "G", "lyric": "Verse 1", "fingering": [3, 2, 0, 0, 0, 3]},
                    {"timestamp": 8, "chord": "Am", "lyric": "", "fingering": [-1, 0, 2, 2, 1, 0]},
                    {"timestamp": 12, "chord": "F", "lyric": "", "fingering": [1, 3, 3, 2, 1, 1]},
                    {"timestamp": 16, "chord": "C", "lyric": "Chorus", "fingering": [-1, 3, 2, 0, 1, 0]},
                    {"timestamp": 20, "chord": "G", "lyric": "", "fingering": [3, 2, 0, 0, 0, 3]},
                    {"timestamp": 24, "chord": "Am", "lyric": "", "fingering": [-1, 0, 2, 2, 1, 0]},
                    {"timestamp": 28, "chord": "F", "lyric": "", "fingering": [1, 3, 3, 2, 1, 1]},
                ]
            elif difficulty == "intermediate":
                return [
                    {"timestamp": 0, "chord": "Cmaj7", "lyric": "Intro", "fingering": [-1, 3, 2, 0, 0, 0]},
                    {"timestamp": 4, "chord": "G7", "lyric": "Verse 1", "fingering": [3, 2, 0, 0, 0, 1]},
                    {"timestamp": 8, "chord": "Am7", "lyric": "", "fingering": [-1, 0, 2, 0, 1, 0]},
                    {"timestamp": 12, "chord": "Fmaj7", "lyric": "", "fingering": [1, 3, 2, 2, 1, 0]},
                ]
            else:  # advanced
                return [
                    {"timestamp": 0, "chord": "Cmaj9", "lyric": "Intro", "fingering": [-1, 3, 2, 4, 3, 0]},
                    {"timestamp": 4, "chord": "G13", "lyric": "Verse 1", "fingering": [3, 2, 0, 0, 0, 1]},
                ]
        elif instrument == "ukulele":
            return [
                {"timestamp": 0, "chord": "C", "lyric": "Intro", "fingering": [0, 0, 0, 3]},
                {"timestamp": 4, "chord": "G", "lyric": "Verse", "fingering": [0, 2, 3, 2]},
                {"timestamp": 8, "chord": "Am", "lyric": "", "fingering": [2, 0, 0, 0]},
                {"timestamp": 12, "chord": "F", "lyric": "", "fingering": [2, 0, 1, 0]},
            ]
        else:  # bass
            return [
                {"timestamp": 0, "chord": "C", "lyric": "Intro", "fingering": [-1, 3, -1, -1]},
                {"timestamp": 4, "chord": "G", "lyric": "Verse", "fingering": [3, -1, -1, -1]},
                {"timestamp": 8, "chord": "Am", "lyric": "", "fingering": [-1, 0, -1, -1]},
                {"timestamp": 12, "chord": "F", "lyric": "", "fingering": [1, -1, -1, -1]},
            ]