from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class ShipmentItemCreate(BaseModel):
    inventory_id: int
    quantity: float


class ShipmentCreate(BaseModel):
    order_reference: str = ""
    notes: str = ""
    items: list[ShipmentItemCreate]


class ShipmentItemResponse(BaseModel):
    id: int
    inventory_id: int
    quantity: float
    item_name: str = ""
    item_sku: str = ""
    lot_number: str = ""
    expiration_date: Optional[str] = ""

    class Config:
        from_attributes = True


class ShipmentResponse(BaseModel):
    id: int
    order_reference: str
    status: str
    notes: str
    created_at: datetime
    shipped_at: Optional[datetime]
    items: list[ShipmentItemResponse] = []

    class Config:
        from_attributes = True


class NextOutItem(BaseModel):
    inventory_id: int
    item_id: int
    item_name: str
    item_sku: str
    quantity: float
    lot_number: str
    expiration_date: Optional[str]
    location_path: str
    days_until_expiry: Optional[int]
