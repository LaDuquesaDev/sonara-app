#!/usr/bin/env python3
"""
Backend API Testing for Music Cover Learning API
Tests all endpoints according to the review request specifications
"""

import requests
import json
import time
import sys
from typing import Dict, Any

# Backend URL from frontend environment
BACKEND_URL = "https://3e0d7df9-53d7-4b1e-8494-4088148a9a2c.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class BackendTester:
    def __init__(self):
        self.results = []
        self.created_favorite_id = None
        
    def log_result(self, test_name: str, success: bool, details: str, response_data: Any = None):
        """Log test result"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self.results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        if response_data and not success:
            print(f"   Response: {response_data}")
        print()

    def test_health_check(self):
        """Test 1: Health Check - GET /api/health"""
        try:
            response = requests.get(f"{API_BASE}/health", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    self.log_result("Health Check", True, "API is healthy", data)
                    return True
                else:
                    self.log_result("Health Check", False, f"Unexpected response structure", data)
                    return False
            else:
                self.log_result("Health Check", False, f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Health Check", False, f"Request failed: {str(e)}")
            return False

    def test_chord_generation_valid_url(self):
        """Test 2: Chord Generation with Valid YouTube URL"""
        test_data = {
            "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            "instrument": "guitar",
            "difficulty": "beginner"
        }
        
        try:
            response = requests.post(
                f"{API_BASE}/chords/generate", 
                json=test_data,
                timeout=30  # LLM calls can take time
            )
            
            if response.status_code == 200:
                data = response.json()
                
                # Validate response structure
                required_fields = ["video_id", "video_title", "artist", "thumbnail_url", "chords"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_result("Chord Generation (Valid URL)", False, 
                                  f"Missing fields: {missing_fields}", data)
                    return False
                
                # Validate chords array
                chords = data.get("chords", [])
                if not isinstance(chords, list) or len(chords) == 0:
                    self.log_result("Chord Generation (Valid URL)", False, 
                                  "Chords array is empty or invalid", data)
                    return False
                
                # Validate chord structure
                for i, chord in enumerate(chords[:3]):  # Check first 3 chords
                    if not isinstance(chord, dict):
                        self.log_result("Chord Generation (Valid URL)", False, 
                                      f"Chord {i} is not a dict", chord)
                        return False
                    
                    chord_fields = ["timestamp", "chord", "lyric"]
                    missing_chord_fields = [field for field in chord_fields if field not in chord]
                    if missing_chord_fields:
                        self.log_result("Chord Generation (Valid URL)", False, 
                                      f"Chord {i} missing fields: {missing_chord_fields}", chord)
                        return False
                
                self.log_result("Chord Generation (Valid URL)", True, 
                              f"Generated {len(chords)} chords for '{data['video_title']}'", 
                              {"video_title": data["video_title"], "chord_count": len(chords)})
                return True
                
            else:
                self.log_result("Chord Generation (Valid URL)", False, 
                              f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Chord Generation (Valid URL)", False, f"Request failed: {str(e)}")
            return False

    def test_chord_generation_instruments(self):
        """Test 3: Chord Generation with Different Instruments"""
        instruments = ["ukulele", "bass"]
        results = []
        
        for instrument in instruments:
            test_data = {
                "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "instrument": instrument,
                "difficulty": "beginner"
            }
            
            try:
                response = requests.post(
                    f"{API_BASE}/chords/generate", 
                    json=test_data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("instrument") == instrument and data.get("chords"):
                        results.append(True)
                        self.log_result(f"Chord Generation ({instrument})", True, 
                                      f"Generated chords for {instrument}", 
                                      {"instrument": instrument, "chord_count": len(data["chords"])})
                    else:
                        results.append(False)
                        self.log_result(f"Chord Generation ({instrument})", False, 
                                      "Invalid response structure", data)
                else:
                    results.append(False)
                    self.log_result(f"Chord Generation ({instrument})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    
            except Exception as e:
                results.append(False)
                self.log_result(f"Chord Generation ({instrument})", False, 
                              f"Request failed: {str(e)}")
        
        return all(results)

    def test_chord_generation_difficulties(self):
        """Test 4: Chord Generation with Different Difficulties"""
        difficulties = ["intermediate", "advanced"]
        results = []
        
        for difficulty in difficulties:
            test_data = {
                "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "instrument": "guitar",
                "difficulty": difficulty
            }
            
            try:
                response = requests.post(
                    f"{API_BASE}/chords/generate", 
                    json=test_data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("difficulty") == difficulty and data.get("chords"):
                        results.append(True)
                        self.log_result(f"Chord Generation ({difficulty})", True, 
                                      f"Generated chords for {difficulty} level", 
                                      {"difficulty": difficulty, "chord_count": len(data["chords"])})
                    else:
                        results.append(False)
                        self.log_result(f"Chord Generation ({difficulty})", False, 
                                      "Invalid response structure", data)
                else:
                    results.append(False)
                    self.log_result(f"Chord Generation ({difficulty})", False, 
                                  f"HTTP {response.status_code}", response.text)
                    
            except Exception as e:
                results.append(False)
                self.log_result(f"Chord Generation ({difficulty})", False, 
                              f"Request failed: {str(e)}")
        
        return all(results)

    def test_chord_generation_invalid_url(self):
        """Test 5: Chord Generation with Invalid URL"""
        test_data = {
            "youtube_url": "invalid-url",
            "instrument": "guitar",
            "difficulty": "beginner"
        }
        
        try:
            response = requests.post(
                f"{API_BASE}/chords/generate", 
                json=test_data,
                timeout=10
            )
            
            if response.status_code == 400:
                self.log_result("Chord Generation (Invalid URL)", True, 
                              "Correctly rejected invalid URL", response.json())
                return True
            else:
                self.log_result("Chord Generation (Invalid URL)", False, 
                              f"Expected 400, got {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Chord Generation (Invalid URL)", False, f"Request failed: {str(e)}")
            return False

    def test_create_favorite(self):
        """Test 6: Create Favorite"""
        # First generate some chords to get realistic data
        chord_data = {
            "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
            "instrument": "guitar",
            "difficulty": "beginner"
        }
        
        try:
            # Get chord data first
            chord_response = requests.post(f"{API_BASE}/chords/generate", json=chord_data, timeout=30)
            if chord_response.status_code != 200:
                self.log_result("Create Favorite", False, "Failed to generate chords for test data")
                return False
            
            chord_result = chord_response.json()
            
            # Create favorite with the generated data
            favorite_data = {
                "youtube_url": chord_result["youtube_url"] if "youtube_url" in chord_result else chord_data["youtube_url"],
                "video_title": chord_result["video_title"],
                "thumbnail_url": chord_result["thumbnail_url"],
                "instrument": chord_result["instrument"],
                "difficulty": chord_result["difficulty"],
                "chords": chord_result["chords"]
            }
            
            response = requests.post(f"{API_BASE}/favorites", json=favorite_data, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data:
                    self.created_favorite_id = data["id"]
                    self.log_result("Create Favorite", True, 
                                  f"Created favorite with ID: {data['id']}", 
                                  {"id": data["id"], "title": data.get("video_title")})
                    return True
                else:
                    self.log_result("Create Favorite", False, "No ID in response", data)
                    return False
            else:
                self.log_result("Create Favorite", False, 
                              f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Create Favorite", False, f"Request failed: {str(e)}")
            return False

    def test_get_favorites(self):
        """Test 7: Get All Favorites"""
        try:
            response = requests.get(f"{API_BASE}/favorites", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get Favorites", True, 
                                  f"Retrieved {len(data)} favorites", 
                                  {"count": len(data)})
                    return True
                else:
                    self.log_result("Get Favorites", False, "Response is not an array", data)
                    return False
            else:
                self.log_result("Get Favorites", False, 
                              f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Get Favorites", False, f"Request failed: {str(e)}")
            return False

    def test_delete_favorite(self):
        """Test 8: Delete Favorite"""
        if not self.created_favorite_id:
            self.log_result("Delete Favorite", False, "No favorite ID available for deletion")
            return False
        
        try:
            response = requests.delete(f"{API_BASE}/favorites/{self.created_favorite_id}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("Delete Favorite", True, 
                                  f"Deleted favorite: {data['message']}", data)
                    return True
                else:
                    self.log_result("Delete Favorite", False, "No message in response", data)
                    return False
            else:
                self.log_result("Delete Favorite", False, 
                              f"HTTP {response.status_code}", response.text)
                return False
                
        except Exception as e:
            self.log_result("Delete Favorite", False, f"Request failed: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 80)
        print("MUSIC COVER LEARNING API - BACKEND TESTING")
        print("=" * 80)
        print(f"Backend URL: {BACKEND_URL}")
        print(f"API Base: {API_BASE}")
        print("=" * 80)
        print()
        
        # Run tests in order
        tests = [
            ("Health Check", self.test_health_check),
            ("Chord Generation (Valid URL)", self.test_chord_generation_valid_url),
            ("Chord Generation (Different Instruments)", self.test_chord_generation_instruments),
            ("Chord Generation (Different Difficulties)", self.test_chord_generation_difficulties),
            ("Chord Generation (Invalid URL)", self.test_chord_generation_invalid_url),
            ("Create Favorite", self.test_create_favorite),
            ("Get Favorites", self.test_get_favorites),
            ("Delete Favorite", self.test_delete_favorite),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            try:
                if test_func():
                    passed += 1
            except Exception as e:
                self.log_result(test_name, False, f"Test execution failed: {str(e)}")
        
        # Summary
        print("=" * 80)
        print("TEST SUMMARY")
        print("=" * 80)
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        print()
        
        # Failed tests details
        failed_tests = [r for r in self.results if not r["success"]]
        if failed_tests:
            print("FAILED TESTS:")
            print("-" * 40)
            for test in failed_tests:
                print(f"❌ {test['test']}: {test['details']}")
            print()
        
        return passed == total

if __name__ == "__main__":
    tester = BackendTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)