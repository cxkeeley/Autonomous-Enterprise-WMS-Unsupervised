from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class LocationCreate(BaseModel):
    aisle: str
    rack: str
    shelf: str
    bin: str = ""
    barcode: Optional[str] = None
    description: str = ""


class LocationUpdate(BaseModel):
    aisle: Optional[str] = None
    rack: Optional[str] = None
    shelf: Optional[str] = None
    bin: Optional[str] = None
    barcode: Optional[str] = None
    description: Optional[str] = None


class LocationResponse(BaseModel):
    id: int
    aisle: str
    rack: str
    shelf: str
    bin: str
    barcode: Optional[str]
    description: str
    created_at: datetime

    class Config:
        from_attributes = True
