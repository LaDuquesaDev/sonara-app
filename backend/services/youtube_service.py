import re
from typing import Optional, Dict
import requests

class YouTubeService:
    """Service to extract YouTube video metadata"""
    
    @staticmethod
    def extract_video_id(url: str) -> Optional[str]:
        """Extract video ID from YouTube URL"""
        patterns = [
            r'youtube\.com\/watch\?(?:[^\s#]*&)?v=([\w-]+)',
            r'(?:youtu\.be\/)([\w-]+)',
            r'youtube\.com\/(?:embed|shorts)\/([\w-]+)',
        ]
        
        for pattern in patterns:
            match = re.search(pattern, url)
            if match:
                return match.group(1)
        return None
    
    @staticmethod
    def get_video_info(video_id: str) -> Dict[str, str]:
        """Get video metadata using oEmbed API (free, no key required)"""
        try:
            # Using YouTube oEmbed API - no authentication needed
            oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
            response = requests.get(oembed_url, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                return {
                    "title": data.get("title", "Unknown Title"),
                    "author": data.get("author_name", "Unknown Artist"),
                    "thumbnail": data.get("thumbnail_url", ""),
                    "video_id": video_id
                }
            else:
                # Fallback to basic info
                return {
                    "title": "Unknown Song",
                    "author": "Unknown Artist",
                    "thumbnail": f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                    "video_id": video_id
                }
        except Exception as e:
            print(f"Error fetching video info: {e}")
            return {
                "title": "Unknown Song",
                "author": "Unknown Artist",
                "thumbnail": f"https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
                "video_id": video_id
            }
    
    @staticmethod
    def validate_url(url: str) -> bool:
        """Validate if URL is a valid YouTube URL"""
        return YouTubeService.extract_video_id(url) is not None