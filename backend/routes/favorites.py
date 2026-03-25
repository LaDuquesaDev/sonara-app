from fastapi import APIRouter, HTTPException
from typing import List
from models.favorite import Favorite, FavoriteCreate, FavoriteInDB
from pymongo import MongoClient
from bson import ObjectId
import os
from datetime import datetime

router = APIRouter(prefix="/api/favorites", tags=["favorites"])

# MongoDB connection
client = MongoClient(os.getenv("MONGO_URL"))
db = client[os.getenv("DB_NAME", "music_covers")]
favorites_collection = db["favorites"]

@router.post("", response_model=FavoriteInDB)
async def create_favorite(favorite: FavoriteCreate):
    """Save a song to favorites"""
    try:
        favorite_dict = favorite.model_dump()
        favorite_dict["created_at"] = datetime.utcnow()
        
        result = favorites_collection.insert_one(favorite_dict)
        
        favorite_dict["id"] = str(result.inserted_id)
        favorite_dict.pop("_id", None)
        
        return FavoriteInDB(**favorite_dict)
    
    except Exception as e:
        print(f"Error creating favorite: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("", response_model=List[FavoriteInDB])
async def get_favorites():
    """Get all favorite songs"""
    try:
        favorites = list(favorites_collection.find().sort("created_at", -1))
        
        for fav in favorites:
            fav["id"] = str(fav["_id"])
            fav.pop("_id", None)
        
        return [FavoriteInDB(**fav) for fav in favorites]
    
    except Exception as e:
        print(f"Error fetching favorites: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{favorite_id}")
async def delete_favorite(favorite_id: str):
    """Delete a favorite song"""
    try:
        result = favorites_collection.delete_one({"_id": ObjectId(favorite_id)})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Favorite not found")
        
        return {"message": "Favorite deleted successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error deleting favorite: {e}")
        raise HTTPException(status_code=500, detail=str(e))