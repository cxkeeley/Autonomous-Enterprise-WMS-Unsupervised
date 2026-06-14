from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class ItemCreate(BaseModel):
    sku: str
    name: str
    description: str = ""
    category: str = ""
    unit_of_measure: str = "pcs"


class ItemUpdate(BaseModel):
    sku: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    unit_of_measure: Optional[str] = None


class ItemResponse(BaseModel):
    id: int
    sku: str
    name: str
    description: str
    category: str
    unit_of_measure: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
