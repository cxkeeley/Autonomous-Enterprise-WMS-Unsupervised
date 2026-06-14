from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel


class InventoryCreate(BaseModel):
    item_id: int
    location_id: int
    quantity: float
    lot_number: str = ""
    expiration_date: Optional[date] = None
    status: str = "finished"


class InventoryUpdate(BaseModel):
    quantity: Optional[float] = None
    location_id: Optional[int] = None
    lot_number: Optional[str] = None
    expiration_date: Optional[date] = None
    status: Optional[str] = None


class InventoryMove(BaseModel):
    to_location_id: int
    quantity: float
    notes: str = ""


class InventoryResponse(BaseModel):
    id: int
    item_id: int
    location_id: int
    quantity: float
    lot_number: str
    expiration_date: Optional[date]
    received_date: date
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class InventoryDetailResponse(InventoryResponse):
    item_name: str = ""
    item_sku: str = ""
    location_barcode: str = ""
    location_path: str = ""
