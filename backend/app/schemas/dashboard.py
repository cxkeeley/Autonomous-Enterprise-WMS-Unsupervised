from typing import Optional
from pydantic import BaseModel


class ExpiringSoonItem(BaseModel):
    inventory_id: int
    item_name: str
    item_sku: str
    quantity: float
    lot_number: str
    expiration_date: str
    location_path: str
    days_remaining: int


class DashboardSummary(BaseModel):
    total_items: int
    total_inventory_quantity: float
    total_locations: int
    raw_count: int
    wip_count: int
    finished_count: int
    expiring_soon_count: int
    pending_shipments: int
